/**
 * The reader extras (schemas 3.64.0): a post's `social` members, its `embed`
 * and the publication's `embeds` allowlist. Social text changes only the Open
 * Graph and Twitter tags and the share URL; the frame renders only for an
 * allowed origin, is emitted by the page shell, and the CSP gains exactly the
 * allowed origins.
 */

import { strict as assert } from 'node:assert';
import { test } from 'node:test';

import { BuildInputValidationError } from '../src/core/errors.js';
import { withoutForwardMembers } from '../src/core/internal/forward-compat.js';
import {
  CONTENT_SECURITY_POLICY_META_BASELINE,
  contentSecurityPolicyMeta,
} from '../src/core/internal/render-policy-content.js';
import { contentSecurityPolicyMetaTag } from '../src/core/internal/content-security.js';
import {
  embedAllowed,
  embedFindings,
  renderEmbedFrame,
} from '../src/core/internal/reader-extras.js';
import { selectPublishedArticles } from '../src/core/internal/page-kinds.js';
import { buildRichFixture } from './helpers/page-kind-fixtures.js';
import { renderSite } from './helpers/render-fixtures.js';
import { ACTIONS, FIRST_ARTICLE } from './helpers/post-action-fixtures.js';

const ORIGIN = 'https://jo4.io';
const EMBED = Object.freeze({
  url: 'https://jo4.io/e/abc?a=1&b=2',
  title: 'Short "link" <stats>',
});
const SOCIAL = Object.freeze({
  title: 'SOCIAL-TITLE-x1',
  description: 'SOCIAL-DESCRIPTION-x1',
  shareUrl: 'https://share.example/p/first?utm=1&b=2',
});

/**
 * @param {object} [options]
 * @param {any} [options.social] the first article's `social`
 * @param {any} [options.embed] the first article's `embed`
 * @param {string[]} [options.origins] `publication.embeds.allowedOrigins`
 * @param {any} [options.seo] the first article's `seo`
 * @param {any} [options.action] `publication.postAction`
 * @returns {Promise<any>} the rich fixture with those settings
 */
async function input(options = {}) {
  const built = /** @type {any} */ (await buildRichFixture());
  const first = built.content.find(
    (/** @type {any} */ r) => r.frontmatter.slug === 'first-article',
  );
  if (options.social) first.frontmatter.social = options.social;
  if (options.embed) first.frontmatter.embed = options.embed;
  if (options.seo) first.frontmatter.seo = options.seo;
  if (options.origins) {
    built.publication.embeds = { allowedOrigins: options.origins };
  }
  if (options.action) built.publication.postAction = options.action;
  return built;
}

/**
 * @param {any} built a build input
 * @returns {Promise<{html: string, files: Record<string, string>, manifest: any}>}
 *   the first article's HTML and every other text output
 */
async function build(built) {
  const site = await renderSite(built);
  try {
    const files = /** @type {Record<string, string>} */ ({});
    for (const route of site.manifest.routes) {
      if (/\.(xml|json|txt|md|html)$/.test(route.path)) {
        files[route.path] = (await site.read(route.path)).toString('utf8');
      }
    }
    return {
      html: await site.htmlOf(FIRST_ARTICLE),
      files,
      manifest: site.manifest,
    };
  } finally {
    await site.cleanup();
  }
}

/**
 * @param {string} html a page
 * @param {string} name a meta property or name
 * @returns {string | undefined} its content
 */
function meta(html, name) {
  const m = html.match(
    new RegExp(`<meta (?:property|name)="${name}" content="([^"]*)">`),
  );
  return m?.[1];
}

test('social: og and twitter use social text; title, description, JSON-LD and every other output keep theirs', async () => {
  const built = await input({
    social: { title: SOCIAL.title, description: SOCIAL.description },
    seo: { title: 'SEO-TITLE-x1', description: 'SEO-DESCRIPTION-x1' },
  });
  const { html, files } = await build(built);
  assert.equal(meta(html, 'og:title'), SOCIAL.title);
  assert.equal(meta(html, 'twitter:title'), SOCIAL.title);
  assert.equal(meta(html, 'og:description'), SOCIAL.description);
  assert.equal(meta(html, 'twitter:description'), SOCIAL.description);
  assert.ok(html.includes('<title>SEO-TITLE-x1'));
  assert.equal(meta(html, 'description'), 'SEO-DESCRIPTION-x1');
  const ld = html.match(
    /<script type="application\/ld\+json">([\s\S]*?)<\/script>/,
  )?.[1];
  assert.ok(ld?.includes('SEO-DESCRIPTION-x1'));
  assert.ok(!ld?.includes('SOCIAL-'));
  // Nothing but the two tag pairs carries the social text.
  const stripped = html.replace(/<meta [^>]*SOCIAL-[^>]*>/g, '');
  assert.ok(!stripped.includes('SOCIAL-'));
  for (const [file, text] of Object.entries(files)) {
    if (file === FIRST_ARTICLE) continue;
    assert.ok(!text.includes('SOCIAL-'), `${file} must not carry social text`);
  }
});

test('social: the chain is social, then seo, then the page title and description', async () => {
  const seoOnly = await build(
    await input({
      seo: { title: 'SEO-TITLE-x1', description: 'SEO-DESCRIPTION-x1' },
    }),
  );
  assert.equal(meta(seoOnly.html, 'og:title'), 'SEO-TITLE-x1');
  assert.equal(meta(seoOnly.html, 'og:description'), 'SEO-DESCRIPTION-x1');
  const titleOnly = await build(
    await input({
      social: { title: SOCIAL.title },
      seo: { title: 'SEO-TITLE-x1', description: 'SEO-DESCRIPTION-x1' },
    }),
  );
  assert.equal(meta(titleOnly.html, 'og:title'), SOCIAL.title);
  assert.equal(meta(titleOnly.html, 'og:description'), 'SEO-DESCRIPTION-x1');
  const none = await build(await input());
  assert.equal(meta(none.html, 'og:title'), meta(none.html, 'twitter:title'));
  assert.equal(
    meta(none.html, 'og:description'),
    meta(none.html, 'description'),
  );
});

test('share URL: social.shareUrl wins for every target; canonical and og:url never use it', async () => {
  const built = await input({
    social: SOCIAL,
    seo: { canonicalUrl: 'https://canon.example/first' },
  });
  built.publication.sharing = {
    targets: ['copy-link', 'native', 'linkedin', 'x'],
  };
  const { html } = await build(built);
  const copy = html.match(/<button [^>]*data-action="copy-link"[^>]*>/)?.[0];
  assert.ok(
    copy?.includes(
      `data-share-url="${SOCIAL.shareUrl.replace(/&/g, '&amp;')}"`,
    ),
    'copy-link carries it',
  );
  const group = html.match(/<[^>]*data-share[\s\S]*?(?=<\/div>)/)?.[0] ?? html;
  assert.ok(group.includes(encodeURIComponent(SOCIAL.shareUrl)));
  assert.ok(
    html.includes(`data-share-url="${SOCIAL.shareUrl.replace(/&/g, '&amp;')}"`),
    'native share carries it',
  );
  assert.ok(!html.includes(encodeURIComponent('https://canon.example/first')));
  assert.ok(
    html.includes('<link rel="canonical" href="https://canon.example/first">'),
  );
  assert.equal(meta(html, 'og:url'), 'https://canon.example/first');
  assert.ok(
    !html.includes(`rel="canonical" href="${SOCIAL.shareUrl}`),
    'canonical is not the share URL',
  );
  // Without it the canonical URL is shared, as before.
  const plainInput = await input({
    seo: { canonicalUrl: 'https://canon.example/first' },
  });
  plainInput.publication.sharing = { targets: ['copy-link', 'linkedin'] };
  const plain = await build(plainInput);
  assert.ok(!plain.html.includes('data-share-url'));
  assert.ok(
    plain.html.includes(encodeURIComponent('https://canon.example/first')),
  );
  const fallback = await build(await input());
  assert.ok(!fallback.html.includes('share.example'));
});

test('embed: an allowed origin renders one frame after the body and before the action', async () => {
  const built = await input({
    embed: EMBED,
    origins: [ORIGIN],
    action: ACTIONS.link,
  });
  const { html, manifest } = await build(built);
  assert.equal(html.split('<iframe').length - 1, 1);
  const frame = html.match(/<iframe [^>]*>/)?.[0] ?? '';
  assert.ok(frame.includes('src="https://jo4.io/e/abc?a=1&amp;b=2"'));
  assert.ok(frame.includes('title="Short &quot;link&quot; &lt;stats&gt;"'));
  assert.ok(frame.includes('loading="lazy"'));
  assert.ok(frame.includes('referrerpolicy="strict-origin-when-cross-origin"'));
  assert.ok(
    frame.includes('sandbox="allow-scripts allow-same-origin allow-popups"'),
  );
  assert.ok(frame.includes('width="640"') && frame.includes('height="400"'));
  assert.ok(!frame.includes('style='));
  const at = html.indexOf('data-gala-embed');
  assert.ok(at > 0 && at < html.indexOf('data-gala-action="link"'));
  assert.ok(at > html.indexOf('class="g-prose"'));
  assert.deepEqual(
    manifest.findings.filter(
      (/** @type {any} */ f) => f.code === 'EMBED_ORIGIN_NOT_ALLOWED',
    ),
    [],
  );
});

test('embed: its own size is used', () => {
  const html = renderEmbedFrame({
    embed: { ...EMBED, width: 300, height: 90 },
  });
  assert.ok(html.includes('width="300" height="90"'));
});

test('embed: the frame sits only in the page shell, the body sanitizer is unchanged', async () => {
  const { html, files } = await build(
    await input({ embed: EMBED, origins: [ORIGIN] }),
  );
  assert.ok(html.includes('<figure data-gala-embed>'));
  for (const [file, text] of Object.entries(files)) {
    if (file !== FIRST_ARTICLE) assert.ok(!text.includes('<iframe'), file);
  }
});

test('embed: an origin that is not allowed renders nothing, builds, and adds one warning', async () => {
  for (const origins of [undefined, ['https://other.example']]) {
    const { html, manifest } = await build(
      await input({ embed: EMBED, origins }),
    );
    assert.ok(!html.includes('<iframe'));
    assert.ok(!html.includes('data-gala-embed'));
    const found = manifest.findings.filter(
      (/** @type {any} */ f) => f.code === 'EMBED_ORIGIN_NOT_ALLOWED',
    );
    assert.equal(found.length, 1);
    assert.equal(found[0].severity, 'warning');
    assert.match(found[0].pointer, /^\/content\/\d+\/frontmatter\/embed$/);
  }
});

test('embed origin: exact scheme, host and port; no look-alike, userinfo or port trick', () => {
  const embeds = { allowedOrigins: [ORIGIN] };
  const ok = (/** @type {string} */ url) => embedAllowed({ url }, embeds);
  assert.equal(ok('https://jo4.io/x'), true);
  assert.equal(ok('https://jo4.io'), true);
  assert.equal(ok('https://jo4.io.evil.example/x'), false);
  assert.equal(ok('https://jo4.io@evil.example/'), false);
  assert.equal(ok('https://jo4.io:8443/x'), false);
  assert.equal(ok('https://evil.example/https://jo4.io'), false);
  assert.equal(ok('https://xjo4.io/x'), false);
  assert.equal(ok('http://jo4.io/x'), false);
  assert.equal(ok('https://user:pw@jo4.io/x'), false);
  assert.equal(embedAllowed({ url: 'https://jo4.io/x' }, undefined), false);
  assert.equal(embedAllowed(undefined, embeds), false);
  assert.equal(
    embedAllowed(
      { url: 'https://jo4.io:8443/x' },
      { allowedOrigins: ['https://jo4.io:8443'] },
    ),
    true,
  );
});

test('embed findings: one per post, none for an allowed post', async () => {
  const built = await input({
    embed: EMBED,
    origins: ['https://other.example'],
  });
  const found = embedFindings(built, selectPublishedArticles(built.content));
  assert.equal(found.length, 1);
  const ok = await input({ embed: EMBED, origins: [ORIGIN] });
  assert.deepEqual(embedFindings(ok, selectPublishedArticles(ok.content)), []);
});

test('CSP: frame-src gains exactly the allowed origins; no embeds leaves it byte-identical', async () => {
  assert.equal(
    contentSecurityPolicyMeta(),
    CONTENT_SECURITY_POLICY_META_BASELINE,
  );
  assert.equal(
    contentSecurityPolicyMeta(undefined, undefined, false, []),
    CONTENT_SECURITY_POLICY_META_BASELINE,
  );
  const policy = contentSecurityPolicyMeta(undefined, undefined, false, [
    'https://jo4.io',
    'https://a.example:8443',
  ]);
  assert.equal(
    policy,
    CONTENT_SECURITY_POLICY_META_BASELINE.replace(
      'frame-src https://player.vimeo.com https://www.youtube-nocookie.com;',
      'frame-src https://a.example:8443 https://jo4.io https://player.vimeo.com https://www.youtube-nocookie.com;',
    ),
  );
  assert.ok(
    contentSecurityPolicyMetaTag(undefined, undefined, false, [
      'https://jo4.io',
    ]).includes('https://jo4.io'),
  );
  const plain = await build(await input());
  const withEmbeds = await build(await input({ origins: [ORIGIN] }));
  const csp = (/** @type {string} */ h) =>
    h.match(/http-equiv="Content-Security-Policy" content="([^"]*)"/)?.[1];
  assert.equal(csp(plain.html), CONTENT_SECURITY_POLICY_META_BASELINE);
  assert.ok(
    csp(withEmbeds.html)?.includes(
      'frame-src https://jo4.io https://player.vimeo.com',
    ),
  );
  assert.equal(
    csp(withEmbeds.html)?.replace(' https://jo4.io', ''),
    CONTENT_SECURITY_POLICY_META_BASELINE,
  );
});

test('validation: a bad social, embed or embeds member fails the build input with its own pointer', async () => {
  /** @param {(b: any) => void} edit */
  const fails = async (edit) => {
    const built = await input({
      social: SOCIAL,
      embed: EMBED,
      origins: [ORIGIN],
    });
    edit(built);
    assert.throws(
      () => withoutForwardMembers(built),
      (e) => e instanceof BuildInputValidationError,
    );
  };
  const post = (/** @type {any} */ b) =>
    b.content.find((/** @type {any} */ r) => r.frontmatter.social).frontmatter;
  await fails((b) => (post(b).social = { shareUrl: 'http://share.example/' }));
  await fails((b) => (post(b).social = { title: '' }));
  await fails((b) => (post(b).social = { title: 'x'.repeat(201) }));
  await fails((b) => (post(b).social = { description: 'x'.repeat(501) }));
  await fails((b) => (post(b).social = { other: 'x' }));
  await fails((b) => (post(b).embed = { ...EMBED, url: 'http://jo4.io/' }));
  await fails((b) => (post(b).embed = { ...EMBED, title: 'x'.repeat(121) }));
  await fails((b) => (post(b).embed = { ...EMBED, width: 119 }));
  await fails((b) => (post(b).embed = { ...EMBED, height: 1601 }));
  await fails((b) => (post(b).embed = { ...EMBED, width: 300.5 }));
  await fails((b) => (b.publication.embeds = { allowedOrigins: [] }));
  await fails(
    (b) => (b.publication.embeds = { allowedOrigins: ['https://jo4.io/path'] }),
  );
  await fails(
    (b) => (b.publication.embeds = { allowedOrigins: ['http://jo4.io'] }),
  );
  await fails(
    (b) =>
      (b.publication.embeds = {
        allowedOrigins: Array.from(
          { length: 17 },
          (_, i) => `https://h${i}.example`,
        ),
      }),
  );
  const good = await input({ social: SOCIAL, embed: EMBED, origins: [ORIGIN] });
  const stripped = /** @type {any} */ (withoutForwardMembers(good));
  assert.equal(stripped.publication.embeds, undefined);
  assert.ok(
    stripped.content.every(
      (/** @type {any} */ r) =>
        !('social' in r.frontmatter) && !('embed' in r.frontmatter),
    ),
  );
});
