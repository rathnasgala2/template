/**
 * The reading view's script (`gala-reader.js`): the shipped source runs in
 * JSDOM against a book-layout article. JSDOM has no layout, so the test stubs
 * the numbers the script measures: the viewport is 300 by 500, one page is 340
 * wide (300 and a 40 gap), an element's `data-page` says which page it sits on
 * and `harness.total` is how many pages the flow holds.
 */

import { strict as assert } from 'node:assert';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { test } from 'node:test';

import { JSDOM } from 'jsdom';

const SOURCE = await readFile(
  path.resolve(
    import.meta.dirname,
    '../src/modules/interactions/browser/gala-reader.js',
  ),
  'utf8',
);

const BREAK =
  '<figure class="g-pagebreak" data-gala-block="pagebreak"></figure>';

const TAG =
  '<script data-gala-reader-script data-reader-previous="Zurueck" data-reader-next="Weiter" data-reader-status="Seite {current} von {total}" data-reader-contents="Inhalt" data-reader-text-size="Schrift" data-reader-text-screen="Schrift und Bild" data-reader-smaller="Kleiner" data-reader-larger="Groesser" data-reader-screen="Bild" data-reader-paper="Papier" data-reader-dark="Dunkel" data-reader-more="Mehr" data-reader-comments="Kommentare" data-reader-subscribe="Abonnieren" data-reader-back="Zurueck zur Geschichte" data-reader-menu="Menue" data-reader-guide-top="Oben" data-reader-guide-top-hint="Menue" data-reader-guide-left="Links" data-reader-guide-left-hint="zurueck" data-reader-guide-rest="Sonst" data-reader-guide-rest-hint="weiter" data-reader-guide-start="Tippen zum Lesen"></script>';

const BODY = [
  '<p id="p1">Alpha<sup><a id="ref" href="#fn-1">1</a></sup></p>',
  '<h2 id="one" data-page="2">One</h2><p>Bravo</p>',
  BREAK,
  '<blockquote><p>Quoted</p>' +
    BREAK +
    '<p id="after" data-page="4">After</p></blockquote>',
  '<h2 id="two" data-page="5">Two</h2><p>Charlie</p>',
  '<figure class="g-video" data-gala-block="video"><a id="poster" href="https://v.example/x">Play</a></figure>',
  '<figure class="g-diagram" data-gala-block="mermaid"><a id="diagram" href="/d.svg">Diagram</a></figure>',
  '<p><a id="plain" href="https://ext.example/">out</a> <button id="btn" type="button">b</button> <video id="vid"></video></p>',
  '<div class="g-gallery" data-count="3"><p><img id="g1" src="/a.png" loading="lazy"></p><p><img id="g2" src="/b.png" loading="lazy"></p><p><img id="g3" src="/c.png" loading="lazy"></p></div>',
  '<p><img id="solo" src="/d.png" loading="lazy"></p>',
  '<pre id="wide" data-scroll-x style="overflow-x:auto">code</pre>',
  '<p><a id="anchor" href="#one">to one</a></p>',
  '<section class="g-footnotes"><ol><li id="fn-1" data-page="7">Note <a id="back" href="#ref">back</a></li></ol></section>',
].join('');

/**
 * @param {object} [options]
 * @param {string} [options.hash] the address hash
 * @param {number} [options.total] how many pages the flow holds
 * @param {boolean} [options.rtl] a right-to-left post
 * @param {Record<string, string>} [options.stored] localStorage rows to start with
 * @param {boolean} [options.guideSeen] whether the guide was shown before
 * @param {boolean} [options.noArticle] a page with no book article
 * @param {boolean} [options.blocked] a localStorage that throws
 * @param {string} [options.allowed] the colour modes the author allows
 * @param {boolean} [options.extras] comments, newsletter, next post and legal links
 * @param {string} [options.url] the document's address (`about:srcdoc` in a preview frame)
 * @param {string} [options.dataPath] the post's own site path, as its markup carries it
 * @param {boolean} [options.preview] the page holds the preview runtime's data block and its capturing link handler
 * @param {boolean} [options.throwHistory] a `history.replaceState` that throws
 * @param {string} [options.body] the article's body markup instead of the standard one
 * @param {string} [options.subtitle] a description printed under the title
 * @param {boolean} [options.commentsOff] a comments section that says comments are off
 * @param {boolean} [options.columnBreaks] whether the browser knows `break-before: column` (`CSS.supports`); JSDOM has no `CSS`, so left out the script cannot tell
 * @returns {any} the booted page
 */
function boot({
  hash = '',
  total = 8,
  rtl = false,
  stored = {},
  guideSeen = true,
  noArticle = false,
  blocked = false,
  allowed = '',
  extras = true,
  url = '',
  dataPath = '',
  preview = false,
  throwHistory = false,
  columnBreaks = undefined,
  body = BODY,
  subtitle = '',
  commentsOff = false,
} = {}) {
  const article = noArticle
    ? '<p>nothing</p>'
    : `<article class="g-article" data-gala-article-layout="book"${dataPath ? ` data-path="${dataPath}"` : ''}><section>` +
      `<div class="g-article-head"><h1>The Title</h1>${subtitle ? `<p class="g-subtitle">${subtitle}</p>` : ''}<p class="g-dek">Ann Author</p></div>` +
      `<div class="g-article-grid"><div class="g-prose">${body}</div></div>` +
      `<div class="g-article-foot"><ul class="g-tags"><li>tag</li></ul>` +
      (extras
        ? `<section class="g-interactions" id="comments" data-comments-enabled="${commentsOff ? 'false' : 'true'}">likes and comments</section>` +
          `<nav class="g-pager"><a rel="next" href="/next/"><span class="g-label">Older</span><span>The Next Post</span></a></nav>`
        : '') +
      `</div></section></article>` +
      (extras
        ? `<section class="g-newsletter"><h2 id="newsletter-title">Letters</h2></section>`
        : '');
  const dom = new JSDOM(
    `<!doctype html><html${rtl ? ' dir="rtl"' : ''}${allowed ? ` data-gala-color-mode-allowed="${allowed}"` : ''}><body>` +
      `<header><a class="g-brand" href="/site/"><span class="g-brand-name">The Site</span></a></header>` +
      `<main>${article}</main>` +
      `<footer><nav class="g-footer-legal"><ul><li><a href="/site/terms/">Terms</a></li><li><a href="/site/privacy/">Privacy</a></li><li><a href="https://made.example/">Credit</a></li></ul></nav></footer>` +
      (preview
        ? '<script type="application/json" data-gala-preview-data>{}</script>'
        : '') +
      `${TAG}</body></html>`,
    {
      url: url || `https://blog.example/post/${hash}`,
      runScripts: 'outside-only',
    },
  );
  const win = /** @type {any} */ (dom.window);
  const harness = /** @type {any} */ ({ win, total, logs: [], replaced: [] });
  const store = new Map(Object.entries(stored));
  if (!guideSeen) store.delete('gala:reader:guide:v1');
  else if (!store.has('gala:reader:guide:v1'))
    store.set('gala:reader:guide:v1', '1');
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
  harness.store = store;
  win.scrollTo = () => {};
  win.Element.prototype.scrollIntoView = function () {
    harness.logs.push('scrollIntoView:' + (this.id || this.className));
  };
  win.matchMedia = () => ({ matches: false });
  if (columnBreaks !== undefined) {
    win.CSS = { supports: () => columnBreaks };
  }
  Object.defineProperty(win.HTMLElement.prototype, 'clientWidth', {
    configurable: true,
    get() {
      if (this.hasAttribute('data-scroll-x')) return 100;
      return this.classList.contains('g-reader-viewport') ? 300 : 0;
    },
  });
  Object.defineProperty(win.HTMLElement.prototype, 'clientHeight', {
    configurable: true,
    get() {
      return this.classList.contains('g-reader-viewport') ? 500 : 0;
    },
  });
  Object.defineProperty(win.HTMLElement.prototype, 'scrollWidth', {
    configurable: true,
    get() {
      return this.hasAttribute('data-scroll-x') ? 900 : 0;
    },
  });
  win.Element.prototype.getBoundingClientRect = function () {
    const box = (
      /** @type {number} */ l,
      /** @type {number} */ r,
      t = 0,
      b = 500,
    ) => ({
      left: l,
      right: r,
      top: t,
      bottom: b,
      width: r - l,
      height: b - t,
      x: l,
      y: t,
    });
    const cls = this.classList;
    if (cls.contains('g-reader-viewport')) return box(0, 300);
    if (cls.contains('g-reader-page'))
      return box(harness.pageLeft ?? 0, harness.pageRight ?? 400, 0, 800);
    if (cls.contains('g-reader'))
      return box(0, harness.screenWidth ?? 400, 0, 800);
    if (cls.contains('g-reader-flow')) return box(0, 300);
    const flow = win.document.querySelector('.g-reader-flow');
    let page = 0;
    if (this.hasAttribute('data-page'))
      page = Number(this.getAttribute('data-page'));
    else if (flow && this === flow.lastElementChild) page = harness.total - 1;
    const rightToLeft = win.document.documentElement.dir === 'rtl';
    const right = rightToLeft ? 300 - page * 340 : page * 340 + 300;
    const left = right - 300;
    const height = this.hasAttribute('data-tall') ? 900 : 20;
    const top = Number(this.getAttribute('data-top') ?? 0);
    return box(left, right, top, top + height);
  };
  const original = win.history.replaceState.bind(win.history);
  win.history.replaceState = (/** @type {any[]} */ ...args) => {
    harness.replaced.push(String(args[2]));
    if (throwHistory) throw new Error('replaceState refused');
    return original(...args);
  };
  if (preview) {
    // The preview runtime: every link click is taken in the capture phase.
    win.document.addEventListener(
      'click',
      (/** @type {Event} */ event) => {
        const anchor = /** @type {Element} */ (event.target).closest?.(
          'a[href]',
        );
        if (anchor) {
          event.preventDefault();
          harness.runtimeSaw = (harness.runtimeSaw ?? 0) + 1;
        }
      },
      true,
    );
  }
  win.eval(SOURCE);
  const document = win.document;
  const $ = (/** @type {string} */ q) => document.querySelector(q);
  Object.assign(harness, {
    document,
    root: document.documentElement,
    reader: () => $('.g-reader'),
    flow: () => $('.g-reader-flow'),
    menu: () => $('.g-reader-menu'),
    guide: () => $('.g-reader-guide'),
    state: () => document.documentElement.getAttribute('data-gala-reader'),
    where: () => $('.g-reader-foot span:first-child')?.textContent,
    percent: () => $('.g-reader-foot span:last-child')?.textContent,
    live: () => $('.g-reader [aria-live]')?.textContent,
    /** @returns {number} the page now, from one */
    page: () => Number(/(\d+) von/.exec(harness.where() ?? '')?.[1] ?? 0),
    /** @returns {string[]} the labels of the buttons of the menu */
    shift: () => $('.g-reader-flow').style.transform,
    /**
     * @param {number} fx
     * @param {number} fy
     * @param {Element} [target]
     * @returns {boolean} whether the click was not prevented
     */
    click(fx, fy, target = $('.g-reader-flow p')) {
      return target.dispatchEvent(
        new win.MouseEvent('click', {
          bubbles: true,
          cancelable: true,
          button: 0,
          clientX: fx * 400,
          clientY: fy * 800,
        }),
      );
    },
    /**
     * @param {string} key
     * @param {object} [init]
     * @param {Element} [target]
     * @returns {boolean} whether the default stayed
     */
    key(key, init = {}, target = document.body) {
      return target.dispatchEvent(
        new win.KeyboardEvent('keydown', {
          key,
          bubbles: true,
          cancelable: true,
          ...init,
        }),
      );
    },
    /**
     * @param {number} dx
     * @param {number} [dy]
     * @param {Element} [target]
     */
    swipe(dx, dy = 0, target = $('.g-reader-flow p')) {
      const touch = (/** @type {number} */ x, /** @type {number} */ y) => ({
        clientX: x,
        clientY: y,
        identifier: 1,
        target,
      });
      const start = new win.Event('touchstart', { bubbles: true });
      start.touches = [touch(200, 400)];
      target.dispatchEvent(start);
      const end = new win.Event('touchend', { bubbles: true });
      end.changedTouches = [touch(200 + dx, 400 + dy)];
      end.touches = [];
      target.dispatchEvent(end);
    },
    relayout() {
      win.dispatchEvent(new win.Event('resize'));
    },
  });
  return harness;
}

test('with no book article the script changes nothing', () => {
  const h = boot({ noArticle: true });
  assert.equal(h.reader(), null);
  assert.equal(h.state(), null);
});

test('it builds the reading view: the title page, the post and nothing else on the screen', () => {
  const h = boot();
  assert.equal(h.state(), 'on');
  const reader = h.reader();
  assert.equal(reader.getAttribute('role'), 'region');
  assert.equal(reader.getAttribute('aria-label'), 'The Title');
  assert.equal(reader.parentNode, h.document.body);
  const flow = h.flow();
  assert.ok(
    flow.classList.contains('g-prose'),
    'the post stays in its own container',
  );
  assert.equal(flow.children[0].tagName, 'H1');
  assert.equal(flow.children[0].textContent, 'The Title');
  assert.equal(flow.children[1].className, 'g-dek');
  assert.equal(flow.children[1].textContent, 'Ann Author');
  assert.equal(flow.children[2].id, 'p1');
  // The head no longer holds them; the page's other regions stay in place.
  assert.equal(h.document.querySelector('.g-article-head').children.length, 0);
  assert.ok(h.document.querySelector('.g-article-foot .g-tags'));
  assert.equal(flow.style.columnWidth, '300px');
  assert.equal(flow.style.height, '500px');
});

test('the footer line, the live region and the hidden buttons', () => {
  const h = boot({ total: 8 });
  assert.equal(h.where(), 'Seite 1 von 8');
  assert.equal(h.percent(), '13%');
  assert.equal(
    h.reader().querySelector('.g-reader-foot').getAttribute('aria-hidden'),
    'true',
  );
  const live = h.reader().querySelector('[aria-live]');
  assert.equal(live.getAttribute('aria-live'), 'polite');
  assert.equal(live.textContent, '', 'nothing is announced on load');
  const [previous, next] = [...h.reader().querySelectorAll('.g-sr button')];
  assert.equal(previous.textContent, 'Zurueck');
  assert.equal(next.textContent, 'Weiter');
  assert.equal(previous.disabled, true);
  next.click();
  assert.equal(h.where(), 'Seite 2 von 8');
  assert.equal(h.live(), 'Seite 2 von 8');
  assert.equal(h.shift(), 'translateX(-340px)');
  previous.click();
  assert.equal(h.page(), 1);
  for (let i = 0; i < 20; i += 1) next.click();
  assert.equal(h.where(), 'Seite 8 von 8');
  assert.equal(h.percent(), '100%');
  assert.equal(next.disabled, true);
});

test('the three tap zones: right three quarters forward, left quarter back, top opens the menu', () => {
  const h = boot();
  assert.ok(h.guide().hidden);
  h.click(0.8, 0.5);
  assert.equal(h.page(), 2);
  h.click(0.26, 0.5);
  assert.equal(h.page(), 3);
  h.click(0.1, 0.5);
  assert.equal(h.page(), 2);
  assert.ok(h.menu().hidden);
  h.click(0.5, 0.05);
  assert.equal(h.menu().hidden, false);
  assert.equal(h.page(), 2, 'opening the menu turns nothing');
  h.click(0.5, 0.5);
  assert.ok(h.menu().hidden, 'a tap outside closes it');
  assert.equal(h.page(), 2);
});

test("a tap on a link, button, video poster, diagram or video does that element's job and turns nothing", () => {
  const h = boot();
  for (const id of ['plain', 'btn', 'vid', 'poster', 'diagram']) {
    const before = h.page();
    const stayed = h.click(0.8, 0.5, h.document.getElementById(id));
    assert.equal(h.page(), before, id);
    assert.equal(stayed, true, `${id}: its own action is not prevented`);
  }
});

test('the top line has the way home and a Menu button, and neither turns a page', () => {
  const h = boot();
  const head = h.reader().querySelector('.g-reader-head');
  const home = head.querySelector('a');
  assert.equal(home.getAttribute('href'), '/site/');
  assert.equal(home.textContent, '‹ The Site');
  const menuButton = head.querySelector('button');
  assert.equal(menuButton.textContent, 'Menue');
  h.click(0.8, 0.02, home);
  h.click(0.8, 0.02, menuButton);
  assert.equal(h.page(), 1);
  assert.equal(h.menu().hidden, false, 'Menu opened the menu');
  menuButton.click();
  assert.ok(h.menu().hidden, 'Menu closes it again');
  assert.equal(h.page(), 1);
});

test('the guide shows once, closes by tap and by key, and is remembered', () => {
  const first = boot({ guideSeen: false });
  assert.equal(first.guide().hidden, false);
  assert.equal(first.guide().getAttribute('aria-label'), 'Tippen zum Lesen');
  assert.match(
    first.guide().textContent,
    /Oben[\s\S]*Links[\s\S]*Sonst[\s\S]*Tippen zum Lesen/,
  );
  assert.equal(first.store.get('gala:reader:guide:v1'), '1');
  first.click(0.8, 0.5, first.guide());
  assert.ok(first.guide().hidden);
  assert.equal(first.page(), 1, 'the closing tap turns nothing');
  assert.equal(first.document.activeElement, first.reader());
  first.click(0.8, 0.5);
  assert.equal(first.page(), 2);
  for (const key of ['Enter', ' ', 'Escape']) {
    const h = boot({ guideSeen: false });
    assert.equal(h.guide().hidden, false);
    h.key('ArrowRight', {}, h.guide());
    assert.equal(h.page(), 1, 'a turning key is held while the guide shows');
    h.key(key, {}, h.guide());
    assert.ok(h.guide().hidden, key);
    assert.equal(h.document.activeElement, h.reader(), key);
  }
  assert.ok(boot({ guideSeen: true }).guide().hidden);
  const blocked = boot({ guideSeen: false, blocked: true });
  assert.equal(
    blocked.guide().hidden,
    false,
    'shown when storage is unavailable',
  );
});

test('keys turn pages; Enter and Escape drive the menu; typing and dialogs keep their keys', () => {
  const h = boot();
  h.key('ArrowRight');
  h.key('PageDown');
  h.key(' ');
  assert.equal(h.page(), 4);
  h.key('ArrowLeft');
  h.key('PageUp');
  assert.equal(h.page(), 2);
  h.reader().focus();
  h.key('Enter', {}, h.reader());
  assert.equal(h.menu().hidden, false);
  h.key('Escape');
  assert.ok(h.menu().hidden);
  const input = h.document.createElement('input');
  h.document.body.appendChild(input);
  h.key('ArrowRight', {}, input);
  assert.equal(h.page(), 2);
  const dialog = h.document.createElement('dialog');
  dialog.setAttribute('open', '');
  h.document.body.appendChild(dialog);
  h.key('ArrowRight');
  assert.equal(h.page(), 2);
  dialog.remove();
  h.key('ArrowRight', { ctrlKey: true });
  assert.equal(h.page(), 2);
  assert.equal(h.key('ArrowRight'), false, 'the turn takes the key');
});

test('a horizontal swipe turns; vertical, short and side-scroller swipes do not, and the click after one does not turn twice', () => {
  const h = boot();
  h.swipe(-120);
  assert.equal(h.page(), 2);
  h.click(0.8, 0.5);
  assert.equal(h.page(), 2, 'the click that follows a swipe is ignored');
  h.swipe(120);
  assert.equal(h.page(), 1);
  h.swipe(-120, 200);
  h.swipe(-20);
  assert.equal(h.page(), 1);
  h.swipe(-120, 0, h.document.getElementById('wide'));
  assert.equal(
    h.page(),
    1,
    'a swipe that starts in something that scrolls sideways',
  );
});

test('right to left mirrors the zones, the arrows, the swipe and the flow', () => {
  const h = boot({ rtl: true });
  h.click(0.2, 0.5);
  assert.equal(h.page(), 2);
  assert.equal(h.shift(), 'translateX(340px)');
  h.click(0.9, 0.5);
  assert.equal(h.page(), 1);
  h.key('ArrowLeft');
  assert.equal(h.page(), 2);
  h.key('ArrowRight');
  assert.equal(h.page(), 1);
  h.swipe(120);
  assert.equal(h.page(), 2);
  h.key('PageDown');
  assert.equal(h.page(), 3, 'PageDown is always forward');
});

test('the menu: opens with focus inside, closes on Escape with focus back, lists the contents with page numbers', () => {
  const h = boot();
  const opener = h.reader();
  opener.focus();
  h.click(0.5, 0.05);
  assert.equal(h.menu().hidden, false);
  assert.ok(h.menu().contains(h.document.activeElement));
  const site = h.menu().querySelector('a.g-reader-site');
  assert.equal(site.getAttribute('href'), '/site/');
  assert.equal(site.textContent, 'The Site');
  assert.equal(
    h.menu().querySelector('[data-opens="contents"]').textContent,
    'Inhalt',
  );
  h.menu().querySelector('[data-opens="contents"]').click();
  assert.equal(
    h
      .menu()
      .querySelector('[data-panel="contents"]')
      .getAttribute('aria-label'),
    'Inhalt',
  );
  const rows = [...h.menu().querySelectorAll('ol li')].map(
    (li) => li.textContent,
  );
  assert.deepEqual(rows, ['The Title1', 'One3', 'Two6']);
  h.menu().querySelectorAll('ol button')[2].click();
  assert.equal(h.page(), 6);
  assert.ok(h.menu().hidden);
  h.click(0.5, 0.05);
  h.key('Escape', {}, h.menu().querySelector('a'));
  assert.ok(h.menu().hidden);
  assert.equal(h.document.activeElement, opener);
});

test('text size: steps, storage, a re-paginated flow that keeps the place by proportion', () => {
  const h = boot({ total: 8 });
  h.click(0.5, 0.05);
  h.menu().querySelector('[data-opens="type"]').click();
  const [smaller, larger] = [
    ...h.menu().querySelectorAll('[data-panel="type"] .g-reader-group button'),
  ].slice(0, 2);
  assert.equal(smaller.getAttribute('aria-label'), 'Kleiner');
  assert.equal(h.reader().style.fontSize, '17px');
  for (let i = 0; i < 3; i += 1)
    h.reader().querySelector('.g-sr button:last-child').click();
  assert.equal(h.page(), 4);
  h.total = 15;
  larger.click();
  assert.equal(h.reader().style.fontSize, '19px');
  assert.equal(h.store.get('gala:reader:size:v1'), '3');
  assert.equal(
    h.where(),
    'Seite 7 von 15',
    'page 4 of 8 stays near the same proportion',
  );
  for (let i = 0; i < 6; i += 1) larger.click();
  assert.equal(larger.disabled, true);
  assert.equal(h.reader().style.fontSize, '24px');
  for (let i = 0; i < 8; i += 1) smaller.click();
  assert.equal(smaller.disabled, true);
  assert.equal(h.reader().style.fontSize, '14px');
  assert.equal(
    boot({ stored: { 'gala:reader:size:v1': '4' } }).reader().style.fontSize,
    '21px',
  );
  h.total = 3;
  h.relayout();
  assert.equal(h.where().endsWith('von 3'), true);
});

test("Paper and Dark drive the site's own colour-mode storage and attributes", () => {
  const h = boot();
  const buttons = [
    ...h
      .menu()
      .querySelectorAll('[data-panel="type"] .g-reader-line:last-child button'),
  ];
  assert.deepEqual(
    buttons.map((b) => b.textContent),
    ['Papier', 'Dunkel'],
  );
  buttons[1].click();
  assert.equal(h.store.get('gala:appearance:color-mode:v1'), 'dark');
  assert.equal(h.root.getAttribute('data-gala-resolved-color-mode'), 'dark');
  assert.equal(h.root.getAttribute('data-gala-color-mode-selection'), 'dark');
  assert.equal(buttons[1].getAttribute('aria-pressed'), 'true');
  buttons[0].click();
  assert.equal(h.store.get('gala:appearance:color-mode:v1'), 'light');
  assert.equal(h.root.getAttribute('data-gala-resolved-color-mode'), 'light');
  assert.equal(buttons[0].getAttribute('aria-pressed'), 'true');
  const one = boot({ allowed: 'light' });
  assert.equal(
    one.menu().querySelectorAll('[data-panel="type"] .g-reader-line').length,
    1,
    'no screen choice when the author allows one',
  );
});

test('links in the post go to the page that holds the target, and #page-N is written and honoured', () => {
  const h = boot();
  const stayed = h.click(0.8, 0.5, h.document.getElementById('ref'));
  assert.equal(stayed, false, 'the link does not scroll');
  assert.equal(h.page(), 8);
  assert.equal(h.replaced.at(-1), '#page-8');
  h.click(0.8, 0.5, h.document.getElementById('back'));
  assert.equal(h.page(), 1);
  assert.equal(h.replaced.at(-1), '/post/');
  h.click(0.8, 0.5, h.document.getElementById('anchor'));
  assert.equal(h.page(), 3);
  assert.equal(boot({ hash: '#page-3' }).page(), 3);
  assert.equal(boot({ hash: '#fn-1' }).page(), 8, 'a real id wins');
  assert.equal(boot({ hash: '#page-99' }).page(), 8);
  const later = boot();
  later.win.location.hash = '#page-5';
  later.win.dispatchEvent(new later.win.Event('hashchange'));
  assert.equal(later.page(), 5);
});

test('the last page read is remembered per post, unless the address names a place', () => {
  const h = boot();
  h.click(0.8, 0.5);
  h.click(0.8, 0.5);
  const kept = JSON.parse(h.store.get('gala:reader:place:v1:/post'));
  assert.equal(kept.page, 2);
  assert.equal(kept.pages, 8);
  assert.match(kept.marker, /^\d+:[0-9a-z]+$/, 'a content marker is kept');
  const saved = {
    'gala:reader:place:v1:/post': JSON.stringify({ ...kept, page: 4 }),
  };
  assert.equal(boot({ stored: saved }).page(), 5);
  assert.equal(
    boot({ stored: saved, total: 16 }).page(),
    10,
    'by proportion when the size differs',
  );
  assert.equal(boot({ stored: saved, hash: '#page-2' }).page(), 2);
  assert.equal(
    boot({ stored: { 'gala:reader:place:v1:/post': 'not json' } }).page(),
    1,
  );
  const blocked = boot({ blocked: true });
  blocked.click(0.5, 0.5, blocked.guide()); // the guide shows again without storage
  blocked.click(0.8, 0.5);
  assert.equal(blocked.page(), 2, 'it works with storage blocked');
});

test('a kept place is ignored for other text, without a marker, on the last page, and in the preview', () => {
  const kept = JSON.parse(
    (() => {
      const h = boot();
      h.click(0.8, 0.5);
      return h.store.get('gala:reader:place:v1:/post');
    })(),
  );
  const key = 'gala:reader:place:v1:/post';
  const row = (/** @type {object} */ value) => ({
    [key]: JSON.stringify(value),
  });
  assert.equal(boot({ stored: row({ ...kept, page: 4 }) }).page(), 5);
  assert.equal(
    boot({ stored: row({ ...kept, page: 4, marker: '1:abc' }) }).page(),
    1,
    'another marker: the post changed',
  );
  assert.equal(
    boot({ stored: row({ page: 4, pages: 8 }) }).page(),
    1,
    'a value from before markers',
  );
  assert.equal(
    boot({ stored: row({ ...kept, page: 7, pages: 8 }) }).page(),
    1,
    'a finished book opens at page 1',
  );
  assert.equal(
    boot({ stored: row({ ...kept, page: 4 }), preview: true }).page(),
    1,
    'the preview never restores',
  );
  const preview = boot({ preview: true });
  preview.click(0.8, 0.5);
  preview.click(0.8, 0.5);
  assert.equal(preview.store.get(key), undefined, 'nor saves');
  assert.equal(
    [...preview.store.keys()].filter((name) => name.includes('progress'))
      .length,
    0,
    'nor records progress',
  );
});

test('the end page: footnotes, then the next post, Comments, Subscribe, Terms, Privacy and the way home', () => {
  const h = boot();
  const end = h.flow().querySelector('.g-reader-end');
  assert.equal(h.flow().lastElementChild, end);
  assert.equal(end.firstElementChild.className, 'g-footnotes');
  const links = [...end.querySelectorAll('nav a')].map((a) => a.textContent);
  assert.deepEqual(links, [
    'WeiterThe Next Post',
    'Kommentare',
    'Abonnieren',
    'Terms',
    'Privacy',
    '‹ The Site',
  ]);
  assert.equal(end.querySelector('nav a').getAttribute('href'), '/next/');
  assert.equal(
    end.querySelector('nav a:last-child').getAttribute('href'),
    '/site/',
  );
  const more = h.menu().querySelector('a.g-reader-more');
  more.click();
  assert.equal(h.page(), 8);
  assert.equal(more.getAttribute('href'), '#page-8');
  const bare = boot({ extras: false });
  assert.deepEqual(
    [...bare.flow().querySelectorAll('.g-reader-end nav a')].map(
      (a) => a.textContent,
    ),
    ['Terms', 'Privacy', '‹ The Site'],
  );
});

test("Comments and Subscribe leave the paged view for the page's own sections, and Back to the story returns to the place", () => {
  const h = boot();
  for (let i = 0; i < 4; i += 1) h.click(0.8, 0.5);
  const links = [...h.flow().querySelectorAll('.g-reader-end nav a')];
  const comments = links.find((a) => a.textContent === 'Kommentare');
  comments.click();
  assert.equal(h.state(), 'more');
  assert.ok(h.logs.includes('scrollIntoView:comments'));
  const back = h.document.querySelector('.g-reader-back button');
  assert.equal(back.textContent, 'Zurueck zur Geschichte');
  assert.ok(
    h.document.getElementById('comments'),
    'the section is in the page, untouched',
  );
  back.click();
  assert.equal(h.state(), 'on');
  assert.equal(h.page(), 5);
  assert.equal(h.document.querySelector('.g-reader-back'), null);
  links.find((a) => a.textContent === 'Abonnieren').click();
  assert.equal(h.state(), 'more');
  assert.ok(
    h.logs.some(
      (l) => l.startsWith('scrollIntoView:') && l !== 'scrollIntoView:comments',
    ),
  );
});

test('a throw leaves the whole post visible as the no-script page', () => {
  const h = boot();
  h.win.getComputedStyle = () => {
    throw new Error('boom');
  };
  h.key('ArrowRight');
  assert.equal(h.state(), 'off');
  assert.equal(h.reader(), null);
  const head = h.document.querySelector('.g-article-head');
  assert.deepEqual(
    [...head.children].map((c) => c.tagName),
    ['H1', 'P'],
  );
  const prose = h.document.querySelector('.g-article-grid > .g-prose');
  assert.ok(prose, 'the post is back in its own place');
  assert.ok(!prose.classList.contains('g-reader-flow'));
  assert.equal(prose.getAttribute('style'), null);
  assert.equal(prose.lastElementChild.className, 'g-footnotes');
  assert.equal(prose.querySelector('.g-reader-end'), null);
  assert.ok(prose.querySelector('#fn-1'));
  h.key('ArrowRight');
  assert.equal(h.state(), 'off', 'and it stays inert');
});

test('a throw while building leaves the page as it was', () => {
  const dom = new JSDOM(
    `<!doctype html><html><body><header><a class="g-brand" href="/"><span class="g-brand-name">S</span></a></header><article data-gala-article-layout="book"><div class="g-article-head"><h1>T</h1><p class="g-dek">A</p></div><div class="g-prose"><p>x</p></div></article>${TAG}</body></html>`,
    { url: 'https://blog.example/post/', runScripts: 'outside-only' },
  );
  const win = /** @type {any} */ (dom.window);
  win.Element.prototype.getBoundingClientRect = () => {
    throw new Error('no layout');
  };
  Object.defineProperty(win.HTMLElement.prototype, 'clientWidth', {
    get: () => 300,
  });
  Object.defineProperty(win.HTMLElement.prototype, 'clientHeight', {
    get: () => 500,
  });
  win.eval(SOURCE);
  const document = win.document;
  assert.equal(
    document.documentElement.getAttribute('data-gala-reader'),
    'off',
  );
  assert.equal(document.querySelector('.g-reader'), null);
  assert.equal(document.querySelector('.g-article-head').children.length, 2);
  assert.equal(document.querySelector('.g-prose').children.length, 1);
});

test('the source sets styles only through the CSSOM and never builds HTML from text', () => {
  assert.ok(
    !/innerHTML|outerHTML|insertAdjacentHTML|cssText|setAttribute\(\s*['"]style/.test(
      SOURCE,
    ),
  );
  assert.ok(!/\bfetch\(|XMLHttpRequest|document\.write/.test(SOURCE));
});

test('right to left counts pages from the right edge: contents, links, #page-N, the zone edges and a tap on a link', () => {
  const h = boot({ rtl: true, total: 8 });
  h.click(0.5, 0.05);
  h.menu().querySelector('[data-opens="contents"]').click();
  assert.deepEqual(
    [...h.menu().querySelectorAll('ol li')].map((li) => li.textContent),
    ['The Title1', 'One3', 'Two6'],
  );
  h.menu().querySelectorAll('ol button')[1].click();
  assert.equal(h.page(), 3);
  assert.equal(h.shift(), 'translateX(680px)');
  // The zone edges: the right quarter is back, everything left of it forward.
  h.click(0.76, 0.5);
  assert.equal(h.page(), 2);
  h.click(0.74, 0.5);
  assert.equal(h.page(), 3);
  // A tap on a footnote reference is the link's job, wherever it sits.
  h.click(0.9, 0.5, h.document.getElementById('ref'));
  assert.equal(h.page(), 8);
  assert.equal(h.replaced.at(-1), '#page-8');
  assert.equal(boot({ rtl: true, hash: '#fn-1' }).page(), 8);
  assert.equal(boot({ rtl: true, hash: '#page-4' }).page(), 4);
  const h2 = boot({ rtl: true, total: 8 });
  h2.total = 16;
  h2.click(0.2, 0.5);
  h2.click(0.2, 0.5);
  h2.click(0.2, 0.5);
  h2.relayout();
  assert.equal(
    h2.where(),
    'Seite 7 von 16',
    'the place is kept by proportion in both directions',
  );
});

test('on a 2200 wide screen the page is the column: the zones count from its first quarter, the menu zone spans the screen', () => {
  const h = boot({ total: 8 });
  // A 2200 px screen with a 600 px page centred in it (800 to 1400).
  h.screenWidth = 2200;
  h.pageLeft = 800;
  h.pageRight = 1400;
  /**
   * @param {number} x
   * @param {number} y
   * @returns {boolean} whether the click was not prevented
   */
  const tap = (x, y) =>
    h.document.querySelector('.g-reader-flow p').dispatchEvent(
      new h.win.MouseEvent('click', {
        bubbles: true,
        cancelable: true,
        button: 0,
        clientX: x,
        clientY: y,
      }),
    );
  tap(1900, 400);
  assert.equal(h.page(), 2, 'far right of the page goes forward');
  tap(100, 400);
  assert.equal(h.page(), 1, 'far left of the page goes back');
  tap(1000, 400);
  assert.equal(
    h.page(),
    2,
    'inside the page, past its first quarter, goes forward',
  );
  tap(940, 400);
  assert.equal(
    h.page(),
    1,
    "the page's own left quarter goes back (800 to 950)",
  );
  tap(1960, 700);
  assert.equal(h.page(), 2);
  assert.ok(h.menu().hidden);
  tap(100, 50);
  assert.equal(
    h.menu().hidden,
    false,
    'the top 14% opens the menu across the whole screen',
  );
  assert.equal(h.page(), 2, 'and turns nothing');
  tap(2100, 50);
  assert.ok(h.menu().hidden);
  // The page, its lines and its menu are one centred box.
  const page = h.document.querySelector('.g-reader-page');
  for (const selector of [
    '.g-reader-viewport',
    '.g-reader-foot',
    '.g-reader-head',
    '.g-reader-menu',
    '.g-reader-guide',
  ]) {
    assert.equal(
      page.contains(h.document.querySelector(selector)),
      true,
      selector,
    );
  }
});

test('right to left on a wide screen mirrors the zones around the page', () => {
  const h = boot({ rtl: true, total: 8 });
  h.screenWidth = 2200;
  h.pageLeft = 800;
  h.pageRight = 1400;
  /**
   * @param {number} x
   * @param {number} y
   * @returns {boolean} whether the click was not prevented
   */
  const tap = (x, y) =>
    h.document.querySelector('.g-reader-flow p').dispatchEvent(
      new h.win.MouseEvent('click', {
        bubbles: true,
        cancelable: true,
        button: 0,
        clientX: x,
        clientY: y,
      }),
    );
  tap(100, 400);
  assert.equal(h.page(), 2, 'far left goes forward');
  tap(2100, 400);
  assert.equal(h.page(), 1, 'far right goes back');
  tap(1300, 400);
  assert.equal(
    h.page(),
    1,
    "the page's right quarter (1250 to 1400) goes back, at the first page there is nowhere to go",
  );
  tap(1000, 400);
  assert.equal(h.page(), 2);
});

test('the measure is set in text em, so larger text keeps its words per line', async () => {
  const { GALA_READER_STYLESHEET_SOURCE } =
    await import('../src/core/internal/appearance/reader-layer.js');
  const css = GALA_READER_STYLESHEET_SOURCE.replace(/\s+/g, ' ');
  assert.match(
    css,
    /div\.g-reader-page ?\{[^}]*margin-inline: auto; width: min\(100%, 36em\)/,
  );
  assert.match(
    css,
    /div\.g-reader-head ?\{[^}]*inset-inline: calc\(7\.5% - 10px\)/,
  );
  assert.match(css, /div\.g-reader-foot ?\{[^}]*inset-inline: 7\.5%/);
  assert.match(
    css,
    /div\.g-lib ?\{[^}]*grid-template-columns: minmax\(0, 44rem\)/,
  );
  assert.match(css, /a\.g-lib-tile \.g-lib-cover ?\{[^}]*aspect-ratio: 3 \/ 4/);
});

test('media fits the page: pictures load at once and are limited in height, a gallery shares one page, nothing is styled by a string', async () => {
  const h = boot();
  for (const id of ['g1', 'g2', 'g3', 'solo']) {
    assert.equal(
      h.document.getElementById(id).getAttribute('loading'),
      'eager',
      id,
    );
  }
  // The viewport is 500 high: a lone picture may use 78% of it, a gallery of
  // three shares that between its pictures.
  assert.equal(h.document.getElementById('solo').style.maxHeight, '390px');
  assert.equal(h.document.getElementById('solo').style.maxWidth, '100%');
  for (const id of ['g1', 'g2', 'g3']) {
    assert.equal(h.document.getElementById(id).style.maxHeight, '130px', id);
  }
  // A picture that arrives late changes the page count: the view paginates again.
  h.total = 12;
  h.document.getElementById('solo').dispatchEvent(new h.win.Event('load'));
  assert.equal(h.where().endsWith('von 12'), true);
  const { GALA_READER_STYLESHEET_SOURCE } =
    await import('../src/core/internal/appearance/reader-layer.js');
  const css = GALA_READER_STYLESHEET_SOURCE.replace(/\s+/g, ' ');
  assert.match(
    css,
    /\.g-reader-flow table ?\{ ?display: block; max-width: 100%; overflow-x: auto/,
  );
  assert.match(
    css,
    /\.g-reader-flow \.g-gallery ?\{ ?display: block; break-inside: avoid/,
  );
  assert.match(css, /\.g-reader-flow figure ?\{[^}]*break-inside: avoid/);
  assert.match(
    css,
    /\.g-reader-flow pre, \.g-reader-flow pre code ?\{ ?white-space: pre-wrap/,
  );
});

test("it works in a frame whose address is about:srcdoc: keys come from the post's own path, links from their text", () => {
  const h = boot({
    url: 'about:srcdoc',
    dataPath: '/site/post/',
    guideSeen: true,
  });
  assert.equal(h.state(), 'on');
  h.click(0.8, 0.5);
  h.click(0.8, 0.5);
  assert.equal(h.page(), 3);
  const place = JSON.parse(h.store.get('gala:reader:place:v1:/site/post'));
  assert.equal(place.page, 2);
  assert.equal(place.pages, 8);
  assert.equal(typeof place.marker, 'string');
  assert.deepEqual(
    JSON.parse(h.store.get('gala:reader:progress:v1:/site/post')),
    { furthest: 2, pages: 8 },
  );
  // The end page's legal links, the contents and the post's own links all work.
  const links = [...h.flow().querySelectorAll('.g-reader-end nav a')].map(
    (a) => a.textContent,
  );
  assert.deepEqual(links, [
    'WeiterThe Next Post',
    'Kommentare',
    'Abonnieren',
    'Terms',
    'Privacy',
    '\u2039 The Site',
  ]);
  h.click(0.8, 0.5, h.document.getElementById('ref'));
  assert.equal(h.page(), 8);
  // It remembers the place the next time, by the same key (a finished book
  // opens at its first page, so step back from the last).
  h.click(0.1, 0.5);
  assert.equal(h.page(), 7);
  const again = boot({
    url: 'about:srcdoc',
    dataPath: '/site/post/',
    stored: Object.fromEntries(h.store),
  });
  assert.equal(again.page(), 7);
  // A post with no path of its own still has a key (and no address to read).
  const bare = boot({ url: 'about:srcdoc' });
  assert.equal(bare.state(), 'on');
  bare.click(0.8, 0.5);
  assert.equal(bare.page(), 2);
});

test('storage that throws and a history that throws leave the view working', () => {
  const h = boot({
    url: 'about:srcdoc',
    dataPath: '/site/post/',
    blocked: true,
    throwHistory: true,
    guideSeen: false,
  });
  assert.equal(h.state(), 'on');
  h.click(0.5, 0.5, h.guide());
  h.click(0.8, 0.5);
  h.key('ArrowRight');
  assert.equal(h.page(), 3);
  assert.ok(h.replaced.length > 0, 'it tried to write the address');
  h.click(0.8, 0.5, h.document.getElementById('ref'));
  assert.equal(h.page(), 8);
  assert.equal(h.state(), 'on');
});

test("in the preview frame the guide never shows, and a link to a place in the post is the view's, not the runtime's", () => {
  const h = boot({
    url: 'about:srcdoc',
    dataPath: '/site/post/',
    preview: true,
    guideSeen: false,
  });
  assert.ok(h.guide().hidden, 'no guide in the preview');
  assert.equal(
    h.store.get('gala:reader:guide:v1'),
    undefined,
    'and nothing is remembered about it',
  );
  h.click(0.8, 0.5);
  assert.equal(h.page(), 2, 'the first tap turns a page');
  const stayed = h.click(0.8, 0.5, h.document.getElementById('ref'));
  assert.equal(stayed, false);
  assert.equal(h.page(), 8, 'the footnote link turns to its page');
  assert.equal(h.runtimeSaw ?? 0, 0, 'the runtime never saw that click');
  // A link out of the post stays the runtime\'s.
  h.click(0.8, 0.5, h.document.getElementById('plain'));
  assert.equal(h.runtimeSaw, 1);
  // Outside a preview the guide still shows.
  assert.equal(boot({ guideSeen: false }).guide().hidden, false);
});

test('nothing in the source builds a URL from the document address or assigns a location', () => {
  assert.ok(!/new URL\(/.test(SOURCE));
  assert.ok(!/location\.(assign|replace|href\s*=)/.test(SOURCE));
  assert.ok(
    !/\b(?:links|nav|anchor)\[?[a-z]*\]?\.href\b/.test(SOURCE),
    'links are read by their own text',
  );
});

test('a browser that ignores break-before: column gets the height left in the column on each page break marker', () => {
  const h = boot({ columnBreaks: false });
  const marks = [...h.document.querySelectorAll('figure.g-pagebreak')];
  assert.equal(marks.length, 2);
  // Stubbed: the first marker sits 120 down its 500 high column, the second
  // at the top of one.
  marks[0].setAttribute('data-top', '120');
  h.relayout();
  assert.equal(marks[0].style.height, '380px');
  assert.equal(marks[1].style.height, '');
  // A marker moved to the top of a column keeps no height.
  marks[0].setAttribute('data-top', '0');
  h.relayout();
  assert.equal(marks[0].style.height, '');
});

test('a browser that supports break-before: column, or cannot tell, leaves the break markers to the stylesheet', () => {
  for (const columnBreaks of [true, undefined]) {
    const h = boot({ columnBreaks });
    const mark = h.document.querySelector('figure.g-pagebreak');
    mark.setAttribute('data-top', '120');
    h.relayout();
    assert.equal(mark.style.height, '', String(columnBreaks));
  }
});

test('a browser that ignores break-before: column gets a spacer before a heading or the end page, which is gone after a re-measure and a failure', () => {
  const h = boot({ columnBreaks: false });
  const heading = h.document.querySelector('.g-reader-flow h2');
  heading.setAttribute('data-top', '200');
  h.relayout();
  const spacer = heading.previousElementSibling;
  assert.ok(spacer.hasAttribute('data-gala-reader-spacer'));
  assert.equal(spacer.style.height, '300px');
  assert.equal(heading.style.height, '');
  // Measured again, there is still exactly one.
  h.relayout();
  assert.equal(
    h.document.querySelectorAll('[data-gala-reader-spacer]').length,
    1,
  );
  // A heading at the top of a column needs none.
  heading.setAttribute('data-top', '0');
  h.relayout();
  assert.equal(
    h.document.querySelectorAll('[data-gala-reader-spacer]').length,
    0,
  );
});

test("the list of elements the script forces onto a new page is the stylesheet's list of break-before: column", async () => {
  const { GALA_READER_COMPONENT_CSS } =
    await import('../src/core/internal/appearance/reader-layer.js');
  const printAt = GALA_READER_COMPONENT_CSS.indexOf('@media print');
  const screenCss = GALA_READER_COMPONENT_CSS.slice(0, printAt);
  const selectors = [];
  for (const rule of screenCss.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    if (!/break-before:\s*column/.test(rule[2])) continue;
    for (const part of rule[1].split(',')) {
      selectors.push(part.trim().replace(/^\.g-reader-flow /, ''));
    }
  }
  const listed = /var FORCED = '([^']+)'/
    .exec(SOURCE)[1]
    .split(',')
    .map((part) => part.trim());
  assert.deepEqual(listed.sort(), [...new Set(selectors)].sort());
});

test('a picture takes the height its authored page leaves, never less than 35% of the page, else the usual 78%', () => {
  // The viewport is 500 high. The stub gives every box 20 high, so the page's
  // other content is the `data-top` of its last box (the end links).
  const page = (/** @type {number} */ top) => {
    const h = boot({
      body: '<p>Text first.</p><p><img id="pic" src="/a.png"></p>',
    });
    h.flow().querySelector('.g-reader-end').setAttribute('data-top', top);
    h.relayout();
    return h.document.getElementById('pic').style.maxHeight;
  };
  assert.equal(page(100), '390px', 'room to spare: the usual limit');
  assert.equal(page(300), '198px', 'the room left: 500 - 300 - 2');
  assert.equal(page(400), '390px', 'too little room: the usual limit');
});

test('a title block over a picture has a short top padding, and one over text keeps the stylesheet', () => {
  const withPicture = boot({
    body: '<p><img id="pic" src="/a.png"></p><p>Text.</p>',
  });
  assert.equal(withPicture.flow().querySelector('h1').style.paddingTop, '4%');
  const without = boot({ body: '<p>Text only.</p>' });
  assert.equal(without.flow().querySelector('h1').style.paddingTop, '');
});

test('the description is carried into the flow between the title and the byline, and nothing when absent', () => {
  const h = boot({ subtitle: 'A short subtitle' });
  const kids = [...h.flow().children].slice(0, 3);
  assert.deepEqual(
    kids.map((node) => node.className || node.tagName),
    ['H1', 'g-subtitle', 'g-dek'],
  );
  assert.equal(kids[1].textContent, 'A short subtitle');
  const bare = boot();
  assert.equal(bare.flow().querySelector('.g-subtitle'), null);
});

test('the end links go at the foot of the last page and never force a page of their own', () => {
  const h = boot();
  const end = h.flow().querySelector('.g-reader-end');
  assert.ok(end);
  assert.ok(
    !/div\.g-reader-end/.test(/var FORCED = '([^']+)'/.exec(SOURCE)[1]),
  );
});

test('the end links show Comments only when the comments section says comments are on', () => {
  const on = boot();
  assert.ok(
    [...on.flow().querySelectorAll('.g-reader-end nav a')].some(
      (a) => a.textContent === 'Kommentare',
    ),
  );
  const off = boot({ commentsOff: true });
  assert.ok(
    ![...off.flow().querySelectorAll('.g-reader-end nav a')].some(
      (a) => a.textContent === 'Kommentare',
    ),
  );
});
