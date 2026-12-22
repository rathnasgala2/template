/**
 * The single source of truth for `contracts/render-policy.jcs`'s content:
 * the markdown, sanitizer, highlighter and per-artifact CSP baseline, and
 * the `renderPolicyIdentity` derived from them.
 *
 * `scripts/generate-contracts.mjs` emits this exact document as compact JCS
 * to `contracts/render-policy.jcs`; `src/core/internal/content-security.js`
 * consumes the same constants to build the actual markdown-it, sanitize-html
 * and highlighter configuration this renderer runs, and to compute the
 * `renderPolicyIdentity` every `renderableBody.renderPolicy` in a
 * `build-input:2.0.0` instance must byte-equal. Keeping both in one module
 * makes drift between "the policy we publish" and "the policy we enforce"
 * structurally impossible.
 */

import { RenderPolicyViolationError } from '../errors.js';
import { adsProvider } from './ads/providers.js';
import { SCRIPT_LOADER_HASH_SOURCE } from './ads/script-loader.js';
import { analyticsProvider } from './analytics/providers.js';

/** @type {string} */
export const RENDER_POLICY_NAME = 'gala-render-policy';

/**
 * Byte-equal to the template lock's `contractVersion`, which every
 * `build-input:2.0.0` fixture in this repository carries as the literal
 * string `"2.0.0"` (matches `manifest.js`'s `buildInputContractVersion`).
 *
 * @type {string}
 */
export const RENDER_POLICY_VERSION = '2.0.0';

/** @type {string} */
export const MARKDOWN_IT_PACKAGE = 'markdown-it';
/** @type {string} */
export const MARKDOWN_IT_VERSION = '14.3.3';

/**
 * The one markdown-it plugin the pipeline loads: footnotes (`[^1]` and its
 * definition). Its output is re-rendered by this module's own renderer rules
 * (see `content-security.js`), so only the elements and attributes named in
 * {@link FOOTNOTE_MARKUP} ever reach the sanitizer.
 *
 * @type {Readonly<{package: string, version: string}>}
 */
export const MARKDOWN_IT_FOOTNOTE_PLUGIN = Object.freeze({
  package: 'markdown-it-footnote',
  version: '4.0.0',
});

/**
 * The footnote markup the policy admits, and nothing wider: a reference is
 * `<sup><a href="#fn-N" id="fnref-N">[N]</a></sup>` (a repeated reference to
 * one note adds `-K`), the list is
 * `<section class="g-footnotes"><ol><li id="fn-N"><p>...
 * <a href="#fnref-N">back</a></p></li></ol></section>`.
 *
 * @type {Readonly<{sectionClass: string, noteIdPattern: RegExp, refIdPattern: RegExp}>}
 */
export const FOOTNOTE_MARKUP = Object.freeze({
  sectionClass: 'g-footnotes',
  noteIdPattern: /^fn-[1-9][0-9]{0,3}$/,
  refIdPattern: /^fnref-[1-9][0-9]{0,3}(?:-[1-9][0-9]{0,3})?$/,
});

/**
 * The exact markdown-it construction options this renderer requires.
 *
 * @type {{html: false, linkify: false, typographer: false}}
 */
export const MARKDOWN_IT_OPTIONS = Object.freeze({
  html: false,
  linkify: false,
  typographer: false,
});

/** @type {string} */
export const SANITIZER_PACKAGE = 'sanitize-html';
/** @type {string} */
export const SANITIZER_VERSION = '2.18.1';

/**
 * URL schemes admitted for `a[href]`. Same-document fragments and
 * repository-relative paths carry no scheme and are handled separately.
 *
 * @type {readonly string[]}
 */
export const ALLOWED_URL_SCHEMES = Object.freeze(['https', 'http', 'mailto']);

/**
 * The closed allowlist of tags this renderer ever emits from author
 * markdown: semantic text and content tags only.
 * No form, frame, SVG, MathML, script, style, object or template element is
 * ever admitted.
 *
 * @type {readonly string[]}
 */
export const ALLOWED_TAGS = Object.freeze([
  'p',
  'br',
  'hr',
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
  'ul',
  'ol',
  'li',
  'blockquote',
  'pre',
  'code',
  'strong',
  'em',
  'b',
  'i',
  'u',
  's',
  'del',
  'ins',
  'sub',
  'sup',
  'mark',
  'small',
  'wbr',
  'a',
  'img',
  'table',
  'thead',
  'tbody',
  'tr',
  'th',
  'td',
  'dl',
  'dt',
  'dd',
  'figure',
  'figcaption',
  'span',
  'section',
]);

/**
 * The closed per-tag attribute allowlist. `id` is admitted only on headings
 * (this renderer's own generated heading IDs); `style`, every `on*` handler,
 * `srcdoc` and every other undeclared attribute is always stripped.
 *
 * @type {Readonly<Record<string, readonly string[]>>}
 */
export const ALLOWED_ATTRIBUTES_BY_TAG = Object.freeze({
  h1: Object.freeze(['id']),
  h2: Object.freeze(['id']),
  h3: Object.freeze(['id']),
  h4: Object.freeze(['id']),
  h5: Object.freeze(['id']),
  h6: Object.freeze(['id']),
  a: Object.freeze(['href', 'rel', 'id']),
  figure: Object.freeze([
    'class',
    'data-gala-block',
    'data-gala-video',
    'data-gala-poll',
    'data-gala-callout',
  ]),
  li: Object.freeze(['data-gala-option', 'id']),
  img: Object.freeze(['src', 'alt']),
  ol: Object.freeze(['start']),
  pre: Object.freeze(['class']),
  code: Object.freeze(['class']),
  span: Object.freeze(['class']),
  section: Object.freeze(['class']),
});

/**
 * The fenced-block catalog (render-policy 4.14.0): the fence info strings the
 * markdown pipeline turns into a `<figure>` card instead of a code block. The
 * body of each block is `key: value` lines; `required` and `optional` name the
 * keys that matter (any other key is ignored). The grammar and its output are
 * documented in the README ("Fenced blocks"); this catalog is part of the
 * published render policy, so a change to it changes the policy identity.
 * Each block's `figure` carries exactly `class`, `data-gala-block` and (video
 * only) `data-gala-video="<provider>:<id>"`; a poll's `figure` also carries
 * `data-gala-poll="<id>"` and each of its `li` a `data-gala-option="<0..5>"`.
 *
 * @type {Readonly<Record<string, {className: string, required: readonly string[], optional: readonly string[]}>>}
 */
export const FENCED_BLOCKS = Object.freeze({
  bookmark: Object.freeze({
    className: 'g-bookmark',
    required: Object.freeze(['url', 'title']),
    optional: Object.freeze(['description', 'site']),
  }),
  callout: Object.freeze({
    className: 'g-callout',
    required: Object.freeze([]),
    optional: Object.freeze([]),
  }),
  compare: Object.freeze({
    className: 'g-compare',
    required: Object.freeze(['left', 'right', 'left1', 'right1']),
    optional: Object.freeze(['title']),
  }),
  cta: Object.freeze({
    className: 'g-cta',
    required: Object.freeze(['label', 'url']),
    optional: Object.freeze(['title', 'text']),
  }),
  file: Object.freeze({
    className: 'g-file',
    required: Object.freeze(['path', 'title']),
    optional: Object.freeze(['description']),
  }),
  mermaid: Object.freeze({
    className: 'g-diagram',
    required: Object.freeze([]),
    optional: Object.freeze([]),
  }),
  pagebreak: Object.freeze({
    className: 'g-pagebreak',
    required: Object.freeze([]),
    optional: Object.freeze([]),
  }),
  poll: Object.freeze({
    className: 'g-poll',
    required: Object.freeze(['id', 'question', 'option1', 'option2']),
    optional: Object.freeze(['option3', 'option4', 'option5', 'option6']),
  }),
  quote: Object.freeze({
    className: 'g-quote',
    required: Object.freeze(['text', 'name']),
    optional: Object.freeze(['role', 'url', 'photo']),
  }),
  stats: Object.freeze({
    className: 'g-stats',
    required: Object.freeze(['value1', 'label1', 'value2', 'label2']),
    optional: Object.freeze(['title', 'value3', 'label3', 'value4', 'label4']),
  }),
  steps: Object.freeze({
    className: 'g-steps',
    required: Object.freeze(['step1', 'step2']),
    optional: Object.freeze(['title', 'detail1', 'detail2']),
  }),
  video: Object.freeze({
    className: 'g-video',
    required: Object.freeze(['provider', 'id', 'title']),
    optional: Object.freeze(['poster']),
  }),
});

/**
 * The poll block's limits: the id pattern, the question's and each option's
 * length in characters, and the option count (`option1` .. `option6`).
 */
export const POLL_LIMITS = Object.freeze({
  idPattern: /^[a-z0-9][a-z0-9-]{0,30}$/,
  questionMax: 200,
  optionMax: 80,
  optionsMin: 2,
  optionsMax: 6,
});

/**
 * The `mermaid` block's limit: its body is free Mermaid text (no `key: value`
 * lines), 1 to this many characters, with no control character other than a
 * line feed or a tab.
 */
export const DIAGRAM_LIMITS = Object.freeze({ sourceMax: 20000 });

/**
 * The quote block's limits, in characters: the quoted text, the person's name
 * and role, and the `https://` link's length.
 */
export const QUOTE_LIMITS = Object.freeze({
  textMax: 600,
  nameMax: 80,
  roleMax: 80,
  urlMax: 2048,
});

/**
 * The callout kinds: a block quote whose first line is `[!KIND]` (any case)
 * and that has content after it. The stored figure carries the lower-case
 * kind in `data-gala-callout`.
 */
export const CALLOUT_KINDS = Object.freeze([
  'note',
  'tip',
  'important',
  'warning',
  'caution',
]);

/**
 * The callout rule's marker: `[!NOTE]`, `[!TIP]`, `[!IMPORTANT]`, `[!WARNING]`
 * or `[!CAUTION]` (any case, nothing else on the line).
 *
 * @param {string} firstLine the first line of a block quote's first paragraph
 * @returns {string | undefined} the lower-case kind, or `undefined`
 */
export function calloutMarker(firstLine) {
  const match = /^\[!([A-Za-z]+)\]$/.exec(firstLine.trim());
  const kind = match?.[1].toLowerCase();
  return kind !== undefined && CALLOUT_KINDS.includes(kind) ? kind : undefined;
}

/** The `steps` block's limits, in characters (steps and details are numbered). */
export const STEPS_LIMITS = Object.freeze({
  stepsMin: 2,
  stepsMax: 12,
  stepMax: 120,
  detailMax: 400,
  titleMax: 120,
});

/** The `stats` block's limits, in characters (value and label pairs are numbered). */
export const STATS_LIMITS = Object.freeze({
  pairsMin: 2,
  pairsMax: 4,
  valueMax: 12,
  labelMax: 80,
  titleMax: 120,
});

/** The `compare` block's limits, in characters (left and right rows are numbered). */
export const COMPARE_LIMITS = Object.freeze({
  rowsMin: 1,
  rowsMax: 8,
  headingMax: 40,
  itemMax: 160,
  titleMax: 120,
});

/** The `cta` block's limits, in characters. */
export const CTA_LIMITS = Object.freeze({
  labelMax: 40,
  titleMax: 120,
  textMax: 240,
});

/**
 * The video providers a `video` block may name, with the watch URL the
 * no-JavaScript link points at and the embed URL the click-to-play script
 * frames (the two hosts the CSP's `frame-src` admits).
 *
 * @type {Readonly<Record<string, {name: string, idPattern: RegExp, watchUrl: (id: string) => string, embedUrl: (id: string) => string}>>}
 */
export const VIDEO_PROVIDERS = Object.freeze({
  youtube: Object.freeze({
    name: 'YouTube',
    idPattern: /^[A-Za-z0-9_-]{11}$/,
    watchUrl: (/** @type {string} */ id) =>
      `https://www.youtube.com/watch?v=${id}`,
    embedUrl: (/** @type {string} */ id) =>
      `https://www.youtube-nocookie.com/embed/${id}`,
  }),
  vimeo: Object.freeze({
    name: 'Vimeo',
    idPattern: /^[0-9]{1,12}$/,
    watchUrl: (/** @type {string} */ id) => `https://vimeo.com/${id}`,
    embedUrl: (/** @type {string} */ id) =>
      `https://player.vimeo.com/video/${id}`,
  }),
});

/**
 * The hosts a frame may load from: only after a reader taps a video card.
 *
 * @type {readonly string[]}
 */
export const FRAME_SOURCES = Object.freeze([
  'https://player.vimeo.com',
  'https://www.youtube-nocookie.com',
]);

/** @type {string} */
export const HIGHLIGHTER_PACKAGE = '@11ty/eleventy-plugin-syntaxhighlight';
/** @type {string} */
export const HIGHLIGHTER_VERSION = '5.0.2';

/**
 * The closed grammar-name catalog the owned highlighter accepts. A fence
 * language outside this list always falls back to escaped, unhighlighted
 * code.
 *
 * @type {readonly string[]}
 */
export const HIGHLIGHT_GRAMMARS = Object.freeze(
  [
    'bash',
    'css',
    'diff',
    'java',
    'javascript',
    'json',
    'jsx',
    'markdown',
    'markup',
    'python',
    'sql',
    'tsx',
    'typescript',
    'yaml',
  ].sort(),
);

/**
 * The closed `span.class` token-class catalog admitted on highlighted code,
 * grounded in the actual Prism.js token classes {@link HIGHLIGHT_GRAMMARS}
 * can produce (Prism's documented generic token set plus this
 * repository's own empirical sample across every admitted grammar). `token`
 * itself is always the base class; every other admitted value is a
 * secondary token-class: `span` elements carry `token` plus admitted
 * token-class values.
 *
 * @type {readonly string[]}
 */
export const ADMITTED_TOKEN_CLASSES = Object.freeze(
  [
    'token',
    'atrule',
    'attr-equals',
    'attr-name',
    'attr-value',
    'bold',
    'boolean',
    'builtin',
    'cdata',
    'char',
    'class-name',
    'comment',
    'constant',
    'content',
    'coord',
    'deleted',
    'deleted-sign',
    'doctype',
    'entity',
    'for-or-select',
    'function',
    'function-variable',
    'important',
    'inserted',
    'inserted-sign',
    'interpolation',
    'interpolation-punctuation',
    'italic',
    'key',
    'keyword',
    'namespace',
    'null',
    'number',
    'operator',
    'prefix',
    'prolog',
    'property',
    'punctuation',
    'regex',
    'rule',
    'selector',
    'shebang',
    'string',
    'symbol',
    'tag',
    'template-punctuation',
    'template-string',
    'title',
    'url',
    'variable',
  ].sort(),
);

/**
 * The closed `pre.class`/`code.class` catalog for highlighted fences: one
 * `language-<grammar>` value per {@link HIGHLIGHT_GRAMMARS} entry. An
 * unknown fence language's own `language-<arbitrary>` class (emitted by
 * markdown-it's own escaped fallback renderer) is not in this list and is
 * stripped by the sanitizer, matching the "escaped fallback" contract.
 *
 * @type {readonly string[]}
 */
export const ADMITTED_LANGUAGE_CLASSES = Object.freeze(
  HIGHLIGHT_GRAMMARS.map((grammar) => `language-${grammar}`),
);

/**
 * The production Galascribe API origin. The blog CSP always allows it in
 * `connect-src` (reader interactions design D8), interactions on or off.
 *
 * @type {string}
 */
export const PRODUCTION_API_ORIGIN = 'https://api.galascribe.com';

/**
 * The CSP specification explicitly ignores `frame-ancestors`
 * (and `report-uri`/`sandbox`, neither used here) when a policy is
 * delivered via `<meta http-equiv>` — browsers drop the directive and log a
 * console warning on every page load. `frame-ancestors` is therefore
 * split out as the one header-only directive: clickjacking protection for a
 * published artifact is a hosting-layer obligation (a response header, most
 * commonly `Content-Security-Policy` or `X-Frame-Options`), recorded here so
 * every consuming adapter/deployment knows to add it, rather than a directive
 * that silently does nothing inside the `<meta>` tag every page already
 * carries.
 *
 * @type {readonly string[]}
 */
export const CSP_HEADER_ONLY_DIRECTIVES = Object.freeze([
  "frame-ancestors 'none'",
]);

/**
 * The exact per-artifact CSP baseline actually deliverable inside a
 * `<meta http-equiv="Content-Security-Policy">` tag: {@link CSP_HEADER_ONLY_DIRECTIVES}
 * is excluded. Directive order is byte-exact, minus
 * the excluded directive; every directive's value list is already sorted
 * bytewise and duplicate-free. `connect-src` always admits the production
 * Galascribe API origin (reader interactions, whether or not the module is
 * on), so this string is byte-identical on every route of every production
 * build. Only the local stack's differing interactions `apiOrigin` is
 * appended per build ({@link contentSecurityPolicyMeta}).
 *
 * @type {string}
 */
export const CONTENT_SECURITY_POLICY_META_BASELINE =
  "default-src 'none'; base-uri 'none'; object-src 'none'; " +
  "form-action 'none'; script-src 'self'; " +
  "style-src 'self'; img-src 'self'; font-src 'self'; " +
  `frame-src ${FRAME_SOURCES.join(' ')}; ` +
  `connect-src 'self' ${PRODUCTION_API_ORIGIN}; ` +
  "media-src 'self'; manifest-src 'self'; worker-src 'none'";

/**
 * The complete CSP baseline this renderer originally specified as one
 * string — the meta-safe directives plus the header-only directive, in
 * this fixed byte-exact order — kept only as the render-policy identity's own
 * digest input (`renderPolicyDocument`'s `contentSecurityPolicy` field): a
 * hosting adapter that delivers this policy as a response header, rather
 * than a `<meta>` tag, may deliver this complete string unmodified.
 *
 * @type {string}
 */
export const CONTENT_SECURITY_POLICY_COMPLETE =
  "default-src 'none'; base-uri 'none'; object-src 'none'; " +
  "frame-ancestors 'none'; form-action 'none'; script-src 'self'; " +
  "style-src 'self'; img-src 'self'; font-src 'self'; " +
  `frame-src ${FRAME_SOURCES.join(' ')}; ` +
  `connect-src 'self' ${PRODUCTION_API_ORIGIN}; ` +
  "media-src 'self'; manifest-src 'self'; worker-src 'none'";

/**
 * The `script-src` of a site with ads: a hash-based strict CSP for a static
 * page (https://web.dev/articles/strict-csp, "Hash-based strict CSP"): the hash
 * of the one inline loader (`ads/script-loader.js`) and `'strict-dynamic'`,
 * which trusts the scripts that loader creates and the ones they create in
 * turn, the AdSense loader among them. Host lists and `'self'` would be ignored
 * under `'strict-dynamic'`, so none is written. `'unsafe-eval'` is in the form
 * Google documents for AdSense
 * (https://support.google.com/adsense/answer/16283098: `'unsafe-eval'
 * 'strict-dynamic'`); `https:` and `'unsafe-inline'` are the fallbacks the
 * web.dev page gives for browsers without `'strict-dynamic'` (those browsers
 * ignore `https:` and `'unsafe-inline'` when a hash is present and
 * `'strict-dynamic'` is understood).
 */
const ADS_SCRIPT_SOURCES = `${SCRIPT_LOADER_HASH_SOURCE} 'strict-dynamic' 'unsafe-eval' https: 'unsafe-inline'`;

/** Ad images and pixels come from changing Google hosts. */
const ADS_IMAGE_SOURCES = ['https:', 'data:'];

/**
 * Auto ads set `style` attributes on the elements they place. Only attributes
 * are opened, never `style-src` itself.
 */
const ADS_STYLE_ATTR_DIRECTIVE = "style-src-attr 'unsafe-inline'";

/**
 * @param {readonly string[]} sources source expressions
 * @returns {string[]} the de-duplicated sources, sorted bytewise
 */
function sortedSources(sources) {
  return [...new Set(sources)].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
}

/**
 * The meta-safe CSP for one build. Identical to
 * {@link CONTENT_SECURITY_POLICY_META_BASELINE} unless the interactions
 * module names a different API origin (local stack only), in which case that
 * origin is added to `connect-src`, or the analytics module names a provider
 * kind, in which case the provider's catalog sources are added to
 * `script-src`, `connect-src` and `img-src`. Each changed directive's value
 * list is sorted bytewise and de-duplicated.
 *
 * @param {string | undefined} [apiOrigin] the interactions module's
 *   `apiOrigin`, when the module is on
 * @param {string | undefined} [analyticsProviderKind] the analytics module's
 *   `provider.kind`, when the module is on
 * @param {boolean} [standalone] standalone mode: `connect-src` names no
 *   Galascribe origin
 * @param {readonly string[]} [frameOrigins] the publication's
 *   `embeds.allowedOrigins`, added to `frame-src` (none: the baseline's)
 * @param {string | undefined} [adsProviderKind] the ads module's `provider`
 *   when the module is on; its loader origin joins `script-src`
 * @returns {string} the CSP directive string for the `<meta>` tag
 */
export function contentSecurityPolicyMeta(
  apiOrigin,
  analyticsProviderKind,
  standalone = false,
  frameOrigins = [],
  adsProviderKind = undefined,
) {
  const ads =
    adsProviderKind === undefined ? undefined : adsProvider(adsProviderKind);
  if (adsProviderKind !== undefined && ads === undefined) {
    throw new RenderPolicyViolationError(
      `unknown ads provider ${JSON.stringify(adsProviderKind)}`,
    );
  }
  const provider =
    analyticsProviderKind === undefined
      ? undefined
      : analyticsProvider(analyticsProviderKind);
  if (analyticsProviderKind !== undefined && provider === undefined) {
    throw new RenderPolicyViolationError(
      `unknown analytics provider kind ${JSON.stringify(analyticsProviderKind)}`,
    );
  }
  const extraApi =
    apiOrigin === undefined || apiOrigin === PRODUCTION_API_ORIGIN
      ? []
      : [apiOrigin];
  /** @type {[string, string[], readonly string[]][]} */
  const directives = [
    [
      'frame-src',
      [...FRAME_SOURCES],
      ads ? [...frameOrigins, 'https:'] : frameOrigins,
    ],
    [
      'script-src',
      ["'self'"],
      // A site with ads gets the strict policy below instead.
      ads ? [] : (provider?.scriptSources ?? []),
    ],
    [
      'img-src',
      ["'self'"],
      [...(provider?.imageSources ?? []), ...(ads ? ADS_IMAGE_SOURCES : [])],
    ],
    [
      'connect-src',
      standalone ? ["'self'"] : ["'self'", PRODUCTION_API_ORIGIN],
      [
        ...extraApi,
        ...(provider?.connectSources ?? []),
        ...(ads ? ['https:'] : []),
      ],
    ],
  ];
  let policy = standalone
    ? CONTENT_SECURITY_POLICY_META_BASELINE.replace(
        `connect-src 'self' ${PRODUCTION_API_ORIGIN};`,
        "connect-src 'self';",
      )
    : CONTENT_SECURITY_POLICY_META_BASELINE;
  for (const [name, base, extra] of directives) {
    if (extra.length === 0) continue;
    policy = policy.replace(
      `${name} ${base.join(' ')};`,
      `${name} ${sortedSources([...base, ...extra]).join(' ')};`,
    );
  }
  if (ads) {
    policy = policy.replace(
      "script-src 'self';",
      `script-src ${ADS_SCRIPT_SOURCES};`,
    );
    policy += `; ${ADS_STYLE_ATTR_DIRECTIVE}`;
  }
  return policy;
}

/**
 * Build the exact plain-object document `contracts/render-policy.jcs`
 * publishes: `name`, `version` byte-equal to the template lock's
 * `contractVersion`, a closed sanitizer/parser catalog, and no self-digest.
 *
 * @returns {Record<string, unknown>} the render-policy document
 */
export function renderPolicyDocument() {
  return {
    name: RENDER_POLICY_NAME,
    version: RENDER_POLICY_VERSION,
    contentSecurityPolicy: CONTENT_SECURITY_POLICY_COMPLETE,
    contentSecurityPolicyMeta: CONTENT_SECURITY_POLICY_META_BASELINE,
    contentSecurityPolicyHeaderOnlyDirectives: [...CSP_HEADER_ONLY_DIRECTIVES],
    markdownIt: {
      package: MARKDOWN_IT_PACKAGE,
      version: MARKDOWN_IT_VERSION,
      options: { ...MARKDOWN_IT_OPTIONS },
      plugins: [{ ...MARKDOWN_IT_FOOTNOTE_PLUGIN }],
    },
    sanitizer: {
      package: SANITIZER_PACKAGE,
      version: SANITIZER_VERSION,
      allowedTags: [...ALLOWED_TAGS],
      allowedAttributes: Object.fromEntries(
        Object.entries(ALLOWED_ATTRIBUTES_BY_TAG).map(([tag, attrs]) => [
          tag,
          [...attrs],
        ]),
      ),
      allowedUrlSchemes: [...ALLOWED_URL_SCHEMES],
    },
    fencedBlocks: {
      figureClasses: Object.values(FENCED_BLOCKS)
        .map((block) => block.className)
        .sort(),
      blocks: Object.fromEntries(
        Object.entries(FENCED_BLOCKS).map(([name, block]) => [
          name,
          {
            class: block.className,
            required: [...block.required],
            optional: [...block.optional],
          },
        ]),
      ),
      calloutKinds: [...CALLOUT_KINDS],
      videoProviders: Object.keys(VIDEO_PROVIDERS).sort(),
      frameSources: [...FRAME_SOURCES],
    },
    highlighter: {
      package: HIGHLIGHTER_PACKAGE,
      version: HIGHLIGHTER_VERSION,
      grammars: [...HIGHLIGHT_GRAMMARS],
      tokenClasses: [...ADMITTED_TOKEN_CLASSES],
    },
  };
}
