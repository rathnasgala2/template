/**
 * Cross-theme guard for the page's own components: render one fixture site
 * (a post with pictures, a video card with its own poster, one that falls back
 * to the post's first picture, one with no poster at all on a post with no
 * picture, tags, comments on, a very long site name) once per theme package
 * and check it in Chromium at 390 and 1440 px, in the light and the dark colour
 * scheme: no horizontal scroll; the video card spans the text column; the play
 * button is round, at least 56 px and 3:1 against its background; title and
 * link share one left edge; the player (after a tap) and every ancestor have
 * filter none and the title does not move when the player loads; no ellipsis
 * clips the site name; and nothing sticks out of the viewport.
 *
 * Prints one PASS/FAIL fact per check and exits non-zero on any failure. Not
 * part of `npm run verify`.
 *
 * Usage: `npm run themes:check -- --playwright=/path/to/playwright`
 * `--shots=<dir>` writes one screenshot per page checked;
 * `--themes=default,storybook` limits the themes; `--themes-root=/dir` names
 * the folder that holds `theme-<name>` checkouts (default the sibling
 * folder of this repository's `v2`); `--storybook=/dir` names another
 * Storybook package folder; `--engines=chromium,firefox,webkit` adds engines.
 */

/* global document, window */
import { createReadStream } from 'node:fs';
import { mkdir, readFile, stat } from 'node:fs/promises';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import path from 'node:path';

import { setBody } from '../test/helpers/body-render.js';
import { buildTestPng } from '../test/helpers/media-fixtures.js';
import { renderReaderSite } from '../test/helpers/reader-fixtures.js';
import { runIfMain } from './run-if-main.mjs';

/** @type {string | undefined} where `--shots=<dir>` writes one screenshot per page checked */
let shotsDirectory;

const THEMES = [
  'default',
  'amaze',
  'flashy',
  'minimal',
  'zebra',
  'editorial',
  'storybook',
];
const VIEWPORTS = [
  { width: 390, height: 844 },
  { width: 1440, height: 900 },
];
const SCHEMES = ['light', 'dark'];
const CONTENT_TYPES = new Map([
  ['.html', 'text/html; charset=utf-8'],
  ['.css', 'text/css; charset=utf-8'],
  ['.js', 'text/javascript; charset=utf-8'],
  ['.json', 'application/json'],
  ['.svg', 'image/svg+xml'],
  ['.xml', 'application/xml'],
  ['.png', 'image/png'],
  ['.woff2', 'font/woff2'],
]);
const LONG_NAME =
  'The Extraordinarily Long Name Of A Publication That Keeps Going And Going';
const FIRST_BODY = [
  'An opening paragraph with an emoji \u{1F600} and a link to [the film](https://example.com/).',
  '![Pic 1](assets/pic-1.png)',
  '```video\nprovider: youtube\nid: dQw4w9WgXcQ\ntitle: A film with a poster of its own\nposter: assets/pic-2.png\n```',
  'Some text between the cards, long enough to wrap onto a second line on a narrow screen, with a reasonable number of words.',
  '```video\nprovider: vimeo\nid: 76979871\ntitle: A film that uses the first picture\n```',
  '![Pic 2](assets/pic-2.png)',
].join('\n\n');
const SECOND_BODY = [
  'A post with no picture at all.',
  '```video\nprovider: youtube\nid: dQw4w9WgXcQ\ntitle: A film with no poster, with a long title to set large inside the card\n```',
].join('\n\n');
const FILES = [1, 2].map((n) => ({
  path: `assets/pic-${n}.png`,
  bytes: buildTestPng(640 + n, 360),
}));
const PAGES = [
  { name: 'first post', route: '/fixture-1/first-article/' },
  { name: 'second post', route: '/fixture-1/second-article/' },
  { name: 'home', route: '/fixture-1/' },
];

/**
 * @param {string} root the directory to serve
 * @returns {import('node:http').Server} a static file server
 */
function serve(root) {
  return createServer(async (request, response) => {
    try {
      const pathname = decodeURIComponent(
        new URL(request.url ?? '/', 'http://localhost').pathname,
      );
      let file = path.join(root, `.${pathname}`);
      if (!file.startsWith(root)) throw new Error('outside root');
      if ((await stat(file)).isDirectory())
        file = path.join(file, 'index.html');
      response.writeHead(200, {
        'content-type':
          CONTENT_TYPES.get(path.extname(file)) ?? 'application/octet-stream',
      });
      createReadStream(file).pipe(response);
    } catch {
      response.writeHead(404).end('not found');
    }
  });
}

/**
 * @param {string[]} argv the command line
 * @param {string} name the option's name
 * @returns {string | undefined} its value
 */
function option(argv, name) {
  const found = argv.find((arg) => arg.startsWith(`--${name}=`));
  return found ? found.slice(name.length + 3) : undefined;
}

/**
 * Everything one page can be measured for, in the page's own context.
 *
 * @param {import('playwright').Page} page the page
 * @returns {Promise<any>} the measurements
 */
function measure(page) {
  return page.evaluate(() => {
    // A CSS colour as r, g, b, a.
    const rgba = (css) => {
      const canvas = document.createElement('canvas');
      canvas.width = 1;
      canvas.height = 1;
      const ctx = /** @type {CanvasRenderingContext2D} */ (
        canvas.getContext('2d', { willReadFrequently: true })
      );
      ctx.clearRect(0, 0, 1, 1);
      ctx.fillStyle = css;
      ctx.fillRect(0, 0, 1, 1);
      return Array.from(ctx.getImageData(0, 0, 1, 1).data);
    };
    // Relative luminance of r, g, b.
    const lum = (c) => {
      const [r, g, b] = c.slice(0, 3).map((v) => {
        const s = v / 255;
        return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
      });
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    // Contrast ratio of two colours.
    const contrast = (a, b) => {
      const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
      return (hi + 0.05) / (lo + 0.05);
    };
    // The colour behind an element.
    const behind = (el) => {
      for (let n = /** @type {Element | null} */ (el); n; n = n.parentElement) {
        const c = rgba(window.getComputedStyle(n).backgroundColor);
        if (c[3] > 200) return c;
      }
      return [255, 255, 255, 255];
    };
    // Self and ancestors with a filter.
    const filtered = (el) => {
      const out = [];
      for (let n = /** @type {Element | null} */ (el); n; n = n.parentElement) {
        if (window.getComputedStyle(n).filter !== 'none') {
          out.push(`${n.tagName.toLowerCase()}.${n.className}`);
        }
      }
      return out;
    };
    const vw = window.innerWidth;
    const root = document.documentElement;
    // Elements that stick out of the viewport and are not inside a clip.
    const outside = [];
    for (const el of document.body.querySelectorAll('*')) {
      const style = window.getComputedStyle(el);
      if (style.display === 'none' || style.visibility === 'hidden') continue;
      if (style.position === 'fixed') continue;
      const r = el.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) continue;
      if (r.right <= vw + 1 && r.left >= -1) continue;
      let clipped = false;
      for (
        let n = el.parentElement;
        n && n !== document.body;
        n = n.parentElement
      ) {
        const s = window.getComputedStyle(n);
        if (s.overflowX !== 'visible' || s.position === 'fixed') {
          clipped = true;
          break;
        }
      }
      if (el.closest('.g-sr, [hidden]')) clipped = true;
      if (!clipped) outside.push(`${el.tagName.toLowerCase()}.${el.className}`);
    }
    // Text clipped by an ellipsis or a hard clip in the header and footer.
    const clippedText = [];
    for (const el of document.querySelectorAll(
      'header *, footer *, .g-header *, .g-footer *',
    )) {
      if (el.closest('.g-sr')) continue;
      const style = window.getComputedStyle(el);
      if (
        (style.textOverflow === 'ellipsis' || style.overflowX === 'hidden') &&
        el.scrollWidth > el.clientWidth + 1
      ) {
        clippedText.push(
          `${el.tagName.toLowerCase()}.${el.className} ${el.scrollWidth}>${el.clientWidth}`,
        );
      }
    }
    const prose = document.querySelector('.g-prose');
    let column = 0;
    if (prose) {
      const s = window.getComputedStyle(prose);
      column =
        prose.getBoundingClientRect().width -
        parseFloat(s.paddingLeft) -
        parseFloat(s.paddingRight);
    }
    const cards = [];
    // A book page shows its video in the end scene (reader:check plays it); the
    // article's own cards are hidden there.
    const book = root.getAttribute('data-gala-reader') === 'on';
    for (const card of book
      ? []
      : document.querySelectorAll('figure.g-video')) {
      const block = /** @type {Element} */ (card.querySelector('.g-block'));
      const title = card.querySelector('.g-block__title');
      const meta = card.querySelector('.g-block__meta');
      const play = card.querySelector('.g-block__play');
      const b = block.getBoundingClientRect();
      const bw = /** @type {HTMLElement} */ (block).offsetWidth;
      const t = title?.getBoundingClientRect();
      const m = meta?.getBoundingClientRect();
      const p = play?.getBoundingClientRect();
      const media = card.querySelector('.g-block__media');
      cards.push({
        poster: Boolean(card.querySelector('img')),
        width: bw,
        figure: /** @type {HTMLElement} */ (card).offsetWidth,
        rawPlay: p ? `${p.width}x${p.height}` : '',
        column: Math.round(column),
        titleLeft: t ? Math.round(t.left) : -1,
        metaLeft: m ? Math.round(m.left) : -2,
        inset: t ? Math.round(t.left - b.left) : -1,
        play: play
          ? Math.min(
              /** @type {HTMLElement} */ (play).offsetWidth,
              /** @type {HTMLElement} */ (play).offsetHeight,
            )
          : 0,
        round: play ? window.getComputedStyle(play).borderRadius : '',
        playContrast:
          play && media
            ? Number(
                contrast(
                  rgba(window.getComputedStyle(play).backgroundColor),
                  behind(media),
                ).toFixed(2),
              )
            : 0,
        filtered: filtered(card),
        posterFilter: card.querySelector('img')
          ? window.getComputedStyle(
              /** @type {Element} */ (card.querySelector('img')),
            ).filter
          : 'none',
      });
    }
    const head = document.querySelector('header, .g-header');
    const hr = head ? head.getBoundingClientRect() : null;
    const brandBox = document
      .querySelector('.g-brand-name')
      ?.getBoundingClientRect();
    const name = document.querySelector(
      '.g-brand-name, .g-reader-site, .g-reader-home, .g-brand',
    );
    return {
      header: hr
        ? [hr.left, hr.top + window.scrollY, hr.width, hr.height].map(
            Math.round,
          )
        : null,
      brand: brandBox
        ? [brandBox.width, brandBox.height].map(Math.round)
        : null,
      scrollWidth: root.scrollWidth,
      clientWidth: root.clientWidth,
      bodyScrollWidth: document.body.scrollWidth,
      vw,
      outside: outside.slice(0, 4),
      clippedText: clippedText.slice(0, 4),
      cards,
      name: name
        ? { scroll: name.scrollWidth, client: name.clientWidth }
        : null,
    };
  });
}

/**
 * Tap the first video card with a poster and compare the title before and
 * after, and filter of the player and its ancestors.
 *
 * @param {import('playwright').Page} page the page
 * @returns {Promise<any>} the measurements
 */
async function playFirst(page) {
  const target = page.locator('figure.g-video').first();
  // Let every lazy picture load first, so the page above the card is settled.
  await page.evaluate(async () => {
    for (const img of document.images) {
      img.scrollIntoView();
      if (!img.complete) {
        await new Promise((resolve) => {
          img.addEventListener('load', resolve, { once: true });
          img.addEventListener('error', resolve, { once: true });
        });
      }
    }
  });
  await target.scrollIntoViewIfNeeded();
  await target.hover();
  await page.waitForTimeout(500);
  await page.waitForTimeout(150);
  const where = () =>
    page.evaluate(() => {
      const r = document
        .querySelector('figure.g-video .g-block__title')
        ?.getBoundingClientRect();
      return r
        ? { x: r.left + window.scrollX, y: r.top + window.scrollY }
        : null;
    });
  const before = await where();
  const hadPoster = (await target.locator('img').count()) > 0;
  await target.locator('a.g-block').click({ force: true });
  await page.waitForSelector('figure.g-video iframe', { timeout: 5000 });
  await page.waitForTimeout(200);
  const after = await where();
  const filtered = await page.evaluate(() => {
    const frame = document.querySelector('figure.g-video iframe');
    const out = [];
    for (let n = frame; n; n = n.parentElement) {
      if (window.getComputedStyle(n).filter !== 'none') {
        out.push(`${n.tagName.toLowerCase()}.${n.className}`);
      }
    }
    return out;
  });
  return { before, after, filtered, hadPoster };
}

/**
 * @param {string} name a theme name
 * @param {string} dir its package folder
 * @param {any} playwright the Playwright module
 * @param {string[]} engines the engines to run
 * @param {(label: string, ok: boolean, detail?: string) => void} report the reporter
 * @returns {Promise<void>}
 */
async function checkTheme(name, dir, playwright, engines, report) {
  const themeJson = JSON.parse(
    await readFile(path.join(dir, 'theme.json'), 'utf8'),
  );
  const site = await renderReaderSite(
    FIRST_BODY,
    async (buildInput, source) => {
      await setBody(buildInput, source, 0, FIRST_BODY, FILES);
      await setBody(buildInput, source, 1, SECOND_BODY, []);
      buildInput.content[0].frontmatter.tags = [
        'alpha',
        'a-very-long-collection-name-for-a-tag',
      ];
      buildInput.publication.title = LONG_NAME;
      buildInput.appearance.theme = themeJson.package;
      buildInput.modules = {
        interactions: {
          config: {
            schemaId: 'urn:gala:schema:interactions-config:2.0.0',
            schemaVersion: '2.0.0',
            reactions: { enabled: false, definitions: [] },
            comments: { enabled: true, allowReplies: true, maxDepth: 3 },
            publicCounts: { reactions: false, comments: true },
          },
          apiOrigin: 'https://api.galascribe.com',
          appOrigin: 'https://app.galascribe.com',
        },
      };
    },
    themeJson.composition,
    undefined,
    dir,
  );
  const server = serve(site.outputDirectory);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = /** @type {import('node:net').AddressInfo} */ (
    server.address()
  );
  try {
    for (const engine of engines) {
      const browser = await playwright[engine].launch();
      try {
        for (const size of VIEWPORTS) {
          for (const colorScheme of SCHEMES) {
            const context = await browser.newContext({
              viewport: size,
              colorScheme,
            });
            await context.addInitScript(() => {
              try {
                window.localStorage.setItem('gala:reader:guide:v1', '1');
              } catch {
                // No storage.
              }
            });
            for (const entry of PAGES) {
              const page = await context.newPage();
              const where = `${name} ${engine} ${size.width} ${colorScheme} ${entry.name}`;
              try {
                await page.goto(`http://127.0.0.1:${port}${entry.route}`);
                await page.waitForTimeout(600);
                if (shotsDirectory) {
                  await mkdir(shotsDirectory, { recursive: true });
                  await page.screenshot({
                    path: path.join(
                      shotsDirectory,
                      `${name}-${engine}-${size.width}-${colorScheme}-${entry.name}.png`,
                    ),
                  });
                }
                const m = await measure(page);
                console.log(
                  `INFO ${where}: header=${JSON.stringify(m.header)} brand-name=${JSON.stringify(m.brand)}`,
                );
                report(
                  `${where}: no horizontal scroll`,
                  m.scrollWidth <= m.vw && m.bodyScrollWidth <= m.vw,
                  `${m.scrollWidth}/${m.bodyScrollWidth} of ${m.vw}`,
                );
                report(
                  `${where}: nothing sticks out of the viewport`,
                  m.outside.length === 0,
                  m.outside.join(' '),
                );
                report(
                  `${where}: no ellipsis or clip on header and footer text`,
                  m.clippedText.length === 0 &&
                    (!m.name || m.name.scroll <= m.name.client + 1),
                  `${m.clippedText.join(' ')} name=${JSON.stringify(m.name)}`,
                );
                for (const [i, c] of m.cards.entries()) {
                  const card = `${where} card ${i + 1}${c.poster ? '' : ' (no poster)'}`;
                  report(
                    `${card}: spans the text column`,
                    Math.abs(c.width - c.column) <= 2,
                    `${c.width} of ${c.column}, figure ${c.figure}`,
                  );
                  report(
                    `${card}: play button round, at least 56 px, 3:1`,
                    c.play >= 56 && c.round === '50%' && c.playContrast >= 3,
                    `${c.play}px ${c.rawPlay} ${c.round} ${c.playContrast}:1`,
                  );
                  report(
                    `${card}: title and link share one left edge`,
                    c.titleLeft === c.metaLeft &&
                      (!c.poster || (c.inset >= 0 && c.inset <= 32)),
                    `title=${c.titleLeft} link=${c.metaLeft} inset=${c.inset}`,
                  );
                  report(
                    `${card}: card and ancestors and poster have filter none`,
                    c.filtered.length === 0 && c.posterFilter === 'none',
                    `${c.filtered.join(',') || '-'} poster=${c.posterFilter}`,
                  );
                }
                if (m.cards.length > 0) {
                  const played = await playFirst(page);
                  report(
                    `${where}: the player and every ancestor have filter none`,
                    played.filtered.length === 0,
                    played.filtered.join(',') || '-',
                  );
                  if (played.before && played.after) {
                    report(
                      `${where}${played.hadPoster ? '' : ' (no poster)'}: the title does not jump when the player loads`,
                      Math.abs(played.before.y - played.after.y) <= 1 &&
                        Math.abs(played.before.x - played.after.x) <= 1,
                      `${Math.round(played.before.y)} to ${Math.round(played.after.y)}`,
                    );
                  }
                }
              } catch (error) {
                report(
                  `${where}: measured`,
                  false,
                  String(error).slice(0, 160),
                );
              }
              await page.close();
            }
            await context.close();
          }
        }
      } finally {
        await browser.close();
      }
    }
  } finally {
    server.close();
    await site.cleanup();
  }
}

const NAMES = [
  { label: 'maxmallow', title: 'maxmallow', short: true },
  {
    label: 'a 24-character word',
    title: 'Abcdefghijklmnopqrstuvwx',
    short: true,
    // One word wider than the space the header actions leave on a phone: the
    // header keeps its one row and the word takes at most two lines there.
    word: true,
  },
  { label: 'a long name', title: LONG_NAME, short: false },
];

/**
 * @param {import('playwright').Page} page the page
 * @returns {Promise<any>} the line boxes of the site name in the header and in
 *   the footer, and the header's height
 */
function nameLines(page) {
  return page.evaluate(() => {
    /**
     * @param {Element | null} el the name
     * @returns {{lines: number, height: number, lineHeight: number, wide: boolean} | null} its measurements
     */
    const lines = (el) => {
      if (!el) return null;
      const range = document.createRange();
      range.selectNodeContents(el);
      const tops = new Set();
      for (const r of range.getClientRects()) {
        if (r.width > 0) tops.add(Math.round(r.top / 3));
      }
      const style = window.getComputedStyle(el);
      return {
        lines: tops.size,
        height: el.getBoundingClientRect().height,
        lineHeight:
          parseFloat(style.lineHeight) || parseFloat(style.fontSize) * 1.2,
        wide: el.scrollWidth > el.clientWidth + 1,
      };
    };
    const head = document.querySelector('header, .g-header');
    return {
      header: lines(document.querySelector('header .g-brand-name')),
      footer: lines(document.querySelector('footer .g-brand-name')),
      headerHeight: head ? Math.round(head.getBoundingClientRect().height) : 0,
      overflow:
        document.documentElement.scrollWidth > window.innerWidth ||
        document.body.scrollWidth > window.innerWidth,
    };
  });
}

/**
 * @param {string} name a theme name
 * @param {string} dir its package folder
 * @param {any} playwright the Playwright module
 * @param {string[]} engines the engines to run
 * @param {(label: string, ok: boolean, detail?: string) => void} report the reporter
 * @returns {Promise<void>}
 */
async function checkNames(name, dir, playwright, engines, report) {
  const themeJson = JSON.parse(
    await readFile(path.join(dir, 'theme.json'), 'utf8'),
  );
  for (const entry of NAMES) {
    const site = await renderReaderSite(
      'Text.',
      async (buildInput) => {
        buildInput.publication.title = entry.title;
        buildInput.appearance.theme = themeJson.package;
      },
      themeJson.composition,
      undefined,
      dir,
    );
    const server = serve(site.outputDirectory);
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    const { port } = /** @type {import('node:net').AddressInfo} */ (
      server.address()
    );
    try {
      for (const engine of engines) {
        const browser = await playwright[engine].launch();
        try {
          for (const size of VIEWPORTS) {
            for (const colorScheme of SCHEMES) {
              const context = await browser.newContext({
                viewport: size,
                colorScheme,
              });
              await context.addInitScript(() => {
                try {
                  window.localStorage.setItem('gala:reader:guide:v1', '1');
                } catch {
                  // No storage.
                }
              });
              const page = await context.newPage();
              const where = `${name} ${engine} ${size.width} ${colorScheme} name "${entry.label}"`;
              await page.goto(`http://127.0.0.1:${port}/fixture-1/`);
              await page.waitForTimeout(500);
              const m = await nameLines(page);
              console.log(
                `INFO ${where}: header height ${m.headerHeight}, name lines header=${m.header?.lines ?? '-'} footer=${m.footer?.lines ?? '-'}`,
              );
              report(`${where}: no horizontal overflow`, !m.overflow);
              for (const place of ['header', 'footer']) {
                const f = m[place];
                // The reading view hides the page header and footer: nothing to measure.
                if (!f || f.lines === 0) continue;
                if (entry.short && !(entry.word && place === 'header')) {
                  report(
                    `${where}: whole, on one line, no break inside the word (${place})`,
                    f.lines === 1 && !f.wide,
                    `${f.lines} line(s)`,
                  );
                } else if (place === 'header') {
                  report(
                    `${where}: at most two lines, wrapped at spaces (${place})`,
                    f.height <= f.lineHeight * 2 + 2 && !f.wide,
                    `${Math.round(f.height)}px of ${Math.round(f.lineHeight)}px lines`,
                  );
                  const need = f.lineHeight * 2 + 64;
                  report(
                    `${where}: header height is what two name lines need`,
                    m.headerHeight <= Math.max(need, 76),
                    `${m.headerHeight}px, allowed ${Math.round(Math.max(need, 76))}px`,
                  );
                }
              }
              await context.close();
            }
          }
        } finally {
          await browser.close();
        }
      }
    } finally {
      server.close();
      await site.cleanup();
    }
  }
}

/**
 * @returns {Promise<void>}
 */
async function main() {
  shotsDirectory = option(process.argv.slice(2), 'shots')
    ? path.resolve(
        /** @type {string} */ (option(process.argv.slice(2), 'shots')),
      )
    : undefined;
  const argv = process.argv.slice(2);
  const require = createRequire(import.meta.url);
  const playwright = require(option(argv, 'playwright') ?? 'playwright');
  const engines = (option(argv, 'engines') ?? 'chromium')
    .split(',')
    .filter(Boolean);
  const names = (option(argv, 'themes') ?? THEMES.join(','))
    .split(',')
    .filter(Boolean);
  const root = path.resolve(
    option(argv, 'themes-root') ?? path.join(import.meta.dirname, '../../..'),
  );
  let failures = 0;
  /**
   * @param {string} label the fact
   * @param {boolean} ok whether it holds
   * @param {string} [detail] the measured values
   */
  const report = (label, ok, detail = '') => {
    if (!ok) failures += 1;
    console.log(
      `${ok ? 'PASS' : 'FAIL'} ${label}${detail ? ` (${detail})` : ''}`,
    );
  };
  for (const name of names) {
    const dir =
      name === 'storybook' && option(argv, 'storybook')
        ? path.resolve(/** @type {string} */ (option(argv, 'storybook')))
        : path.join(root, `theme-${name}`);
    if (!(await stat(dir).catch(() => null))) {
      console.log(`SKIP ${name}: no theme folder at ${dir}`);
      continue;
    }
    await checkTheme(name, dir, playwright, engines, report);
    await checkNames(name, dir, playwright, engines, report);
  }
  if (failures > 0) {
    console.log(`${failures} check(s) failed`);
    process.exitCode = 1;
  } else {
    console.log('all theme matrix checks passed');
  }
}

runIfMain(import.meta, main);
