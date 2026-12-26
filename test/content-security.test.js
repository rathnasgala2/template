import { strict as assert } from 'node:assert';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { test } from 'node:test';

import {
  RenderPolicyViolationError,
  computeBodyDigest,
  normalizeAuthoredMarkdown,
  renderPublication,
} from '../src/core/index.js';
import {
  assertRenderPolicyIdentity,
  contentSecurityPolicyBaseline,
  contentSecurityPolicyHeaderOnlyDirectives,
  contentSecurityPolicyMetaTag,
} from '../src/core/internal/content-security.js';
import { computeRenderPolicyIdentity } from '../src/core/internal/render-policy-identity-node.js';
import {
  HIGHLIGHT_GRAMMARS,
  contentSecurityPolicyMeta,
} from '../src/core/internal/render-policy-content.js';
import {
  createRenderDirectories,
  testProvenance,
} from './helpers/render-fixtures.js';
import { loadCanonicalBuildInput } from './helpers/schema-fixtures.js';

// TPL-H4 fix: frame-ancestors is excluded here (CSP ignores it inside
// <meta http-equiv>) and covered separately below as a header-only
// directive.
const CSP_BASELINE_STRING =
  "default-src 'none'; base-uri 'none'; object-src 'none'; " +
  "form-action 'none'; script-src 'self'; " +
  "style-src 'self'; img-src 'self'; font-src 'self'; " +
  'frame-src https://player.vimeo.com https://www.youtube-nocookie.com; ' +
  "connect-src 'self' https://api.galascribe.com; " +
  "media-src 'self'; manifest-src 'self'; worker-src 'none'";

/**
 * Convenience wrapper for the tests below: run the upstream normalization
 * step and return only the HTML half of its `{html, bodyDigest}` result.
 *
 * @param {string} markdownSource author-authored Markdown
 * @returns {string} the normalized, policy-conformant HTML
 */
function normalize(markdownSource) {
  return normalizeAuthoredMarkdown(markdownSource).html;
}

// --- normalizeAuthoredMarkdown: the public, upstream normalization step ---
// (markdown-it -> sanitize-html -> highlighter). These cases exercise what a
// `build-input:2.0.0` producer (publish-kernel/publish-action) is expected
// to run once per authored Markdown source before it ever reaches this
// renderer.

test('normalizeAuthoredMarkdown options are exactly {html:false, linkify:false, typographer:false}', () => {
  // html:false: literal `<...>` is never parsed as an element.
  assert.equal(normalize('<b>x</b>'), '<p>&lt;b&gt;x&lt;/b&gt;</p>\n');
  // linkify:false: a bare URL is never auto-linked.
  const bareUrl = normalize('see https://example.com/x');
  assert.ok(!bareUrl.includes('<a '));
  assert.match(bareUrl, /see https:\/\/example\.com\/x/);
  // typographer:false: straight quotes/dashes are left untouched (no smart
  // quotes, no em-dash substitution).
  const typography = normalize('say "hi" -- now');
  assert.match(typography, /say "hi" -- now/);
});

test('normalizeAuthoredMarkdown returns a {html, bodyDigest} pair, and bodyDigest is a plain digest of the html bytes', () => {
  const result = normalizeAuthoredMarkdown('Hello *world*');
  assert.equal(result.html, '<p>Hello <em>world</em></p>\n');
  assert.equal(result.bodyDigest, computeBodyDigest(result.html));
  assert.match(result.bodyDigest, /^sha256:[0-9a-f]{64}$/);
});

test('adversarial corpus: script tags and event handlers become inert escaped text, never live markup', () => {
  const scriptOutput = normalize('<script>alert(1)</script>');
  assert.ok(!scriptOutput.includes('<script'));
  assert.match(scriptOutput, /&lt;script&gt;alert\(1\)&lt;\/script&gt;/);

  const eventHandlerOutput = normalize('Hello <b onclick="alert(1)">world</b>');
  // `html:false` means this never parses as an element at all; it is
  // escaped text (`&lt;b onclick="alert(1)"&gt;...`), so no live `<b>` tag
  // — carrying a real, sanitizer-bypassing `onclick` attribute — exists.
  assert.ok(!/<b[\s>]/i.test(eventHandlerOutput));
  assert.match(eventHandlerOutput, /&lt;b onclick="alert\(1\)"&gt;/);
});

test('adversarial corpus: javascript:, vbscript:, data: and protocol-relative URLs never become a live href/src', () => {
  const cases = [
    '[x](javascript:alert(1))',
    '[x](vbscript:alert(1))',
    '[x](JavaScript:alert(1))',
    '[x](java\tscript:alert(1))',
    '[x](//evil.example.com/a)',
    '![img](data:image/png;base64,AAAA)',
  ];
  for (const markdown of cases) {
    const output = normalize(markdown);
    assert.ok(
      !/<a\s|<img\s/.test(output),
      `${markdown}: must never produce a live link or image (got ${output})`,
    );
  }
});

test('adversarial corpus: SVG-in-markdown is neutralized to inert escaped text', () => {
  const output = normalize(
    '<svg onload=alert(1)><script>alert(2)</script></svg>',
  );
  assert.ok(!output.includes('<svg'));
  assert.ok(!output.includes('<script'));
  assert.match(output, /&lt;svg onload=alert\(1\)&gt;/);
});

test('adversarial corpus: nested and unbalanced raw markup never crashes and is always escaped', () => {
  const cases = [
    '<div><span>unclosed',
    '<b><i>unbalanced</b></i>',
    '</closing-only>',
    '<<<nested<<<',
  ];
  for (const markdown of cases) {
    const output = normalize(markdown);
    assert.ok(!/<(div|span|i)[\s>]/.test(output));
  }
});

test('adversarial corpus: a Unicode homoglyph URL is never rendered as its visually deceptive source bytes', () => {
  // U+0430 CYRILLIC SMALL LETTER A, visually identical to ASCII "a".
  const homoglyphHost = 'http://аpple.com/x';
  const output = normalize(`[link](${homoglyphHost})`);
  assert.ok(
    !output.includes(homoglyphHost),
    'the deceptive homoglyph host bytes must never reach rendered output',
  );
  assert.match(output, /href="http:\/\/xn--/);
});

test('the owned highlighter accepts only the closed grammar catalog and falls back to escaped code otherwise', () => {
  assert.ok(HIGHLIGHT_GRAMMARS.includes('javascript'));
  const known = normalize('```javascript\nconst a = 1 < 2;\n```');
  assert.match(known, /<pre class="language-javascript">/);
  assert.match(known, /<span class="token keyword">const<\/span>/);
  assert.match(known, /&lt;/); // the `<` in `1 < 2` is still escaped

  for (const unknown of ['unknownlang', 'text', '', 'javascript"><script>x']) {
    const output = normalize(`\`\`\`${unknown}\n<script>x</script>\n\`\`\``);
    assert.ok(
      !output.includes('<script'),
      `grammar ${JSON.stringify(unknown)}`,
    );
    assert.match(output, /&lt;script&gt;x&lt;\/script&gt;/);
  }
});

test('headings get deterministic, collision-free ids and no other id survives', () => {
  const source =
    '# Heading One\n\n## Heading One\n\n### Héading Öne!\n\n<p id="author-supplied">text</p>';
  const output = normalize(source);
  assert.match(output, /<h1 id="heading-one">Heading One<\/h1>/);
  assert.match(output, /<h2 id="heading-one-2">Heading One<\/h2>/);
  assert.match(output, /<h3 id="h.ading-.ne">Héading Öne!<\/h3>/);
  // The author-authored `<p id="...">` above never parses as an element at
  // all (`html:false`), so it is escaped text (`&lt;p id="author-supplied"
  // ...`), never a live element carrying that `id`.
  assert.ok(!/<p\s+id="author-supplied"/.test(output));
  assert.match(output, /&lt;p id="author-supplied"&gt;/);

  // Rendering the same source twice produces byte-identical heading ids.
  assert.equal(output, normalize(source));
});

test('cross-origin links get rel="noopener noreferrer" and no link ever carries target', () => {
  const external = normalize('[x](https://example.com/a)');
  assert.match(external, /rel="noopener noreferrer"/);
  assert.ok(!external.includes('target='));

  const internal = normalize('[x](/relative/path)');
  assert.ok(!internal.includes('rel='));
  assert.ok(!internal.includes('target='));

  const mail = normalize('[x](mailto:a@example.com)');
  assert.ok(!mail.includes('rel='));
});

test('img[src] admits only repository-relative paths, never an absolute or data: URL', () => {
  const relative = normalize('![alt](assets/pic.png)');
  assert.match(relative, /<img src="assets\/pic\.png" alt="alt"/);

  const absolute = normalize('![alt](https://evil.example.com/x.png)');
  assert.ok(
    !absolute.includes('src='),
    'an absolute image URL must never survive as src',
  );

  const dataUri = normalize('![alt](data:image/png;base64,AAAA)');
  assert.ok(!dataUri.includes('src='));
});

test('the per-artifact CSP baseline is byte-exact', () => {
  assert.equal(contentSecurityPolicyBaseline(), CSP_BASELINE_STRING);
  assert.equal(
    contentSecurityPolicyMetaTag(),
    `<meta http-equiv="Content-Security-Policy" content="${CSP_BASELINE_STRING}">`,
  );
});

test('TPL-H4 fix: frame-ancestors is a header-only directive, excluded from the <meta> baseline', () => {
  assert.ok(
    !contentSecurityPolicyBaseline().includes('frame-ancestors'),
    'frame-ancestors must not appear in the meta-safe baseline (CSP ignores it there)',
  );
  assert.deepEqual(contentSecurityPolicyHeaderOnlyDirectives(), [
    "frame-ancestors 'none'",
  ]);
});

test('computeRenderPolicyIdentity is exported from the public entry point, and is the same function internal/content-security.js exports', async () => {
  const publicEntry = await import('../src/core/index.js');
  assert.equal(typeof publicEntry.computeRenderPolicyIdentity, 'function');
  assert.equal(
    publicEntry.computeRenderPolicyIdentity,
    computeRenderPolicyIdentity,
  );
  const identity = await publicEntry.computeRenderPolicyIdentity();
  assert.equal(identity.name, 'gala-render-policy');
  assert.match(identity.digest, /^sha256:[0-9a-f]{64}$/);
});

test('computeRenderPolicyIdentity byte-equals a fresh domain-separated digest of the published contract file', async () => {
  const { createHash } = await import('node:crypto');
  const filePath = path.resolve('contracts/render-policy.jcs');
  const fileBytes = await readFile(filePath);
  const hash = createHash('sha256');
  hash.update('GALA-RENDER-POLICY-V2 ', 'utf8');
  hash.update(fileBytes);
  const expectedDigest = `sha256:${hash.digest('hex')}`;

  const identity = await computeRenderPolicyIdentity();
  assert.equal(identity.name, 'gala-render-policy');
  assert.equal(identity.version, '2.0.0');
  assert.equal(identity.digest, expectedDigest);
});

test('assertRenderPolicyIdentity rejects a name, version or digest mismatch, and accepts an exact match', async () => {
  const identity = await computeRenderPolicyIdentity();
  assert.doesNotThrow(() =>
    assertRenderPolicyIdentity({ ...identity }, identity, 'test'),
  );
  for (const mutation of [
    { ...identity, name: 'not-gala-render-policy' },
    { ...identity, version: '9.9.9' },
    { ...identity, digest: 'sha256:' + '0'.repeat(64) },
    undefined,
    {},
  ]) {
    assert.throws(
      () => assertRenderPolicyIdentity(mutation, identity, 'test'),
      RenderPolicyViolationError,
    );
  }
});

// --- renderPublication: the renderer's own verify-then-insert path ---
// `renderableBody.body` arrives already as policy-conformant HTML (produced
// upstream by normalizeAuthoredMarkdown); the renderer verifies it and
// inserts it as-is, never re-running markdown-it on it.

/**
 * Assert that rendering `buildInput` rejects with
 * {@link RenderPolicyViolationError} before any output directory entry is
 * written, shared by every "fails closed on a tampered renderableBody" case
 * below.
 *
 * @param {Record<string, unknown>} buildInput a build input, already mutated
 *   by the caller into a rejection-worthy shape
 * @returns {Promise<void>} resolves once the assertion completes
 */
async function assertRejectsClosedWithRenderPolicyViolation(buildInput) {
  const { outputDirectory, workDirectory, cleanup } =
    await createRenderDirectories();
  try {
    await assert.rejects(
      () =>
        renderPublication(buildInput, {
          outputDirectory,
          workDirectory,
          provenance: testProvenance(),
        }),
      RenderPolicyViolationError,
    );
    const { readdir } = await import('node:fs/promises');
    await assert.rejects(() => readdir(outputDirectory), { code: 'ENOENT' });
  } finally {
    await cleanup();
  }
}

test('renderPublication fails closed before writing anything when a renderPolicy reference does not match the published identity', async () => {
  const buildInput = await loadCanonicalBuildInput();
  buildInput.content[0].renderPolicy.digest = 'sha256:' + '0'.repeat(63) + '9';
  await assertRejectsClosedWithRenderPolicyViolation(buildInput);
});

test('renderPublication fails closed before writing anything when bodyDigest does not match the body bytes', async () => {
  const buildInput = await loadCanonicalBuildInput();
  buildInput.content[0].bodyDigest = 'sha256:' + '1'.repeat(64);
  await assertRejectsClosedWithRenderPolicyViolation(buildInput);
});

test('renderPublication fails closed when body is not idempotent under the sanitizer (non-conformant HTML), even with a matching bodyDigest', async () => {
  const buildInput = await loadCanonicalBuildInput();
  // A real `<script>` element: bodyDigest is computed correctly over these
  // exact bytes (so the digest check alone would pass), but sanitizing this
  // body strips the script tag, so the idempotence check must reject it —
  // this body was never actually produced by normalizeAuthoredMarkdown.
  const nonConformantBody = '<p>ok</p><script>alert(1)</script>';
  buildInput.content[0].body = nonConformantBody;
  buildInput.content[0].bodyDigest = computeBodyDigest(nonConformantBody);
  await assertRejectsClosedWithRenderPolicyViolation(buildInput);
});

test('renderPublication inserts an already policy-conformant HTML body verbatim, never re-running markdown-it on it', async () => {
  const buildInput = await loadCanonicalBuildInput();

  // Realistic, multi-element HTML produced by the upstream normalization
  // step: headings with generated ids, emphasis, a cross-origin link, and a
  // highlighted code fence. If the renderer mistakenly re-ran markdown-it
  // on this (html:false) it would escape every tag here into literal text
  // (`<h2 ...>` becoming `&lt;h2 ...&gt;`) instead of inserting live markup.
  const { html, bodyDigest } = normalizeAuthoredMarkdown(
    '## Section Title\n\nSome *emphasized* text with a [link](https://example.com/a).\n\n' +
      '```javascript\nconst a = 1;\n```\n',
  );
  assert.match(
    html,
    /<h2 id="section-title">/,
    'sanity: fixture is real multi-element HTML',
  );

  buildInput.content[0].body = html;
  buildInput.content[0].bodyDigest = bodyDigest;

  const { outputDirectory, workDirectory, sourceDirectory, cleanup } =
    await createRenderDirectories();
  try {
    const { manifest } = await renderPublication(buildInput, {
      outputDirectory,
      workDirectory,
      sourceDirectory,
      provenance: testProvenance(),
    });
    // S2-T06 generates one page for the content record itself plus its
    // author, index, tag and archive listing pages (see
    // `internal/page-kinds.js`); the content record's own page is the one
    // whose path matches its `basePath`-joined route.
    const route = manifest.routes.find(
      (candidate) => candidate.path === 'fixture-1/fixture-1/index.html',
    );
    assert.ok(route, "the content record's own page must be emitted");
    const rendered = await readFile(
      path.join(outputDirectory, route.path),
      'utf8',
    );

    // The exact HTML produced upstream appears verbatim, as live markup —
    // not escaped, not re-derived, not altered.
    // The only addition is the section link at the end of each heading
    // (`internal/heading-links.js`); without it the body is byte-for-byte.
    const withoutSectionLinks = rendered.replace(
      / <a class="gala-anchor" href="#[^"]*" aria-label="[^"]*">#<\/a>/g,
      '',
    );
    assert.ok(
      withoutSectionLinks.includes(html),
      'the policy-conformant HTML body must appear byte-for-byte, uninterpreted, in the rendered page',
    );
    assert.match(
      rendered,
      /<h2 id="section-title">Section Title <a class="gala-anchor" href="#section-title" aria-label="Link to this section: Section Title">#<\/a><\/h2>/,
    );
    assert.match(rendered, /<em>emphasized<\/em>/);
    assert.match(
      rendered,
      /<a href="https:\/\/example\.com\/a" rel="noopener noreferrer">link<\/a>/,
    );
    assert.match(rendered, /<pre class="language-javascript">/);
    assert.match(rendered, /<span class="token keyword">const<\/span>/);
    // Never double-escaped.
    assert.ok(!rendered.includes('&lt;h2'));
    assert.ok(!rendered.includes('&amp;lt;'));
  } finally {
    await cleanup();
  }
});

test('renderPublication rejects a non-empty modules or placements value before rendering, even if it somehow reached this far', async () => {
  const buildInput = await loadCanonicalBuildInput();
  // The build-input schema itself already closes `modules`/`placements`
  // (S2-T01/T02); a non-empty value is caught there first, proving this
  // module's own belt-and-suspenders check (source module documentation:
  // `assertRenderPolicyCompliance`) is never the only thing standing
  // between a module-bearing input and rendered output.
  buildInput.modules = { deferred: true };
  const { outputDirectory, workDirectory, cleanup } =
    await createRenderDirectories();
  try {
    // A non-empty `modules` value is itself a schema violation, so this
    // rejects with BuildInputValidationError before this module's own
    // defense-in-depth check ever runs — proving the schema gate is not
    // silently bypassed.
    const { BuildInputValidationError } = await import('../src/core/index.js');
    await assert.rejects(
      () =>
        renderPublication(buildInput, {
          outputDirectory,
          workDirectory,
          provenance: testProvenance(),
        }),
      BuildInputValidationError,
    );
  } finally {
    await cleanup();
  }
});

test('golden output: the canonical S2 fixture renders its document head byte-exact and its already-conformant body inserted verbatim', async () => {
  const buildInput = await loadCanonicalBuildInput();
  const { outputDirectory, workDirectory, sourceDirectory, cleanup } =
    await createRenderDirectories();
  try {
    const { manifest } = await renderPublication(buildInput, {
      outputDirectory,
      workDirectory,
      sourceDirectory,
      provenance: testProvenance(),
    });
    // S2-T06: this one-article, one-tag, one-author fixture also generates
    // its author page, its index page, its `/tags` root plus its one tag
    // page, and its `/archive` root plus its one year page (see
    // `internal/page-kinds.js`'s module documentation) — seven routes in
    // total, not just the content record's own page. S2-T08 adds five more:
    // the generated `404.html`, the Atom and RSS feeds, the sitemap and the
    // static search index; the discovery files add `robots.txt`, `llms.txt`
    // and `llms-full.txt` — fifteen routes in total, plus the generated
    // `/terms` and `/privacy` policy pages — seventeen; `posts.json`,
    // `version.json` and the `/version/` page make twenty; the IndexNow key
    // file (`<publication id>.txt`, template 4.22.0) makes twenty-one. The
    // content API (4.34.0) adds the eight files named here.
    const apiRoutes = manifest.routes
      .map((candidate) => candidate.path)
      .filter((routePath) => routePath.includes('api/v1/'))
      .map((routePath) => routePath.slice(routePath.indexOf('api/v1/') + 7))
      .sort();
    assert.deepEqual(apiRoutes, [
      'authors.json',
      'authors/fixture-1/page/1.json',
      'index.json',
      'pages.json',
      'posts/fixture-1.json',
      'posts/page/1.json',
      'tags.json',
      'tags/fixture-1/page/1.json',
    ]);
    assert.equal(manifest.routes.length, 21 + apiRoutes.length);
    const route = manifest.routes.find(
      (candidate) => candidate.path === 'fixture-1/fixture-1/index.html',
    );
    assert.ok(route, "the content record's own page must be emitted");

    const bytes = await readFile(
      path.join(outputDirectory, route.path),
      'utf8',
    );
    const bodyStart = bytes.indexOf('<body');
    assert.equal(
      bytes.slice(0, bodyStart),
      '<!doctype html>\n' +
        // Template 4.1.0: the root also carries the author's "Visitors see"
        // default and allowed modes (the shared loader offers all three with
        // a system default, which keeps the light server-resolved mode).
        '<html lang="en-US" dir="ltr" data-gala-publication-root data-gala-resolved-color-mode="light" data-gala-color-mode-default="system" data-gala-color-mode-allowed="light dark system">\n' +
        '<head>\n' +
        '<meta charset="utf-8">\n' +
        '<meta name="viewport" content="width=device-width, initial-scale=1">\n' +
        // The generator tag names Eleventy, which the 11ty community list of
        // sites requires of a listed site.
        '<meta name="generator" content="Eleventy (Galascribe)">\n' +
        `<meta http-equiv="Content-Security-Policy" content="${CSP_BASELINE_STRING}">\n` +
        '<meta name="color-scheme" content="light dark"><link rel="icon" href="/fixture-1/assets/gala-site-icon-v1.svg" type="image/svg+xml"><meta name="theme-color" content="#f7f8fa"><meta name="theme-color" content="#0b0d11" media="(prefers-color-scheme: dark)">\n' +
        '<script src="/fixture-1/assets/gala-appearance-bootstrap-v1.js"></script>\n' +
        '<title>fixture-1 | fixture-1</title>\n' +
        '<meta name="description" content="fixture-1">\n' +
        '\n' +
        '<link rel="canonical" href="https://fixture-1.example.com/fixture-1/fixture-1/">\n' +
        '<meta property="og:site_name" content="fixture-1">\n' +
        '<meta property="og:url" content="https://fixture-1.example.com/fixture-1/fixture-1/">\n' +
        '<meta property="og:type" content="article">\n' +
        '<meta property="og:title" content="fixture-1">\n' +
        '<meta property="og:description" content="fixture-1">\n' +
        '\n' +
        '<meta property="article:published_time" content="2026-09-13T12:00:00.000Z">\n' +
        '\n' +
        '<meta property="article:author" content="https://fixture-1.example.com/fixture-1/authors/fixture-1/">\n' +
        '<meta property="article:tag" content="fixture-1">\n' +
        '<meta name="twitter:card" content="summary">\n' +
        '<meta name="twitter:title" content="fixture-1">\n' +
        '<meta name="twitter:description" content="fixture-1">\n' +
        '\n' +
        '<script type="application/ld+json">{"@context":"https://schema.org","@graph":[{"@type":"BlogPosting","@id":"https://fixture-1.example.com/fixture-1/fixture-1/#article","mainEntityOfPage":{"@type":"WebPage","@id":"https://fixture-1.example.com/fixture-1/fixture-1/"},"url":"https://fixture-1.example.com/fixture-1/fixture-1/","headline":"fixture-1","description":"fixture-1","datePublished":"2026-09-13T12:00:00.000Z","dateModified":"2026-09-13T12:00:00.000Z","inLanguage":"en-US","author":{"@type":"Person","name":"fixture-1","url":"https://fixture-1.example.com/fixture-1/authors/fixture-1/","sameAs":["https://fixture-1.example.com/"]},"publisher":{"@type":"Organization","@id":"https://fixture-1.example.com/fixture-1/#organization","name":"fixture-1","url":"https://fixture-1.example.com/fixture-1/","sameAs":["https://fixture-1.example.com/"]},"keywords":"fixture-1"},{"@type":"BreadcrumbList","itemListElement":[{"@type":"ListItem","position":1,"name":"Home","item":"https://fixture-1.example.com/fixture-1/"},{"@type":"ListItem","position":2,"name":"fixture-1","item":"https://fixture-1.example.com/fixture-1/tags/fixture-1/"},{"@type":"ListItem","position":3,"name":"fixture-1","item":"https://fixture-1.example.com/fixture-1/fixture-1/"}]}]}</script>\n' +
        '<link rel="alternate" type="application/atom+xml" href="https://fixture-1.example.com/fixture-1/feed/atom.xml" title="fixture-1">\n' +
        '<link rel="alternate" type="application/rss+xml" href="https://fixture-1.example.com/fixture-1/feed/rss.xml" title="fixture-1">\n' +
        '<link rel="stylesheet" href="/fixture-1/assets/gala-base-v1.css">\n' +
        '<link rel="stylesheet" href="/fixture-1/assets/theme/print.css" media="print">\n' +
        '</head>\n',
    );
    assert.ok(
      bytes
        .slice(bodyStart)
        .startsWith(
          '<body data-gala-page-kind="article" data-gala-profile="editorial"',
        ),
    );
    // The fixture's `body` is the literal string "fixture-1" — already
    // policy-conformant HTML (a bare text node) — inserted verbatim inside
    // the prose container, with no markdown-it paragraph wrapping applied by
    // this renderer.
    assert.ok(
      bytes.includes(
        '<div class="g-prose"><div data-gala-slot="article-preamble"></div>fixture-1<ul class="g-tags"',
      ),
    );
    assert.ok(
      bytes.includes(
        '<div data-gala-slot="article-end"></div><div data-gala-slot="article-footer-ad" hidden></div></div>',
      ),
    );
    assert.ok(bytes.endsWith('</footer>\n</body>\n</html>\n'));
  } finally {
    await cleanup();
  }
});

test('analytics provider sources join script-src, connect-src and img-src, sorted; baseline when off', () => {
  const baseline =
    "default-src 'none'; base-uri 'none'; object-src 'none'; form-action 'none'; " +
    "script-src 'self'; style-src 'self'; img-src 'self'; font-src 'self'; " +
    'frame-src https://player.vimeo.com https://www.youtube-nocookie.com; ' +
    "connect-src 'self' https://api.galascribe.com; media-src 'self'; " +
    "manifest-src 'self'; worker-src 'none'";
  assert.equal(contentSecurityPolicyMeta(undefined, undefined), baseline);
  assert.equal(
    contentSecurityPolicyMeta(undefined, 'google-analytics-4'),
    baseline
      .replace(
        "script-src 'self';",
        "script-src 'self' https://www.googletagmanager.com;",
      )
      .replace(
        "img-src 'self';",
        "img-src 'self' https://*.google-analytics.com https://*.googletagmanager.com;",
      )
      .replace(
        "connect-src 'self' https://api.galascribe.com;",
        "connect-src 'self' https://*.analytics.google.com https://*.google-analytics.com https://*.googletagmanager.com https://api.galascribe.com;",
      ),
  );
  // With a local API origin as well: still sorted bytewise and de-duplicated.
  assert.match(
    contentSecurityPolicyMeta('http://localhost:8787', 'google-analytics-4'),
    /connect-src 'self' http:\/\/localhost:8787 https:\/\/\*\.analytics\.google\.com https:\/\/\*\.google-analytics\.com https:\/\/\*\.googletagmanager\.com https:\/\/api\.galascribe\.com;/,
  );
  assert.equal(
    contentSecurityPolicyMetaTag(undefined, 'google-analytics-4').includes(
      'https://www.googletagmanager.com',
    ),
    true,
  );
  assert.throws(() => contentSecurityPolicyMeta(undefined, 'unknown-kind'));
});
