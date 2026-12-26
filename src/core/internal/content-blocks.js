/**
 * Render-time forms of a body's blocks and galleries.
 *
 * A stored body is language-neutral policy output. The fenced blocks it holds
 * (`fenced-blocks.js`: `video`, `bookmark`, `file` cards) are therefore plain
 * `<figure>` markup with the author's own text; this module gives each its
 * page form (icons, the sentences of the page's language, a file's size and
 * emitted address) and its lean feed/email form, and wraps runs of image-only
 * paragraphs in a gallery. It works on exactly the markup the sanitizer
 * produces and leaves anything that does not match untouched, so a body it
 * does not recognise renders as stored. Pure string functions; no Node API.
 *
 * Images (a video's poster, a gallery's pictures) stay `<img src alt>` here;
 * `rewriteBodyImages` replaces them afterwards, so the media pipeline still
 * decides every image file.
 */

import { DIAGRAM_FIGURE } from './diagrams.js';
import { icon } from './icons.js';
import { VIDEO_PROVIDERS } from './render-policy-content.js';
import { isPostActionUrl } from './post-action.js';
import { escapeHtml, unescapeHtml } from './skeleton.js';

/** @typedef {Readonly<Record<string, string | ((...args: string[]) => string)>>} Messages */
/** @typedef {(source: string) => {lightUrl: string, darkUrl: string, width: number, height: number, alt?: string} | undefined} DiagramResolver */
/** @typedef {(path: string) => string} SitePathResolver */
/** @typedef {(rawHref: string) => {url: string, bytes?: number} | undefined} FileResolver */

/** The exact opening of the attribute a video card carries: its page marker. */
export const VIDEO_MARKER = ' data-gala-video="';

/** @type {string} the click-to-play script's output-relative path */
export const VIDEO_SCRIPT_PATH = 'assets/gala-video-v1.js';

/** @type {string} */
export const VIDEO_SCRIPT_MEDIA_TYPE = 'application/javascript; charset=utf-8';

/** The exact opening of a drawn diagram's figure: its page marker. */
export const DIAGRAM_MARKER =
  '<figure class="g-diagram" data-gala-block="mermaid"><a ';

/** The diagram viewer script's output-relative path. */
export const DIAGRAM_SCRIPT_PATH = 'assets/gala-diagram-v1.js';

/** The exact page-break marker: its page marker for the pages script. */
export const PAGES_MARKER =
  '<figure class="g-pagebreak" data-gala-block="pagebreak">';

/** The pages script's output-relative path. */
export const PAGES_SCRIPT_PATH = 'assets/gala-pages-v1.js';

const PAGEBREAK =
  /<figure class="g-pagebreak" data-gala-block="pagebreak"><\/figure>/g;

const VIDEO =
  /<figure class="g-video" data-gala-block="video" data-gala-video="(youtube|vimeo):([^"]+)"><a href="([^"]*)" rel="noopener noreferrer">(<img [^>]*>)?<strong>(.*?)<\/strong><\/a><\/figure>/g;
const BOOKMARK =
  /<figure class="g-bookmark" data-gala-block="bookmark"><a href="([^"]*)" rel="noopener noreferrer"><strong>(.*?)<\/strong>(?:<small>(.*?)<\/small>)?<em>(.*?)<\/em><\/a><\/figure>/g;
const FILE =
  /<figure class="g-file" data-gala-block="file"><a href="([^"]*)"><strong>(.*?)<\/strong>(?:<small>(.*?)<\/small>)?<\/a><\/figure>/g;

const CALLOUT_OPEN =
  /<figure class="g-callout" data-gala-block="callout" data-gala-callout="(note|tip|important|warning|caution)">\s*<blockquote>/g;
const CTA =
  /<figure class="g-cta" data-gala-block="cta">(<strong>[\s\S]*?<\/strong>)?(<small>[\s\S]*?<\/small>)?<a href="([^"]*)"(?: rel="[^"]*")?>([\s\S]*?)<\/a><\/figure>/g;

/** The inline style of a `cta` link in a feed or an email (as the end-of-post action's button). */
const CTA_EMAIL_STYLE =
  'display:inline-block;padding:10px 20px;border-radius:6px;background:#1f2328;color:#ffffff;text-decoration:none;font-weight:600';

const GALLERY_PARAGRAPH = '<p>(?:\\s*<img\\b[^>]*>)+\\s*</p>';
const GALLERY_RUN = new RegExp(
  `${GALLERY_PARAGRAPH}(?:\\s*${GALLERY_PARAGRAPH})+`,
  'g',
);

/**
 * @param {Messages} messages a chrome catalog
 * @param {string} key the message key
 * @param {...string} args the message's arguments
 * @returns {string} the sentence, HTML-escaped
 */
function say(messages, key, ...args) {
  const value = messages[key];
  return escapeHtml(
    typeof value === 'function' ? value(...args) : String(value),
  );
}

/**
 * @param {number} bytes a file's length
 * @returns {string} `812 B`, `340 KB` or `1.2 MB` (units are not translated)
 */
export function formatFileSize(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1).replace(/\.0$/, '')} MB`;
}

/**
 * Wrap every run of two or more adjacent image-only paragraphs in a
 * `<div class="g-gallery" data-count="N">` (N is the number of images). The
 * paragraphs stay as they are inside it.
 *
 * @param {string} body a policy-conformant body
 * @returns {string} the body with its galleries wrapped
 */
export function wrapGalleries(body) {
  return body.replace(GALLERY_RUN, (run) => {
    const count = run.match(/<img\b/g)?.length ?? 0;
    return `<div class="g-gallery" data-count="${count}">${run}</div>`;
  });
}

/**
 * Replace every stored callout figure in a body. Callouts never nest (the
 * markdown rule makes only an outermost quote one), but a figure of another
 * block can sit inside one, so the end is found by counting figures.
 *
 * @param {string} body a policy-conformant body
 * @param {(kind: string, inner: string) => string} render the replacement for
 *   one callout: its kind and the HTML between the `<blockquote>` tags
 * @returns {string} the body with its callouts replaced
 */
export function replaceCallouts(body, render) {
  let out = '';
  let from = 0;
  CALLOUT_OPEN.lastIndex = 0;
  for (let m = CALLOUT_OPEN.exec(body); m !== null;) {
    let depth = 1;
    let at = CALLOUT_OPEN.lastIndex;
    const tag = /<(\/?)figure\b[^>]*>/g;
    tag.lastIndex = at;
    let end = -1;
    for (let t = tag.exec(body); t !== null; t = tag.exec(body)) {
      depth += t[1] === '/' ? -1 : 1;
      if (depth === 0) {
        end = t.index;
        at = tag.lastIndex;
        break;
      }
    }
    const closeQuote = end < 0 ? -1 : body.lastIndexOf('</blockquote>', end);
    if (closeQuote < 0) break;
    out += body.slice(from, m.index);
    out += render(m[1], body.slice(CALLOUT_OPEN.lastIndex, closeQuote));
    from = at;
    CALLOUT_OPEN.lastIndex = at;
    m = CALLOUT_OPEN.exec(body);
  }
  return out + body.slice(from);
}

/**
 * @param {string} kind a callout kind
 * @returns {string} the message key of its label
 */
const calloutLabelKey = (kind) =>
  `callout${kind[0].toUpperCase()}${kind.slice(1)}Label`;

/**
 * The post's first picture, for a video card that names no poster: the first
 * `<img>` outside a video card whose source is a repository image (the stored
 * body holds only those, and the media pipeline resolves each one, so it is
 * the same file an explicit poster would be). The site's policy admits only its
 * own images, so a provider's thumbnail is never used.
 *
 * @param {string} body a policy-conformant body
 * @returns {string | undefined} the picture's markup, or undefined when the
 *   post has none
 */
function firstPicture(body) {
  const found = body
    .replace(VIDEO, '')
    .match(/<img\b[^>]*\bsrc="(?!(?:[a-z][a-z0-9+.-]*:|\/\/))[^"]*"[^>]*>/i);
  if (!found) return undefined;
  const src = /\bsrc="([^"]*)"/i.exec(found[0])?.[1];
  return src === undefined ? undefined : `<img src="${src}" alt="">`;
}

/**
 * @param {string} title the card's escaped title
 * @param {string | undefined} description the escaped description
 * @param {string} meta the card's last line (markup)
 * @returns {string} the text column of a card
 */
function cardText(title, description, meta) {
  return (
    `<span class="g-block__text"><strong class="g-block__title">${title}</strong>` +
    (description === undefined
      ? ''
      : `<span class="g-block__desc">${description}</span>`) +
    `<span class="g-block__meta">${meta}</span></span>`
  );
}

/**
 * The page form of a body's blocks: link cards with icons and the page
 * language's sentences.
 *
 * @param {string} body a policy-conformant body
 * @param {object} options
 * @param {Messages} options.messages the page's chrome catalog
 * @param {FileResolver} options.resolveFile a file block's emitted address
 * @param {SitePathResolver} [options.resolveSitePath] a site path as the page
 *   links it (base path included), for a `cta` block's internal link
 * @returns {string} the body with its blocks drawn
 */
export function decorateBlocks(
  body,
  { messages, resolveFile, resolveSitePath = (path) => path },
) {
  return replaceCallouts(body, (kind, inner) => {
    const label = say(messages, calloutLabelKey(kind));
    return (
      `<figure class="g-callout" data-gala-block="callout" data-gala-callout="${kind}" role="note" aria-label="${label}">` +
      `<figcaption>${icon(kind)}${label}</figcaption><blockquote>${inner}</blockquote></figure>`
    );
  })
    .replace(CTA, (all, title, text, href, label) => {
      const raw = unescapeHtml(href);
      if (!isPostActionUrl(raw)) return all;
      const external = raw.startsWith('https://');
      const target = external ? raw : resolveSitePath(raw);
      return (
        `<figure class="g-cta" data-gala-block="cta">${title ?? ''}${text ?? ''}` +
        `<a class="g-btn" href="${escapeHtml(target)}"${external ? ' rel="noopener"' : ''}>${label}${icon('arrow')}</a></figure>`
      );
    })
    .replace(VIDEO, (_all, provider, id, href, image, title) => {
      const poster = image ?? firstPicture(body);
      const watch = say(
        messages,
        'videoOpenOnLabel',
        VIDEO_PROVIDERS[provider].name,
      );
      return (
        `<figure class="g-video" data-gala-block="video" data-gala-video="${provider}:${id}">` +
        `<a class="g-block g-block--video${poster ? '' : ' g-block--noposter'}" href="${href}" rel="noopener noreferrer">` +
        `<span class="g-block__media">${poster ?? ''}<span class="g-block__play" aria-hidden="true">${icon('play')}</span></span>` +
        cardText(
          `<span class="g-sr">${say(messages, 'videoPlayLabel')} </span>${title}`,
          undefined,
          watch,
        ) +
        `</a></figure>`
      );
    })
    .replace(BOOKMARK, (_all, href, title, description, site) => {
      const read = say(messages, 'bookmarkReadOnLabel', unescapeHtml(site));
      return (
        `<figure class="g-bookmark" data-gala-block="bookmark">` +
        `<a class="g-block g-block--bookmark" href="${href}" rel="noopener noreferrer">` +
        cardText(title, description, `${icon('upright')}${read}`) +
        `</a></figure>`
      );
    })
    .replace(FILE, (_all, href, title, description) => {
      const file = resolveFile(href);
      const label =
        file?.bytes === undefined
          ? 'PDF'
          : say(messages, 'fileDownloadLabel', formatFileSize(file.bytes));
      return (
        `<figure class="g-file" data-gala-block="file">` +
        `<a class="g-block g-block--file" href="${escapeHtml(file?.url ?? unescapeHtml(href))}" download>` +
        `<span class="g-block__media g-block__media--icon" aria-hidden="true">${icon('file')}</span>` +
        cardText(title, description, `${icon('download')}${label}`) +
        `</a></figure>`
      );
    });
}

/**
 * The page form of a body's `mermaid` blocks: a drawn diagram is a pair of
 * images (the first shown in the light colour mode, the second in the dark
 * one); a source with no drawing becomes a plain code block. Run after
 * `rewriteBodyImages`, which rejects an `<img>` the media pipeline does not
 * know.
 *
 * @param {string} body a policy-conformant body
 * @param {object} options
 * @param {Messages} options.messages the page's chrome catalog
 * @param {DiagramResolver} options.resolveDiagram a diagram's emitted images
 * @returns {string} the body with its diagrams drawn
 */
export function decorateDiagrams(body, { messages, resolveDiagram }) {
  return body.replace(DIAGRAM_FIGURE, (_all, escaped) => {
    const diagram = resolveDiagram(unescapeHtml(escaped));
    if (diagram === undefined) return `<pre><code>${escaped}</code></pre>`;
    const size = `width="${diagram.width}" height="${diagram.height}" loading="lazy" decoding="async"`;
    const alt =
      diagram.alt === undefined
        ? say(messages, 'diagramAlt')
        : escapeHtml(diagram.alt);
    return (
      `<figure class="g-diagram" data-gala-block="mermaid">` +
      `<a href="${escapeHtml(diagram.lightUrl)}"><img src="${escapeHtml(diagram.lightUrl)}" alt="${alt}" ${size}></a>` +
      `<a href="${escapeHtml(diagram.darkUrl)}"><img src="${escapeHtml(diagram.darkUrl)}" alt="${alt}" ${size}></a>` +
      `</figure>`
    );
  });
}

/**
 * The feed and email form of a body's blocks: the stored cards, with a file's
 * link pointed at the emitted file (the feed or email then makes it absolute
 * like every other link).
 *
 * @param {string} body a policy-conformant body
 * @param {FileResolver} resolveFile a file block's emitted address
 * @param {Messages} [messages] the chrome catalog that names a callout's kind
 *   (its label becomes the quote's bold first line)
 * @returns {string} the body with its file links resolved
 */
export function leanBlocks(body, resolveFile, messages) {
  return replaceCallouts(body, (kind, inner) =>
    messages === undefined
      ? `<figure class="g-callout" data-gala-block="callout" data-gala-callout="${kind}"><blockquote>${inner}</blockquote></figure>`
      : `<figure class="g-callout" data-gala-block="callout" data-gala-callout="${kind}"><blockquote><p><strong>${say(messages, calloutLabelKey(kind))}</strong></p>${inner}</blockquote></figure>`,
  )
    .replace(CTA, (all) =>
      all.replace(/<a href=/, `<a style="${CTA_EMAIL_STYLE}" href=`),
    )
    .replace(
      DIAGRAM_FIGURE,
      (_all, escaped) => `<pre><code>${escaped}</code></pre>`,
    )
    .replace(PAGEBREAK, '<hr>')
    .replace(FILE, (all, href) => {
      const file = resolveFile(href);
      return file === undefined
        ? all
        : all.replace(
            `<a href="${href}">`,
            `<a href="${escapeHtml(file.url)}">`,
          );
    });
}

/** The blocks whose inline parts need a line break without a stylesheet. */
const INLINE_PARTS_FIGURE =
  /<figure class="g-(?:video|bookmark|file|cta|steps|stats|quote)"[^>]*>[\s\S]*?<\/figure>/g;

/**
 * A body's blocks for another website (the JSON content API): the markup and
 * class names of the page, but nothing that needs this site's stylesheet or
 * scripts to be read. Callouts carry their label as text; a `cta` site path is
 * the page's; a PDF links its emitted file; a page break is a rule; and the
 * inline parts of a card are put on separate lines. Diagrams are left for
 * {@link portableDiagrams}, which runs after the body's own images are
 * resolved.
 *
 * @param {string} body a content record's policy-conformant body
 * @param {object} options
 * @param {Messages} options.messages the post's chrome catalog
 * @param {FileResolver} options.resolveFile
 * @param {SitePathResolver} options.resolveSitePath
 * @returns {string} the body with its blocks in their portable form
 */
export function portableBlocks(
  body,
  { messages, resolveFile, resolveSitePath },
) {
  return replaceCallouts(
    body,
    (kind, inner) =>
      `<figure class="g-callout" data-gala-block="callout" data-gala-callout="${kind}"><blockquote><p><strong>${say(messages, calloutLabelKey(kind))}</strong></p>${inner}</blockquote></figure>`,
  )
    .replace(CTA, (all, title, text, href, label) => {
      const raw = unescapeHtml(href);
      if (!isPostActionUrl(raw)) return all;
      const target = raw.startsWith('https://') ? raw : resolveSitePath(raw);
      return `<figure class="g-cta" data-gala-block="cta">${title ?? ''}${text ?? ''}<a href="${escapeHtml(target)}">${label}</a></figure>`;
    })
    .replace(FILE, (all, href) => {
      const file = resolveFile(href);
      return file === undefined
        ? all
        : all.replace(
            `<a href="${href}">`,
            `<a href="${escapeHtml(file.url)}">`,
          );
    })
    .replace(INLINE_PARTS_FIGURE, (figure) =>
      figure
        .replace(/<\/(strong|small)>(?=<(?:small|em|a)[\s>])/g, '</$1><br>')
        .replace(/(<img [^>]*>)(?!<\/)/g, '$1<br>'),
    )
    .replace(PAGEBREAK, '<hr class="g-pagebreak" data-gala-block="pagebreak">');
}

/**
 * Every drawn diagram as its light-mode picture, the dark one named in
 * `data-gala-dark-src`; one that was not drawn stays a code block.
 *
 * @param {string} body
 * @param {object} options
 * @param {Messages} options.messages
 * @param {DiagramResolver} options.resolveDiagram
 * @returns {string}
 */
export function portableDiagrams(body, { messages, resolveDiagram }) {
  return body.replace(DIAGRAM_FIGURE, (_all, escaped) => {
    const diagram = resolveDiagram(unescapeHtml(escaped));
    if (diagram === undefined) return `<pre><code>${escaped}</code></pre>`;
    const alt =
      diagram.alt === undefined
        ? say(messages, 'diagramAlt')
        : escapeHtml(diagram.alt);
    return (
      `<figure class="g-diagram" data-gala-block="mermaid" data-gala-dark-src="${escapeHtml(diagram.darkUrl)}">` +
      `<a href="${escapeHtml(diagram.lightUrl)}"><img src="${escapeHtml(diagram.lightUrl)}" alt="${alt}" width="${diagram.width}" height="${diagram.height}"></a>` +
      `</figure>`
    );
  });
}
