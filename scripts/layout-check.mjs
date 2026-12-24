/**
 * Layout guard: build the repository's own rich test fixture site with the
 * base layer, open it in Chromium and print one PASS/FAIL fact per measured
 * layout rule, at 1440x900 and 390x844, in light and dark. Exits non-zero on
 * any failure. Prints facts only, never screenshots.
 *
 * Usage: `npm run layout:check` (needs `npx playwright install chromium` once).
 */

/* global document, window, getComputedStyle */
import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { createServer } from 'node:http';
import path from 'node:path';

import { chromium } from 'playwright';

import {
  GALA_BASE_DEFAULT_TOKEN_CSS,
  GALA_BASE_STYLESHEET_SOURCE,
} from '../src/core/internal/appearance/base-layer.js';
import { getMessages } from '../src/core/internal/messages.js';
import { loadSitePolicyDefaults } from '../src/core/internal/policy-defaults-node.js';
import { buildGeneratedPages } from '../src/core/internal/page-kinds.js';
import { PERSONAL_COMPOSITION } from '../src/core/internal/template-composition.js';

import { renderPublication } from '../src/core/index.js';
import { buildRichFixture } from '../test/helpers/page-kind-fixtures.js';
import {
  createRenderDirectories,
  testProvenance,
} from '../test/helpers/render-fixtures.js';
import { applyCurrentRenderPolicy } from '../test/helpers/schema-fixtures.js';
import { runIfMain } from './run-if-main.mjs';

const TOLERANCE = 0.75;
const VIEWPORTS = [
  { name: '1440x900', width: 1440, height: 900 },
  { name: '1280x800', width: 1280, height: 800 },
  { name: '1024x768', width: 1024, height: 768 },
  { name: '960x800', width: 960, height: 800 },
  { name: '800x900', width: 800, height: 900 },
  { name: '390x844', width: 390, height: 844 },
  { name: '320x640', width: 320, height: 640 },
];
/** The widest viewport at which the primary navigation is in the menu. */
const MENU_MAX_WIDTH = 960;
const SCHEMES = ['light', 'dark'];
const CONTENT_TYPES = new Map([
  ['.html', 'text/html; charset=utf-8'],
  ['.css', 'text/css; charset=utf-8'],
  ['.js', 'text/javascript; charset=utf-8'],
  ['.json', 'application/json'],
  ['.svg', 'image/svg+xml'],
  ['.xml', 'application/xml'],
]);

/**
 * The rich fixture, adjusted so that it holds a one-part series and one
 * article with enough headings to carry the Contents rail.
 *
 * @returns {Promise<Record<string, any>>} the build input
 */
async function buildLayoutFixture() {
  const input = /** @type {Record<string, any>} */ (await buildRichFixture());
  const articles = input.content.filter(
    (/** @type {any} */ r) =>
      r.frontmatter.kind === 'article' && r.frontmatter.status !== 'unlisted',
  );
  for (const record of input.content) {
    if (record.frontmatter.series === 'story') {
      record.frontmatter.series = undefined;
      record.frontmatter.seriesOrder = undefined;
    }
  }
  articles[1].frontmatter.series = 'story';
  articles[1].frontmatter.seriesOrder = 1;
  // The first article carries the Contents rail; the second has none.
  articles[0].body = [
    '<p>Opening paragraph of the contents article.</p>',
    '<h2 id="first-heading">First heading</h2>',
    '<p>Paragraph one.</p>',
    '<h2 id="second-heading">Second heading</h2>',
    '<p>Paragraph two.</p>',
    '<h2 id="third-heading">Third heading</h2>',
    '<p>Paragraph three.</p>',
  ].join('');
  articles[1].body = '<p>Plain paragraph of the article without a rail.</p>';
  await applyCurrentRenderPolicy(input);
  return input;
}

/**
 * @param {string} root the rendered output directory
 * @returns {import('node:http').Server} a static file server
 */
function serve(root) {
  return createServer(async (request, response) => {
    try {
      let pathname = decodeURIComponent(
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
 * Measured in the page; returns plain numbers and strings only.
 *
 * @returns {Record<string, any>} the measured facts
 */
function measure() {
  /**
   * @param {string} selector element selector
   * @param {ParentNode} [root] search root
   * @returns {Record<string, any> | null} its box
   */
  const box = (selector, root = document) => {
    const el = root.querySelector(selector);
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return {
      left: r.left,
      right: r.right,
      top: r.top,
      bottom: r.bottom,
      display: getComputedStyle(el).display,
    };
  };
  /**
   * @param {Element} el the element
   * @returns {{left: number, right: number}} its content-box edges
   */
  const content = (el) => {
    const r = el.getBoundingClientRect();
    const s = getComputedStyle(el);
    return {
      left: r.left + parseFloat(s.paddingLeft) + parseFloat(s.borderLeftWidth),
      right:
        r.right - parseFloat(s.paddingRight) - parseFloat(s.borderRightWidth),
    };
  };
  const out = {
    overflow: document.documentElement.scrollWidth - window.innerWidth,
    wide: [...document.body.querySelectorAll('*')]
      .filter(
        (el) => el.getBoundingClientRect().right > window.innerWidth + 0.5,
      )
      .slice(0, 3)
      .map((el) => el.tagName.toLowerCase() + '.' + el.className),
    header: null,
    footer: null,
    article: null,
    series: null,
    share: null,
  };
  const row = document.querySelector('.g-header-row');
  if (row) {
    out.header = {
      content: content(row),
      rowTop: row.getBoundingClientRect().top,
      rowBottom: row.getBoundingClientRect().bottom,
      brand: box('.g-header-row > .g-brand'),
      nav: box('.g-header-row > .g-nav'),
      actions: box('.g-header-row > .g-actions'),
      menu: box('.g-header-row .g-menu'),
    };
  }
  const base = document.querySelector('.g-footer-base');
  if (base) {
    const r = base.getBoundingClientRect();
    const before = getComputedStyle(base, '::before');
    const grid = document.querySelector('.g-footer-grid');
    const tracks = grid
      ? getComputedStyle(grid).gridTemplateColumns.split(' ').filter(Boolean)
          .length
      : 0;
    out.footer = {
      content: content(base),
      borderLeft: r.left + parseFloat(before.left),
      borderRight: r.left + parseFloat(before.left) + parseFloat(before.width),
      ownBorderTop: getComputedStyle(base).borderTopWidth,
      tracks,
      columns: grid
        ? [...grid.children].filter(
            (c) => getComputedStyle(c).display !== 'none',
          ).length
        : 0,
    };
  }
  const head = document.querySelector('.g-article-head');
  const prose = document.querySelector('.g-article-grid .g-prose p');
  if (head && prose) {
    out.article = {
      proseLeft: prose.getBoundingClientRect().left,
      toc: document.querySelector('.g-toc') !== null,
      edges: [...head.children].map((c) => ({
        name: c.tagName.toLowerCase() + (c.className ? '.' + c.className : ''),
        left: c.getBoundingClientRect().left,
      })),
      h1Left: head.querySelector('h1')?.getBoundingClientRect().left ?? null,
    };
  }
  const share = document.querySelector('.g-article-meta .g-share');
  const shareBox = share?.parentElement;
  if (share && shareBox && getComputedStyle(share).display !== 'none') {
    out.share = {
      limit: content(shareBox).right,
      right: Math.max(
        ...[...share.children].map((c) => c.getBoundingClientRect().right),
      ),
    };
  }
  const label = document.querySelector('.g-series-card .g-label');
  if (label) out.series = label.textContent ?? '';
  return out;
}

/**
 * @param {number} a
 * @param {number} b
 * @returns {boolean} whether the two edges coincide
 */
const same = (a, b) => Math.abs(a - b) <= TOLERANCE;

/**
 * Footer variants: the same site with fewer footer columns.
 *
 * @type {readonly {label: string, onlyHome: boolean, hasNav: boolean, widen?: boolean, mutate: (input: Record<string, any>) => void}[]}
 */
const VARIANTS = [
  { label: '', onlyHome: false, hasNav: true, mutate: () => {} },
  {
    label: 'long brand, 7-item nav',
    onlyHome: true,
    hasNav: true,
    // Wider text than any one platform's fonts, so every OS catches overflow.
    widen: true,
    mutate: (input) => {
      input.publication.title = 'A Very Long Publication Name Of Forty';
      input.navigation.items = [
        'Archive',
        'Tags',
        'Series',
        'About',
        'Authors',
        'Contact',
        'Elsewhere',
      ].map((label) => ({
        type: 'internal',
        label,
        route: `/${label.toLowerCase()}`,
        children: [],
      }));
    },
  },
  {
    label: '3-column footer',
    onlyHome: true,
    hasNav: true,
    mutate: (input) => {
      input.navigation.footerItems = [];
    },
  },
  {
    label: '2-column footer',
    onlyHome: true,
    hasNav: false,
    mutate: (input) => {
      input.navigation.footerItems = [];
      input.navigation.items = [];
    },
  },
];

/**
 * Build one variant of the fixture site, serve it and measure it.
 *
 * @param {import('playwright').Browser} browser the shared browser
 * @param {(typeof VARIANTS)[number]} variant the site variant
 * @param {(ok: boolean, name: string, detail: string) => void} report records a fact
 * @returns {Promise<void>}
 */
async function checkSite(browser, variant, report) {
  const dirs = await createRenderDirectories();
  const input = await buildLayoutFixture();
  variant.mutate(input);
  const { manifest } = await renderPublication(input, {
    outputDirectory: dirs.outputDirectory,
    workDirectory: dirs.workDirectory,
    sourceDirectory: dirs.sourceDirectory,
    provenance: testProvenance(),
  });
  // Routes are files under the output directory, `basePath` included; the
  // static server below serves that directory at its root.
  const siteDir = String(input.basePath).replace(/^\/+|\/+$/g, '');
  const pages = new Set();
  for (const route of manifest.routes) {
    if (route.routeClass !== 'html') continue;
    pages.add(route.path);
  }
  /**
   * @param {string} slug the route under the site's base path ('' is home)
   * @returns {string | undefined} the page's file path when it was built
   */
  const find = (slug) => {
    const file = `${siteDir ? `${siteDir}/` : ''}${slug}${slug ? '/' : ''}index.html`;
    return pages.has(file) ? file : undefined;
  };
  const allTargets = [
    { name: 'home', file: find(''), home: true },
    { name: 'article-with-contents', file: find('first-article') },
    { name: 'article-without-contents', file: find('second-article') },
  ];
  const targets = variant.onlyHome ? allTargets.slice(0, 1) : allTargets;
  const server = serve(dirs.outputDirectory);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = /** @type {import('node:net').AddressInfo} */ (
    server.address()
  );
  try {
    for (const viewport of VIEWPORTS) {
      for (const scheme of SCHEMES) {
        const context = await browser.newContext({
          viewport: { width: viewport.width, height: viewport.height },
          colorScheme: /** @type {'light' | 'dark'} */ (scheme),
          // The injected widening style is the check's own, not the site's.
          bypassCSP: Boolean(variant.widen),
        });
        for (const target of targets) {
          const tag = `${viewport.name} ${scheme} ${target.name}${variant.label ? ` (${variant.label})` : ''}`;
          if (!target.file) {
            report(false, `${tag} page exists`, 'page not found in the build');
            continue;
          }
          const page = await context.newPage();
          const url = `http://127.0.0.1:${port}/${target.file.replace(/index\.html$/, '')}`;
          await page.goto(url, { waitUntil: 'load' });
          if (variant.widen)
            await page.addStyleTag({
              content:
                '[data-gala-publication-root] * { letter-spacing: .06em !important; }',
            });
          const m = await page.evaluate(measure);
          await page.close();
          report(
            m.overflow <= 0,
            `${tag} no horizontal overflow`,
            `scrollWidth-innerWidth=${m.overflow}${m.overflow > 0 ? ` past-edge=${m.wide.join(' ')}` : ''}`,
          );
          const h = m.header;
          if (!h || !h.brand || !h.actions) {
            report(false, `${tag} header present`, 'missing brand or actions');
          } else {
            const edgeL = same(h.brand.left, h.content.left);
            const edgeR = same(h.actions.right, h.content.right);
            report(
              edgeL,
              `${tag} brand.left == content-left`,
              `${h.brand.left.toFixed(1)} vs ${h.content.left.toFixed(1)}`,
            );
            report(
              edgeR,
              `${tag} actions.right == content-right`,
              `${h.actions.right.toFixed(1)} vs ${h.content.right.toFixed(1)}`,
            );
            const oneRow = [
              h.brand,
              h.actions,
              ...(h.nav && h.nav.display !== 'none' ? [h.nav] : []),
            ].every(
              (b) =>
                b.top < h.rowBottom &&
                b.bottom > h.rowTop &&
                Math.abs(
                  (b.top + b.bottom) / 2 - (h.brand.top + h.brand.bottom) / 2,
                ) < 8,
            );
            report(
              oneRow,
              `${tag} header on one row`,
              `row ${h.rowTop.toFixed(0)}..${h.rowBottom.toFixed(0)} brand ${h.brand.left.toFixed(0)},${h.brand.top.toFixed(0)}..${h.brand.right.toFixed(0)},${h.brand.bottom.toFixed(0)} actions ${h.actions.left.toFixed(0)},${h.actions.top.toFixed(0)}..${h.actions.right.toFixed(0)},${h.actions.bottom.toFixed(0)}`,
            );
            if (!variant.hasNav) {
              // No primary navigation in this variant: nothing to order or move.
            } else if (viewport.width > MENU_MAX_WIDTH) {
              const nav = h.nav;
              const order =
                nav !== null &&
                nav.display !== 'none' &&
                h.brand.right <= nav.left &&
                nav.right <= h.actions.left;
              report(
                order,
                `${tag} brand < nav < actions`,
                nav
                  ? `${h.brand.left.toFixed(0)} < ${nav.left.toFixed(0)} < ${h.actions.left.toFixed(0)}`
                  : 'no nav',
              );
              if (nav)
                report(
                  nav.left - h.brand.right < 80,
                  `${tag} nav follows the brand`,
                  `gap=${(nav.left - h.brand.right).toFixed(0)}px`,
                );
            } else {
              const navHidden = !h.nav || h.nav.display === 'none';
              report(
                navHidden && h.menu !== null && h.menu.display !== 'none',
                `${tag} nav moved into menu`,
                `nav=${h.nav?.display ?? 'none'} menu=${h.menu?.display ?? 'none'}`,
              );
            }
          }
          const f = m.footer;
          if (!f) {
            report(false, `${tag} footer present`, 'missing .g-footer-base');
          } else {
            report(
              same(f.borderLeft, f.content.left) &&
                same(f.borderRight, f.content.right) &&
                f.ownBorderTop === '0px',
              `${tag} footer-base border == content box`,
              `${f.borderLeft.toFixed(1)}..${f.borderRight.toFixed(1)} vs ${f.content.left.toFixed(1)}..${f.content.right.toFixed(1)}`,
            );
            if (viewport.width > MENU_MAX_WIDTH)
              report(
                f.tracks === f.columns,
                `${tag} footer tracks == rendered columns`,
                `tracks=${f.tracks} columns=${f.columns}`,
              );
            else {
              const expected =
                viewport.width > 640 ? Math.min(2, f.columns) : 1;
              report(
                f.tracks === expected,
                `${tag} footer stacks to ${expected} track(s)`,
                `tracks=${f.tracks}`,
              );
            }
          }
          if (target.name.startsWith('article')) {
            const a = m.article;
            if (!a) {
              report(
                false,
                `${tag} article head present`,
                'missing head or prose',
              );
            } else {
              const expectRail = target.name === 'article-with-contents';
              const railOk =
                viewport.width >= 1200 ? a.toc === expectRail : true;
              report(
                railOk,
                `${tag} contents rail as expected`,
                `rail=${a.toc}`,
              );
              const bad = a.edges.filter((e) => !same(e.left, a.proseLeft));
              report(
                a.h1Left !== null &&
                  same(a.h1Left, a.proseLeft) &&
                  bad.length === 0,
                `${tag} heading block == body left edge`,
                `h1=${a.h1Left?.toFixed(1)} body=${a.proseLeft.toFixed(1)} off=${bad.map((e) => e.name).join(',') || 'none'}`,
              );
              if (m.share) {
                report(
                  m.share.right <= m.share.limit + TOLERANCE,
                  `${tag} share row stays inside the article meta row`,
                  `rightmost=${m.share.right.toFixed(1)} limit=${m.share.limit.toFixed(1)}`,
                );
              }
            }
          }
          if (target.home) {
            report(
              typeof m.series === 'string' &&
                /(^|\D)1 part(?!s)/.test(m.series) &&
                !/1 parts/.test(m.series),
              `${tag} one-part series label`,
              JSON.stringify(m.series),
            );
          }
        }
        await context.close();
      }
    }
  } finally {
    server.close();
    await dirs.cleanup();
  }
}

/**
 * The personal composition (theme Minimal): the contents rail sits beside the
 * top of the post on a wide screen, and keeps the in-post fold on a phone.
 *
 * @param {import('playwright').Browser} browser the shared browser
 * @param {(ok: boolean, name: string, detail: string) => void} report records a fact
 * @param {boolean} [withCover] give the post a full-width cover
 * @returns {Promise<void>}
 */
async function checkPersonalRail(browser, report, withCover = false) {
  const input = /** @type {any} */ (await buildLayoutFixture());
  const record = input.content.find(
    (/** @type {any} */ r) => r.frontmatter.title === 'Second article',
  );
  // A post shaped like a real one: a description, a summary box, an author,
  // a date and tags above the body, so the head is tall.
  record.frontmatter.description =
    'A short description of the post that sits under its title and runs onto a second line on a narrow column.';
  record.frontmatter.summary =
    'The summary box: two sentences that tell a reader what the post covers. It makes the head taller, as it does on a real post.';
  const digest = `sha256:${'ab'.repeat(32)}`;
  if (withCover) {
    record.frontmatter.hero = {
      file: { path: 'img/cover.png', sourceDigest: digest },
      alt: 'A cover',
      role: 'informative',
    };
  }
  record.body = [
    '<h2 id="one">One</h2>',
    ...Array.from(
      { length: 12 },
      () => '<p>Long paragraph. '.repeat(8) + '</p>',
    ),
    '<h2 id="two">Two</h2><p>B.</p><h2 id="three">Three</h2><p>C.</p>',
  ].join('');
  const page = buildGeneratedPages(input, {
    getMessages,
    loadPolicyDefaults: loadSitePolicyDefaults,
    pageBody: (/** @type {string} */ body) => body,
    composition: PERSONAL_COMPOSITION,
    mediaAssets: withCover
      ? [
          {
            path: `assets/media/${'ab'.repeat(32)}/original.png`,
            mediaType: 'image/png',
          },
        ]
      : [],
  }).find((p) => p.kind === 'article' && p.title === 'Second article');
  if (!page) throw new Error('personal fixture article missing');
  const html = `<!doctype html><html><head><meta charset="utf-8"><style>${GALA_BASE_DEFAULT_TOKEN_CSS}${GALA_BASE_STYLESHEET_SOURCE}</style></head><body data-gala-publication-root>${page.bodyHtml}</body></html>`;
  for (const [width, height] of [
    [1280, 900],
    [1600, 900],
    [375, 800],
  ]) {
    const context = await browser.newContext({ viewport: { width, height } });
    const tab = await context.newPage();
    await tab.setContent(html);
    const measure = () =>
      tab.evaluate(() => {
        const box = (/** @type {Element | null} */ el) =>
          el ? el.getBoundingClientRect() : null;
        const toc = document.querySelector('.g-toc');
        const prose = document.querySelector('.g-prose');
        const t =
          toc && getComputedStyle(toc).display !== 'none' ? box(toc) : null;
        const p = box(prose);
        // The first block of the body that is shown (the in-post fold is
        // hidden on a wide screen).
        const firstBlock = [...(prose?.children ?? [])].find(
          (el) => getComputedStyle(el).display !== 'none',
        );
        const mobile = document.querySelector('.g-toc-mobile');
        return {
          tocTop: t?.top ?? null,
          tocRight: t?.right ?? null,
          h1Top: box(document.querySelector('.g-article-head h1'))?.top ?? null,
          dekTop:
            box(document.querySelector('.g-article-head .g-dek'))?.top ?? null,
          blockTop: box(firstBlock ?? null)?.top ?? null,
          proseTop: p?.top ?? null,
          proseLeft: p?.left ?? null,
          mobileShown: mobile
            ? getComputedStyle(mobile).display !== 'none'
            : false,
          scrollY: window.scrollY,
        };
      });
    const m = await measure();
    const tag = `${width}x${height} personal contents${withCover ? ' with a cover' : ''}`;
    if (width >= 1200) {
      report(
        m.tocRight !== null &&
          m.proseLeft !== null &&
          m.tocRight <= m.proseLeft + 0.5,
        `${tag} rail is left of the article column`,
        `tocRight=${m.tocRight} articleLeft=${m.proseLeft}`,
      );
      if (withCover) {
        report(
          m.tocTop !== null &&
            m.proseTop !== null &&
            Math.abs(m.tocTop - m.proseTop) <= 16,
          `${tag} rail starts beside the body, below the cover`,
          `tocTop=${m.tocTop} bodyTop=${m.proseTop} h1Top=${m.h1Top}`,
        );
      } else {
        // The rail starts beside the top of the post: not above the title, not
        // below the first paragraph under it, so it shows on the first screen.
        // (4.30.2 compared it with the body's top, which is the same row on
        // the page but 300 px below the title on a real post.)
        report(
          m.tocTop !== null &&
            m.h1Top !== null &&
            m.dekTop !== null &&
            m.tocTop >= m.h1Top - 16 &&
            m.tocTop <= m.dekTop + 16 &&
            m.tocTop < height,
          `${tag} rail top is beside the title (not above it, not below the first paragraph)`,
          `tocTop=${m.tocTop} h1Top=${m.h1Top} firstParagraphTop=${m.dekTop} bodyFirstBlockTop=${m.blockTop}`,
        );
      }
      await tab.evaluate(() => window.scrollTo(0, window.scrollY + 1800));
      const s = await measure();
      report(
        s.scrollY > 0 &&
          s.tocTop !== null &&
          s.tocTop >= 0 &&
          s.tocTop <= 140 &&
          s.proseTop !== null &&
          s.proseTop < 0,
        `${tag} rail stays sticky while the post scrolls`,
        `scrollY=${s.scrollY} tocTop=${s.tocTop} articleTop=${s.proseTop}`,
      );
    } else {
      report(
        m.tocTop === null && m.mobileShown,
        `${tag} phone keeps the in-post fold`,
        `rail=${m.tocTop} fold=${m.mobileShown}`,
      );
    }
    await context.close();
  }
}

/**
 * @returns {Promise<void>}
 */
async function main() {
  /** @type {string[]} */
  const failures = [];
  /**
   * @param {boolean} ok whether the fact holds
   * @param {string} name the fact
   * @param {string} detail the measured values
   */
  const report = (ok, name, detail) => {
    console.log(`${ok ? 'PASS' : 'FAIL'} ${name}: ${detail}`);
    if (!ok) failures.push(name);
  };
  const browser = await chromium.launch();
  try {
    for (const variant of VARIANTS) await checkSite(browser, variant, report);
    await checkPersonalRail(browser, report);
    await checkPersonalRail(browser, report, true);
  } finally {
    await browser.close();
  }
  console.log(
    failures.length === 0
      ? 'layout:check passed'
      : `layout:check FAILED (${failures.length})`,
  );
  if (failures.length > 0) process.exitCode = 1;
}

runIfMain(import.meta, main);
