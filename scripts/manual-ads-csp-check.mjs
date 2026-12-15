/**
 * Manual real-browser check of the strict CSP of a site with ads. Not part of
 * `npm run verify` and not a CI test.
 *
 * Builds the rich fixture with a diagram in its first article three ways:
 *   plain    no ads config (the baseline policy, script tags)
 *   ads      ads config with the fake publisher id ca-pub-0000000000000000
 *            (the hash-based strict policy and the one inline loader)
 *   ads-old  the same ads site with the policy and script tags of release
 *            4.30.0's first commit (a2231dd): `script-src 'self'` plus the one
 *            AdSense origin
 * serves each on localhost, opens the post in Chromium with a
 * `securitypolicyviolation` listener registered before load, checks the site's
 * own features, accepts the consent banner, waits, and prints every violation
 * and whether the AdSense loader was requested. With a fake id Google serves no
 * ad, so "an ad was shown" cannot be proven here.
 *
 * Usage: `node scripts/manual-ads-csp-check.mjs` (needs
 * `npx playwright install chromium` once).
 */

/* global document, window, HTMLElement */
import { createReadStream } from 'node:fs';
import { readFile, stat, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import path from 'node:path';

import { chromium } from 'playwright';

import { expandScriptLoader } from '../src/core/internal/ads/script-loader.js';
import { CONTENT_SECURITY_POLICY_META_BASELINE } from '../src/core/internal/render-policy-content.js';
import { render, setBody } from '../test/helpers/body-render.js';

const POST = 'fixture-1/first-article/index.html';
const ADS = {
  config: {
    schemaId: 'urn:gala:schema:ads-config:2.0.0',
    schemaVersion: '2.0.0',
    provider: 'google-adsense',
    publisherId: 'ca-pub-0000000000000000',
  },
};
const TYPES = new Map([
  ['.html', 'text/html; charset=utf-8'],
  ['.css', 'text/css; charset=utf-8'],
  ['.js', 'text/javascript; charset=utf-8'],
  ['.json', 'application/json'],
  ['.svg', 'image/svg+xml'],
]);

/**
 * @param {boolean} ads whether the site has ads
 * @returns {Promise<{outputDirectory: string, cleanup: () => Promise<void>}>}
 */
function build(ads) {
  return render(async (input, dir) => {
    await setBody(
      input,
      dir,
      0,
      'Intro.\n\n```mermaid\ngraph TD\n  A[Start] --> B{Ok?}\n```\n',
      [],
    );
    if (ads) input.modules.ads = structuredClone(ADS);
  });
}

/**
 * The site as release 4.30.0's first commit served it.
 *
 * @param {string} outputDirectory a built ads site
 */
async function makeOld(outputDirectory) {
  const file = path.join(outputDirectory, POST);
  let html = expandScriptLoader(await readFile(file, 'utf8'));
  html = html.replace(
    /(http-equiv="Content-Security-Policy" content=")[^"]*"/,
    `$1${CONTENT_SECURITY_POLICY_META_BASELINE.replace(
      "script-src 'self';",
      "script-src 'self' https://pagead2.googlesyndication.com;",
    )}"`,
  );
  await writeFile(file, html);
}

/**
 * @param {string} root the site root
 * @returns {import('node:http').Server} a static server
 */
function serve(root) {
  return createServer(async (request, response) => {
    try {
      const pathname = decodeURIComponent(
        new URL(request.url ?? '/', 'http://localhost').pathname,
      );
      let file = path.join(root, `.${pathname}`);
      if ((await stat(file)).isDirectory())
        file = path.join(file, 'index.html');
      response.writeHead(200, {
        'content-type':
          TYPES.get(path.extname(file)) ?? 'application/octet-stream',
      });
      createReadStream(file).pipe(response);
    } catch {
      response.writeHead(404).end('not found');
    }
  });
}

/**
 * @param {import('playwright').Browser} browser the browser
 * @param {string} name the variant
 * @param {string} root its output directory
 * @returns {Promise<void>}
 */
async function check(browser, name, root) {
  const server = serve(root);
  await new Promise((resolve) =>
    server.listen(0, '127.0.0.1', () => resolve(0)),
  );
  const port = /** @type {import('node:net').AddressInfo} */ (server.address())
    .port;
  const page = await browser.newPage();
  await page.addInitScript(() => {
    /** @type {any} */ (window).__violations = [];
    document.addEventListener('securitypolicyviolation', (event) => {
      /** @type {any} */ (window).__violations.push({
        directive: event.effectiveDirective,
        blocked: event.blockedURI,
        sample: event.sample.slice(0, 40),
        phase: /** @type {any} */ (window).__phase ?? 'load',
      });
    });
  });
  /** @type {string[]} */
  const requested = [];
  page.on('request', (request) => {
    if (/googlesyndication|google\.com|doubleclick/.test(request.url()))
      requested.push(request.url().replace(/\?.*/, ''));
  });
  /** @type {string[]} */
  const consoleErrors = [];
  page.on('pageerror', (error) => consoleErrors.push(error.message));
  await page.goto(`http://127.0.0.1:${port}/${POST}`, { waitUntil: 'load' });
  await page.waitForTimeout(500);
  const facts = await page.evaluate(async () => {
    const html = document.documentElement;
    const before = html.getAttribute('data-gala-resolved-color-mode');
    const toggle = document.getElementById('gala-appearance-color-mode');
    /** @type {(string | null)[]} */
    const seen = [before];
    for (let i = 0; i < 3 && toggle && !toggle.hidden; i += 1) {
      toggle.click();
      await new Promise((resolve) => setTimeout(resolve, 600));
      seen.push(html.getAttribute('data-gala-resolved-color-mode'));
    }
    return {
      themeModesSeenWhileClicking: seen,
      themeToggleVisible: !!toggle && !toggle.hidden,
      bannerPresent: !!document.querySelector('[data-gala-consent]'),
      diagramButton: !!document.querySelector(
        'figure[data-gala-block="mermaid"] > button',
      ),
    };
  });
  await page.keyboard.press('/');
  await page.waitForTimeout(400);
  const searchOpen = await page.evaluate(
    () => !!document.querySelector('dialog[open]'),
  );
  await page.keyboard.press('Escape');
  await page.evaluate(() => {
    const button = document.querySelector(
      'figure[data-gala-block="mermaid"] > button',
    );
    if (button instanceof HTMLElement) button.click();
  });
  await page.waitForTimeout(400);
  const diagramOpen = await page.evaluate(
    () => !!document.querySelector('dialog.g-diagram[open]'),
  );
  await page.keyboard.press('Escape');
  await page.waitForTimeout(400);
  const beforeAccept = await page.evaluate(
    () => /** @type {any} */ (window).__violations.length,
  );
  let accepted = false;
  const accept = page.locator('.g-consent-accept');
  if (await accept.count()) {
    await page.evaluate(() => {
      /** @type {any} */ (window).__phase = 'after-accept';
    });
    const visible = await accept.first().isVisible();
    if (visible) await accept.first().click();
    else
      await accept
        .first()
        .evaluate((el) => /** @type {HTMLElement} */ (el).click());
    accepted = true;
    await page.waitForTimeout(6000);
  }
  const violations = await page.evaluate(
    () => /** @type {any} */ (window).__violations,
  );
  const loaderLoaded = requested.some((url) => url.endsWith('/adsbygoogle.js'));
  const unique = new Map();
  for (const v of violations)
    unique.set(`${v.phase} ${v.directive} ${v.blocked}`, v);
  console.log(`\n=== ${name} ===`);
  console.log(
    JSON.stringify({
      ...facts,
      searchOpen,
      diagramOpen,
      accepted,
      violationsBeforeAccept: beforeAccept,
      adsenseLoaderRequested: loaderLoaded,
      googleRequests: [...new Set(requested)].slice(0, 12),
      pageErrors: consoleErrors,
    }),
  );
  console.log(`violations (${violations.length}):`);
  for (const key of unique.keys()) console.log(`  ${key}`);
  await page.close();
  server.close();
}

const browser = await chromium.launch();
const plain = await build(false);
const ads = await build(true);
const old = await build(true);
await makeOld(old.outputDirectory);
try {
  await check(browser, 'plain (no ads)', plain.outputDirectory);
  await check(browser, 'ads (new strict policy)', ads.outputDirectory);
  await check(browser, 'ads-old (a2231dd policy)', old.outputDirectory);
} finally {
  await browser.close();
  await plain.cleanup();
  await ads.cleanup();
  await old.cleanup();
}
