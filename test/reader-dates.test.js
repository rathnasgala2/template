/**
 * A post's date is the reader's own calendar day. The build writes the day of
 * the date-time's own text inside `<time datetime data-gala-date>`; the site
 * script every page loads rewrites each marked element, in the browser, to the
 * reader's local day in the page's language and the build's shape. Here the
 * shipped script runs in JSDOM against the build's own `formatDate` for every
 * catalog language.
 */

import { strict as assert } from 'node:assert';
import { test } from 'node:test';

import { JSDOM } from 'jsdom';

import { APPEARANCE_BOOTSTRAP_SCRIPT_SOURCE } from '../src/core/internal/appearance/bootstrap-script.js';
import { CATALOG_KEYS } from '../src/core/internal/messages-core.js';
import { CATALOGS } from '../src/core/internal/messages/registry.js';
import { getMessages } from '../src/core/internal/messages.js';

/** Instants chosen to sit on both sides of a day, a month and a year edge. */
const INSTANTS = [
  '2026-12-05T07:30:00.000Z',
  '2026-12-05T23:30:00.000Z',
  '2026-01-01T00:00:00.000Z',
  '2025-03-01T09:00:00.000Z',
  '2024-02-29T12:00:00Z',
  '2026-12-31T23:59:59.999Z',
];

/** @type {(iso: string) => string} */
const buildText = (iso, key = 'en') =>
  /** @type {(iso: string) => string} */ (CATALOGS[key].formatDate)(iso);

/**
 * Run the shipped script on a page with one marked `<time>` per instant.
 *
 * @param {object} options
 * @param {string} options.lang the root `lang`
 * @param {string[]} options.instants the `datetime` values
 * @param {(iso: string) => string} options.text the build's text for an instant
 * @param {boolean} [options.withoutIntl] remove `Intl` before the script runs
 * @param {string} [options.extra] more body markup
 * @returns {import('jsdom').DOMWindow} the window after the script ran
 */
function run({ lang, instants, text, withoutIntl = false, extra = '' }) {
  const times = instants
    .map((iso) => `<time datetime="${iso}" data-gala-date>${text(iso)}</time>`)
    .join('');
  const dom = new JSDOM(
    `<!doctype html><html lang="${lang}"><head></head><body>${times}${extra}</body></html>`,
    { runScripts: 'dangerously', url: 'https://fixture.example.test/' },
  );
  const { window } = dom;
  window.matchMedia = () =>
    /** @type {any} */ ({
      matches: false,
      addEventListener() {},
      removeEventListener() {},
    });
  if (withoutIntl) window.eval('Intl = undefined');
  window.eval(APPEARANCE_BOOTSTRAP_SCRIPT_SOURCE);
  window.document.dispatchEvent(new window.Event('DOMContentLoaded'));
  return window;
}

const texts = (/** @type {import('jsdom').DOMWindow} */ window) =>
  [...window.document.querySelectorAll('time')].map((node) => node.textContent);

/**
 * @param {string} zone an IANA time zone
 * @param {() => void} body the test body
 */
function inZone(zone, body) {
  const before = process.env.TZ;
  process.env.TZ = zone;
  try {
    body();
  } finally {
    if (before === undefined) delete process.env.TZ;
    else process.env.TZ = before;
  }
}

test("when the reader's day equals the UTC day the text is exactly the build's, for every language file", () => {
  inZone('UTC', () => {
    for (const key of CATALOG_KEYS) {
      const window = run({
        lang: key,
        instants: INSTANTS,
        text: (iso) => buildText(iso, key),
      });
      assert.deepEqual(
        texts(window),
        INSTANTS.map((iso) => buildText(iso, key)),
        key,
      );
    }
  });
});

test('a writer in California who publishes at 11:30 PM on 4 December reads 4 December', () => {
  inZone('America/Los_Angeles', () => {
    const iso = '2026-12-05T07:30:00.000Z';
    const window = run({ lang: 'en', instants: [iso], text: buildText });
    assert.equal(buildText(iso), 'Dec 5, 2026');
    assert.deepEqual(texts(window), ['Dec 4, 2026']);
    assert.equal(
      window.document.querySelector('time')?.getAttribute('datetime'),
      iso,
      'the instant stays exact',
    );
  });
});

test("across zones and languages the text is the build's own formatting of the local day", () => {
  const expectations = [
    ['America/Los_Angeles', '2026-12-05T07:30:00.000Z', '2026-12-04'],
    ['Pacific/Kiritimati', '2026-12-05T23:30:00.000Z', '2026-12-06'],
    ['Asia/Kolkata', '2026-12-05T20:00:00.000Z', '2026-12-06'],
    ['Asia/Kolkata', '2026-12-05T07:30:00.000Z', '2026-12-05'],
    ['Pacific/Honolulu', '2026-01-01T02:00:00.000Z', '2025-12-31'],
  ];
  for (const [zone, iso, localDay] of expectations) {
    inZone(zone, () => {
      for (const key of CATALOG_KEYS) {
        const window = run({
          lang: key,
          instants: [iso],
          text: (value) => buildText(value, key),
        });
        assert.deepEqual(
          texts(window),
          [buildText(localDay, key)],
          `${zone} ${iso} ${key}`,
        );
      }
    });
  }
});

test('a region or script tag reads the catalog the build used; the Updated label survives', () => {
  inZone('America/Los_Angeles', () => {
    const iso = '2026-12-05T07:30:00.000Z';
    for (const [lang, key] of [
      ['pt-BR', 'pt'],
      ['zh-TW', 'zh-hant'],
      ['sr-Latn-RS', 'sr-latn'],
      ['no', 'nb'],
      ['en-GB', 'en'],
    ]) {
      assert.equal(getMessages(lang), CATALOGS[key], lang);
      const window = run({
        lang,
        instants: [iso],
        text: (value) => buildText(value, key),
      });
      assert.deepEqual(texts(window), [buildText('2026-12-04', key)], lang);
    }
    const updated = run({
      lang: 'en',
      instants: [iso],
      text: (value) => `Updated ${buildText(value)}`,
    });
    assert.deepEqual(texts(updated), ['Updated Dec 4, 2026']);
  });
});

test("never throws: an unknown or empty language uses the build's own fallback (English); no Intl leaves the text", () => {
  inZone('America/Los_Angeles', () => {
    const iso = '2026-12-05T07:30:00.000Z';
    for (const lang of ['xx', '', 'not a tag', 'x-private']) {
      const window = run({ lang, instants: [iso], text: buildText });
      assert.deepEqual(texts(window), ['Dec 4, 2026'], lang);
    }
    const noIntl = run({
      lang: 'en',
      instants: [iso],
      text: buildText,
      withoutIntl: true,
    });
    assert.deepEqual(texts(noIntl), ['Dec 5, 2026']);
  });
});

test("only the renderer's marked elements change; odd values are left alone", () => {
  inZone('America/Los_Angeles', () => {
    const window = run({
      lang: 'en',
      instants: [],
      text: buildText,
      extra: [
        '<time id="own" datetime="2026-12-05T07:30:00.000Z">Dec 5, 2026</time>',
        '<time id="date-only" datetime="2026-12-05" data-gala-date>Dec 5, 2026</time>',
        '<time id="bad" datetime="soon" data-gala-date>Dec 5, 2026</time>',
        '<time id="nested" datetime="2026-12-05T07:30:00.000Z" data-gala-date><b>Dec 5, 2026</b></time>',
        '<time id="stale" datetime="2026-12-05T07:30:00.000Z" data-gala-date>last week</time>',
      ].join(''),
    });
    const text = (/** @type {string} */ id) =>
      window.document.getElementById(id)?.textContent;
    assert.equal(text('own'), 'Dec 5, 2026', "an author's own <time>");
    assert.equal(
      text('date-only'),
      'Dec 5, 2026',
      'a day has no instant to shift',
    );
    assert.equal(text('bad'), 'Dec 5, 2026');
    assert.equal(text('nested'), 'Dec 5, 2026');
    assert.equal(text('stale'), 'last week', 'no build text to replace');
  });
});
