/**
 * The pages script (`gala-pages.js`): the shipped source runs in JSDOM against
 * a post with page-break markers. It splits the prose container's top-level
 * children into pages, shows one, turns by button, key, swipe, find-in-page
 * (`beforematch`), links into a hidden page and `#page-N`, shows every page
 * for printing, and leaves the whole post visible when anything throws.
 */

import { strict as assert } from 'node:assert';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { test } from 'node:test';

import { JSDOM } from 'jsdom';

const SOURCE = await readFile(
  path.resolve(
    import.meta.dirname,
    '../src/modules/interactions/browser/gala-pages.js',
  ),
  'utf8',
);

const BREAK =
  '<figure class="g-pagebreak" data-gala-block="pagebreak"></figure>';
const THREE = [
  '<h2 id="one">One</h2><p>Alpha<sup><a id="ref" href="#fn-1">1</a></sup></p>',
  BREAK,
  '<h2 id="two">Two</h2><p>Bravo</p><pre id="code">code</pre>',
  BREAK,
  '<h2 id="three">Three</h2><p>Charlie</p>',
  '<section class="g-footnotes"><ol><li id="fn-1">Note <a id="back" href="#ref">back</a></li></ol></section>',
].join('');

/**
 * @param {string} inner the prose container's HTML
 * @param {object} [options]
 * @param {string} [options.hash] the address hash to load with
 * @param {boolean} [options.reduced] prefers-reduced-motion
 * @param {boolean} [options.untilFound] whether `beforematch` exists
 * @param {boolean} [options.rtl] a right-to-left page
 * @param {boolean} [options.script] whether the script's own tag is present
 * @param {string} [options.extra] more body markup after the article
 * @returns {any} the booted page
 */
function boot(
  inner,
  {
    hash = '',
    reduced = false,
    untilFound = false,
    rtl = false,
    extra = '',
  } = {},
) {
  const dom = new JSDOM(
    `<!doctype html><html${rtl ? ' dir="rtl"' : ''}><body><nav><a id="toc" href="#three">Three</a></nav>` +
      `<article><div class="g-prose">${inner}</div></article>${extra}` +
      '<script data-gala-pages-script data-pages-previous="Zurueck" data-pages-next="Weiter" data-pages-status="Seite {current} von {total}"></script>' +
      '</body></html>',
    {
      url: `https://blog.example/post/${hash}`,
      runScripts: 'outside-only',
    },
  );
  const win = /** @type {any} */ (dom.window);
  /** @type {{id: string, options: any}[]} */
  const scrolls = [];
  win.Element.prototype.scrollIntoView = function (/** @type {any} */ options) {
    scrolls.push({ id: this.id || this.className, options });
  };
  win.matchMedia = (/** @type {string} */ q) => ({
    matches: reduced && /reduce/.test(q),
  });
  // JSDOM has the `beforematch` handler property that marks a browser with
  // `hidden="until-found"`; remove it to stand for a browser without.
  if (!untilFound) delete win.HTMLElement.prototype.onbeforematch;
  const replaced = /** @type {string[]} */ ([]);
  const original = win.history.replaceState.bind(win.history);
  win.history.replaceState = (/** @type {any[]} */ ...args) => {
    replaced.push(String(args[2]));
    return original(...args);
  };
  win.eval(SOURCE);
  const document = win.document;
  const api = {
    win,
    document,
    scrolls,
    replaced,
    pages: () => [...document.querySelectorAll('.g-page')],
    nav: () => document.querySelector('.g-pagenav'),
    status: () => document.querySelector('.g-pagenav [aria-live]'),
    prev: () => document.querySelector('.g-pagenav button:first-of-type'),
    next: () => document.querySelector('.g-pagenav button:last-of-type'),
    /** @returns {number[]} the indexes of the shown pages */
    shown: () =>
      api
        .pages()
        .map((/** @type {Element} */ p, /** @type {number} */ i) =>
          p.hasAttribute('hidden') ? -1 : i,
        )
        .filter((/** @type {number} */ i) => i >= 0),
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
     * @param {number} dy
     * @param {Element} [target]
     */
    swipe(dx, dy, target = api.pages()[0]) {
      const at = (/** @type {number} */ x, /** @type {number} */ y) => ({
        clientX: x,
        clientY: y,
      });
      const start = new win.Event('touchstart', { bubbles: true });
      start.touches = [at(200, 200)];
      target.dispatchEvent(start);
      const end = new win.Event('touchend', { bubbles: true });
      end.touches = [];
      end.changedTouches = [at(200 + dx, 200 + dy)];
      target.dispatchEvent(end);
    },
    /**
     * @param {Element} el
     * @returns {boolean} whether the default stayed
     */
    click(el) {
      return el.dispatchEvent(
        new win.MouseEvent('click', {
          bubbles: true,
          cancelable: true,
          button: 0,
        }),
      );
    },
  };
  return api;
}

test('the top-level children split at the markers into pages, and the markers go', () => {
  const page = boot(THREE);
  const pages = page.pages();
  assert.equal(pages.length, 3);
  assert.equal(page.document.querySelectorAll('.g-pagebreak').length, 0);
  assert.deepEqual(
    pages.map((/** @type {Element} */ p) => p.querySelector('h2')?.id),
    ['one', 'two', 'three'],
  );
  assert.ok(pages[2].querySelector('.g-footnotes'));
  assert.equal(pages[0].parentElement.className, 'g-prose');
  assert.deepEqual(page.shown(), [0]);
  assert.ok(pages[1].hasAttribute('hidden'));
  assert.equal(pages[1].getAttribute('hidden'), '');
});

test('hidden is "until-found" where the browser supports it', () => {
  const page = boot(THREE, { untilFound: true });
  assert.equal(page.pages()[1].getAttribute('hidden'), 'until-found');
});

test('a marker nested in a list or a quote is not a page break', () => {
  const page = boot(
    `<p>A</p><ul><li>${BREAK}</li></ul><blockquote>${BREAK}</blockquote><p>B</p>`,
  );
  assert.equal(page.pages().length, 0);
  assert.equal(page.document.querySelectorAll('.g-pagebreak').length, 2);
  assert.equal(page.nav(), null);
});

test('leading, trailing and doubled markers make no empty page', () => {
  const page = boot(`${BREAK}<p>A</p>${BREAK}${BREAK}\n<p>B</p>${BREAK}`);
  assert.equal(page.pages().length, 2);
  assert.equal(page.document.querySelectorAll('.g-pagebreak').length, 0);
  assert.match(page.status().textContent, /1 von 2/);
});

test('one resulting page changes nothing', () => {
  const html = `${BREAK}<p>Only</p>${BREAK}`;
  const page = boot(html);
  assert.equal(page.pages().length, 0);
  assert.equal(page.nav(), null);
  assert.equal(page.document.querySelector('.g-prose').innerHTML, html);
  const none = boot('<p>No marker</p>');
  assert.equal(none.nav(), null);
});

test('the buttons turn pages, the status and disabled states follow, with the tag sentences', () => {
  const page = boot(THREE);
  const prev = page.prev();
  const next = page.next();
  assert.equal(prev.type, 'button');
  assert.equal(prev.className, 'g-btn');
  assert.equal(prev.textContent, 'Zurueck');
  assert.equal(next.textContent, 'Weiter');
  assert.equal(page.status().getAttribute('aria-live'), 'polite');
  assert.equal(page.status().textContent, 'Seite 1 von 3');
  assert.equal(prev.disabled, true);
  assert.equal(next.disabled, false);
  assert.equal(page.nav().previousElementSibling, page.pages()[2]);
  page.click(next);
  assert.deepEqual(page.shown(), [1]);
  assert.equal(page.status().textContent, 'Seite 2 von 3');
  assert.equal(prev.disabled, false);
  page.click(next);
  assert.deepEqual(page.shown(), [2]);
  assert.equal(next.disabled, true);
  page.click(prev);
  assert.deepEqual(page.shown(), [1]);
});

test('a turn scrolls the prose into view, moves focus to the page and honours reduced motion', () => {
  const page = boot(THREE);
  page.click(page.next());
  const last = page.scrolls.at(-1);
  assert.equal(last.id, 'g-prose');
  assert.deepEqual(JSON.parse(JSON.stringify(last.options)), {
    block: 'start',
    behavior: 'smooth',
  });
  const target = page.pages()[1];
  assert.equal(page.document.activeElement, target);
  assert.equal(target.getAttribute('tabindex'), '-1');
  const calm = boot(THREE, { reduced: true });
  calm.click(calm.next());
  assert.equal(calm.scrolls.at(-1).options.behavior, 'auto');
});

test('ArrowRight and ArrowLeft turn pages; modifiers, fields, editable text and dialogs are left alone', () => {
  const page = boot(THREE, {
    extra:
      '<input id="in"><textarea id="ta"></textarea><select id="se"></select><div id="ce" contenteditable="true">x</div><dialog id="dlg"></dialog>',
  });
  page.key('ArrowRight');
  assert.deepEqual(page.shown(), [1]);
  page.key('ArrowLeft');
  assert.deepEqual(page.shown(), [0]);
  page.key('ArrowLeft');
  assert.deepEqual(page.shown(), [0]);
  for (const init of [
    { shiftKey: true },
    { altKey: true },
    { ctrlKey: true },
    { metaKey: true },
  ]) {
    page.key('ArrowRight', init);
    assert.deepEqual(page.shown(), [0], JSON.stringify(init));
  }
  for (const id of ['in', 'ta', 'se']) {
    page.key('ArrowRight', {}, page.document.getElementById(id));
    assert.deepEqual(page.shown(), [0], id);
  }
  const editable = page.document.getElementById('ce');
  Object.defineProperty(editable, 'isContentEditable', { value: true });
  page.key('ArrowRight', {}, editable);
  assert.deepEqual(page.shown(), [0]);
  page.document.getElementById('dlg').setAttribute('open', '');
  page.key('ArrowRight');
  assert.deepEqual(page.shown(), [0]);
});

test('a horizontal swipe turns the page', () => {
  const page = boot(THREE);
  page.swipe(-100, 10);
  assert.deepEqual(page.shown(), [1]);
  page.swipe(100, -10, page.pages()[1]);
  assert.deepEqual(page.shown(), [0]);
});

test('short, mostly vertical, side-scrolling and dialog swipes are ignored', () => {
  const page = boot(THREE, { extra: '<dialog id="dlg"></dialog>' });
  page.swipe(-59, 0);
  page.swipe(-100, 80);
  assert.deepEqual(page.shown(), [0]);
  const code = page.document.getElementById('code');
  Object.defineProperty(code, 'scrollWidth', { value: 900 });
  Object.defineProperty(code, 'clientWidth', { value: 300 });
  page.win.getComputedStyle = () => ({ overflowX: 'auto', direction: 'ltr' });
  page.click(page.next());
  page.swipe(-100, 0, code);
  assert.deepEqual(page.shown(), [1]);
  page.document.getElementById('dlg').setAttribute('open', '');
  page.swipe(-100, 0, page.pages()[1]);
  assert.deepEqual(page.shown(), [1]);
});

test('a right-to-left post reverses the keys and the swipe', () => {
  const page = boot(THREE, { rtl: true });
  page.win.getComputedStyle = () => ({
    direction: 'rtl',
    overflowX: 'visible',
  });
  page.key('ArrowLeft');
  assert.deepEqual(page.shown(), [1]);
  page.swipe(100, 0, page.pages()[1]);
  assert.deepEqual(page.shown(), [2]);
});

test('the address hash to an element in a hidden page turns there on load, on hashchange and on a click', () => {
  const loaded = boot(THREE, { hash: '#three' });
  assert.deepEqual(loaded.shown(), [2]);
  assert.equal(loaded.scrolls.at(-1).id, 'three');
  const page = boot(THREE);
  page.win.location.hash = '#code';
  page.win.dispatchEvent(new page.win.HashChangeEvent('hashchange'));
  assert.deepEqual(page.shown(), [1]);
  assert.equal(page.scrolls.at(-1).id, 'code');
});

test('a click on a contents link, a footnote reference and its back-link reveals the page, even with an unchanged hash', () => {
  const page = boot(THREE);
  page.click(page.document.getElementById('toc'));
  assert.deepEqual(page.shown(), [2]);
  assert.equal(page.scrolls.at(-1).id, 'three');
  // The footnote's back-link goes to page 1, then the reference to page 3.
  page.click(page.document.getElementById('back'));
  assert.deepEqual(page.shown(), [0]);
  page.click(page.document.getElementById('ref'));
  assert.deepEqual(page.shown(), [2]);
  // The same link again, hash unchanged: still revealed.
  page.click(page.next());
  page.click(page.prev());
  page.click(page.document.getElementById('ref'));
  assert.deepEqual(page.shown(), [2]);
  assert.equal(page.scrolls.at(-1).id, 'fn-1');
});

test('each turn writes #page-N, page 1 clears it, and a load with #page-N opens that page', () => {
  const page = boot(THREE);
  page.click(page.next());
  assert.equal(page.win.location.hash, '#page-2');
  page.click(page.next());
  assert.equal(page.win.location.hash, '#page-3');
  page.click(page.prev());
  page.click(page.prev());
  assert.equal(page.win.location.hash, '');
  assert.equal(page.win.location.pathname, '/post/');
  assert.deepEqual(boot(THREE, { hash: '#page-2' }).shown(), [1]);
  assert.deepEqual(boot(THREE, { hash: '#page-99' }).shown(), [2]);
  assert.deepEqual(boot(THREE, { hash: '#page-0' }).shown(), [0]);
});

test('a real element id wins over #page-N', () => {
  const html = THREE.replace('id="three"', 'id="page-2"');
  const page = boot(html, { hash: '#page-2' });
  assert.deepEqual(page.shown(), [2]);
});

test('find-in-page (beforematch) on a hidden page turns to it', () => {
  const page = boot(THREE, { untilFound: true });
  page
    .pages()[2]
    .dispatchEvent(new page.win.Event('beforematch', { bubbles: true }));
  assert.deepEqual(page.shown(), [2]);
  assert.equal(page.status().textContent, 'Seite 3 von 3');
});

test('printing shows every page and restores the one being read', () => {
  const page = boot(THREE);
  page.click(page.next());
  page.win.dispatchEvent(new page.win.Event('beforeprint'));
  assert.deepEqual(page.shown(), [0, 1, 2]);
  page.win.dispatchEvent(new page.win.Event('afterprint'));
  assert.deepEqual(page.shown(), [1]);
});

test('if the script fails, every page stays visible and the controls go', () => {
  const dom = new JSDOM(
    `<!doctype html><body><div class="g-prose"><p>A</p>${BREAK}<p>B</p></div></body>`,
    { url: 'https://blog.example/post/', runScripts: 'outside-only' },
  );
  const win = /** @type {any} */ (dom.window);
  win.document.createElement = () => {
    throw new Error('boom');
  };
  win.eval(SOURCE);
  assert.equal(win.document.querySelectorAll('[hidden]').length, 0);
  assert.equal(win.document.querySelector('.g-pagenav'), null);
  assert.match(win.document.body.textContent, /A/);
  assert.match(win.document.body.textContent, /B/);

  // A failure after the pages were built (a handler throws) opens them all.
  const page = boot(THREE);
  page.win.history.replaceState = () => {
    throw new Error('blocked');
  };
  page.click(page.next());
  assert.deepEqual(page.shown(), [1]);
  page.win.Element.prototype.scrollIntoView = () => {
    throw new Error('boom');
  };
  page.click(page.next());
  assert.equal(page.document.querySelectorAll('[hidden]').length, 0);
  assert.equal(page.nav(), null);
});

test('the script creates only g-page, g-pagenav and the existing button class, and sets no colour', () => {
  assert.deepEqual(
    [...SOURCE.matchAll(/className = '([^']*)'/g)].map((m) => m[1]).sort(),
    ['g-btn', 'g-page', 'g-pagenav'],
  );
  assert.ok(
    !/\.style\b|style\.|color/i.test(SOURCE.replace(/\/\*[\s\S]*?\*\//g, '')),
  );
  assert.ok(
    !/fetch\(|XMLHttpRequest|https?:\/\//.test(
      SOURCE.replace(/\/\*[\s\S]*?\*\//g, ''),
    ),
  );
});
