/**
 * Reading view guard: build a short post with two writer page breaks under the
 * Reader composition, open it in Chromium, Firefox and WebKit at 1440x900 and
 * 390x780 (the picture story at 390x844) and print one PASS/FAIL fact per check: the page count, that the
 * `#page-N` address and the footer agree with each turn, and that every
 * paragraph can be read on some page (none clipped or hidden). Exits non-zero
 * on any failure. Prints facts only, never screenshots.
 *
 * Usage: `npm run reader:check` (needs `npx playwright install chromium
 * firefox webkit` once). `--engines=firefox,webkit` limits the engines and
 * `--playwright=/path/to/playwright` names another installed Playwright.
 *
 * The last scenario ("colour") builds the picture story and a library with the
 * Storybook theme's own files (`--theme=/path/to/theme-storybook`, default the
 * sibling worktree `../theme-storybook-storybook-feedback`; it is skipped with
 * a note when that folder is absent) and checks that a post picture and a
 * library cover are grey (`grayscale(1)`) by default and in their own colours
 * (`filter: none`, no filtered ancestor) with `appearance.mediaColor: "original"`.
 */

/* global document, window, NodeFilter, KeyboardEvent, performance */
import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import path from 'node:path';

import { setBody } from '../test/helpers/body-render.js';
import { buildTestPng } from '../test/helpers/media-fixtures.js';
import {
  addLibraryPosts,
  renderReaderSite,
} from '../test/helpers/reader-fixtures.js';
import { decodePng } from '../src/core/internal/media/png-codec.js';
import { runIfMain } from './run-if-main.mjs';

const ENGINES = ['chromium', 'firefox', 'webkit'];
const VIEWPORTS = [
  { name: '1440x900', width: 1440, height: 900 },
  { name: '390x780', width: 390, height: 780 },
];
const STORY_VIEWPORTS = [
  { name: '1440x900', width: 1440, height: 900 },
  { name: '390x844', width: 390, height: 844 },
];
const CONTENT_TYPES = new Map([
  ['.html', 'text/html; charset=utf-8'],
  ['.css', 'text/css; charset=utf-8'],
  ['.js', 'text/javascript; charset=utf-8'],
  ['.json', 'application/json'],
  ['.svg', 'image/svg+xml'],
  ['.xml', 'application/xml'],
]);
const POST = '/fixture-1/first-article/';
/** Three small sections with two page breaks (and no heading). */
const SMALL = [
  'Alpha paragraph, the opening.',
  '```pagebreak\n```',
  'Beta paragraph, after the first break.',
  '```pagebreak\n```',
  'Gamma paragraph, after the second break.',
].join('\n\n');
/** A long first part that fills several pages, one break, a short last part. */
const LONG = [
  ...Array.from(
    { length: 12 },
    (_, i) =>
      `Filler ${String(i).padStart(2, '0')}. ${'Words that fill the page and push the text on. '.repeat(9)}`,
  ),
  '```pagebreak\n```',
  'Tail paragraph, after the break.',
].join('\n\n');
/** Three sections that each open with a heading after a page break. */
const BREAK_HEAD = [
  'Alpha paragraph, the opening.',
  '```pagebreak\n```',
  '## Second part\n\nBeta paragraph, after the first break.',
  '```pagebreak\n```',
  '## Third part\n\nGamma paragraph, after the second break.',
].join('\n\n');
/** Six headings, each over one short paragraph, and no page break. */
const HEADINGS = Array.from(
  { length: 6 },
  (_, i) =>
    `## Heading ${i}\n\nPart ${String(i).padStart(2, '0')}. Short text.`,
).join('\n\n');
/**
 * A picture story: a title and a description, then six authored pages of one
 * picture and one short paragraph each, the last a video card (no poster, so
 * the first picture stands in), page breaks between them.
 */
const STORY = [
  ...Array.from(
    { length: 5 },
    (_, i) =>
      `![Pic ${i + 1}](assets/pic-${i + 1}.png)\n\nScene ${i + 1}. A short line for this picture.\n\n\`\`\`pagebreak\n\`\`\``,
  ),
  'Scene 6. The film.\n\n```video\nprovider: youtube\nid: dQw4w9WgXcQ\ntitle: The film\n```',
].join('\n\n');
const STORY_FILES = Array.from({ length: 5 }, (_, i) => ({
  path: `assets/pic-${i + 1}.png`,
  bytes: buildTestPng(640 + i, 360),
}));
const LABELS =
  /^(Alpha|Beta|Gamma|Tail|Filler \d\d|Part \d\d|Scene \d|Story subtitle)/;

const SCENARIOS = [
  {
    name: 'story',
    body: STORY,
    viewports: STORY_VIEWPORTS,
    pages: 6,
    /**
     * @param {any} buildInput the build input
     * @param {string} source the source directory
     */
    adjust: async (buildInput, source) => {
      await setBody(buildInput, source, 0, STORY, STORY_FILES);
      buildInput.content[0].frontmatter.description =
        'Story subtitle, a few words.';
    },
    words: [
      'Story subtitle',
      ...Array.from({ length: 6 }, (_, i) => `Scene ${i + 1}`),
    ],
    /**
     * @param {string[]} perPage the paragraphs on each page
     * @returns {boolean} whether each authored page is one screen page, the
     *   subtitle on the first, and none holds only the end links
     */
    startsPage: (perPage) =>
      perPage.every((text, i) => text.split('+').includes(`Scene ${i + 1}`)) &&
      perPage[0].startsWith('Story subtitle'),
    /**
     * @param {string[][]} pictures the pictures wholly on each page
     * @returns {boolean} whether picture N is on page N with its text
     */
    picturesOk: (pictures) =>
      [0, 1, 2, 3, 4].every((i) => pictures[i]?.join() === `Pic ${i + 1}`),
  },
  {
    name: 'small',
    body: SMALL,
    pages: 3,
    words: ['Alpha', 'Beta', 'Gamma'],
    /**
     * @param {string[]} perPage the paragraphs on each page
     * @returns {boolean} whether the part after the break starts its page
     */
    startsPage: (perPage) =>
      perPage.slice(0, 3).join('|') === 'Alpha|Beta|Gamma',
  },
  {
    name: 'break-head',
    body: BREAK_HEAD,
    pages: 3,
    words: ['Alpha', 'Beta', 'Gamma'],
    /**
     * @param {string[]} perPage the paragraphs on each page
     * @returns {boolean} whether each part starts its own page, none empty
     */
    startsPage: (perPage) =>
      perPage.slice(0, 3).join('|') === 'Alpha|Beta|Gamma',
  },
  {
    name: 'headings',
    body: HEADINGS,
    pages: 7,
    words: Array.from(
      { length: 6 },
      (_, i) => `Part ${String(i).padStart(2, '0')}`,
    ),
    /**
     * @param {string[]} perPage the paragraphs on each page
     * @returns {boolean} whether each heading starts its own page
     */
    startsPage: (perPage) =>
      perPage.slice(1, 7).join('|') ===
      Array.from(
        { length: 6 },
        (_, i) => `Part ${String(i).padStart(2, '0')}`,
      ).join('|'),
  },
  {
    name: 'long',
    // Text that wraps differently in each engine's fonts: only its own break is asserted.
    equalCounts: false,
    body: LONG,
    pages: 0,
    words: [
      ...Array.from(
        { length: 12 },
        (_, i) => `Filler ${String(i).padStart(2, '0')}`,
      ),
      'Tail',
    ],
    /**
     * @param {string[]} perPage the paragraphs on each page
     * @returns {boolean} whether the part after the break starts its page
     */
    startsPage: (perPage) => {
      const at = perPage.findIndex((text) => text.includes('Tail'));
      return at > 0 && perPage[at] === 'Tail';
    },
  },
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
 * Read the status line and every paragraph's visibility on the page now.
 *
 * @param {import('playwright').Page} page the page
 * @returns {Promise<{status: string, hash: string, seen: string[], pics: string[], filled: boolean}>} what it shows
 */
function readScreen(page) {
  return page.evaluate((source) => {
    const labels = new RegExp(source);
    const view = /** @type {HTMLElement} */ (
      document.querySelector('.g-reader-viewport')
    ).getBoundingClientRect();
    const seen = [];
    for (const p of document.querySelectorAll('.g-reader-flow p')) {
      const text = p.textContent ?? '';
      const word = labels.exec(text)?.[1];
      if (!word) continue;
      for (const r of p.getClientRects()) {
        if (
          r.width > 0 &&
          r.right > view.left + 1 &&
          r.left < view.right - 1 &&
          r.bottom > view.top &&
          r.top < view.bottom
        ) {
          seen.push(word);
          break;
        }
      }
    }
    // Whether any text or picture shows on this page.
    let filled = false;
    const flow = document.querySelector('.g-reader-flow');
    const walker = document.createTreeWalker(flow, NodeFilter.SHOW_TEXT);
    const range = document.createRange();
    for (
      let node = walker.nextNode();
      node && !filled;
      node = walker.nextNode()
    ) {
      if (!(node.textContent ?? '').trim()) continue;
      range.selectNodeContents(node);
      for (const r of range.getClientRects()) {
        if (r.width > 0 && r.right > view.left + 1 && r.left < view.right - 1) {
          filled = true;
          break;
        }
      }
    }
    for (const img of flow.querySelectorAll('img')) {
      const r = img.getBoundingClientRect();
      if (r.width > 0 && r.right > view.left + 1 && r.left < view.right - 1)
        filled = true;
    }
    const pics = [];
    for (const img of flow.querySelectorAll('img[alt^="Pic "]')) {
      const r = img.getBoundingClientRect();
      if (
        r.width > 0 &&
        r.left > view.left - 1 &&
        r.right < view.right + 1 &&
        r.top > view.top - 1 &&
        r.bottom < view.bottom + 1
      ) {
        pics.push(img.getAttribute('alt'));
      }
    }
    return {
      filled,
      pics,
      status:
        document.querySelector('.g-reader-foot span')?.textContent?.trim() ??
        '',
      hash: window.location.hash,
      seen,
    };
  }, LABELS.source);
}

/**
 * Walk from a picture to the root and name what filters it.
 *
 * @param {import('playwright').Page} page the page
 * @param {string} selector the picture
 * @returns {Promise<{found: boolean, filter: string, filtered: string[]}>} the
 *   picture's computed filter and every ancestor whose filter is not `none`
 */
function readFilter(page, selector) {
  return page.evaluate((query) => {
    const img = document.querySelector(query);
    if (!img) return { found: false, filter: '', filtered: [] };
    const filtered = [];
    for (let el = img.parentElement; el; el = el.parentElement) {
      const value = window.getComputedStyle(el).filter;
      if (value !== 'none') filtered.push(`${el.tagName}.${el.className}`);
    }
    return {
      found: true,
      filter: window.getComputedStyle(img).filter,
      filtered,
    };
  }, selector);
}

/**
 * The colour scenario: the same site with and without `mediaColor`.
 *
 * @param {any} playwright the Playwright module
 * @param {string[]} engines the engines to run
 * @param {(label: string, ok: boolean, detail?: string) => void} report the reporter
 * @param {string} themeDirectory the Storybook theme package folder
 * @returns {Promise<void>}
 */
async function colourScenario(playwright, engines, report, themeDirectory) {
  for (const mediaColor of [undefined, 'original']) {
    const site = await renderReaderSite(
      SMALL,
      async (buildInput, source) => {
        // The library posts copy the first post, so add them before the story.
        await addLibraryPosts(buildInput, source, 4);
        await setBody(buildInput, source, 0, STORY, STORY_FILES);
        if (mediaColor) buildInput.appearance.mediaColor = mediaColor;
      },
      undefined,
      undefined,
      themeDirectory,
    );
    const server = serve(site.outputDirectory);
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    const { port } = /** @type {import('node:net').AddressInfo} */ (
      server.address()
    );
    const expected = mediaColor ? 'none' : 'grayscale(1)';
    try {
      for (const engine of engines) {
        const browser = await playwright[engine].launch();
        try {
          const context = await browser.newContext({
            viewport: { width: 1440, height: 900 },
          });
          await context.addInitScript(() => {
            try {
              window.localStorage.setItem('gala:reader:guide:v1', '1');
            } catch {
              // No storage: the guide shows.
            }
          });
          const page = await context.newPage();
          const where = `colour ${engine} mediaColor=${mediaColor ?? 'absent'}`;
          await page.goto(`http://127.0.0.1:${port}${POST}`);
          await page.waitForSelector('html[data-gala-reader="on"]');
          await page.waitForTimeout(300);
          const post = await readFilter(
            page,
            '.g-reader-flow img[alt="Pic 1"]',
          );
          report(
            `${where}: post picture filter is ${expected}, no filtered ancestor`,
            post.found &&
              post.filter === expected &&
              (mediaColor ? post.filtered.length === 0 : true),
            `${post.filter} ancestors=${post.filtered.join(',') || '-'}`,
          );
          await page.goto(`http://127.0.0.1:${port}/fixture-1/`);
          await page.waitForSelector('.g-cover-picture img', {
            state: 'attached',
          });
          const cover = await readFilter(page, '.g-cover-picture img');
          report(
            `${where}: library cover filter is ${expected}, no filtered ancestor`,
            cover.found &&
              cover.filter === expected &&
              (mediaColor ? cover.filtered.length === 0 : true),
            `${cover.filter} ancestors=${cover.filtered.join(',') || '-'}`,
          );
          await context.close();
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
 * The first visit: no overlay exists, page 1 reads at once, and the one quiet
 * help line never takes a click.
 *
 * @param {any} playwright the Playwright module
 * @param {string[]} engines the engines to run
 * @param {(label: string, ok: boolean, detail?: string) => void} report the reporter
 * @returns {Promise<void>}
 */
async function firstVisitScenario(playwright, engines, report) {
  const site = await renderReaderSite(SMALL);
  const server = serve(site.outputDirectory);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = /** @type {import('node:net').AddressInfo} */ (
    server.address()
  );
  try {
    for (const engine of engines) {
      const browser = await playwright[engine].launch();
      try {
        for (const colorScheme of ['light', 'dark']) {
          const context = await browser.newContext({
            viewport: { width: 1440, height: 900 },
            colorScheme,
          });
          const page = await context.newPage();
          const where = `first visit ${engine} ${colorScheme}`;
          await page.goto(`http://127.0.0.1:${port}${POST}`);
          await page.waitForSelector('html[data-gala-reader="on"]');
          await page.waitForTimeout(400);
          const facts = await page.evaluate(() => {
            const hint = document.querySelector('.g-reader-hint');
            const box = hint ? hint.getBoundingClientRect() : null;
            const at = box
              ? document.elementFromPoint(
                  box.left + box.width / 2,
                  box.top + box.height / 2,
                )
              : null;
            return {
              overlays: document.querySelectorAll(
                '.g-reader-guide, .g-reader-zone',
              ).length,
              hint: hint ? (hint.textContent ?? '') : null,
              pointer: hint ? window.getComputedStyle(hint).pointerEvents : '',
              hit: at ? at === hint : null,
              x: box ? box.left + box.width / 2 : 0,
              y: box ? box.top + box.height / 2 : 0,
            };
          });
          report(`${where}: no overlay exists`, facts.overlays === 0);
          const first = await readScreen(page);
          report(
            `${where}: page 1 text is visible with no click`,
            first.seen.includes('Alpha') && first.status.includes('1 of'),
            first.status,
          );
          report(
            `${where}: one help line, never the target of a click`,
            Boolean(facts.hint) &&
              facts.pointer === 'none' &&
              facts.hit === false,
            `${facts.hint} pointer=${facts.pointer}`,
          );
          await page.mouse.click(facts.x, facts.y);
          await page.waitForTimeout(150);
          const after = await readScreen(page);
          report(
            `${where}: a click where the line is turns the page and removes it`,
            after.status.includes('2 of') &&
              (await page.locator('.g-reader-hint').count()) === 0,
            after.status,
          );
          await context.close();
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

/**
 * The video card in the picture story built with the theme's own files: the
 * player's card and every ancestor are unfiltered, the poster is in colour, a
 * post picture follows the token, and title and link share the card's edge.
 * (Does not set `mediaColor`.)
 *
 * @param {any} playwright the Playwright module
 * @param {string[]} engines the engines to run
 * @param {(label: string, ok: boolean, detail?: string) => void} report the reporter
 * @param {string} themeDirectory the Storybook theme package folder
 * @returns {Promise<void>}
 */
async function videoScenario(playwright, engines, report, themeDirectory) {
  const site = await renderReaderSite(
    SMALL,
    async (buildInput, source) => {
      await setBody(buildInput, source, 0, STORY, STORY_FILES);
    },
    undefined,
    undefined,
    themeDirectory,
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
        for (const colorScheme of ['light', 'dark']) {
          const context = await browser.newContext({
            viewport: { width: 1440, height: 900 },
            colorScheme,
          });
          await context.addInitScript(() => {
            try {
              window.localStorage.setItem('gala:reader:guide:v1', '1');
            } catch {
              // No storage: the hint shows, which changes nothing here.
            }
          });
          const page = await context.newPage();
          const where = `video ${engine} ${colorScheme}`;
          await page.goto(`http://127.0.0.1:${port}${POST}`);
          await page.waitForSelector('html[data-gala-reader="on"]');
          await page.waitForTimeout(300);
          const facts = await page.evaluate(() => {
            const card = document.querySelector(
              '.g-reader-flow figure.g-video',
            );
            const poster = document.querySelector('.g-video img');
            const pic = document.querySelector(
              '.g-reader-flow img[alt="Pic 1"]',
            );
            const filtered = [];
            for (let el = card; el; el = el.parentElement) {
              if (window.getComputedStyle(el).filter !== 'none') {
                filtered.push(`${el.tagName}.${el.className}`);
              }
            }
            const block = document.querySelector('.g-video .g-block');
            const title = document.querySelector('.g-video .g-block__title');
            const meta = document.querySelector('.g-video .g-block__meta');
            const play = document.querySelector('.g-video .g-block__play');
            const view = document
              .querySelector('.g-reader-viewport')
              ?.getBoundingClientRect();
            const b = block?.getBoundingClientRect();
            const t = title?.getBoundingClientRect();
            const m = meta?.getBoundingClientRect();
            const p = play?.getBoundingClientRect();
            return {
              found: Boolean(card && poster && pic && b && t && m && p && view),
              filtered,
              poster: poster ? window.getComputedStyle(poster).filter : '',
              pic: pic ? window.getComputedStyle(pic).filter : '',
              titleX: t ? Math.round(t.left) : -1,
              metaX: m ? Math.round(m.left) : -2,
              inset: b && t ? Math.round(t.left - b.left) : -1,
              width: b ? Math.round(b.width) : 0,
              column: view ? Math.round(view.width) : 0,
              play: p ? Math.round(Math.min(p.width, p.height)) : 0,
              round: play ? window.getComputedStyle(play).borderRadius : '',
            };
          });
          report(
            `${where}: the card, the poster and a picture were found`,
            facts.found,
          );
          report(
            `${where}: the video card and every ancestor have filter none`,
            facts.filtered.length === 0,
            facts.filtered.join(',') || '-',
          );
          report(
            `${where}: the poster has filter none`,
            facts.poster === 'none',
            facts.poster,
          );
          report(
            `${where}: a post picture is grey (grayscale(1))`,
            facts.pic === 'grayscale(1)',
            facts.pic,
          );
          report(
            `${where}: title and link share one left edge, at the card's edge`,
            facts.titleX === facts.metaX &&
              facts.inset >= 0 &&
              facts.inset <= 32,
            `title=${facts.titleX} link=${facts.metaX} inset=${facts.inset}`,
          );
          report(
            `${where}: the card spans the text column`,
            Math.abs(facts.width - facts.column) <= 2,
            `${facts.width} of ${facts.column}`,
          );
          report(
            `${where}: the play button is round and at least 56 px`,
            facts.play >= 56 && facts.round === '50%',
            `${facts.play}px ${facts.round}`,
          );
          await context.close();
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

/** Text-only paragraphs that split across pages. */
const PAINT_POST = Array.from(
  { length: 40 },
  (_, i) =>
    `Paragraph ${i}. ${'Plain words that run on and on across the page so a paragraph splits. '.repeat(8)}`,
).join('\n\n');
/** Three hundred short paragraphs, for the page-turn timing. */
const MANY_POST = Array.from(
  { length: 300 },
  (_, i) =>
    `Line ${i}. ${'Words for the page turn timing that wrap onto two lines or three. '.repeat(2)}`,
).join('\n\n');

/**
 * @param {Buffer} png a screenshot
 * @returns {{top: number, bottom: number}} the ink in the top and the bottom
 *   fifth of it (pixels unlike the top-left pixel)
 */
function inkBands(png) {
  const { width, height, rgba } = decodePng(png, 'screenshot.png');
  const bpp = rgba.length / (width * height);
  const bg = [rgba[0], rgba[1], rgba[2]];
  /**
   * @param {number} from first row
   * @param {number} to row after the last
   * @returns {number} the differing pixels
   */
  const count = (from, to) => {
    let n = 0;
    for (let y = from; y < to; y += 1) {
      for (let x = 0; x < width; x += 1) {
        const at = (y * width + x) * bpp;
        const d =
          Math.abs(rgba[at] - bg[0]) +
          Math.abs(rgba[at + 1] - bg[1]) +
          Math.abs(rgba[at + 2] - bg[2]);
        if (d > 90) n += 1;
      }
    }
    return n;
  };
  const band = Math.floor(height / 5);
  return { top: count(0, band), bottom: count(height - band, height) };
}

/**
 * Text must paint on every page, including both halves of a paragraph that
 * splits across two pages, and on a page reached by going forward then back.
 *
 * @param {any} playwright the Playwright module
 * @param {string[]} engines the engines to run
 * @param {(label: string, ok: boolean, detail?: string) => void} report the reporter
 * @param {string} themeDirectory the Storybook theme package folder
 * @returns {Promise<void>}
 */
async function paintScenario(playwright, engines, report, themeDirectory) {
  const site = await renderReaderSite(
    PAINT_POST,
    undefined,
    undefined,
    undefined,
    themeDirectory,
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
        for (const colorScheme of ['light', 'dark']) {
          const context = await browser.newContext({
            viewport: { width: 1440, height: 900 },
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
          await page.goto(`http://127.0.0.1:${port}${POST}`);
          await page.waitForSelector('html[data-gala-reader="on"]');
          await page.waitForTimeout(500);
          /**
           * @param {string} label the moment
           * @returns {Promise<void>}
           */
          const look = async (label) => {
            await page.waitForTimeout(120);
            const ink = inkBands(
              await page.locator('.g-reader-viewport').screenshot(),
            );
            report(
              `paint ${engine} ${colorScheme} ${label}: ink at the top and the bottom of the page`,
              ink.top > 200 && ink.bottom > 200,
              `top=${ink.top} bottom=${ink.bottom}`,
            );
          };
          await look('page 1');
          for (let n = 2; n <= 4; n += 1) {
            await page.keyboard.press('ArrowRight');
            await look(`page ${n}`);
          }
          await page.keyboard.press('ArrowLeft');
          await look('page 3 after forward then back');
          await page.keyboard.press('ArrowLeft');
          await page.keyboard.press('ArrowLeft');
          await page.keyboard.press('ArrowRight');
          await look('page 2 after back then forward');
          await context.close();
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

/**
 * Median time of 30 page turns on a 300 paragraph post, per theme folder.
 * Facts only (not pass or fail), unless the second is over 1.5 times the first.
 *
 * @param {any} playwright the Playwright module
 * @param {string[]} engines the engines to run
 * @param {(label: string, ok: boolean, detail?: string) => void} report the reporter
 * @param {string} before the older theme package folder
 * @param {string} after the theme package folder to compare
 * @returns {Promise<void>}
 */
async function timingScenario(playwright, engines, report, before, after) {
  /** @type {Map<string, Map<string, number>>} */
  const medians = new Map();
  for (const [name, dir] of [
    ['before', before],
    ['after', after],
  ]) {
    const site = await renderReaderSite(
      MANY_POST,
      undefined,
      undefined,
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
          const context = await browser.newContext({
            viewport: { width: 1440, height: 900 },
          });
          await context.addInitScript(() => {
            try {
              window.localStorage.setItem('gala:reader:guide:v1', '1');
            } catch {
              // No storage.
            }
          });
          const page = await context.newPage();
          const times = [];
          for (let run = 0; run < 5; run += 1) {
            await page.goto(`http://127.0.0.1:${port}${POST}`);
            await page.waitForSelector('html[data-gala-reader="on"]');
            await page.waitForTimeout(500);
            times.push(
              await page.evaluate(async () => {
                const frame = () =>
                  new Promise((resolve) =>
                    window.requestAnimationFrame(() =>
                      window.requestAnimationFrame(resolve),
                    ),
                  );
                const start = performance.now();
                for (let i = 0; i < 30; i += 1) {
                  document.dispatchEvent(
                    new KeyboardEvent('keydown', {
                      key: 'ArrowRight',
                      bubbles: true,
                    }),
                  );
                  await frame();
                }
                return performance.now() - start;
              }),
            );
          }
          times.sort((a, b) => a - b);
          const byEngine = medians.get(engine) ?? new Map();
          byEngine.set(name, times[2]);
          medians.set(engine, byEngine);
          await context.close();
        } finally {
          await browser.close();
        }
      }
    } finally {
      server.close();
      await site.cleanup();
    }
  }
  for (const [engine, byName] of medians) {
    const a = byName.get('before') ?? 0;
    const b = byName.get('after') ?? 0;
    report(
      `timing ${engine}: 30 page turns on 300 paragraphs, median of 5 (ms)`,
      b <= a * 1.5,
      `before=${Math.round(a)} after=${Math.round(b)} ratio=${(b / a).toFixed(2)}`,
    );
  }
}

/**
 * @returns {Promise<void>}
 */
async function main() {
  const argv = process.argv.slice(2);
  const require = createRequire(import.meta.url);
  const playwright = require(option(argv, 'playwright') ?? 'playwright');
  const engines = (option(argv, 'engines') ?? ENGINES.join(','))
    .split(',')
    .filter(Boolean);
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
  /** @type {Map<string, string[]>} */
  const counts = new Map();
  for (const scenario of SCENARIOS) {
    const site = await renderReaderSite(scenario.body, scenario.adjust);
    const server = serve(site.outputDirectory);
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    const { port } = /** @type {import('node:net').AddressInfo} */ (
      server.address()
    );
    try {
      for (const engine of engines) {
        const browser = await playwright[engine].launch();
        try {
          for (const size of scenario.viewports ?? VIEWPORTS) {
            const context = await browser.newContext({
              viewport: { width: size.width, height: size.height },
            });
            await context.addInitScript(() => {
              try {
                window.localStorage.setItem('gala:reader:guide:v1', '1');
              } catch {
                // No storage: the guide shows and the check fails loudly.
              }
            });
            const page = await context.newPage();
            await page.goto(`http://127.0.0.1:${port}${POST}`);
            await page.waitForSelector('html[data-gala-reader="on"]');
            await page.waitForTimeout(400);
            const where = `${scenario.name} ${engine} ${size.name}`;
            const first = await readScreen(page);
            const total = Number(/of (\d+)/.exec(first.status)?.[1] ?? 0);
            const key = `${scenario.name} ${size.name}`;
            counts.set(key, [...(counts.get(key) ?? []), `${engine}=${total}`]);
            if (scenario.pages) {
              report(
                `${where}: page count`,
                total === scenario.pages,
                first.status,
              );
            }
            let empty = first.filled ? 0 : 1;
            const reached = new Set(first.seen);
            const perPage = [first.seen.join('+')];
            const pictures = [first.pics];
            let turnsOk = total > 1;
            for (let n = 2; n <= total; n += 1) {
              await page.keyboard.press('ArrowRight');
              await page.waitForTimeout(100);
              const screen = await readScreen(page);
              if (
                !screen.status.includes(`${n} of ${total}`) ||
                screen.hash !== `#page-${n}`
              ) {
                turnsOk = false;
              }
              if (!screen.filled) empty += 1;
              for (const word of screen.seen) reached.add(word);
              perPage.push(screen.seen.join('+'));
              pictures.push(screen.pics);
            }
            report(
              `${where}: each turn agrees with footer and #page-N`,
              turnsOk,
            );
            report(`${where}: no page is empty`, empty === 0, `${empty} empty`);
            report(
              `${where}: every paragraph is reachable`,
              scenario.words.every((word) => reached.has(word)),
              `${reached.size} of ${scenario.words.length}`,
            );
            report(
              `${where}: the part after a break starts its own page`,
              scenario.startsPage(perPage),
              perPage.join('|'),
            );
            if (scenario.picturesOk) {
              report(
                `${where}: each picture is whole, on the page of its text`,
                scenario.picturesOk(pictures),
                pictures.map((list) => list.join('+') || '-').join('|'),
              );
            }
            await context.close();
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
  await firstVisitScenario(playwright, engines, report);
  const themeDirectory = path.resolve(
    option(argv, 'theme') ??
      path.join(
        import.meta.dirname,
        '../../theme-storybook-storybook-feedback',
      ),
  );
  if (await stat(themeDirectory).catch(() => null)) {
    await videoScenario(playwright, engines, report, themeDirectory);
    await paintScenario(playwright, engines, report, themeDirectory);
    const older = option(argv, 'timing-before');
    if (older) {
      await timingScenario(
        playwright,
        engines,
        report,
        path.resolve(older),
        themeDirectory,
      );
    }
    await colourScenario(playwright, engines, report, themeDirectory);
  } else {
    console.log(`SKIP colour scenario: no theme folder at ${themeDirectory}`);
  }
  for (const [key, list] of counts) {
    if (key.startsWith('long ')) continue;
    const numbers = new Set(list.map((entry) => entry.split('=')[1]));
    report(
      `${key}: equal page count in every engine`,
      numbers.size === 1,
      list.join(' '),
    );
  }
  if (failures > 0) {
    console.log(`${failures} check(s) failed`);
    process.exitCode = 1;
  } else {
    console.log('all reader page-break checks passed');
  }
}

runIfMain(import.meta, main);
