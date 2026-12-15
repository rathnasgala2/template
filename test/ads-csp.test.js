/**
 * Ads and the strict Content-Security-Policy: a site with ads trusts its
 * scripts by the hash of one inline loader plus `'strict-dynamic'`
 * (https://web.dev/articles/strict-csp, https://support.google.com/adsense/answer/16283098);
 * a site without ads keeps its script tags and its policy byte for byte.
 */

import { createHash } from 'node:crypto';
import { strict as assert } from 'node:assert';
import { test } from 'node:test';

import {
  SCRIPT_LIST_ATTRIBUTE,
  SCRIPT_LOADER_HASH_SOURCE,
  SCRIPT_LOADER_SOURCE,
  expandScriptLoader,
} from '../src/core/internal/ads/script-loader.js';
import { CONTENT_SECURITY_POLICY_META_BASELINE } from '../src/core/internal/render-policy-content.js';
import { buildRichFixture } from './helpers/page-kind-fixtures.js';
import { renderDocumentShell } from '../src/core/internal/document-shell.js';
import { renderSite } from './helpers/render-fixtures.js';
import { FIRST_ARTICLE } from './helpers/post-action-fixtures.js';

const ADS = {
  config: {
    schemaId: 'urn:gala:schema:ads-config:2.0.0',
    schemaVersion: '2.0.0',
    provider: 'google-adsense',
    publisherId: 'ca-pub-1234567890123456',
  },
};

/**
 * @param {boolean} ads whether the site has ads
 * @returns {Promise<string[]>} the HTML of the first article and the home page
 */
async function pages(ads) {
  const built = /** @type {any} */ (await buildRichFixture());
  if (ads) built.modules.ads = structuredClone(ADS);
  const site = await renderSite(built);
  try {
    return [
      await site.htmlOf(FIRST_ARTICLE),
      await site.htmlOf('fixture-1/index.html'),
    ];
  } finally {
    await site.cleanup();
  }
}

/**
 * @param {string} html a page
 * @returns {string} its CSP
 */
const csp = (html) =>
  /http-equiv="Content-Security-Policy" content="([^"]*)"/.exec(html)?.[1] ??
  '';

/**
 * @param {string} html
 * @returns {{src: string, defer: boolean, attrs: string}[]}
 */
function scriptTags(html) {
  return [...html.matchAll(/<script src="([^"]*)"([^>]*)><\/script>/g)].map(
    (m) => ({
      src: m[1],
      defer: /\sdefer(\s|$)/.test(m[2]),
      attrs: m[2].replace(/\sdefer(?=\s|$)/, ''),
    }),
  );
}

test('ads site CSP is exactly the designed policy', async () => {
  const [article] = await pages(true);
  const hash = createHash('sha256')
    .update(SCRIPT_LOADER_SOURCE, 'utf8')
    .digest('base64');
  assert.equal(SCRIPT_LOADER_HASH_SOURCE, `'sha256-${hash}'`);
  const api = 'https://api.galascribe.com';
  const expected = CONTENT_SECURITY_POLICY_META_BASELINE.replace(
    "script-src 'self';",
    `script-src 'sha256-${hash}' 'strict-dynamic' 'unsafe-eval' https: 'unsafe-inline';`,
  )
    .replace(
      /frame-src ([^;]*);/,
      (_m, v) => `frame-src ${['https:', ...v.split(' ')].join(' ')};`,
    )
    .replace("img-src 'self';", "img-src 'self' data: https:;")
    .replace(
      /connect-src ([^;]*);/,
      (_m, v) => `connect-src ${[...v.split(' '), 'https:'].sort().join(' ')};`,
    );
  const policy = csp(article);
  assert.equal(policy, `${expected}; style-src-attr 'unsafe-inline'`);
  assert.ok(policy.includes("object-src 'none'"));
  assert.ok(policy.includes("base-uri 'none'"));
  assert.ok(policy.includes("default-src 'none'"));
  assert.ok(!policy.includes("script-src 'self'"));
  assert.ok(api.length > 0);
});

test('the inline loader in the page hashes to the policy, on every page', async () => {
  for (const html of await pages(true)) {
    const inline = [...html.matchAll(/<script>([^<]*)<\/script>/g)].map(
      (m) => m[1],
    );
    assert.equal(inline.length, 1, 'one inline script');
    const hash = createHash('sha256')
      .update(inline[0], 'utf8')
      .digest('base64');
    assert.ok(csp(html).includes(`'sha256-${hash}'`));
    assert.equal(inline[0], SCRIPT_LOADER_SOURCE);
    assert.equal(scriptTags(html).length, 0, 'no parser-inserted script src');
  }
});

test('every script of a site without ads is loaded, in the same order, on the ads page', async () => {
  const plain = await pages(false);
  const ads = await pages(true);
  for (let i = 0; i < plain.length; i += 1) {
    const original = scriptTags(plain[i]);
    assert.ok(original.length >= 1);
    const list = JSON.parse(
      new RegExp(`${SCRIPT_LIST_ATTRIBUTE}>([^<]*)</script>`).exec(
        ads[i],
      )?.[1] ?? '[]',
    );
    // Blocking scripts run first, then the deferred ones, as in a browser.
    const expected = [
      ...original.filter((s) => !s.defer),
      ...original.filter((s) => s.defer),
    ];
    // The consent script is the ads page's own addition.
    const loaded = list.map((/** @type {any} */ e) => e.s);
    for (const script of expected)
      assert.ok(loaded.includes(script.src), script.src);
    const kept = loaded.filter((/** @type {string} */ s) =>
      expected.some((e) => e.src === s),
    );
    assert.deepEqual(
      kept,
      expected.map((e) => e.src),
    );
    // Expanding the loader gives back tags that name the same scripts.
    assert.deepEqual(
      scriptTags(expandScriptLoader(ads[i])).map((s) => s.src),
      loaded,
    );
  }
});

test('a site without ads is unchanged: script tags, no loader, baseline policy', async () => {
  for (const html of await pages(false)) {
    assert.equal(csp(html), CONTENT_SECURITY_POLICY_META_BASELINE);
    assert.ok(!html.includes(SCRIPT_LIST_ATTRIBUTE));
    assert.ok(scriptTags(html).length >= 1);
    assert.ok(!/<script>/.test(html));
  }
});

/**
 * @param {boolean} scriptLoader whether the page loads scripts through the loader
 * @returns {string} a page that links every script the renderer can emit
 */
function shellWithEveryScript(scriptLoader) {
  return renderDocumentShell(
    /** @type {any} */ ({
      lang: 'en',
      dir: 'ltr',
      title: 't',
      siteName: 's',
      ogType: 'website',
      ogTitle: 't',
      twitterCard: 'summary',
      atomFeedUrl: '/a',
      rssFeedUrl: '/r',
      languageFeedLinksHtml: '',
      hreflangLinksHtml: '',
      baseStylesheetHref: '/b.css',
      themeStylesheetLinksHtml: '',
      pageKind: 'article',
      colorScheme: 'light dark',
      cspMetaTag: '<meta http-equiv="Content-Security-Policy" content="x">',
      appearanceScriptHref: '/a.js',
      interactionsScriptHref: '/i.js',
      countsScriptHref: '/c.js',
      countsApiOrigin: 'https://api.test',
      countsPublicationId: 'p',
      signalsScriptHref: '/s.js',
      audienceScriptHref: '/au.js',
      audienceMessages: '{"k":"v"}',
      audienceApiOrigin: 'https://api.test',
      audienceAppOrigin: 'https://app.test',
      audiencePublicationId: 'p',
      audienceReturnUrl: 'https://x.test/',
      videoScriptHref: '/v.js',
      diagramScriptHref: '/d.js',
      diagramMessages: { 'diagram-close': 'Close "x"' },
      listenScriptHref: '/l.js',
      consentScriptHref: '/co.js',
      languageScriptHref: '/lang.js',
      scriptLoader,
    }),
    '<main></main>',
  );
}

test('the loader carries every script, attribute and order of the plain page', () => {
  const plain = shellWithEveryScript(false);
  const loaded = shellWithEveryScript(true);
  assert.equal(scriptTags(loaded).length, 0);
  assert.ok(loaded.includes('data-gala-audience-messages'));
  const original = scriptTags(plain);
  assert.equal(original.length, 10);
  const expanded = scriptTags(expandScriptLoader(loaded));
  // Blocking scripts first (a browser runs them before the deferred ones).
  const blocking = original.filter((s) => !s.defer);
  const deferred = original.filter((s) => s.defer);
  assert.deepEqual(expanded, [...blocking, ...deferred]);
  assert.deepEqual(
    blocking.map((s) => s.src),
    ['/a.js', '/lang.js'],
  );
  assert.ok(
    deferred.some((s) =>
      s.attrs.includes('data-diagram-close="Close &quot;x&quot;"'),
    ),
  );
});
