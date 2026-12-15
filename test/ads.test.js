/**
 * Ads (schemas 3.64.0): `modules.ads.config` adds the AdSense auto-ads loader
 * behind the reader's consent, one CSP source, and a root `ads.txt`. Absent,
 * the build is unchanged.
 */

import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { JSDOM } from 'jsdom';

import { RenderPolicyViolationError } from '../src/core/errors.js';
import { validateAdsModule } from '../src/core/internal/ads/module.js';
import { ADS_PROVIDERS } from '../src/core/internal/ads/providers.js';
import { CONSENT_SCRIPT_SOURCE } from '../src/core/internal/analytics/consent-script.js';
import { renderConsentBanner } from '../src/core/internal/analytics/markup.js';
import { getMessages } from '../src/core/internal/messages.js';
import {
  CONTENT_SECURITY_POLICY_META_BASELINE,
  contentSecurityPolicyMeta,
} from '../src/core/internal/render-policy-content.js';
import { withoutForwardMembers } from '../src/core/internal/forward-compat.js';
import { buildRichFixture } from './helpers/page-kind-fixtures.js';
import { renderSite } from './helpers/render-fixtures.js';
import { FIRST_ARTICLE } from './helpers/post-action-fixtures.js';

const PUB = 'ca-pub-1234567890123456';
const ADS = Object.freeze({
  config: Object.freeze({
    schemaId: 'urn:gala:schema:ads-config:2.0.0',
    schemaVersion: '2.0.0',
    provider: 'google-adsense',
    publisherId: PUB,
  }),
});
const LOADER =
  'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=' +
  PUB;
const ANALYTICS = Object.freeze({
  config: Object.freeze({
    schemaId: 'urn:gala:schema:analytics-config:2.0.0',
    schemaVersion: '2.0.0',
    provider: { kind: 'google-analytics-4', measurementId: 'G-ABC123XYZ' },
    consent: { policy: 'opt-in' },
  }),
});

/**
 * @param {object} [options]
 * @param {boolean} [options.ads] add `modules.ads`
 * @param {boolean} [options.analytics] add `modules.analytics`
 * @param {string} [options.baseUrl] a base URL override
 * @returns {Promise<{html: string, notFound: string, files: Record<string, string>, manifest: any}>}
 */
async function build({ ads = false, analytics = false, baseUrl } = {}) {
  const built = /** @type {any} */ (await buildRichFixture());
  if (ads) built.modules.ads = structuredClone(ADS);
  if (analytics) built.modules.analytics = structuredClone(ANALYTICS);
  if (baseUrl) built.baseUrl = baseUrl;
  const site = await renderSite(built);
  try {
    /** @type {Record<string, string>} */
    const files = {};
    for (const route of site.manifest.routes) {
      if (/\.(xml|json|txt|html)$/.test(route.path)) {
        files[route.path] = (await site.read(route.path)).toString('utf8');
      }
    }
    return {
      html: await site.htmlOf(FIRST_ARTICLE),
      notFound:
        Object.entries(files).find(([p]) => /(^|\/)404\.html$/.test(p))?.[1] ??
        '',
      files,
      manifest: site.manifest,
    };
  } finally {
    await site.cleanup();
  }
}

/**
 * @param {string} html a page
 * @returns {string} its CSP
 */
function csp(html) {
  return (
    /http-equiv="Content-Security-Policy" content="([^"]*)"/.exec(html)?.[1] ??
    ''
  );
}

test('no ads config: no ads script, CSP is the baseline, no ads.txt, no warning', async () => {
  const { html, files, manifest } = await build();
  assert.ok(!html.includes('adsbygoogle'));
  assert.ok(!html.includes('pagead2'));
  assert.equal(csp(html), CONTENT_SECURITY_POLICY_META_BASELINE);
  assert.ok(!('ads.txt' in files));
  assert.ok(!html.includes('data-gala-consent'));
  assert.deepEqual(
    manifest.findings.filter((/** @type {any} */ f) =>
      f.code.startsWith('ADS_'),
    ),
    [],
  );
});

test('ads config: banner carries the ads attributes, the consent script is linked, nothing is loaded by markup', async () => {
  const { html } = await build({ ads: true });
  assert.ok(html.includes('data-gala-consent'));
  assert.ok(html.includes(`data-ads-provider="google-adsense"`));
  assert.ok(html.includes(`data-ads-publisher-id="${PUB}"`));
  assert.ok(!html.includes('data-provider-kind'));
  assert.ok(html.includes('gala-consent-v1.js'));
  // No ad tag is in the markup: the loader is injected only after consent.
  assert.ok(!html.includes('adsbygoogle.js'));
});

test('ads config: the CSP is the hash-based strict policy (exact string in ads-csp.test.js)', async () => {
  const { html } = await build({ ads: true });
  assert.equal(
    csp(html),
    contentSecurityPolicyMeta(
      undefined,
      undefined,
      false,
      [],
      'google-adsense',
    ),
  );
  assert.ok(csp(html).includes("'strict-dynamic'"));
  assert.notEqual(csp(html), CONTENT_SECURITY_POLICY_META_BASELINE);
});

test('ads with analytics: one banner, both providers, analytics CSP kept', async () => {
  const { html } = await build({ ads: true, analytics: true });
  assert.equal(html.match(/data-gala-consent/g)?.length, 1);
  assert.ok(html.includes('data-provider-kind="google-analytics-4"'));
  assert.ok(html.includes('data-ads-provider="google-adsense"'));
  assert.ok(csp(html).includes("'strict-dynamic'"));
  assert.ok(csp(html).includes('connect-src'));
});

test('the 404 page carries no ads: no banner, no script (ads only); no ads attributes (with analytics)', async () => {
  const only = await build({ ads: true });
  assert.ok(only.notFound.length > 0);
  assert.ok(!only.notFound.includes('data-gala-consent'));
  assert.ok(!only.notFound.includes('gala-consent-v1.js'));
  const both = await build({ ads: true, analytics: true });
  assert.ok(both.notFound.includes('data-gala-consent'));
  assert.ok(!both.notFound.includes('data-ads-provider'));
});

test('privacy page says what loads with consent; without ads it keeps its line', async () => {
  const withAds = await build({ ads: true });
  const privacy = Object.entries(withAds.files).find(([p]) =>
    /privacy\/index\.html$/.test(p),
  )?.[1];
  assert.ok(privacy?.includes('ads served by Google AdSense'));
  assert.ok(!privacy?.includes('loads no analytics or advertising trackers'));
  const without = await build();
  const plain = Object.entries(without.files).find(([p]) =>
    /privacy\/index\.html$/.test(p),
  )?.[1];
  assert.ok(plain?.includes('loads no analytics or advertising trackers'));
});

test('ads.txt: one Google line at the artifact root, in the manifest', async () => {
  const { files, manifest } = await build({ ads: true });
  assert.equal(
    files['ads.txt'],
    'google.com, pub-1234567890123456, DIRECT, f08c47fec0942fa0\n',
  );
  const route = manifest.routes.find(
    (/** @type {any} */ r) => r.path === 'ads.txt',
  );
  assert.equal(route.mediaType, 'text/plain; charset=utf-8');
  assert.deepEqual(
    manifest.findings.filter((/** @type {any} */ f) =>
      f.code.startsWith('ADS_'),
    ),
    [],
  );
});

test('ads.txt with a base URL path: still at the root, one ADS_TXT_NOT_AT_DOMAIN_ROOT warning', async () => {
  const { files, manifest } = await build({
    ads: true,
    baseUrl: 'https://example.test/blog/',
  });
  assert.ok('ads.txt' in files);
  const found = manifest.findings.filter(
    (/** @type {any} */ f) => f.code === 'ADS_TXT_NOT_AT_DOMAIN_ROOT',
  );
  assert.equal(found.length, 1);
  assert.equal(found[0].severity, 'warning');
});

test('invalid ads config is rejected', () => {
  /** @param {(c: any) => void} change */
  const bad = (change) => {
    const module = structuredClone(ADS);
    change(module.config);
    assert.throws(() => validateAdsModule(module), RenderPolicyViolationError);
  };
  assert.doesNotThrow(() => validateAdsModule(structuredClone(ADS)));
  bad((c) => (c.publisherId = 'ca-pub-123'));
  bad((c) => (c.publisherId = 'pub-1234567890123456'));
  bad((c) => (c.provider = 'other'));
  bad((c) => (c.schemaVersion = '1.0.0'));
  bad((c) => (c.extra = true));
  bad((c) => delete c.publisherId);
  assert.throws(() => validateAdsModule({}), RenderPolicyViolationError);
});

test('an invalid ads config fails the build', async () => {
  const built = /** @type {any} */ (await buildRichFixture());
  built.modules.ads = {
    config: { ...ADS.config, publisherId: 'ca-pub-12' },
  };
  await assert.rejects(renderSite(built), RenderPolicyViolationError);
});

test('forward members: modules.ads is left out of the schema validation and the input is not changed', () => {
  const input = { modules: { ads: structuredClone(ADS) } };
  const out = withoutForwardMembers(input);
  assert.ok(!('ads' in out.modules));
  assert.ok('ads' in input.modules);
});

test('catalog: the loader URL and ads.txt line follow Google', () => {
  const provider = ADS_PROVIDERS['google-adsense'];
  assert.equal(provider.loaderUrl(PUB), LOADER);
  assert.equal(
    provider.adsTxtLine(PUB),
    'google.com, pub-1234567890123456, DIRECT, f08c47fec0942fa0',
  );
});

test('the ads banner sentence and the accept label come from the page language', () => {
  const de = renderConsentBanner({
    module: undefined,
    ads: /** @type {any} */ (ADS),
    messages: getMessages('de'),
    publicBasePath: '/',
    routeProfile: 'directory-index',
  });
  assert.ok(de.includes('Diese Website möchte Google AdSense'));
  assert.ok(de.includes('>Akzeptieren</button>'));
  assert.ok(!de.includes('Accept'));
  const both = renderConsentBanner({
    module: /** @type {any} */ ({
      config: {
        provider: { kind: 'google-analytics-4', measurementId: 'G-ABC123XYZ' },
      },
    }),
    ads: /** @type {any} */ (ADS),
    messages: getMessages('fr'),
    publicBasePath: '/',
    routeProfile: 'directory-index',
  });
  assert.ok(both.includes('afficher des publicités et Google Analytics'));
});

/**
 * @param {object} [options]
 * @param {string} [options.stored] a raw stored choice
 * @param {boolean} [options.analytics] also run analytics
 * @returns {Promise<import('jsdom').DOMWindow>}
 */
async function run({ stored, analytics = false } = {}) {
  const banner = renderConsentBanner({
    module: analytics
      ? /** @type {any} */ ({
          config: {
            provider: {
              kind: 'google-analytics-4',
              measurementId: 'G-ABC123XYZ',
            },
          },
        })
      : undefined,
    ads: /** @type {any} */ (ADS),
    messages: getMessages('en'),
    publicBasePath: '/',
    routeProfile: 'directory-index',
  });
  const dom = new JSDOM(
    `<!doctype html><html><head></head><body>${banner}</body></html>`,
    { runScripts: 'outside-only', url: 'https://fixture.example.test/' },
  );
  const { window } = dom;
  if (stored !== undefined) {
    window.localStorage.setItem('gala.consent.v1', stored);
  }
  window.eval(CONSENT_SCRIPT_SOURCE);
  return window;
}

/**
 * @param {import('jsdom').DOMWindow} window the window
 * @returns {HTMLScriptElement[]} the scripts in the head
 */
function scripts(window) {
  return [...window.document.head.querySelectorAll('script')];
}

test('consent script: no ads script before the reader accepts, banner shown', async () => {
  const window = await run();
  assert.deepEqual(scripts(window), []);
  assert.equal(
    window.document
      .querySelector('[data-gala-consent]')
      ?.hasAttribute('hidden'),
    false,
  );
});

test('consent script: accepting loads one async anonymous AdSense loader', async () => {
  const window = await run();
  /** @type {HTMLElement} */ (
    window.document.querySelector('.g-consent-accept')
  ).click();
  const found = scripts(window);
  assert.equal(found.length, 1);
  assert.equal(found[0].src, LOADER);
  assert.equal(found[0].async, true);
  assert.equal(found[0].crossOrigin, 'anonymous');
});

test('consent script: declining, and a stored decline, load nothing', async () => {
  const declined = await run();
  /** @type {HTMLElement} */ (
    declined.document.querySelector('.g-consent-decline')
  ).click();
  assert.deepEqual(scripts(declined), []);
  const stored = await run({
    stored: JSON.stringify({ version: 1, analytics: false, at: 'x' }),
  });
  assert.deepEqual(scripts(stored), []);
});

test('consent script: a stored accept loads the loader on the next page, once', async () => {
  const window = await run({
    stored: JSON.stringify({ version: 1, analytics: true, at: 'x' }),
  });
  assert.deepEqual(
    scripts(window).map((s) => s.src),
    [LOADER],
  );
});

test('consent script: with analytics one accept loads both, one decline loads neither', async () => {
  const accepted = await run({ analytics: true });
  /** @type {HTMLElement} */ (
    accepted.document.querySelector('.g-consent-accept')
  ).click();
  assert.deepEqual(
    scripts(accepted)
      .map((s) => s.src)
      .sort(),
    [LOADER, 'https://www.googletagmanager.com/gtag/js?id=G-ABC123XYZ'].sort(),
  );
  const declined = await run({ analytics: true });
  /** @type {HTMLElement} */ (
    declined.document.querySelector('.g-consent-decline')
  ).click();
  assert.deepEqual(scripts(declined), []);
});
