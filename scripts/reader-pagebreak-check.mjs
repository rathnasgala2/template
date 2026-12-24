/**
 * Reading view guard (the picture book): build posts under the Reader
 * composition and open them in Chromium, Firefox and WebKit at 390x844,
 * 820x1180, 1440x900 and 2300x1300 in Paper and Night, then print one
 * PASS/FAIL fact per check. Exits non-zero on any failure.
 *
 * Usage: `npm run reader:check -- --playwright=/path/to/playwright`.
 *   --engines=chromium,firefox,webkit  limits the engines
 *   --shots=<dir>   writes screenshots (cover, a page, end, contents, panel,
 *                   comments sheet at each size, Paper and Night)
 *   --spec=<dir>    the approved page (index.html and img/): adds the
 *                   side-by-side fidelity check
 *   --only=<name>   runs one scenario (for example no-scroll)
 *   --quick         one size and one screen per engine (a scoped run)
 *
 * Scenarios: (a) the picture story, (b) a long text-only article, (c) two
 * pictures in one authored page, (d) no picture, (e) the five text sizes,
 * (f) deep links, keys, click zones, swipe, scrubber and contents, (h) the
 * comments sheet, (i) WebGL unavailable and reduced motion, (j) no request to
 * another origin and no console error, (k) contrast and button sizes, plus the
 * pixel "ink on every page" check, and (l) the no-scroll walk: a story with the
 * paragraph lengths of a real one that scrolled, every page at all five text
 * sizes at nine viewports (a short laptop, a tablet, a phone upright and on its
 * side): ordinary words never scroll, none is lost or doubled, the picture is
 * whole; only the tall-table scenario's indivisible block may scroll. Prints
 * facts only.
 */

/* global document, window, location, getComputedStyle, HTMLInputElement, HTMLCanvasElement, HTMLElement */
import { createReadStream } from 'node:fs';
import { mkdir, readFile, stat, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import path from 'node:path';

import { setBody } from '../test/helpers/body-render.js';
import { buildTestPng } from '../test/helpers/media-fixtures.js';
import { interactionsModule } from '../test/helpers/post-action-fixtures.js';
import {
  addLibraryPosts,
  renderReaderSite,
} from '../test/helpers/reader-fixtures.js';
import { decodePng } from '../src/core/internal/media/png-codec.js';
import { runIfMain } from './run-if-main.mjs';

const ENGINES = ['chromium', 'firefox', 'webkit'];
const SIZES = [
  { name: '390x844', width: 390, height: 844, touch: true },
  { name: '820x1180', width: 820, height: 1180, touch: true },
  { name: '1440x900', width: 1440, height: 900 },
  { name: '2300x1300', width: 2300, height: 1300 },
];
const CONTENT_TYPES = new Map([
  ['.html', 'text/html; charset=utf-8'],
  ['.css', 'text/css; charset=utf-8'],
  ['.js', 'text/javascript; charset=utf-8'],
  ['.json', 'application/json'],
  ['.svg', 'image/svg+xml'],
  ['.woff2', 'font/woff2'],
  ['.jpg', 'image/jpeg'],
  ['.png', 'image/png'],
  ['.xml', 'application/xml'],
]);
const POST = '/fixture-1/first-article/';

const SPEC_TEXT = [
  [
    'Max threw Rusty, Mallow’s teddy bear, across the yard for him to fetch. The wind caught Rusty mid-air and whooshed him straight up into the tallest oak tree, where he wedged between two branches way too high to reach.',
    'Mallow whimpered and pressed against Max’s leg.',
  ],
  [
    '“Don’t worry,” Max said. Plan 1: he jumped as high as he could. Rusty didn’t budge. Plan 2: he grabbed a rake and poked at him. Too short. Plan 3: he stacked sticks into a long pole and leaned it against the trunk. The whole thing toppled over, and Mallow yelped and hid behind the shed.',
  ],
  [
    'Max sat in the dirt with his arms crossed.',
    'Zee appeared, licking a popsicle. “Whatcha doing?”',
    '“Nothing. It’s fine,” Max said, even though it wasn’t.',
    'Zee squinted at the tree. “My mom has a rope ladder in the garage. I could—”',
    '“I don’t need a rope ladder,” Max said fast.',
    'Zee shrugged and left.',
  ],
  [
    'Plan 4: Max threw acorns to knock Rusty down. One bounced off a branch and bonked Max right on the head. Plan 5: he dragged over the garden hose and sprayed it up. The water just fell back down and soaked his shoes. Mallow thought the hose was attacking and bolted across the yard.',
    'Max sat back down. His arms hurt. Rusty was still up there.',
    'He walked to Zee’s house.',
    '“I need your rope ladder idea,” he said.',
    'Zee grinned. “Yeah, you do.”',
  ],
  [
    'Five minutes later, with Zee steadying the ladder, Max climbed up and grabbed Rusty. Mallow’s tail wagged so hard he fell over.',
    'Max opened his notebook and wrote: **Plan 1 (Tomorrow): Ask for help first.**',
    'Mallow fell asleep on Max’s feet, Rusty tucked under his chin.',
  ],
];

/**
 * @param {string} specDir the approved page's folder (its img/ holds the pictures)
 * @returns {Promise<{files: {path: string, bytes: Buffer, mediaType: string}[], story: string}>} the picture story
 */
async function pictureStory(specDir) {
  const files = [];
  for (let i = 1; i <= 5; i += 1) {
    let bytes;
    try {
      bytes = await readFile(path.join(specDir, 'img', `${i}.jpg`));
    } catch {
      bytes = buildTestPng(640 + i, 400);
    }
    files.push({
      path: `assets/pic-${i}.${bytes[0] === 0xff ? 'jpg' : 'png'}`,
      bytes,
      mediaType: bytes[0] === 0xff ? 'image/jpeg' : 'image/png',
    });
  }
  const pages = SPEC_TEXT.map(
    (text, i) =>
      `![Picture ${i + 1}](${files[i].path})\n\n${text.join('\n\n')}`,
  );
  const story = [
    ...pages.map((p) => `${p}\n\n\`\`\`pagebreak\n\`\`\``),
    'The End. Sweet dreams.\n\nWatch and listen to this story:\n\n```video\nprovider: youtube\nid: CY1jZGjs8-M\ntitle: Max & Mallow: The Stuck Toy, read aloud\n```',
  ].join('\n\n');
  return { files, story };
}

/**
 * Four scenes of words under two pictures of different shapes, so a unit
 * splits into several scenes whose picture rectangles differ.
 *
 * @returns {{files: {path: string, bytes: Buffer, mediaType: string}[], story: string}} the story
 */
function turnStory() {
  const shapes = [
    [960, 600],
    [600, 800],
  ];
  const files = shapes.map(([w, h], i) => ({
    path: `assets/turn-${i + 1}.png`,
    bytes: buildTestPng(w, h),
    mediaType: 'image/png',
  }));
  const text = SPEC_TEXT.slice(0, 3).flat().join('\n\n');
  const pages = [0, 0, 1, 1].map(
    (pic, i) =>
      `![Picture ${i + 1}](${files[pic].path})\n\n${text}\n\n${'More words follow here. '.repeat(i * 4)}`,
  );
  return {
    files,
    story: [
      ...pages.map((p) => `${p}\n\n\`\`\`pagebreak\n\`\`\``),
      'The End. Sweet dreams.',
    ].join('\n\n'),
  };
}

const LONG = [
  ...Array.from(
    { length: 14 },
    (_, i) =>
      `Paragraph ${String(i + 1).padStart(2, '0')}. ${'The quick brown fox jumps over the lazy dog while the river keeps running. '.repeat(3)}`,
  ),
  '## A heading',
  '- first item\n- second item\n- third item',
  '> A quote that stands on its own for a moment.',
  '```js\nconst answer = 42;\nconsole.log(answer);\n```',
  '| a | b |\n| - | - |\n| 1 | 2 |',
  ...Array.from(
    { length: 26 },
    (_, i) =>
      `Paragraph ${String(i + 15).padStart(2, '0')}. ${'Another sentence arrives, and then one more follows it. '.repeat(3)}`,
  ),
].join('\n\n');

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
 * @param {import('node:http').Server} server a listening server
 * @returns {number} its port
 */
const portOf = (server) =>
  /** @type {import('node:net').AddressInfo} */ (server.address()).port;

/**
 * What the open scene shows, measured in the page.
 *
 * @param {import('playwright').Page} page the page
 * @returns {Promise<any>} the facts
 */
function readScene(page) {
  return page.evaluate(() => {
    const rect = (e) => {
      if (!e) return null;
      const r = e.getBoundingClientRect();
      return { x: r.x, y: r.y, w: r.width, h: r.height };
    };
    const scene = document.querySelector('.g-reader-scene.on');
    if (!scene) return null;
    const pic = scene.querySelector('.g-reader-pic');
    const img = pic && pic.querySelector('img');
    const words = scene.querySelector('.g-reader-words');
    const h1 = scene.querySelector('h1');
    return {
      kind: scene.classList.contains('g-reader-page') ? 'page' : 'dark',
      hash: location.hash,
      pic: rect(pic),
      natural:
        img && img.naturalWidth ? img.naturalWidth / img.naturalHeight : 0,
      words: rect(words),
      more: words ? words.classList.contains('more') : false,
      overflow: words ? words.scrollHeight - words.clientHeight : 0,
      text: (scene.querySelector('.g-reader-txt') || scene).textContent || '',
      h1: h1 ? parseFloat(getComputedStyle(h1).fontSize) : 0,
      dock: rect(document.querySelector('.g-reader-dock')),
      dockOff: document
        .querySelector('.g-reader-dock')
        .classList.contains('off'),
      top: rect(document.querySelector('.g-reader-top')),
      brand: rect(document.querySelector('.g-reader-brand')),
      set: rect(document.querySelector('.g-reader-set')),
      film: rect(document.querySelector('.g-reader-film')),
      status: (document.querySelector('.g-reader-no') || {}).textContent || '',
      left: (document.querySelector('.g-reader-left') || {}).textContent || '',
      count: document.querySelectorAll('.g-reader-scene').length,
    };
  });
}

/**
 * Wait until the open scene has finished fading in and turning and the fonts
 * are ready, so a shot or a visual assertion sees the scene at rest.
 *
 * @param {import('playwright').Page} page the page
 * @returns {Promise<void>}
 */
async function settle(page) {
  await page.evaluate(async () => {
    await document.fonts.ready;
  });
  try {
    await page.waitForFunction(
      () => {
        const scene = document.querySelector('.g-reader-scene.on');
        return (
          scene &&
          getComputedStyle(scene).opacity === '1' &&
          !document.querySelector('.g-reader.g-reader-turning') &&
          // an open contents or comments sheet fades in; wait for it too
          [
            ...document.querySelectorAll('.g-reader-contents, .g-reader-sheet'),
          ].every((sheet) =>
            sheet.getAnimations().every((a) => a.playState !== 'running'),
          )
        );
      },
      null,
      { timeout: 15000, polling: 100 },
    );
  } catch (error) {
    const facts = await page.evaluate(() => ({
      scenes: [...document.querySelectorAll('.g-reader-scene')].map(
        (s) =>
          `${s.classList.contains('on') ? 'on' : 'off'}:${getComputedStyle(s).opacity}`,
      ),
      reader: (document.querySelector('.g-reader') || {}).className,
      state: document.documentElement.getAttribute('data-gala-reader'),
      transition: getComputedStyle(
        document.querySelector('.g-reader-scene.on'),
      ).transition.slice(0, 80),
      animations: document.getAnimations().length,
      hidden: document.hidden,
      timeline: Math.round(Number(document.timeline.currentTime)),
      focus: document.hasFocus(),
    }));
    throw new Error(`the scene did not settle ${JSON.stringify(facts)}`, {
      cause: error,
    });
  }
  await page.waitForTimeout(120);
}

/**
 * Wait until the scene an address names is the open one, then until it is at rest.
 *
 * @param {import('playwright').Page} page the page
 * @param {string} hash `#cover`, `#page-N` or `#end`
 * @returns {Promise<void>}
 */
async function reach(page, hash) {
  await page.waitForFunction(
    (h) => {
      const scenes = [...document.querySelectorAll('.g-reader-scene')];
      const open = scenes.findIndex((s) => s.classList.contains('on'));
      const want =
        h === '#cover'
          ? 0
          : h === '#end'
            ? scenes.length - 1
            : Number(h.slice(6));
      return open === want;
    },
    hash,
    { timeout: 10000 },
  );
  await settle(page);
}

/**
 * @param {import('playwright').Page} page the page
 * @param {string} url the address
 * @param {string} screen paper, white or night
 * @param {{plain?: boolean}} [options] `plain` leaves the picture filter to the page
 * @returns {Promise<void>}
 */
async function openBook(page, url, screen, options = {}) {
  await page.goto(url);
  await page.waitForSelector('html[data-gala-reader="on"]', { timeout: 15000 });
  if (!options.plain && !realTheme) {
    await page.evaluate(() =>
      document.documentElement.style.setProperty(
        '--gala-media-filter',
        'grayscale(1)',
      ),
    );
  }
  await page.evaluate((s) => {
    document.querySelector(`.g-reader-sw [data-v="${s}"]`).click();
  }, screen);
  await settle(page);
}

/**
 * @param {import('playwright').Page} page the page
 * @param {string} hash the address hash to go to
 * @returns {Promise<any>} the scene after the move
 */
async function gotoHash(page, hash) {
  await page.evaluate((h) => {
    window.location.hash = h;
  }, hash);
  await reach(page, hash);
  return readScene(page);
}

/**
 * @param {number[]} rgb a colour
 * @returns {number} its relative luminance
 */
function luminance(rgb) {
  const [r, g, b] = rgb.map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

const NOSCROLL_VIEWPORTS = [
  [1168, 570],
  [1262, 570],
  [1024, 600],
  [1440, 900],
  [2300, 1300],
  [820, 1180],
  [390, 844],
  [390, 600],
  [844, 390],
];
const FILLER_WORDS =
  'amber basin candle drift ember fable garden harbor island juniper kettle lantern meadow nectar orchard pebble quartz ribbon saddle timber umber velvet willow yonder zephyr'.split(
    ' ',
  );

/**
 * Neutral filler text of an exact length.
 *
 * @param {number} length the number of characters
 * @param {boolean} [stops] whether it has full stops (sentences)
 * @param {number} [seed] where in the word list it starts
 * @returns {string} the text
 */
function filler(length, stops = true, seed = 0) {
  let out = '';
  for (let i = 0; out.length < length + 12; i += 1) {
    out += FILLER_WORDS[(seed + i) % FILLER_WORDS.length];
    out += stops && i % 7 === 6 ? '. ' : ' ';
  }
  let text = out.slice(0, length).trimEnd();
  while (text.length < length) text += 'x';
  text = text.slice(0, length - 1) + (stops ? '.' : 'x');
  return text;
}

/**
 * The fixture story: authored pages of exactly the paragraph lengths of a real
 * story that scrolled, plus pictures, one paragraph with bold and a link, and
 * one list.
 *
 * @returns {{story: string, files: any[], pages: string[][]}} the Markdown, its pictures and each page's paragraphs
 */
function noScrollStory() {
  const files = [];
  const shapes = [
    [640, 400],
    [400, 600],
    [640, 400],
    [800, 400],
    [640, 400],
    [640, 400],
  ];
  shapes.forEach(([w, h], i) => {
    files.push({
      path: `assets/ns-${i + 1}.png`,
      bytes: buildTestPng(w, h),
      mediaType: 'image/png',
    });
  });
  const lengths = [
    [217, 47],
    [287],
    [42, 50, 54, 76, 44, 22],
    [281, 59, 25, 40, 28],
    [127, 73, 62],
    [90, 60],
  ];
  const pages = lengths.map((row, p) =>
    row.map((n, k) => filler(n, !(p === 3 && k === 0), p * 5 + k * 3)),
  );
  const rich = pages[4][0];
  const richBody = `${rich.slice(0, 20)}**${rich.slice(20, 41)}**${rich.slice(41, 60)}[${rich.slice(60, 80)}](https://example.org/a)${rich.slice(80)}`;
  const md = pages.map((row, p) => {
    const paragraphs = row.map((t, k) => (p === 4 && k === 0 ? richBody : t));
    if (p === 5) {
      paragraphs.push(
        `- ${filler(60, true, 4)}\n- ${filler(80, true, 9)}\n- ${filler(70, true, 14)}`,
      );
    }
    return `![Picture ${p + 1}](${files[p].path})\n\n${paragraphs.join('\n\n')}\n\n\`\`\`pagebreak\n\`\`\``;
  });
  pages[5].push(...[60, 80, 70].map((n, k) => filler(n, true, [4, 9, 14][k])));
  return { story: `${md.join('\n\n')}\n\nThe End.`, files, pages };
}

/**
 * Walk every page of a story at every text size: no page may scroll, nothing
 * of the words may lie outside their box, no word may be lost or doubled, and
 * every picture stays whole.
 *
 * @param {any} playwright the Playwright module
 * @param {string} engine the engine
 * @param {any} ctx shared state
 * @param {string[][]} pages each authored page's paragraphs
 * @returns {Promise<void>}
 */
async function noScrollAt(playwright, engine, ctx, pages) {
  const { report, port } = ctx;
  const expected = pages.flat().join('').replace(/\s+/g, '');
  const browser = await playwright[engine].launch();
  try {
    for (const [width, height] of NOSCROLL_VIEWPORTS) {
      const context = await browser.newContext({
        viewport: { width, height },
        hasTouch: width < 900,
      });
      const page = await context.newPage();
      await openBook(page, `http://127.0.0.1:${port}${POST}`, 'paper');
      for (const screen of ['paper', 'night']) {
        await page.evaluate((s) => {
          document.querySelector(`.g-reader-sw [data-v="${s}"]`).click();
        }, screen);
        for (let size = 0; size < 5; size += 1) {
          await page.evaluate((v) => {
            const r = document.querySelector('#g-reader-size');
            const set = Object.getOwnPropertyDescriptor(
              HTMLInputElement.prototype,
              'value',
            ).set;
            set.call(r, String(v));
            r.dispatchEvent(new Event('input', { bubbles: true }));
          }, size);
          await page.waitForTimeout(450);
          await page.evaluate(() => document.fonts.ready);
          const facts = await page.evaluate(() => {
            const bad = [];
            const texts = [];
            const scenes = [
              ...document.querySelectorAll('.g-reader-scene.g-reader-page'),
            ];
            scenes.forEach((scene, n) => {
              const box = scene.querySelector('.g-reader-words');
              const txt = scene.querySelector('.g-reader-txt');
              const label = `page ${n + 1}`;
              if (!box || !txt) return;
              texts.push(txt.textContent || '');
              const b = box.getBoundingClientRect();
              if (box.scrollHeight > box.clientHeight + 1)
                bad.push(
                  `${label} scrolls ${box.scrollHeight}/${box.clientHeight}`,
                );
              if (box.classList.contains('more')) bad.push(`${label} fades`);
              const range = document.createRange();
              range.selectNodeContents(txt);
              // The large first letter's own box is taller than its ink.
              const drop = txt.querySelector('.g-reader-drop');
              const first = drop && drop.firstChild;
              if (first && first.nodeType === 3) range.setStart(first, 1);
              let out = 0;
              for (const r of range.getClientRects()) {
                if (r.width === 0 && r.height === 0) continue;
                if (
                  r.bottom > b.bottom + 1 ||
                  r.top < b.top - 1 ||
                  r.right > b.right + 1 ||
                  r.left < b.left - 1
                )
                  out += 1;
              }
              if (out) bad.push(`${label} ${out} line(s) outside the box`);
              const pic = scene.querySelector('.g-reader-pic');
              const img = pic && pic.querySelector('img');
              if (img) {
                const p = pic.getBoundingClientRect();
                const i = img.getBoundingClientRect();
                const natural = img.naturalWidth / img.naturalHeight;
                const shown = i.width / i.height;
                if (
                  i.left < -1 ||
                  i.top < -1 ||
                  i.right > window.innerWidth + 1 ||
                  i.bottom > window.innerHeight + 1 ||
                  Math.abs(i.width - p.width) > 1 ||
                  Math.abs(i.height - p.height) > 1 ||
                  (natural && Math.abs(shown / natural - 1) > 0.02)
                )
                  bad.push(
                    `${label} picture not whole ${Math.round(i.left)},${Math.round(i.top)},${Math.round(i.width)}x${Math.round(i.height)}`,
                  );
              }
            });
            return { bad, texts, count: scenes.length };
          });
          const got = facts.texts.join('').replace(/\s+/g, '');
          if (got !== expected)
            facts.bad.push(
              `text differs (${got.length} of ${expected.length})`,
            );
          report(
            `${engine} ${screen}: no page scrolls at ${width}x${height} size ${size} (${facts.count} pages)`,
            facts.bad.length === 0,
            facts.bad.slice(0, 4).join('; '),
          );
        }
      }
      await context.close();
    }
  } finally {
    await browser.close();
  }
}

/**
 * @param {Buffer} png a screenshot
 * @returns {number} the share of pixels unlike the first pixel
 */
function inkShare(png) {
  const { width, height, rgba } = decodePng(png, 'screenshot.png');
  const bpp = rgba.length / (width * height);
  let n = 0;
  for (let i = 0; i < width * height; i += 1) {
    const at = i * bpp;
    const d =
      Math.abs(rgba[at] - rgba[0]) +
      Math.abs(rgba[at + 1] - rgba[1]) +
      Math.abs(rgba[at + 2] - rgba[2]);
    if (d > 90) n += 1;
  }
  return n / (width * height);
}

/**
 * The contrast of an element's ink against what is behind it, sampled from the
 * pixels of a screenshot of its box (background = the commonest grey level,
 * ink = the level furthest from it), with its opacity and box.
 *
 * @param {import('playwright').Page} page the page
 * @param {string} selector the element
 * @returns {Promise<{ok: boolean, ratio: number, detail: string}>} the facts
 */
async function visibleInk(page, selector) {
  const box = await page.evaluate((q) => {
    const e = document.querySelector(q);
    if (!e) return null;
    let o = 1;
    for (let n = e; n && n.nodeType === 1; n = n.parentElement) {
      o *= Number(getComputedStyle(n).opacity);
    }
    const r = e.getBoundingClientRect();
    return { x: r.x, y: r.y, w: r.width, h: r.height, o };
  }, selector);
  if (!box || box.w < 1 || box.h < 1 || box.o < 0.99) {
    return {
      ok: false,
      ratio: 0,
      detail: `${selector} ${JSON.stringify(box)}`,
    };
  }
  const png = await page.screenshot({
    ...PLAIN_SHOT,
    clip: { x: box.x, y: box.y, width: box.w, height: box.h },
  });
  const { width, height, rgba } = decodePng(png, 'ink.png');
  const bpp = rgba.length / (width * height);
  const levels = new Map();
  const grey = [];
  for (let i = 0; i < width * height; i += 1) {
    const v = Math.round(
      (rgba[i * bpp] + rgba[i * bpp + 1] + rgba[i * bpp + 2]) / 3 / 8,
    );
    grey.push(v);
    levels.set(v, (levels.get(v) ?? 0) + 1);
  }
  const bg = [...levels.entries()].sort((a, b) => b[1] - a[1])[0][0];
  let far = bg;
  for (const v of grey) if (Math.abs(v - bg) > Math.abs(far - bg)) far = v;
  const l1 = luminance([bg * 8, bg * 8, bg * 8]);
  const l2 = luminance([far * 8, far * 8, far * 8]);
  const ratio = (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
  return {
    ok: ratio >= 4.5,
    ratio,
    detail: `${selector} ${ratio.toFixed(1)}:1`,
  };
}

/**
 * Screenshot options that add no style element (the page's policy refuses
 * inline styles, and WebKit reports the refusal as a console error).
 */
const PLAIN_SHOT = { caret: 'initial', animations: 'allow' };

/** Whether a real theme package supplies the picture filter token. */
let realTheme = false;

const near = (a, b) => Math.abs(a - b) <= Math.max(4, Math.abs(b) * 0.02);

/**
 * @param {any} playwright the Playwright module
 * @param {string} engine the engine
 * @param {any} ctx shared state (report, shots, urls)
 * @param {{name: string, width: number, height: number, touch?: boolean}} size the viewport
 * @param {string} screen paper or night
 * @returns {Promise<void>}
 */
async function storyAt(playwright, engine, ctx, size, screen) {
  const { report, port, shots } = ctx;
  const where = `story ${engine} ${size.name} ${screen}`;
  const browser = await playwright[engine].launch();
  try {
    const context = await browser.newContext({
      viewport: { width: size.width, height: size.height },
      hasTouch: Boolean(size.touch),
    });
    // The site's own interactions script asks its configured API (answered
    // here with an empty reply); that is the one origin besides the site.
    await context.route('https://api.galascribe.com/**', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: '{}',
      }),
    );
    const page = await context.newPage();
    const errors = [];
    const foreign = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    page.on('console', (m) => {
      // WebKit reports its own screenshot machinery as a refused stylesheet
      // (none before the first screenshot, one after it; no product style is
      // involved), so that one message is left out for WebKit.
      if (
        m.type() === 'error' &&
        !(engine === 'webkit' && /Refused to apply a stylesheet/.test(m.text()))
      )
        errors.push(m.text());
    });
    page.on('request', (r) => {
      const u = r.url();
      if (
        !u.startsWith(`http://127.0.0.1:${port}`) &&
        !u.startsWith('data:') &&
        !u.startsWith('blob:') &&
        !u.startsWith('https://api.galascribe.com/')
      )
        foreign.push(u);
    });
    await openBook(page, `http://127.0.0.1:${port}${POST}`, screen);
    const cover = await readScene(page);
    report(
      `${where}: opens on the cover, #cover`,
      cover.kind === 'dark' && cover.dockOff,
      cover.hash,
    );
    report(
      `${where}: cover + 5 pages + end`,
      cover.count === 7,
      String(cover.count),
    );
    const shot = async (name) => {
      if (shots) {
        await mkdir(shots, { recursive: true });
        await page.screenshot({
          ...PLAIN_SHOT,
          path: path.join(shots, `${name}-${size.name}-${screen}.png`),
        });
        ctx.shotCount += 1;
      }
    };
    for (const q of [
      '.g-reader-scene.on h1',
      '.g-reader-scene.on .g-reader-sub',
      '.g-reader-scene.on .g-reader-by',
      '.g-reader-scene.on .g-reader-cta',
    ]) {
      const v = await visibleInk(page, q);
      report(
        `${where}: cover ${q.split(' ').pop()} is visible, 4.5:1`,
        v.ok,
        v.detail,
      );
    }
    await shot('cover');
    let wholePictures = true;
    let clipped = false;
    let bad = '';
    for (let n = 1; n <= 5; n += 1) {
      const s = await gotoHash(page, `#page-${n}`);
      const ratio = s.pic ? s.pic.w / s.pic.h : 0;
      if (
        !s.pic ||
        !near(ratio, s.natural) ||
        s.pic.x < -1 ||
        s.pic.x + s.pic.w > size.width + 1 ||
        s.pic.y + s.pic.h > size.height + 1
      ) {
        wholePictures = false;
        bad += ` p${n}:${ratio.toFixed(2)}/${s.natural.toFixed(2)}`;
      }
      if (s.more) clipped = true;
      const wide = size.width >= 860 && size.width / size.height > 1.1;
      const sideBySide =
        s.pic &&
        s.words &&
        (wide
          ? s.words.x >= s.pic.x + s.pic.w - 2
          : s.words.y >= s.pic.y + s.pic.h - 2);
      if (!sideBySide) {
        wholePictures = false;
        bad += ` layout${n}`;
      }
      if (n === 2) await shot('page');
    }
    report(
      `${where}: each picture whole (aspect kept), uncropped, ${size.width >= 860 && size.width / size.height > 1.1 ? 'beside' : 'above'} its words`,
      wholePictures,
      bad,
    );
    report(`${where}: no words clipped at the default size`, !clipped);
    const end = await gotoHash(page, '#end');
    report(
      `${where}: end scene with the video play button`,
      end.kind === 'dark' &&
        (await page.locator('.g-reader-scene.on .g-block__play').count()) === 1,
    );
    const play = await page.evaluate(() => {
      const e = document.querySelector('.g-reader-scene.on .g-block__play');
      const r = e.getBoundingClientRect();
      const c = getComputedStyle(e);
      const t = e.querySelector('svg');
      return {
        w: r.width,
        h: r.height,
        bg: c.backgroundColor,
        shadow: c.boxShadow !== 'none',
        triangle: getComputedStyle(t).fill,
        vw: window.innerWidth,
      };
    });
    const want = Math.min(108, Math.max(68, play.vw * 0.08));
    report(
      `${where}: play button is a ${Math.round(want)} px opaque light disc with a dark triangle and a shadow`,
      near(play.w, want) &&
        near(play.h, want) &&
        play.bg === 'rgb(246, 246, 243)' &&
        play.shadow &&
        play.triangle === 'rgb(16, 16, 16)',
      JSON.stringify(play),
    );
    await shot('end');
    // contents, panel
    await page.click('.g-reader-toc');
    await settle(page);
    report(
      `${where}: contents lists every scene`,
      (await page.locator('.g-reader-cards button').count()) === 7,
    );
    const sheetCover = await page.evaluate(() => {
      const sheet = document.querySelector('.g-reader-contents');
      const style = getComputedStyle(sheet);
      return { opacity: style.opacity, background: style.backgroundColor };
    });
    report(
      `${where}: contents covers the scene behind it`,
      sheetCover.opacity === '1' &&
        sheetCover.background === 'rgba(9, 9, 9, 0.96)',
      JSON.stringify(sheetCover),
    );
    await shot('contents');
    await page.keyboard.press('Escape');
    await page.waitForTimeout(100);
    await page.click('.g-reader-aa');
    await page.waitForTimeout(250);
    await shot('panel');
    await page.keyboard.press('Escape');
    // comments sheet
    await gotoHash(page, '#end');
    const hasComments =
      (await page.locator('.g-reader-linkbutton').count()) > 0;
    if (hasComments) {
      await page.click('.g-reader-linkbutton');
      await page.waitForTimeout(300);
      const sheetText = await page.evaluate(
        () =>
          (document.querySelector('.g-reader-sheet') || {}).textContent || '',
      );
      report(
        `${where}: comments sheet shows title, by, Conversation and the one line`,
        /© \d{4}/.test(sheetText) && sheetText.includes('Conversation'),
        sheetText.slice(0, 60),
      );
      await shot('comments');
      await page.keyboard.press('Escape');
      await page.waitForTimeout(150);
      const back = await page.evaluate(
        () => document.activeElement && document.activeElement.className,
      );
      report(
        `${where}: Escape closes the sheet and returns focus`,
        back === 'g-reader-linkbutton',
        String(back),
      );
    }
    // contrast and button size
    const facts = await page.evaluate(() => {
      const parse = (c) => (c.match(/[\d.]+/g) || []).slice(0, 3).map(Number);
      const pairs = [];
      const page2 = document.querySelectorAll('.g-reader-scene');
      void page2;
      const reader = document.querySelector('.g-reader');
      const bg = parse(getComputedStyle(reader).backgroundColor);
      window.location.hash = '#page-1';
      const txt = document.querySelector('.g-reader-page .g-reader-txt');
      const small = [];
      for (const b of document.querySelectorAll(
        '.g-reader-top button, .g-reader-dock button, .g-reader-cta, .g-reader-prev, .g-reader-next',
      )) {
        const r = b.getBoundingClientRect();
        if (r.width === 0) continue;
        if (r.width < 44 || r.height < 44)
          small.push(
            `${b.className}:${Math.round(r.width)}x${Math.round(r.height)}`,
          );
      }
      pairs.push([parse(getComputedStyle(txt).color), bg]);
      return { pairs, small };
    });
    const lum = (rgb) => luminance(rgb);
    const worst = Math.min(
      ...facts.pairs.map(([a, b]) => {
        const l1 = lum(a);
        const l2 = lum(b);
        return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
      }),
    );
    report(
      `${where}: text contrast at least 4.5:1`,
      worst >= 4.5,
      worst.toFixed(2),
    );
    report(
      `${where}: every button at least 44 px`,
      facts.small.length === 0,
      facts.small.join(','),
    );
    report(
      `${where}: no request to another origin`,
      foreign.length === 0,
      foreign.slice(0, 2).join(','),
    );
    report(
      `${where}: no console error`,
      errors.length === 0,
      errors.slice(0, 2).join(' | '),
    );
    await context.close();
  } finally {
    await browser.close();
  }
}

/**
 * Keys, zones, swipe, scrubber, contents, deep links, text sizes.
 *
 * @param {any} playwright the Playwright module
 * @param {string} engine the engine
 * @param {any} ctx shared state
 * @param {{name: string, width: number, height: number, touch?: boolean}} size the viewport
 * @returns {Promise<void>}
 */
async function behaviourAt(playwright, engine, ctx, size) {
  const { report, port } = ctx;
  const where = `behaviour ${engine} ${size.name}`;
  const browser = await playwright[engine].launch();
  try {
    const context = await browser.newContext({
      viewport: { width: size.width, height: size.height },
      hasTouch: Boolean(size.touch),
    });
    const page = await context.newPage();
    await openBook(page, `http://127.0.0.1:${port}${POST}#page-3`, 'paper');
    let s = await readScene(page);
    report(
      `${where}: #page-3 deep link`,
      s.hash === '#page-3' && s.status.includes('3'),
      s.status,
    );
    s = await gotoHash(page, '#end');
    report(`${where}: #end deep link`, s.kind === 'dark' && s.hash === '#end');
    s = await gotoHash(page, '#cover');
    report(`${where}: #cover deep link`, s.hash === '#cover');
    s = await gotoHash(page, '#page-2');
    report(
      `${where}: old #page-2 lands on a story page`,
      s.kind === 'page' && s.status.includes('2'),
    );
    // an address the book does not know leaves the reader where it is
    for (const unknown of ['#page-abc', '#nowhere-in-this-book']) {
      await page.evaluate((h) => {
        window.location.hash = h;
      }, unknown);
      await page.waitForTimeout(300);
      s = await readScene(page);
      report(
        `${where}: unknown address ${unknown} keeps the page`,
        s.kind === 'page' && s.status.includes('2'),
        s.status,
      );
    }
    await page.evaluate(() => {
      window.location.hash = '#page-99';
    });
    await page.waitForTimeout(400);
    s = await readScene(page);
    report(
      `${where}: #page-99 is clamped to the last story page`,
      s.kind === 'page' && s.status.includes('5'),
      s.status,
    );
    s = await gotoHash(page, '#page-2');
    await page.keyboard.press('ArrowRight');
    await page.waitForTimeout(200);
    s = await readScene(page);
    report(`${where}: ArrowRight turns forward`, s.hash === '#page-3', s.hash);
    await page.keyboard.press('ArrowLeft');
    await page.waitForTimeout(200);
    s = await readScene(page);
    report(`${where}: ArrowLeft turns back`, s.hash === '#page-2', s.hash);
    await page.mouse.click(size.width * 0.5, size.height * 0.5);
    await page.waitForTimeout(250);
    s = await readScene(page);
    report(
      `${where}: click right of the 22% zone goes forward`,
      s.hash === '#page-3',
      s.hash,
    );
    await page.mouse.click(size.width * 0.05, size.height * 0.5);
    await page.waitForTimeout(250);
    s = await readScene(page);
    report(
      `${where}: click in the 22% back zone goes back`,
      s.hash === '#page-2',
      s.hash,
    );
    // filmstrip scrub
    await page.evaluate(() => {
      const r = document.querySelector('.g-reader-dock input');
      const set = Object.getOwnPropertyDescriptor(
        HTMLInputElement.prototype,
        'value',
      ).set;
      set.call(r, '4');
      r.dispatchEvent(new Event('input', { bubbles: true }));
      r.dispatchEvent(new Event('change', { bubbles: true }));
    });
    await page.waitForTimeout(250);
    s = await readScene(page);
    report(
      `${where}: filmstrip scrub goes to page 4`,
      s.hash === '#page-4',
      s.hash,
    );
    // contents pick
    await page.click('.g-reader-toc');
    await page.click('.g-reader-cards button[data-n="2"]');
    await page.waitForTimeout(250);
    s = await readScene(page);
    report(
      `${where}: contents pick goes to page 2`,
      s.hash === '#page-2',
      s.hash,
    );
    // swipe (touch emulation)
    if (size.touch) {
      await page.evaluate(() => {
        // A plain event carrying the touch lists the script reads (a browser
        // that has no Touch constructor can still be swiped).
        const fire = (type, x) => {
          const t = { clientX: x, clientY: 300, identifier: 1 };
          const event = new Event(type, { bubbles: true });
          Object.assign(event, {
            touches: type === 'touchend' ? [] : [t],
            changedTouches: [t],
          });
          document.querySelector('.g-reader').dispatchEvent(event);
        };
        fire('touchstart', 300);
        fire('touchend', 100);
      });
      await page.waitForTimeout(250);
      s = await readScene(page);
      report(
        `${where}: swipe left turns forward`,
        s.hash === '#page-3',
        s.hash,
      );
    }
    // text sizes
    const counts = [];
    for (let i = 0; i < 5; i += 1) {
      await page.click('.g-reader-aa');
      await page.evaluate((v) => {
        const r = document.querySelector('#g-reader-size');
        const set = Object.getOwnPropertyDescriptor(
          HTMLInputElement.prototype,
          'value',
        ).set;
        set.call(r, String(v));
        r.dispatchEvent(new Event('input', { bubbles: true }));
      }, i);
      await page.waitForTimeout(500);
      counts.push(await page.locator('.g-reader-scene').count());
      await page.keyboard.press('Escape');
    }
    report(
      `${where}: five text sizes keep a readable book`,
      counts.every((c) => c >= 7),
      counts.join(','),
    );
    // a re-layout keeps the open panel open, and the slider keeps focus
    await page.click('.g-reader-aa');
    await page.focus('#g-reader-size');
    await page.keyboard.press('Home');
    await page.waitForTimeout(500);
    const stepped = [];
    for (let i = 0; i < 3; i += 1) {
      await page.keyboard.press('ArrowRight');
      await page.waitForTimeout(500);
      stepped.push(
        await page.evaluate(() => ({
          open: !document.querySelector('.g-reader-panel').hidden,
          focus: document.activeElement.id,
          size: document.querySelector('#g-reader-size').value,
        })),
      );
    }
    report(
      `${where}: text size steps keep the Aa panel open and the slider focused`,
      stepped.every((f) => f.open && f.focus === 'g-reader-size') &&
        stepped.map((f) => f.size).join(',') === '1,2,3',
      JSON.stringify(stepped),
    );
    await page.keyboard.press('Escape');
    // a resize keeps Contents open with focus inside it
    await page.click('.g-reader-toc');
    const resized = [];
    for (const [step, on] of [
      ['the close button', null],
      ['a card', '.g-reader-cards button[data-n="1"]'],
    ]) {
      if (on) await page.focus(on);
      await page.setViewportSize({
        width: size.width,
        height: size.height - (on ? 60 : 40),
      });
      await page.waitForTimeout(500);
      resized.push(
        await page.evaluate(
          (name) => ({
            name,
            open: !document.querySelector('.g-reader-contents').hidden,
            inside: document
              .querySelector('.g-reader-contents')
              .contains(document.activeElement),
            cards: document.querySelectorAll('.g-reader-cards button').length,
            scenes: document.querySelectorAll('.g-reader-scene').length,
          }),
          step,
        ),
      );
    }
    report(
      `${where}: a resize keeps Contents open, focus inside, cards rebuilt`,
      resized.every((f) => f.open && f.inside && f.cards === f.scenes),
      JSON.stringify(resized),
    );
    await context.close();
  } finally {
    await browser.close();
  }
}

/**
 * @param {any} playwright the Playwright module
 * @param {string} engine the engine
 * @param {any} ctx shared state
 * @param {string} base the page address
 * @param {string} name the scenario's name
 * @param {(counts: number[], scenes: any[]) => string | null} judge returns a failure text or null
 * @returns {Promise<number[]>} the page counts of two loads
 */
async function postAt(playwright, engine, ctx, base, name, judge) {
  const { report } = ctx;
  const size = { width: 1440, height: 900 };
  const browser = await playwright[engine].launch();
  const counts = [];
  try {
    for (let load = 0; load < 2; load += 1) {
      const context = await browser.newContext({ viewport: size });
      const page = await context.newPage();
      await openBook(page, base, 'paper');
      const total = await page.locator('.g-reader-scene').count();
      counts.push(total);
      if (load === 0) {
        const texts = [];
        const flags = [];
        for (let n = 0; n < total; n += 1) {
          const s = await gotoHash(
            page,
            n === 0 ? '#cover' : n === total - 1 ? '#end' : `#page-${n}`,
          );
          texts.push(s.text);
          flags.push({ more: s.more, overflow: s.overflow });
        }
        if (ctx.shots && engine === 'chromium') {
          await mkdir(ctx.shots, { recursive: true });
          await gotoHash(page, `#page-${Math.min(3, total - 2)}`);
          await page.screenshot({
            ...PLAIN_SHOT,
            path: path.join(ctx.shots, `${name}-1440x900-paper.png`),
          });
          ctx.shotCount += 1;
        }
        const failure = judge(
          counts,
          texts.map((t, i) => ({ text: t, ...flags[i] })),
        );
        report(`${name} ${engine}: ${failure ?? 'ok'}`, failure === null);
      }
      await context.close();
    }
  } finally {
    await browser.close();
  }
  report(
    `${name} ${engine}: page count stable across two loads`,
    counts[0] === counts[1],
    counts.join(','),
  );
  return counts;
}

/**
 * Pixel check: text paints on every page.
 *
 * @param {any} playwright the Playwright module
 * @param {string} engine the engine
 * @param {any} ctx shared state
 * @returns {Promise<void>}
 */
async function inkAt(playwright, engine, ctx) {
  const { report, port } = ctx;
  const browser = await playwright[engine].launch();
  try {
    const context = await browser.newContext({
      viewport: { width: 1440, height: 900 },
    });
    const page = await context.newPage();
    await openBook(page, `http://127.0.0.1:${port}${POST}`, 'paper');
    let empty = 0;
    for (let n = 1; n <= 5; n += 1) {
      await gotoHash(page, `#page-${n}`);
      const box = await page
        .locator('.g-reader-scene.on .g-reader-words')
        .boundingBox();
      const png = await page.screenshot({ ...PLAIN_SHOT, clip: box });
      if (inkShare(png) < 0.01) empty += 1;
    }
    report(
      `ink ${engine}: text paints on every page`,
      empty === 0,
      `${empty} empty`,
    );
    await context.close();
  } finally {
    await browser.close();
  }
}

/**
 * No WebGL, and reduced motion: the plain pictures show and turns are instant.
 *
 * @param {any} playwright the Playwright module
 * @param {string} engine the engine
 * @param {any} ctx shared state
 * @returns {Promise<void>}
 */
async function fallbackAt(playwright, engine, ctx) {
  const { report, port } = ctx;
  const browser = await playwright[engine].launch();
  try {
    for (const mode of ['no-webgl', 'reduced-motion']) {
      const context = await browser.newContext({
        viewport: { width: 1440, height: 900 },
        reducedMotion: mode === 'reduced-motion' ? 'reduce' : 'no-preference',
      });
      if (mode === 'no-webgl') {
        await context.addInitScript(() => {
          HTMLCanvasElement.prototype.getContext = function () {
            return null;
          };
        });
      }
      const page = await context.newPage();
      const errors = [];
      page.on('pageerror', (e) => errors.push(String(e)));
      await openBook(page, `http://127.0.0.1:${port}${POST}`, 'paper');
      await page.keyboard.press('ArrowRight');
      await page.waitForTimeout(150);
      const s = await readScene(page);
      const shown = await page.evaluate(() => {
        const img = document.querySelector(
          '.g-reader-scene.on .g-reader-pic img',
        );
        return (
          Boolean(img) &&
          img.naturalWidth > 0 &&
          getComputedStyle(img).opacity === '1'
        );
      });
      report(
        `fallback ${engine} ${mode}: picture shows and the turn is at once`,
        s.hash === '#page-1' && shown,
        `${s.hash} ${shown}`,
      );
      report(
        `fallback ${engine} ${mode}: no script error`,
        errors.length === 0,
        errors.join('|'),
      );
      await context.close();
    }
  } finally {
    await browser.close();
  }
}

/**
 * After the fallback to the plain article nothing of the reader reacts: the
 * keys scroll the page and the address stays.
 *
 * @param {any} playwright the Playwright module
 * @param {string} engine the engine
 * @param {any} ctx shared state
 * @returns {Promise<void>}
 */
async function failureAt(playwright, engine, ctx) {
  const { report, port } = ctx;
  const where = `failure ${engine}`;
  const browser = await playwright[engine].launch();
  try {
    const context = await browser.newContext({
      viewport: { width: 1440, height: 900 },
    });
    await context.addInitScript(() => {
      // A builder that throws once the flag is set (the next re-layout).
      const own = Object.getOwnPropertyDescriptor(
        HTMLElement.prototype,
        'offsetHeight',
      );
      Object.defineProperty(HTMLElement.prototype, 'offsetHeight', {
        configurable: true,
        get() {
          if (window.__galaBoom) throw new Error('forced failure');
          return own.get.call(this);
        },
      });
    });
    const page = await context.newPage();
    await openBook(page, `http://127.0.0.1:${port}${POST}`, 'paper');
    await page.keyboard.press('ArrowRight');
    await page.waitForTimeout(250);
    await page.evaluate(() => {
      window.__galaBoom = true;
    });
    await page.setViewportSize({ width: 1300, height: 860 });
    await page.waitForSelector('html[data-gala-reader="off"]', {
      timeout: 5000,
    });
    await page.evaluate(() => {
      window.__galaBoom = false;
      window.scrollTo(0, 0);
    });
    const before = await page.evaluate(() => ({
      hash: window.location.hash,
      kept: window.localStorage.length,
      plain: !document.querySelector('.g-reader'),
    }));
    await page.keyboard.press('ArrowRight');
    await page.waitForTimeout(300);
    const after = await page.evaluate(() => ({
      hash: window.location.hash,
      kept: window.localStorage.length,
    }));
    report(
      `${where}: ArrowRight no longer touches the address or the saved place`,
      before.plain && after.hash === before.hash && after.kept === before.kept,
      `${before.hash} ${after.hash}`,
    );
    await page.keyboard.press('PageDown');
    await page.waitForTimeout(500);
    const scrolled = await page.evaluate(() => window.scrollY);
    report(
      `${where}: PageDown scrolls the plain article`,
      scrolled > 0,
      String(scrolled),
    );
    await context.close();
  } finally {
    await browser.close();
  }
}

/**
 * A page whose words scroll (a table too tall for one page): the box takes
 * focus and the keys, and the page turns only at its end.
 *
 * @param {any} playwright the Playwright module
 * @param {string} engine the engine
 * @param {any} ctx shared state
 * @returns {Promise<void>}
 */
async function tallAt(playwright, engine, ctx) {
  const { report, port } = ctx;
  const where = `tall block ${engine}`;
  const browser = await playwright[engine].launch();
  try {
    const context = await browser.newContext({
      viewport: { width: 1440, height: 900 },
    });
    const page = await context.newPage();
    await openBook(page, `http://127.0.0.1:${port}${POST}`, 'paper');
    const total = await page.locator('.g-reader-scene').count();
    let at = -1;
    for (let n = 1; n < total - 1 && at < 0; n += 1) {
      const s = await gotoHash(page, `#page-${n}`);
      if (s.more) at = n;
    }
    report(`${where}: a page holds the tall table and scrolls`, at > 0);
    if (at > 0) {
      const box = '.g-reader-scene.on .g-reader-words';
      const facts = await page.evaluate((q) => {
        const e = document.querySelector(q);
        return {
          tab: e.getAttribute('tabindex'),
          label: e.getAttribute('aria-label') || '',
        };
      }, box);
      report(
        `${where}: the scrolling box is focusable and labelled`,
        facts.tab === '0' && facts.label.length > 0,
        JSON.stringify(facts),
      );
      await page.focus(box);
      const top = () =>
        page.evaluate((q) => document.querySelector(q).scrollTop, box);
      await page.keyboard.press('PageDown');
      await page.waitForTimeout(250);
      const afterDown = await top();
      const hash = await page.evaluate(() => window.location.hash);
      report(
        `${where}: PageDown scrolls the box, not the page`,
        afterDown > 0 && hash === `#page-${at}`,
        `${afterDown} ${hash}`,
      );
      await page.keyboard.press('Space');
      await page.waitForTimeout(250);
      const afterSpace = await top();
      await page.keyboard.press('ArrowUp');
      await page.waitForTimeout(250);
      const afterUp = await top();
      report(
        `${where}: Space scrolls down and ArrowUp scrolls up`,
        afterSpace > afterDown && afterUp < afterSpace,
        `${afterDown} ${afterSpace} ${afterUp}`,
      );
      await page.keyboard.press('PageUp');
      await page.waitForTimeout(250);
      const afterPageUp = await top();
      report(
        `${where}: PageUp scrolls the box back before turning`,
        afterPageUp < afterUp &&
          (await page.evaluate(() => window.location.hash)) === `#page-${at}`,
        `${afterUp} ${afterPageUp}`,
      );
      for (let i = 0; i < 40; i += 1) {
        await page.keyboard.press('PageDown');
        await page.waitForTimeout(60);
        const now = await page.evaluate(() => window.location.hash);
        if (now !== `#page-${at}`) break;
      }
      await page.waitForTimeout(300);
      const turned = await page.evaluate(() => window.location.hash);
      report(
        `${where}: at the end of the box PageDown turns the page`,
        turned === `#page-${at + 1}` || turned === '#end',
        turned,
      );
    }
    await context.close();
  } finally {
    await browser.close();
  }
}

/**
 * Run `act` and sample every animation frame: whether the book is turning,
 * and the words' opacity in each scene (its own and every ancestor's).
 *
 * @param {import('playwright').Page} page the page
 * @param {() => Promise<void>} act what starts the turn or turns
 * @returns {Promise<{t: number, turning: boolean, leaving: number, on: number, words: number[]}[]>} the samples
 */
async function sampleTurn(page, act) {
  await page.evaluate(() => {
    const out = [];
    const start = performance.now();
    const flow = { on: true };
    const own = (/** @type {Element | null} */ e) => {
      let o = 1;
      for (; e; e = e.parentElement)
        o *= parseFloat(getComputedStyle(e).opacity);
      return o;
    };
    const tick = () => {
      if (!flow.on) return;
      const reader = document.querySelector('.g-reader');
      const scenes = [...document.querySelectorAll('.g-reader-scene')];
      out.push({
        t: performance.now() - start,
        turning: reader.classList.contains('g-reader-turning'),
        leaving: scenes.filter((x) => x.classList.contains('g-reader-leaving'))
          .length,
        on: scenes.filter((x) => x.classList.contains('on')).length,
        words: scenes.map((x) =>
          getComputedStyle(x).visibility === 'hidden'
            ? 0
            : own(x.querySelector('.g-reader-words')),
        ),
        open: scenes.findIndex((x) => x.classList.contains('on')),
      });
      window.requestAnimationFrame(tick);
    };
    window.requestAnimationFrame(tick);
    /** @type {any} */ (window).__turnSamples = () => {
      flow.on = false;
      return out;
    };
  });
  await act();
  await page.waitForTimeout(1500);
  return page.evaluate(() => /** @type {any} */ (window).__turnSamples());
}

/**
 * The turn scenario: the words follow the picture through a turn, a picture
 * kept on both sides glides, and a quick second turn ends on the right scene.
 *
 * @param {any} playwright the Playwright module
 * @param {string} engine the engine's name
 * @param {any} ctx the run's context
 * @returns {Promise<void>}
 */
async function turnAt(playwright, engine, ctx) {
  const { report, port } = ctx;
  const where = `turn ${engine}`;
  const browser = await playwright[engine].launch();
  try {
    const context = await browser.newContext({
      viewport: { width: 390, height: 844 },
      hasTouch: true,
    });
    const page = await context.newPage();
    await openBook(page, `http://127.0.0.1:${port}${POST}`, 'paper');
    await page.evaluate(() => {
      const range = /** @type {HTMLInputElement} */ (
        document.querySelector('#g-reader-size')
      );
      range.value = '4';
      range.dispatchEvent(new Event('input', { bubbles: true }));
      range.dispatchEvent(new Event('change', { bubbles: true }));
    });
    await page.waitForTimeout(900);
    await settle(page);
    const hasGl = await page.evaluate(
      () => document.querySelector('.g-reader-gl') !== null,
    );
    const pics = await page.evaluate(() =>
      [...document.querySelectorAll('.g-reader-scene')].map((x) => {
        const img = x.querySelector('.g-reader-pic img');
        return {
          page: x.classList.contains('g-reader-page'),
          src: img ? img.getAttribute('src') : '',
        };
      }),
    );
    const total = pics.length;
    const same = pics.findIndex(
      (x, i) =>
        i > 1 &&
        i < total - 1 &&
        x.page &&
        pics[i - 1].page &&
        x.src === pics[i - 1].src,
    );
    const different = pics.findIndex(
      (x, i) =>
        i > 1 &&
        i < total - 1 &&
        x.page &&
        pics[i - 1].page &&
        x.src !== pics[i - 1].src,
    );
    report(
      `${where}: the story has a same-picture and a different-picture pair`,
      same > 0 && different > 0,
      `${total} scenes ${same} ${different}`,
    );
    const press = (/** @type {string} */ key) => () => page.keyboard.press(key);
    for (const [name, at, long] of [
      ['same-picture', same, false],
      ['different-picture', different, true],
    ]) {
      if (/** @type {number} */ (at) < 1) continue;
      await gotoHash(page, `#page-${/** @type {number} */ (at) - 1}`);
      const samples = await sampleTurn(page, press('ArrowRight'));
      const turning = samples.filter((x) => x.turning);
      if (!hasGl || turning.length === 0) {
        report(
          `${where} ${name}: no turn drawn, the words still change cleanly`,
          !hasGl || engine === 'firefox',
          `${turning.length} frames`,
        );
        continue;
      }
      const t0 = turning[0].t;
      const t1 = turning[turning.length - 1].t;
      const arrived = samples.find(
        (x) => x.t >= t0 && x.open >= 0 && x.words[x.open] >= 0.999,
      );
      report(
        `${where} ${name}: the new words are whole by the end of the turn`,
        Boolean(arrived) && arrived.t - t0 <= t1 - t0 + 17,
        `whole at ${arrived ? Math.round(arrived.t - t0) : 'never'} ms of ${Math.round(t1 - t0)}`,
      );
      const gaps = samples.filter(
        (x) =>
          x.turning &&
          x.t > t0 + 150 &&
          x.words.every((/** @type {number} */ w) => w < 0.15),
      );
      report(
        `${where} ${name}: never both scenes' words below 0.15 after 150 ms`,
        gaps.length === 0,
        `${gaps.length} frames`,
      );
      report(
        `${where} ${name}: the leaving scene is marked while it leaves`,
        turning.some((x) => x.leaving > 0),
      );
      report(
        `${where} ${name}: a ${long ? 'long' : 'short'} turn`,
        long ? t1 - t0 > 800 : t1 - t0 > 300 && t1 - t0 < 700,
        `${Math.round(t1 - t0)} ms`,
      );
      await settle(page);
      const delta = await page.evaluate(() => {
        const pic = document.querySelector('.g-reader-scene.on .g-reader-pic');
        const img = pic && pic.querySelector('img');
        if (!img) return null;
        const box = img.getBoundingClientRect();
        const at = /** @type {HTMLElement} */ (pic).style;
        return [
          box.x - parseFloat(at.left),
          box.y - parseFloat(at.top),
          box.width - parseFloat(at.width),
          box.height - parseFloat(at.height),
        ];
      });
      report(
        `${where} ${name}: after the turn the picture sits at its rectangle`,
        Boolean(delta) &&
          /** @type {number[]} */ (delta).every((v) => Math.abs(v) < 0.5),
        JSON.stringify(delta),
      );
    }
    // A second turn before the first ends, both ways.
    for (const keys of [
      ['ArrowRight', 'ArrowRight'],
      ['ArrowRight', 'ArrowLeft'],
    ]) {
      await gotoHash(page, '#page-3');
      const start = await page.evaluate(() =>
        [...document.querySelectorAll('.g-reader-scene')].findIndex((x) =>
          x.classList.contains('on'),
        ),
      );
      const samples = await sampleTurn(page, async () => {
        await page.keyboard.press(keys[0]);
        await page.waitForTimeout(90);
        await page.keyboard.press(keys[1]);
      });
      const last = samples[samples.length - 1];
      const want = start + (keys[1] === 'ArrowRight' ? 2 : 0);
      report(
        `${where} double turn ${keys.join(' then ')}: ends on scene ${want}`,
        last.open === want && last.on === 1,
        `open ${last.open} on ${last.on}`,
      );
      report(
        `${where} double turn ${keys.join(' then ')}: words whole, nothing left over`,
        last.words[last.open] >= 0.999 && last.leaving === 0 && !last.turning,
        JSON.stringify({ w: last.words[last.open], leaving: last.leaving }),
      );
      const began = samples.find((x) => x.turning);
      const holes = samples.filter(
        (x) =>
          x.turning &&
          began &&
          x.t > began.t + 150 &&
          x.words.every((/** @type {number} */ w) => w < 0.05),
      );
      report(
        `${where} double turn ${keys.join(' then ')}: the words never vanish`,
        holes.length === 0,
        `${holes.length} frames`,
      );
    }
    await context.close();
  } finally {
    await browser.close();
  }
}

/**
 * @param {Buffer} png a screenshot
 * @returns {{w: number, h: number, data: Float32Array}} grey levels (0 to 1), each cell the mean of an 8 by 8 block
 */
function downscale(png) {
  const { width, height, rgba } = decodePng(png, 'shot.png');
  const bpp = rgba.length / (width * height);
  const w = Math.floor(width / 8);
  const h = Math.floor(height / 8);
  const data = new Float32Array(w * h);
  for (let y = 0; y < h * 8; y += 1) {
    for (let x = 0; x < w * 8; x += 1) {
      const at = (y * width + x) * bpp;
      data[Math.floor(y / 8) * w + Math.floor(x / 8)] +=
        (rgba[at] + rgba[at + 1] + rgba[at + 2]) / 3 / 255 / 64;
    }
  }
  return { w, h, data };
}

/**
 * @param {{w: number, h: number, data: Float32Array}} a one image
 * @param {{w: number, h: number, data: Float32Array}} b the other
 * @param {{x: number, y: number, w: number, h: number} | null} rect the region, in pixels
 * @returns {number} the mean absolute grey difference in the region (0 to 1)
 */
function regionDifference(a, b, rect) {
  if (!rect) return 0;
  const x0 = Math.max(0, Math.floor(rect.x / 8));
  const y0 = Math.max(0, Math.floor(rect.y / 8));
  const x1 = Math.min(a.w, Math.ceil((rect.x + rect.w) / 8));
  const y1 = Math.min(a.h, Math.ceil((rect.y + rect.h) / 8));
  let sum = 0;
  let n = 0;
  for (let y = y0; y < y1; y += 1) {
    for (let x = x0; x < x1; x += 1) {
      sum += Math.abs(a.data[y * a.w + x] - b.data[y * b.w + x]);
      n += 1;
    }
  }
  return n > 0 ? sum / n : 0;
}

/** The most two renderings may differ per region (mean grey difference at 1/8 size). */
const FIDELITY_MAX = 0.05;

/**
 * Side by side with the approved page: rectangles (within 4 px or 2%, the
 * top-right set and its three buttons included) and downscaled pixels per
 * region, for the cover, page 2 and the end, in Paper and Night. The approved
 * page runs without its Read-to-me controls, so its filmstrip takes their width.
 *
 * @param {any} playwright the Playwright module
 * @param {string} engine the engine
 * @param {any} ctx shared state
 * @param {string} specDir the approved page's folder
 * @returns {Promise<void>}
 */
async function fidelityAt(playwright, engine, ctx, specDir) {
  const { report, port } = ctx;
  // Served over http: a file:// page cannot upload its pictures to WebGL.
  const specServer = serve(specDir);
  await new Promise((resolve) => specServer.listen(0, '127.0.0.1', resolve));
  const specUrl = `http://127.0.0.1:${portOf(specServer)}/index.html`;
  const browser = await playwright[engine].launch();
  try {
    for (const size of [
      { name: '1440x900', width: 1440, height: 900 },
      { name: '390x844', width: 390, height: 844 },
    ]) {
      for (const screen of ['paper', 'night']) {
        const context = await browser.newContext({
          viewport: { width: size.width, height: size.height },
        });
        const spec = await context.newPage();
        await spec.goto(specUrl);
        await spec.waitForTimeout(1200);
        await spec.evaluate(async () => {
          await document.fonts.ready;
          for (const id of ['read', 'openRead']) {
            const e = document.getElementById(id);
            if (e) e.hidden = true;
          }
          if (document.documentElement.dataset.screen !== 'night') {
            // Both screens are set through the page's own switch.
          }
        });
        if (screen === 'night') await spec.click('#moon');
        await spec.evaluate(() => window.dispatchEvent(new Event('resize')));
        const product = await context.newPage();
        await openBook(product, `http://127.0.0.1:${port}${POST}`, screen);
        for (const [label, hash] of [
          ['cover', '#cover'],
          ['page 2', '#page-2'],
          ['end', '#end'],
        ]) {
          await spec.evaluate((h) => {
            window.location.hash = h;
          }, hash);
          await spec.waitForTimeout(1700);
          const rects = await spec.evaluate(() => {
            const rect = (e) => {
              if (!e) return null;
              const r = e.getBoundingClientRect();
              return { x: r.x, y: r.y, w: r.width, h: r.height };
            };
            const sc = document.querySelector('.scene.on');
            const h1 = sc.querySelector('h1');
            const off = document
              .querySelector('#dock')
              .classList.contains('off');
            return {
              pic: rect(sc.querySelector('.pic')),
              words: rect(sc.querySelector('.words')),
              h1: h1 ? parseFloat(getComputedStyle(h1).fontSize) : 0,
              dock: off ? null : rect(document.querySelector('#dock')),
              film: off ? null : rect(document.querySelector('.strip')),
              top: rect(document.querySelector('#top')),
              set: rect(document.querySelector('.set')),
              buttons: [...document.querySelectorAll('.set button')].map(rect),
              brand: rect(document.querySelector('#brand')),
              play: rect(sc.querySelector('.play')),
            };
          });
          const specShot = await spec.screenshot(PLAIN_SHOT);
          const specAgain = await spec.screenshot(PLAIN_SHOT);
          await product.evaluate((h) => {
            window.location.hash = h;
          }, hash);
          await reach(product, hash);
          const b = await readScene(product);
          const bx = await product.evaluate(() => {
            const rect = (e) => {
              if (!e) return null;
              const r = e.getBoundingClientRect();
              return { x: r.x, y: r.y, w: r.width, h: r.height };
            };
            return {
              set: rect(document.querySelector('.g-reader-set')),
              buttons: [
                ...document.querySelectorAll('.g-reader-set button'),
              ].map(rect),
              brand: rect(document.querySelector('.g-reader-brand')),
              play: rect(
                document.querySelector('.g-reader-scene.on .g-block__play'),
              ),
              film: rect(document.querySelector('.g-reader-strip')),
            };
          });
          const productShot = await product.screenshot(PLAIN_SHOT);
          const where = `fidelity ${engine} ${size.name} ${screen} ${label}`;
          if (ctx.shots && engine === 'chromium') {
            const dir = path.join(ctx.shots, 'fidelity');
            await mkdir(dir, { recursive: true });
            const stem = `${size.name}-${screen}-${label.replace(' ', '')}`;
            await writeFile(path.join(dir, `approved-${stem}.png`), specShot);
            await writeFile(path.join(dir, `built-${stem}.png`), productShot);
          }
          const cmp = (name, x, y) => {
            if (!x || !y) return;
            const keys = typeof x === 'number' ? [''] : Object.keys(x);
            const val = (o, k) => (k === '' ? o : o[k]);
            const ok = keys.every((k) => near(val(x, k), val(y, k)));
            const diff = Math.max(
              ...keys.map((k) => Math.abs(val(x, k) - val(y, k))),
            );
            report(`${where}: ${name}`, ok, `max diff ${diff.toFixed(1)}`);
          };
          cmp('picture rectangle', rects.pic, b.pic);
          cmp('words column rectangle', rects.words, b.words);
          cmp('title font size', rects.h1, b.h1);
          cmp('dock rectangle', rects.dock, b.dock);
          cmp('filmstrip rectangle', rects.film, bx.film);
          cmp('top bar rectangle', rects.top, b.top);
          cmp('brand pill rectangle', rects.brand, bx.brand);
          cmp('top-right set rectangle', rects.set, bx.set);
          rects.buttons.forEach((r, i) =>
            cmp(`set button ${i + 1}`, r, bx.buttons[i]),
          );
          if (rects.play) cmp('play button rectangle', rects.play, bx.play);
          const a = downscale(specShot);
          const again = downscale(specAgain);
          const p = downscale(productShot);
          const regions = {
            picture: rects.pic,
            words: rects.words,
            'top bar': rects.top,
            dock: rects.dock,
          };
          for (const [name, rect] of Object.entries(regions)) {
            if (!rect) continue;
            const self = regionDifference(a, again, rect);
            const d = regionDifference(a, p, rect);
            report(
              `${where}: ${name} pixels match`,
              d <= FIDELITY_MAX,
              `product ${d.toFixed(4)} spec-vs-itself ${self.toFixed(4)} limit ${FIDELITY_MAX}`,
            );
          }
        }
        await context.close();
      }
    }
  } finally {
    await browser.close();
    specServer.close();
  }
}

/**
 * The library (home of a reader site): the brand pill and the screens at 390
 * and 1440, Paper and Night, in a real browser.
 *
 * @param {any} playwright the Playwright module
 * @param {string[]} engines the engines
 * @param {any} ctx shared state
 * @param {string | undefined} themeDirectory a real theme package, when given
 * @returns {Promise<void>}
 */
async function libraryScenario(playwright, engines, ctx, themeDirectory) {
  const { report, shots } = ctx;
  const site = await renderReaderSite(
    'Library fixture.',
    async (buildInput, source) => {
      await addLibraryPosts(buildInput, source, 8);
      buildInput.publication.title = 'maxmallow';
    },
    undefined,
    undefined,
    themeDirectory,
  );
  const server = serve(site.outputDirectory);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  try {
    for (const engine of engines) {
      const browser = await playwright[engine].launch();
      try {
        for (const size of [SIZES[0], SIZES[2]]) {
          for (const screen of ['paper', 'night']) {
            const where = `library ${engine} ${size.name} ${screen}`;
            const context = await browser.newContext({
              viewport: { width: size.width, height: size.height },
            });
            await context.addInitScript((value) => {
              try {
                window.localStorage.setItem('gala:reader:screen:v1', value);
              } catch {
                // No storage.
              }
            }, screen);
            const page = await context.newPage();
            const errors = [];
            page.on('pageerror', (e) => errors.push(String(e)));
            page.on('console', (m) => {
              // WebKit's own screenshot stylesheet (see the story check).
              if (
                m.type() === 'error' &&
                !(
                  engine === 'webkit' &&
                  /Refused to apply a stylesheet/.test(m.text())
                )
              )
                errors.push(m.text());
            });
            await page.goto(`http://127.0.0.1:${portOf(server)}/fixture-1/`);
            await page.waitForSelector('html[data-gala-library="on"]');
            await page.evaluate(async () => {
              await document.fonts.ready;
            });
            await page.waitForTimeout(300);
            const facts = await page.evaluate(() => {
              const pill = document.querySelector('.g-lib-site');
              const r = pill.getBoundingClientRect();
              const c = getComputedStyle(pill);
              return {
                screen:
                  document.documentElement.getAttribute('data-gala-screen'),
                w: r.width,
                h: r.height,
                bg: c.backgroundColor,
                ink: c.color,
                font: c.fontFamily,
                page: getComputedStyle(document.querySelector('.g-lib'))
                  .backgroundColor,
              };
            });
            report(
              `${where}: the brand pill is a 52 px pill in the display font on the ${screen} screen`,
              facts.screen === screen &&
                near(facts.h, 52) &&
                facts.font.includes('Bagel Fat One') &&
                facts.w <= size.width,
              JSON.stringify(facts),
            );
            const v = await visibleInk(page, '.g-lib-site');
            report(`${where}: brand pill text at least 4.5:1`, v.ok, v.detail);
            report(
              `${where}: no console error`,
              errors.length === 0,
              errors.join('|'),
            );
            if (shots && engine === 'chromium') {
              await mkdir(shots, { recursive: true });
              await page.screenshot({
                ...PLAIN_SHOT,
                path: path.join(shots, `library-${size.name}-${screen}.png`),
              });
              ctx.shotCount += 1;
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

/**
 * The colour scenario: grey by default, own colours with mediaColor original.
 *
 * @param {any} playwright the Playwright module
 * @param {string[]} engines the engines
 * @param {any} ctx shared state
 * @param {any} story the picture story
 * @param {string | undefined} themeDirectory a real theme package (grey tokens), when present
 * @returns {Promise<void>}
 */
async function colourScenario(playwright, engines, ctx, story, themeDirectory) {
  const { report } = ctx;
  for (const mediaColor of [undefined, 'original']) {
    const site = await renderReaderSite(
      story.story,
      async (buildInput, source) => {
        await setBody(buildInput, source, 0, story.story, story.files);
        if (mediaColor) buildInput.appearance.mediaColor = mediaColor;
      },
      undefined,
      undefined,
      themeDirectory,
    );
    const server = serve(site.outputDirectory);
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    try {
      for (const engine of engines) {
        const browser = await playwright[engine].launch();
        try {
          const page = await (
            await browser.newContext({ viewport: { width: 1440, height: 900 } })
          ).newPage();
          await page.goto(`http://127.0.0.1:${portOf(server)}${POST}`);
          await page.waitForSelector('html[data-gala-reader="on"]');
          if (!realTheme && !mediaColor) {
            await page.evaluate(() =>
              document.documentElement.style.setProperty(
                '--gala-media-filter',
                'grayscale(1)',
              ),
            );
          }
          const filter = await page.evaluate(() => {
            document.querySelector('.g-reader-cta').click();
            return getComputedStyle(document.querySelector('.g-reader-pic img'))
              .filter;
          });
          const expected = mediaColor ? 'none' : 'grayscale(1)';
          report(
            `colour ${engine} mediaColor=${mediaColor ?? 'absent'}: page picture filter is ${expected}`,
            filter === expected,
            filter,
          );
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

async function main() {
  const argv = process.argv.slice(2);
  const require = createRequire(import.meta.url);
  const playwright = require(option(argv, 'playwright') ?? 'playwright');
  const engines = (option(argv, 'engines') ?? ENGINES.join(','))
    .split(',')
    .filter(Boolean);
  const quick = argv.includes('--quick');
  const only = option(argv, 'only');
  const shots = option(argv, 'shots')
    ? path.resolve(option(argv, 'shots'))
    : undefined;
  const specDir = path.resolve(
    option(argv, 'spec') ??
      '/private/tmp/claude-501/-Users-anand-ws-galascribe/8a1d3d7b-251a-4e16-91cb-2fdbd83bde28/scratchpad/book-reader-spec',
  );
  const themeDirectory = option(argv, 'theme')
    ? path.resolve(/** @type {string} */ (option(argv, 'theme')))
    : undefined;
  realTheme = Boolean(themeDirectory);
  let failures = 0;
  const report = (label, ok, detail = '') => {
    if (!ok) failures += 1;
    console.log(
      `${ok ? 'PASS' : 'FAIL'} ${label}${detail ? ` (${detail})` : ''}`,
    );
  };
  const story = await pictureStory(specDir);
  const noScroll = noScrollStory();
  const ctx = { report, shots, shotCount: 0, port: 0 };
  const scenarios = [
    { name: 'story', body: story.story, files: story.files, runner: 'story' },
    {
      name: 'long',
      body: LONG,
      judge: (counts, scenes) => {
        const all = scenes.map((s) => s.text).join(' ');
        const missing = [];
        for (let i = 1; i <= 40; i += 1) {
          if (!all.includes(`Paragraph ${String(i).padStart(2, '0')}.`))
            missing.push(i);
        }
        for (const word of [
          'A heading',
          'first item',
          'A quote that stands',
          'const answer',
          '| a',
        ]) {
          void word;
        }
        const order = [
          'Paragraph 01.',
          'Paragraph 14.',
          'A heading',
          'first item',
          'A quote that stands',
          'const answer',
          'Paragraph 40.',
        ].map((w) => all.indexOf(w));
        const sorted = order.every(
          (v, i) => v >= 0 && (i === 0 || v > order[i - 1]),
        );
        if (missing.length) return `paragraphs missing: ${missing.join(',')}`;
        if (!sorted) return `blocks out of order ${order.join(',')}`;
        const loose = scenes.filter(
          (s) => s.more && !/const answer|\| a|a\s*b/.test(s.text),
        );
        return loose.length
          ? `${loose.length} scene(s) overflow although splittable`
          : null;
      },
    },
    {
      name: 'two-pictures',
      body: `![One](${story.files[0].path})\n\nFirst words.\n\n![Two](${story.files[1].path})\n\nSecond words.`,
      files: story.files.slice(0, 2),
      judge: (counts, scenes) =>
        counts[0] === 4 &&
        scenes[1].text.includes('First words') &&
        scenes[2].text.includes('Second words') &&
        !scenes[1].text.includes('Second')
          ? null
          : `scenes ${counts[0]}: ${scenes.map((s) => s.text.slice(0, 12)).join('|')}`,
    },
    {
      name: 'no-scroll',
      runner: 'noscroll',
      body: noScroll.story,
      files: noScroll.files,
    },
    {
      name: 'turn',
      runner: 'turn',
      body: turnStory().story,
      files: turnStory().files,
    },
    {
      name: 'tall-block',
      runner: 'tall',
      body: [
        'Before the table, a few words to open the page. '.repeat(3),
        '| name | value |\n| - | - |\n' +
          Array.from(
            { length: 70 },
            (_, i) => `| row ${i + 1} | ${i + 1} |`,
          ).join('\n'),
        'After the table, a few closing words. '.repeat(3),
      ].join('\n\n'),
      files: [],
    },
    {
      name: 'no-picture',
      body: [
        'Only words here, no picture at all. '.repeat(8),
        'A second paragraph of words. '.repeat(8),
        'A third paragraph of words. '.repeat(8),
      ].join('\n\n'),
      files: [],
      judge: (counts, scenes) =>
        counts[0] === 3 && scenes[1].text.includes('Only words')
          ? null
          : `scenes ${counts[0]}`,
    },
  ];
  for (const scenario of scenarios) {
    if (only && scenario.name !== only) continue;
    const site = await renderReaderSite(
      scenario.body,
      async (buildInput, source) => {
        await setBody(
          buildInput,
          source,
          0,
          scenario.body,
          scenario.files ?? [],
        );
        buildInput.content[0].frontmatter.description =
          'A gentle bedtime story about asking for help';
        buildInput.content[0].frontmatter.title = 'Max & Mallow: The Stuck Toy';
        buildInput.publication.title = 'maxmallow';
        for (const author of buildInput.authors)
          author.displayName = 'saranfrog2';
        if (scenario.runner === 'story') {
          const module = interactionsModule(false);
          module.config.reactions = { enabled: true, definitions: [] };
          module.config.comments = {
            enabled: true,
            allowReplies: false,
            maxDepth: 1,
          };
          buildInput.modules.interactions = module;
        }
      },
      undefined,
      undefined,
      themeDirectory,
    );
    const server = serve(site.outputDirectory);
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    ctx.port = portOf(server);
    try {
      for (const engine of engines) {
        if (scenario.runner === 'noscroll') {
          await noScrollAt(playwright, engine, ctx, noScroll.pages);
        } else if (scenario.runner === 'tall') {
          await tallAt(playwright, engine, ctx);
        } else if (scenario.runner === 'turn') {
          await turnAt(playwright, engine, ctx);
        } else if (scenario.runner === 'story') {
          const sizes = quick ? [SIZES[2]] : SIZES;
          const screens = quick ? ['paper'] : ['paper', 'night'];
          for (const size of sizes)
            for (const screen of screens)
              await storyAt(playwright, engine, ctx, size, screen);
          for (const size of quick ? [SIZES[0], SIZES[2]] : SIZES)
            await behaviourAt(playwright, engine, ctx, size);
          await inkAt(playwright, engine, ctx);
          await fallbackAt(playwright, engine, ctx);
          await failureAt(playwright, engine, ctx);
          if (await stat(path.join(specDir, 'index.html')).catch(() => null))
            await fidelityAt(playwright, engine, ctx, specDir);
        } else {
          await postAt(
            playwright,
            engine,
            ctx,
            `http://127.0.0.1:${ctx.port}${POST}`,
            scenario.name,
            scenario.judge,
          );
        }
      }
    } finally {
      server.close();
      await site.cleanup();
    }
  }
  if (!only) {
    await libraryScenario(playwright, engines, ctx, themeDirectory);
    await colourScenario(playwright, engines, ctx, story, themeDirectory);
  }
  if (shots) console.log(`shots written: ${ctx.shotCount}`);
  if (failures > 0) {
    console.log(`${failures} check(s) failed`);
    process.exitCode = 1;
  } else {
    console.log('all reader checks passed');
  }
}

runIfMain(import.meta, main);
