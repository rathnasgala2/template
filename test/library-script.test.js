/**
 * The library script (`gala-library.js`): the shipped source runs in JSDOM
 * against the server's library markup (the Reader composition's home page and
 * listings). It builds one screen of five rows or six covers, pages by button,
 * keys and swipe, follows the listing's own neighbouring page past the first or
 * last screen, shows the reader's state for each post from the progress the
 * reading view stores, and opens the Collections and View panels.
 */

import { strict as assert } from 'node:assert';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { test } from 'node:test';

import { JSDOM } from 'jsdom';

const SOURCE = await readFile(
  path.resolve(
    import.meta.dirname,
    '../src/modules/interactions/browser/gala-library.js',
  ),
  'utf8',
);

const DAY = 86400000;
const TAG =
  '<script data-gala-library-script data-library-previous="Zurueck" data-library-next="Weiter" data-library-status="Seite {current} von {total}" data-library-collections="Sammlungen" data-library-view="Ansicht" data-library-show-as="Zeige als" data-library-list="Liste" data-library-covers="Cover" data-library-new="Neu" data-library-read="Gelesen" data-library-screen="Bild" data-library-paper="Papier" data-library-dark="Dunkel" data-library-search="Suche" data-library-subscribe="Abonnieren"></script>';

/**
 * @param {number} index the post's number
 * @param {number} daysAgo how long ago it was published
 * @returns {string} one shelf row, as the server writes it
 */
function row(index, daysAgo) {
  const published = new Date(Date.now() - daysAgo * DAY).toISOString();
  const cover =
    index === 2
      ? '<span class="g-cover g-cover-picture"><img src="/c/320w.png" alt=""></span>'
      : `<span class="g-cover"><span>${String.fromCharCode(64 + index)}</span></span>`;
  return (
    `<li class="g-shelf-item"><a class="g-shelf-link" href="/site/post-${index}/" data-published="${published}">${cover}` +
    `<span class="g-shelf-text"><span class="g-shelf-title">Post ${index}</span><span class="g-shelf-meta">tag · ${index} min read</span></span></a></li>`
  );
}

/**
 * @param {object} [options]
 * @param {number} [options.posts] how many posts the page holds
 * @param {Record<string, string>} [options.stored] localStorage rows to start with
 * @param {boolean} [options.rtl] a right-to-left page
 * @param {boolean} [options.blocked] a localStorage that throws
 * @param {boolean} [options.neighbours] a previous and a next listing page
 * @param {boolean} [options.noSection] a page with no library
 * @param {string} [options.allowed] the colour modes the author allows
 * @param {string} [options.url] the document's address (`about:srcdoc` in a preview frame)
 * @returns {any} the booted page
 */
function boot({
  posts = 12,
  stored = {},
  rtl = false,
  blocked = false,
  neighbours = false,
  noSection = false,
  allowed = '',
  url = '',
} = {}) {
  const rows = Array.from({ length: posts }, (_, i) =>
    row(i + 1, i < 2 ? 3 + i : 100 + i),
  ).join('');
  const library = noSection
    ? '<p>plain</p>'
    : `<section class="g-library" data-gala-library><div class="g-library-top"><h1 class="g-library-title">The Site</h1><p class="g-library-about">About the site.</p></div>` +
      `<div class="g-library-head"><h2>Library</h2><span>${posts} articles</span></div><ol class="g-shelf">${rows}</ol>` +
      (neighbours
        ? `<nav class="g-pagination"><ul><li><a rel="prev" href="#page-prev">P</a></li><li><a rel="next" href="#page-next">N</a></li></ul></nav>`
        : '') +
      `<nav class="g-library-links"><ul><li><a href="/site/">All articles</a> <span>${posts}</span></li><li><a href="/site/tags/fiction/">fiction</a> <span>7</span></li><li><a href="/site/series/story/">story</a> <span>3</span></li></ul></nav></section>` +
      `<section class="g-newsletter"><a class="g-btn" href="https://sub.example/">Join</a></section>`;
  const dom = new JSDOM(
    `<!doctype html><html${rtl ? ' dir="rtl"' : ''}${allowed ? ` data-gala-color-mode-allowed="${allowed}"` : ''}><head><link rel="canonical" href="https://blog.example/site/"></head><body>` +
      `<header class="g-header"><nav class="g-nav"><a href="/site/about/">About us</a><a href="/site/contact/">Contact</a></nav><button class="g-search-btn" type="button" hidden data-action="search">Search</button></header>` +
      `<main>${library}</main>` +
      `<footer><nav class="g-footer-legal"><ul><li><a href="/site/terms/">Terms</a></li><li><a href="/site/privacy/">Privacy</a></li><li><a href="https://made.example/" target="_blank" rel="noopener">Own your audience Galascribe</a></li></ul></nav></footer>` +
      `${TAG}</body></html>`,
    { url: url || 'https://blog.example/site/', runScripts: 'outside-only' },
  );
  const win = /** @type {any} */ (dom.window);
  const store = new Map(Object.entries(stored));
  Object.defineProperty(win, 'localStorage', {
    configurable: true,
    value: blocked
      ? {
          getItem() {
            throw new Error('blocked');
          },
          setItem() {
            throw new Error('blocked');
          },
        }
      : {
          getItem: (/** @type {string} */ k) =>
            store.has(k) ? store.get(k) : null,
          setItem: (/** @type {string} */ k, /** @type {string} */ v) => {
            store.set(k, String(v));
          },
        },
  });
  const harness = /** @type {any} */ ({ win, store, searched: 0 });
  win.document
    .querySelector('[data-action="search"]')
    .addEventListener('click', () => {
      harness.searched += 1;
    });
  win.eval(SOURCE);
  const document = win.document;
  const $ = (/** @type {string} */ q) => document.querySelector(q);
  Object.assign(harness, {
    document,
    root: document.documentElement,
    screen: () => $('.g-lib'),
    state: () => document.documentElement.getAttribute('data-gala-library'),
    rows: () => [...document.querySelectorAll('.g-lib-row')],
    tiles: () => [...document.querySelectorAll('.g-lib-tile')],
    status: () => $('.g-lib-foot span')?.textContent,
    previous: () => $('.g-lib-foot button:first-of-type'),
    next: () => $('.g-lib-foot button:last-of-type'),
    panel: (/** @type {string} */ name) =>
      $(`.g-lib-panel[data-panel="${name}"]`),
    titles: () =>
      [...document.querySelectorAll('.g-lib-title')].map((e) => e.textContent),
    /**
     * @param {string} key
     * @param {Element} [target]
     * @returns {boolean} whether the default stayed
     */
    key(key, target = document.body) {
      return target.dispatchEvent(
        new win.KeyboardEvent('keydown', {
          key,
          bubbles: true,
          cancelable: true,
        }),
      );
    },
    /** @param {number} dx */
    swipe(dx) {
      const target = $('.g-lib-shelf');
      const touch = (/** @type {number} */ x) => ({
        clientX: x,
        clientY: 300,
        identifier: 1,
        target,
      });
      const start = new win.Event('touchstart', { bubbles: true });
      start.touches = [touch(200)];
      target.dispatchEvent(start);
      const end = new win.Event('touchend', { bubbles: true });
      end.changedTouches = [touch(200 + dx)];
      end.touches = [];
      target.dispatchEvent(end);
    },
    /** @param {string} name */
    open(name) {
      $(`[data-opens="${name}"]`).click();
    },
  });
  return harness;
}

test('with no library section the script changes nothing', () => {
  const h = boot({ noSection: true });
  assert.equal(h.screen(), null);
  assert.equal(h.state(), null);
});

test('it builds the screen: the site, its description, two buttons, the heading and count, five rows and the footer line', () => {
  const h = boot();
  assert.equal(h.state(), 'on');
  assert.equal(h.screen().getAttribute('aria-label'), 'The Site');
  assert.equal(h.document.querySelector('.g-lib-site').textContent, 'The Site');
  assert.equal(
    h.document.querySelector('.g-lib-about').textContent,
    'About the site.',
  );
  const buttons = [...h.document.querySelectorAll('.g-lib-top button')].map(
    (b) => b.textContent,
  );
  assert.deepEqual(buttons, ['Sammlungen', 'Ansicht']);
  assert.equal(
    h.document.querySelector('.g-lib-head b').textContent,
    'Library',
  );
  assert.equal(
    h.document.querySelector('.g-lib-head span').textContent,
    '12 articles',
  );
  assert.equal(h.rows().length, 5);
  assert.equal(h.status(), 'Seite 1 von 3');
  assert.equal(h.previous().disabled, true);
  assert.equal(h.next().disabled, false);
  assert.equal(h.previous().getAttribute('aria-label'), 'Zurueck');
  // The server's own markup is left untouched for printing and for failure.
  assert.equal(h.document.querySelectorAll('.g-shelf-item').length, 12);
});

test('each row is a real link to its post, with a small cover, one title line, a quiet line and a state', () => {
  const h = boot();
  const first = h.rows()[0];
  assert.equal(first.tagName, 'A');
  assert.equal(first.getAttribute('href'), '/site/post-1/');
  assert.equal(first.querySelector('.g-lib-title').textContent, 'Post 1');
  assert.equal(
    first.querySelector('.g-lib-meta').textContent,
    'tag · 1 min read',
  );
  assert.equal(
    first.querySelector('.g-lib-cover > span').textContent,
    'A',
    'a typeset cover is one letter in the list',
  );
  const picture = h.rows()[1];
  assert.equal(
    picture.querySelector('.g-lib-cover img').getAttribute('src'),
    '/c/320w.png',
    'a post with a picture shows it, small',
  );
  assert.ok(
    picture.querySelector('.g-lib-cover').classList.contains('g-lib-picture'),
  );
});

test('the Covers view shows six covers, three by two, each with its title and state; the choice is kept', () => {
  const h = boot();
  h.open('view');
  [...h.panel('view').querySelectorAll('[data-view-choice]')][1].click();
  assert.equal(h.tiles().length, 6);
  assert.equal(h.rows().length, 0);
  const tile = h.tiles()[0];
  assert.equal(tile.querySelector('.g-lib-title').textContent, 'Post 1');
  assert.equal(
    tile.querySelector('.g-lib-cover > span').textContent,
    'Post 1',
    'the typeset cover holds the whole title',
  );
  assert.ok(tile.querySelector('.g-lib-cover > i'));
  assert.equal(
    tile.querySelector('.g-lib-meta').textContent,
    'Neu',
    'the state sits under the title',
  );
  assert.equal(h.status(), 'Seite 1 von 2');
  assert.equal(h.store.get('gala:library:view:v1'), 'grid');
  assert.equal(
    boot({ stored: { 'gala:library:view:v1': 'grid' } }).tiles().length,
    6,
  );
  assert.equal(
    boot({ stored: { 'gala:library:view:v1': 'junk' } }).rows().length,
    5,
  );
  assert.equal(
    boot({ blocked: true }).rows().length,
    5,
    'it works with storage blocked',
  );
});

test('paging by button, ArrowRight and ArrowLeft, PageDown and PageUp, and a swipe', () => {
  const h = boot();
  h.next().click();
  assert.equal(h.status(), 'Seite 2 von 3');
  assert.deepEqual(h.titles(), [
    'Post 6',
    'Post 7',
    'Post 8',
    'Post 9',
    'Post 10',
  ]);
  h.key('ArrowLeft');
  assert.equal(h.status(), 'Seite 1 von 3');
  h.key('PageDown');
  h.key('ArrowRight');
  assert.equal(h.status(), 'Seite 3 von 3');
  assert.deepEqual(h.titles(), ['Post 11', 'Post 12']);
  assert.equal(
    h.next().disabled,
    true,
    'no neighbouring listing page: the last screen ends',
  );
  h.key('PageUp');
  assert.equal(h.status(), 'Seite 2 von 3');
  h.swipe(-120);
  assert.equal(h.status(), 'Seite 3 von 3');
  h.swipe(120);
  assert.equal(h.status(), 'Seite 2 von 3');
  h.swipe(-20);
  assert.equal(h.status(), 'Seite 2 von 3', 'a short swipe does nothing');
  const input = h.document.createElement('input');
  h.document.body.appendChild(input);
  h.key('ArrowRight', input);
  assert.equal(h.status(), 'Seite 2 von 3', 'typing keeps its keys');
  assert.equal(h.key('ArrowRight'), false);
});

test('right to left mirrors the arrow keys and the swipe', () => {
  const h = boot({ rtl: true });
  h.key('ArrowLeft');
  assert.equal(h.status(), 'Seite 2 von 3');
  h.key('ArrowRight');
  assert.equal(h.status(), 'Seite 1 von 3');
  h.swipe(120);
  assert.equal(h.status(), 'Seite 2 von 3');
  h.key('PageDown');
  assert.equal(h.status(), 'Seite 3 von 3');
});

test("past the first or last screen the arrows follow the listing's neighbouring page", () => {
  const h = boot({ posts: 7, neighbours: true });
  /** @type {string[]} */
  const followed = [];
  for (const rel of ['prev', 'next']) {
    h.document
      .querySelector(`a[rel="${rel}"]`)
      .addEventListener('click', (/** @type {Event} */ event) => {
        event.preventDefault();
        followed.push(rel);
      });
  }
  assert.equal(
    h.previous().disabled,
    false,
    'a previous listing page keeps the back arrow on',
  );
  h.next().click();
  assert.equal(h.status(), 'Seite 2 von 2');
  assert.equal(
    h.next().disabled,
    false,
    'a next listing page keeps the forward arrow on',
  );
  h.next().click();
  assert.deepEqual(
    followed,
    ['next'],
    "the listing's own next link is followed",
  );
  h.previous().click();
  h.previous().click();
  h.key('ArrowLeft');
  assert.deepEqual(followed, ['next', 'prev', 'prev']);
  const alone = boot({ posts: 3 });
  assert.equal(alone.status(), 'Seite 1 von 1');
  assert.equal(alone.previous().disabled && alone.next().disabled, true);
});

test('the state of a post: a percentage once started, Read at the last page, New only for a recent post never opened', () => {
  const key = (/** @type {number} */ n) =>
    `gala:reader:progress:v1:/site/post-${n}`;
  const h = boot({
    stored: {
      [key(1)]: JSON.stringify({ furthest: 3, pages: 10 }),
      [key(3)]: JSON.stringify({ furthest: 9, pages: 10 }),
      [key(4)]: 'not json',
    },
  });
  const states = h
    .rows()
    .map((r) => r.querySelector('.g-lib-state').textContent);
  // Post 1 is recent but opened: 4 of 10 pages is 40%. Post 2 is recent and
  // never opened: New. Post 3 reached its last page. Posts 4 and 5 are old.
  assert.deepEqual(states, ['40%', 'Neu', 'Gelesen', '', '']);
  assert.ok(h.rows()[1].querySelector('.g-lib-new'));
  assert.ok(!h.rows()[0].querySelector('.g-lib-new'));
  const old = boot({
    stored: { [key(5)]: JSON.stringify({ furthest: 0, pages: 1 }) },
  });
  assert.equal(
    old.rows()[4].querySelector('.g-lib-state').textContent,
    'Gelesen',
    'a one-page post that was opened is read',
  );
  const first = boot();
  assert.deepEqual(
    first.rows().map((r) => r.querySelector('.g-lib-state').textContent),
    ['Neu', 'Neu', '', '', ''],
    'a first-time visitor sees New only on recent posts',
  );
});

test('Collections: every collection with its count, then Search, About, Subscribe, Terms, Privacy and the credit last', () => {
  const h = boot();
  h.open('shelves');
  const panel = h.panel('shelves');
  assert.equal(panel.hidden, false);
  const lines = [...panel.querySelectorAll('.g-lib-line')].map(
    (l) => l.textContent,
  );
  assert.deepEqual(lines, [
    'All articles12',
    'fiction7',
    'story3',
    'Suche',
    'About us',
    'Abonnieren',
    'Terms',
    'Privacy',
  ]);
  assert.equal(
    panel.querySelector('a[href="/site/tags/fiction/"]').textContent,
    'fiction7',
  );
  assert.equal(
    panel.querySelector('a[href="https://sub.example/"]').textContent,
    'Abonnieren',
  );
  assert.equal(
    panel.querySelector('a[href="/site/terms/"]').textContent,
    'Terms',
  );
  assert.equal(
    panel.querySelector('a[href="/site/privacy/"]').textContent,
    'Privacy',
  );
  assert.equal(
    panel.querySelector('a[href="/site/contact/"]'),
    null,
    'only the links the brief names',
  );
  assert.equal(panel.lastElementChild.className, 'g-lib-credit');
  assert.equal(
    panel.lastElementChild.querySelector('a').getAttribute('href'),
    'https://made.example/',
  );
  assert.equal(
    panel.lastElementChild.querySelector('a').textContent,
    'Own your audience Galascribe',
  );
  assert.equal(
    panel.querySelector('[aria-current]').textContent,
    'All articles12',
    'the shelf shown is marked',
  );
  [...panel.querySelectorAll('button')]
    .find((b) => b.textContent === 'Suche')
    .click();
  assert.equal(h.searched, 1, "Search opens the site's own search");
  assert.ok(panel.hidden);
});

test('a site with no credit or newsletter has none in the panel', () => {
  const h = boot();
  h.document.querySelector('.g-newsletter').remove();
  h.document.querySelector('.g-footer-legal a[target]').remove();
  h.document.querySelector('[data-action="search"]').remove();
  h.open('shelves');
  const lines = [...h.panel('shelves').querySelectorAll('.g-lib-line')].map(
    (l) => l.textContent,
  );
  assert.deepEqual(lines, [
    'All articles12',
    'fiction7',
    'story3',
    'About us',
    'Terms',
    'Privacy',
  ]);
  assert.equal(h.panel('shelves').querySelector('.g-lib-credit'), null);
});

test("View: List or Covers, and Paper or Dark through the site's own colour-mode storage", () => {
  const h = boot();
  h.open('view');
  const panel = h.panel('view');
  const [list, covers] = [...panel.querySelectorAll('[data-view-choice]')];
  assert.equal(list.getAttribute('aria-pressed'), 'true');
  covers.click();
  assert.equal(covers.getAttribute('aria-pressed'), 'true');
  const [paper, white, dark] = [
    ...panel.querySelectorAll('[data-mode-choice]'),
  ];
  assert.deepEqual(
    [paper.textContent, white.textContent, dark.textContent],
    ['Papier', 'White', 'Night'],
  );
  dark.click();
  assert.equal(h.store.get('gala:reader:screen:v1'), 'night');
  assert.equal(h.root.getAttribute('data-gala-screen'), 'night');
  assert.equal(h.store.get('gala:appearance:color-mode:v1'), 'dark');
  assert.equal(h.root.getAttribute('data-gala-resolved-color-mode'), 'dark');
  assert.equal(h.root.getAttribute('data-gala-color-mode-selection'), 'dark');
  assert.equal(dark.getAttribute('aria-pressed'), 'true');
  paper.click();
  assert.equal(h.store.get('gala:appearance:color-mode:v1'), 'light');
  assert.equal(
    boot({ allowed: 'dark' }).document.querySelectorAll('[data-mode-choice]')
      .length,
    0,
  );
});

test('panels open with focus inside, close on Escape with focus back, close on a tap outside, and only one is open', () => {
  const h = boot();
  const opener = h.document.querySelector('[data-opens="shelves"]');
  opener.focus();
  h.open('shelves');
  assert.ok(h.panel('shelves').contains(h.document.activeElement));
  assert.equal(opener.getAttribute('aria-expanded'), 'true');
  h.open('view');
  assert.ok(
    h.panel('shelves').hidden,
    'opening the other panel closes the first',
  );
  assert.equal(h.panel('view').hidden, false);
  h.key('Escape');
  assert.ok(h.panel('view').hidden);
  assert.equal(
    h.document.activeElement,
    h.document.querySelector('[data-opens="view"]'),
  );
  h.open('shelves');
  h.document
    .querySelector('.g-lib-shelf')
    .dispatchEvent(new h.win.MouseEvent('click', { bubbles: true }));
  assert.ok(h.panel('shelves').hidden, 'a tap outside closes it');
  h.open('shelves');
  h.open('shelves');
  assert.ok(h.panel('shelves').hidden, 'a second press closes it');
});

test('a press selects and drags nothing; a pressed row stays pressed while its book loads', () => {
  const h = boot();
  const row = h.rows()[0];
  const win = row.ownerDocument.defaultView;
  // No link goes anywhere in this test (the page stops it last).
  row.ownerDocument.addEventListener('click', (event) =>
    event.preventDefault(),
  );
  const second = new win.MouseEvent('mousedown', {
    bubbles: true,
    cancelable: true,
    detail: 2,
  });
  row.dispatchEvent(second);
  assert.ok(second.defaultPrevented, 'a second press selects nothing');
  const first = new win.MouseEvent('mousedown', {
    bubbles: true,
    cancelable: true,
    detail: 1,
  });
  row.dispatchEvent(first);
  assert.ok(!first.defaultPrevented, 'a first press is left alone');
  const drag = new win.Event('dragstart', { bubbles: true, cancelable: true });
  row.querySelector('.g-lib-cover').dispatchEvent(drag);
  assert.ok(drag.defaultPrevented, 'no cover or link is dragged off');
  const other = h.rows()[1];
  other.dispatchEvent(
    new win.MouseEvent('click', { bubbles: true, cancelable: true, button: 0 }),
  );
  assert.ok(other.classList.contains('g-lib-going'), 'the row stays pressed');
  const aside = h.rows()[2];
  aside.dispatchEvent(
    new win.MouseEvent('click', {
      bubbles: true,
      cancelable: true,
      button: 0,
      metaKey: true,
    }),
  );
  assert.ok(
    !aside.classList.contains('g-lib-going'),
    'a press that opens another tab leaves the row as it was',
  );
});

test('a throw leaves the plain page', () => {
  const h = boot();
  h.win.getComputedStyle = () => {
    throw new Error('boom');
  };
  h.key('ArrowRight');
  assert.equal(h.state(), 'off');
  assert.equal(h.screen(), null);
  assert.equal(h.document.querySelectorAll('.g-shelf-item').length, 12);
  assert.ok(h.document.querySelector('.g-library-links'));
});

test('a page without its heading is left plain', () => {
  const dom = new JSDOM(
    `<!doctype html><html><body><section class="g-library" data-gala-library><ol class="g-shelf"></ol></section>${TAG}</body></html>`,
    { url: 'https://blog.example/', runScripts: 'outside-only' },
  );
  /** @type {any} */ (dom.window).eval(SOURCE);
  assert.equal(
    dom.window.document.documentElement.getAttribute('data-gala-library'),
    'off',
  );
  assert.equal(dom.window.document.querySelector('.g-lib'), null);
});

test('the source sets styles only through the CSSOM and never builds HTML from text', () => {
  assert.ok(
    !/innerHTML|outerHTML|insertAdjacentHTML|cssText|setAttribute\(\s*['"]style/.test(
      SOURCE,
    ),
  );
  assert.ok(!/\bfetch\(|XMLHttpRequest|document\.write/.test(SOURCE));
});

test("it works in a frame whose address is about:srcdoc: paths come from the links' own text and the canonical link", () => {
  const key = (/** @type {number} */ n) =>
    `gala:reader:progress:v1:/site/post-${n}`;
  const h = boot({
    url: 'about:srcdoc',
    stored: { [key(1)]: JSON.stringify({ furthest: 3, pages: 10 }) },
  });
  assert.equal(h.state(), 'on');
  assert.equal(h.rows().length, 5);
  assert.equal(h.rows()[0].querySelector('.g-lib-state').textContent, '40%');
  h.open('shelves');
  const panel = h.panel('shelves');
  assert.equal(
    panel.querySelector('[aria-current]').textContent,
    'All articles12',
    'the shelf shown is found by its canonical link',
  );
  assert.deepEqual(
    [...panel.querySelectorAll('.g-lib-line')].map((l) => l.textContent),
    [
      'All articles12',
      'fiction7',
      'story3',
      'Suche',
      'About us',
      'Abonnieren',
      'Terms',
      'Privacy',
    ],
  );
  h.next().click();
  assert.equal(h.status(), 'Seite 2 von 3');
});

test('storage that throws leaves the library working, and a view choice still applies for the session', () => {
  const h = boot({ url: 'about:srcdoc', blocked: true });
  assert.equal(h.state(), 'on');
  h.open('view');
  [...h.panel('view').querySelectorAll('[data-view-choice]')][1].click();
  assert.equal(h.tiles().length, 6);
});

test('the source builds no URL from the document address and never assigns a location', () => {
  assert.ok(!/new URL\(/.test(SOURCE));
  assert.ok(!/location\.(assign|replace|href\s*=)/.test(SOURCE));
  assert.ok(
    !/\b(?:links|nav|anchor|row)\[?[a-z]*\]?\.href\b/.test(SOURCE),
    'links are read by their own text',
  );
});
