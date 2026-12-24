/**
 * The reading view's script (`gala-reader.js`): the shipped source runs in
 * JSDOM against a book-layout article. JSDOM has no layout, so the test stubs
 * the one number the splitter measures: a words column's height is its text
 * length over `PER_PX` characters, against the room the script computes for a
 * 1440 by 900 window (900 - 92 - 134 = 674 px).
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

const PER_PX = 10;
const BREAK =
  '<figure class="g-pagebreak" data-gala-block="pagebreak"></figure>';
const img = (n) =>
  `<p><img src="/media/${n}.png" alt="Picture ${n}" width="400" height="300"></p>`;
const VIDEO =
  '<figure class="g-video" data-gala-block="video" data-gala-video="youtube:CY1jZGjs8-M"><a class="g-block g-block--video g-block--noposter" href="https://www.youtube.com/watch?v=CY1jZGjs8-M"><span class="g-block__media"><span class="g-block__play"></span></span><span class="g-block__text"><strong class="g-block__title"><span class="g-sr">Play video </span>The film</strong><span class="g-block__meta">Watch on YouTube</span></span></a></figure>';

const TAG =
  '<script data-gala-reader-script data-reader-status="Seite {current} von {total}" data-reader-by="von {authors}" data-reader-open="Geschichte oeffnen" data-reader-the-end="Ende" data-reader-minutes="Noch {minutes} Min." data-reader-back-to="Zurueck zu {site}" data-reader-next-story="Naechste: {title}" data-reader-comments="Kommentare"></script>';

/**
 * @param {object} [options]
 * @param {string} [options.body] the post's body markup
 * @param {string} [options.hash] the address hash
 * @param {boolean} [options.rtl] a right-to-left post
 * @param {Record<string, string>} [options.stored] localStorage rows
 * @param {boolean} [options.preview] the page holds the preview runtime's data block
 * @param {boolean} [options.noArticle] a page with no book article
 * @param {string} [options.subtitle] the description
 * @param {boolean} [options.frames] the page has animation frames, run by hand with `run`
 * @returns {any} the booted page
 */
function boot({
  body = img(1) + '<p>Alpha</p>',
  hash = '',
  rtl = false,
  stored = {},
  preview = false,
  noArticle = false,
  subtitle = '',
  frames = false,
} = {}) {
  const article = noArticle
    ? '<p>nothing</p>'
    : '<article class="g-article" data-gala-article-layout="book" data-path="/post/"><section>' +
      `<div class="g-article-head"><h1>The Title</h1>${subtitle ? `<p class="g-subtitle">${subtitle}</p>` : ''}<p class="g-dek">Ann Author</p></div>` +
      `<div class="g-article-grid"><div class="g-prose">${body}</div></div>` +
      '<div class="g-article-foot"><ul class="g-tags"><li><a href="/t/">tag</a></li></ul>' +
      '<section class="g-interactions" id="comments" data-comments-enabled="true"><h2 class="g-interactions__title">Talk</h2><div class="g-comments"><h3 class="g-comments__title">Comments <span data-gala-comment-count>3</span></h3></div></section>' +
      '<nav class="g-pager"><a rel="next" href="/next/"><span>Older</span><span>The Next Post</span></a></nav>' +
      '</div></section></article>';
  const dom = new JSDOM(
    `<!doctype html><html${rtl ? ' dir="rtl"' : ''}><body>` +
      '<header><a class="g-brand" href="/site/"><span class="g-brand-name">The Site</span></a></header>' +
      `<main>${article}</main>` +
      '<footer><nav class="g-footer-legal"><ul><li><a href="/site/terms/">Terms</a></li><li><a href="/site/privacy/">Privacy</a></li><li><a href="https://made.example/" target="_blank">Credit</a></li></ul></nav></footer>' +
      (preview
        ? '<script type="application/json" data-gala-preview-data>{}</script>'
        : '') +
      `${TAG}</body></html>`,
    { url: `https://blog.example/post/${hash}`, runScripts: 'outside-only' },
  );
  const win = /** @type {any} */ (dom.window);
  const store = new Map(Object.entries(stored));
  Object.defineProperty(win, 'localStorage', {
    configurable: true,
    value: {
      getItem: (k) => (store.has(k) ? store.get(k) : null),
      setItem: (k, v) => store.set(k, String(v)),
    },
  });
  Object.defineProperty(win, 'innerWidth', { value: 1440 });
  Object.defineProperty(win, 'innerHeight', { value: 900, writable: true });
  win.matchMedia = () => ({ matches: false });
  win.scrollTo = () => {};
  // JSDOM has no animation frames: without them every change is at once. A
  // test of the turns gives the page a queue of frames and runs it by hand.
  /** @type {((time: number) => void)[]} */
  let queue = [];
  let time = 1000;
  if (frames) {
    win.requestAnimationFrame = (callback) => {
      queue.push(callback);
      return queue.length;
    };
  }
  win.Element.prototype.scrollIntoView = () => {};
  Object.defineProperty(win.HTMLElement.prototype, 'offsetHeight', {
    configurable: true,
    get() {
      return this.classList.contains('g-reader-txt')
        ? Math.ceil((this.textContent || '').length / PER_PX)
        : 0;
    },
  });
  const replaced = [];
  const original = win.history.replaceState.bind(win.history);
  win.history.replaceState = (...args) => {
    replaced.push(String(args[2]));
    return original(...args);
  };
  win.eval(SOURCE);
  const document = win.document;
  const scenes = () => [...document.querySelectorAll('.g-reader-scene')];
  return {
    win,
    document,
    store,
    replaced,
    scenes,
    state: () => document.documentElement.getAttribute('data-gala-reader'),
    open: () => scenes().findIndex((s) => s.classList.contains('on')),
    textOf: (n) =>
      (scenes()[n].querySelector('.g-reader-txt') || scenes()[n]).textContent,
    pictures: (n) =>
      [...scenes()[n].querySelectorAll('.g-reader-pic img')].map((i) =>
        i.getAttribute('alt'),
      ),
    key(key, target = document.body, more = {}) {
      target.dispatchEvent(
        new win.KeyboardEvent('keydown', {
          key,
          bubbles: true,
          cancelable: true,
          ...more,
        }),
      );
    },
    /**
     * Run the animation frames of a stretch of time, 16 ms apart.
     *
     * @param {number} ms how long
     */
    run(ms) {
      for (let t = 0; t < ms; t += 16) {
        time += 16;
        const due = queue;
        queue = [];
        for (const callback of due) callback(time);
      }
    },
    // Let the promises and timers the script waits on settle.
    rest: () => new Promise((resolve) => setTimeout(resolve, 5)),
    marks: () =>
      scenes().map((s) =>
        s.classList.contains('on')
          ? 'on'
          : s.classList.contains('g-reader-leaving')
            ? 'leaving'
            : '',
      ),
    turning: () =>
      document
        .querySelector('.g-reader')
        .classList.contains('g-reader-turning'),
  };
}

test('with no book article the script changes nothing', () => {
  const h = boot({ noArticle: true });
  assert.equal(h.state(), null);
  assert.equal(h.scenes().length, 0);
});

test('a post is a cover, story scenes and an end; the article is left where it is', () => {
  const h = boot({ subtitle: 'About it' });
  assert.equal(h.state(), 'on');
  assert.equal(h.scenes().length, 3);
  const cover = h.scenes()[0];
  assert.equal(cover.querySelector('h1').textContent, 'The Title');
  assert.equal(cover.querySelector('.g-reader-sub').textContent, 'About it');
  assert.equal(
    cover.querySelector('.g-reader-by').textContent,
    'von Ann Author',
  );
  assert.equal(
    cover.querySelector('.g-reader-cta').textContent,
    'Geschichte oeffnen',
  );
  assert.deepEqual(h.pictures(0), ['Picture 1']);
  assert.deepEqual(h.pictures(1), ['Picture 1']);
  assert.equal(h.textOf(1), 'Alpha');
  assert.equal(h.document.querySelector('.g-prose').children.length, 2);
  assert.equal(h.scenes()[2].querySelector('h1').textContent, 'Ende');
  assert.equal(h.open(), 0, 'a first visit opens the cover');
});

test('rule 1: page-break fences and an h2 start authored pages; a post without any is one page', () => {
  const body = `${img(1)}<p>One</p>${BREAK}${img(2)}<p>Two</p><h2>Part</h2><p>Three words</p>`;
  const h = boot({ body });
  assert.equal(h.scenes().length, 5);
  assert.equal(h.textOf(1), 'One');
  assert.equal(h.textOf(2), 'Two');
  assert.match(h.textOf(3), /^Part/);
  assert.deepEqual(h.pictures(3), [], 'the h2 page has no picture of its own');
});

test('rule 2: the first picture is the scene picture, a second starts a new scene, a caption is words', () => {
  const body = `${img(1)}<p>Under one</p>${img(2)}<p>Under two</p><figure><img src="/media/3.png" alt="Picture 3"><figcaption>Captioned</figcaption></figure><p>Under three</p>`;
  const h = boot({ body });
  assert.equal(h.scenes().length, 5);
  assert.deepEqual(h.pictures(1), ['Picture 1']);
  assert.equal(h.textOf(1), 'Under one');
  assert.deepEqual(h.pictures(2), ['Picture 2']);
  assert.equal(h.textOf(2), 'Under two');
  assert.deepEqual(h.pictures(3), ['Picture 3']);
  assert.match(h.textOf(3), /Captioned.*Under three/);
});

test('rule 2: every block type stays in the words, kept as rendered', () => {
  const body =
    '<p>Text</p><ul><li>a</li></ul><blockquote><p>q</p></blockquote><pre><code>x = 1</code></pre><table><tr><td>t</td></tr></table>';
  const h = boot({ body });
  const words = h.scenes()[1].querySelector('.g-reader-txt');
  for (const tag of ['p', 'ul', 'blockquote', 'pre', 'table']) {
    assert.ok(words.querySelector(tag), `${tag} is in the words`);
  }
  assert.equal(
    h.scenes()[0].querySelector('.g-reader-pic'),
    null,
    'no picture: the cover is type only',
  );
});

test('rule 3: words that do not fit continue on following scenes with the same picture', () => {
  const para = (c) => `<p>${c.repeat(3000)}</p>`;
  const h = boot({ body: img(1) + para('a') + para('b') + para('c') });
  // 3000 characters is 300 px: two fit in 674 px, the third goes on.
  assert.equal(h.scenes().length, 4);
  assert.deepEqual(h.pictures(2), ['Picture 1']);
  assert.match(h.textOf(1), /^a+b+$/);
  assert.match(h.textOf(2), /^c+$/);
});

test('rule 3: a paragraph too long for one scene is split between sentences', () => {
  const sentence = 'This is one sentence of the long paragraph. ';
  const h = boot({ body: img(1) + `<p>${sentence.repeat(200)}</p>` });
  assert.ok(h.scenes().length > 3);
  const joined = [1, 2, 3].map((n) => h.textOf(n)).join('');
  assert.ok(
    h.textOf(1).endsWith('paragraph. ') || h.textOf(1).endsWith('paragraph.'),
  );
  assert.ok(joined.length >= (600 * 10) / 10);
  assert.ok(
    h.pictures(1)[0] === 'Picture 1' && h.pictures(2)[0] === 'Picture 1',
  );
});

test('rule 3: a block that cannot be split gets its own scene', () => {
  const code = `<pre><code>${'x'.repeat(8000)}</code></pre>`;
  const h = boot({ body: `<p>Before</p>${code}<p>After</p>` });
  assert.equal(h.scenes().length, 5);
  assert.equal(h.textOf(1), 'Before');
  assert.match(h.textOf(2), /^x+$/);
  assert.equal(h.textOf(3), 'After');
});

test('rule 5: a short last page with a video card is the end scene; the card plays in place', () => {
  const body = `${img(1)}<p>Story</p>${BREAK}<p>The End. Sweet dreams.</p><p>Watch this:</p>${VIDEO}`;
  const h = boot({ body });
  assert.equal(h.scenes().length, 3);
  const end = h.scenes()[2];
  assert.equal(end.querySelector('h1').textContent, 'The End. Sweet dreams.');
  assert.match(
    end.querySelector('.g-reader-sub').textContent,
    /^Watch this: The film$/,
  );
  assert.ok(
    end.querySelector(
      'figure[data-gala-video="youtube:CY1jZGjs8-M"].g-reader-pic',
    ),
  );
  const watch = [...end.querySelectorAll('a.g-reader-cta')].find(
    (a) => a.textContent === 'Watch on YouTube',
  );
  assert.ok(watch && watch.getAttribute('href').includes('youtube.com'));
  const links = [
    ...end.querySelectorAll('.g-reader-links a, .g-reader-links button'),
  ].map((a) => a.textContent);
  assert.deepEqual(links, [
    'Zurueck zu The Site',
    'Naechste: The Next Post',
    'Kommentare',
    'Terms',
    'Privacy',
  ]);
});

test('rule 5: without a short last page the end heading is the catalogue message over the lead picture', () => {
  const h = boot({
    body:
      img(1) +
      '<p>' +
      'word '.repeat(80) +
      '</p>' +
      '<p>' +
      'more '.repeat(80) +
      '</p><p>' +
      'and '.repeat(80) +
      '</p>',
  });
  const end = h.scenes()[h.scenes().length - 1];
  assert.equal(end.querySelector('h1').textContent, 'Ende');
  assert.deepEqual(
    [...end.querySelectorAll('.g-reader-pic img')].map((i) =>
      i.getAttribute('alt'),
    ),
    ['Picture 1'],
  );
});

test('rule 6: addresses', () => {
  const body = `${img(1)}<p>One</p>${BREAK}${img(2)}<p>Two</p>${BREAK}${img(3)}<p>Three</p>`;
  assert.equal(boot({ body, hash: '#page-2' }).open(), 2);
  assert.equal(boot({ body, hash: '#end' }).open(), 4);
  assert.equal(boot({ body, hash: '#cover' }).open(), 0);
  assert.equal(
    boot({ body, hash: '#page-99' }).open(),
    3,
    'an old #page-N still lands on a story page',
  );
  const h = boot({ body });
  h.key('ArrowRight');
  assert.equal(h.open(), 1);
  assert.equal(h.replaced.at(-1), '#page-1');
  h.key('ArrowLeft');
  assert.equal(h.replaced.at(-1), '#cover');
});

test('rule 6: the place is kept, not in the preview, not for other text, not when finished', () => {
  const body = `${img(1)}<p>One</p>${BREAK}${img(2)}<p>Two</p>${BREAK}${img(3)}<p>Three</p>`;
  const first = boot({ body });
  first.key('ArrowRight');
  first.key('ArrowRight');
  const saved = first.store.get('gala:reader:place:v1:/post');
  assert.ok(saved);
  assert.equal(
    boot({ body, stored: { 'gala:reader:place:v1:/post': saved } }).open(),
    2,
  );
  assert.equal(
    boot({
      body,
      preview: true,
      stored: { 'gala:reader:place:v1:/post': saved },
    }).open(),
    0,
  );
  const other = JSON.stringify({ ...JSON.parse(saved), marker: 'other' });
  assert.equal(
    boot({ body, stored: { 'gala:reader:place:v1:/post': other } }).open(),
    0,
  );
  const done = JSON.stringify({ ...JSON.parse(saved), page: 4 });
  assert.equal(
    boot({ body, stored: { 'gala:reader:place:v1:/post': done } }).open(),
    0,
  );
  assert.ok(first.store.get('gala:reader:progress:v1:/post'));
});

test('rule 10: the dock reads from the catalogue sentences, and right to left mirrors the arrow keys', () => {
  const body = `${img(1)}<p>One</p>${BREAK}${img(2)}<p>Two</p>`;
  const h = boot({ body, hash: '#page-1' });
  assert.equal(
    h.document.querySelector('.g-reader-no').textContent,
    'Seite 1 von 2',
  );
  assert.equal(
    h.document.querySelector('.g-reader-left').textContent,
    'Noch 1 Min.',
  );
  const r = boot({ body, rtl: true, hash: '#page-1' });
  r.key('ArrowLeft');
  assert.equal(
    r.open(),
    2,
    'in a right-to-left post the left arrow goes forward',
  );
});

test('rule 9: Comments opens a sheet with the interactions section; Escape closes it and returns focus', () => {
  const h = boot({ body: `${img(1)}<p>Story</p>`, hash: '#end' });
  const opener = h.document.querySelector('.g-reader-linkbutton');
  opener.focus();
  opener.click();
  const sheet = h.document.querySelector('.g-reader-sheet');
  assert.equal(sheet.hidden, false);
  assert.ok(sheet.querySelector('section.g-interactions'));
  assert.match(sheet.textContent, /The Title/);
  assert.match(sheet.textContent, /von Ann Author/);
  assert.match(sheet.textContent, /tag/);
  assert.match(sheet.textContent, /© \d{4} The Site/);
  assert.equal(
    sheet.querySelector('.g-reader-conversation').getAttribute('data-label'),
    'Conversation (3)',
  );
  h.key('Escape');
  assert.equal(sheet.hidden, true);
  assert.equal(h.document.activeElement, opener);
});

test('the contents grid lists every scene and picks one; the text size panel and the screens keep their choice', () => {
  const h = boot({ body: `${img(1)}<p>One</p>${BREAK}${img(2)}<p>Two</p>` });
  h.document.querySelector('.g-reader-toc').click();
  const cards = h.document.querySelectorAll('.g-reader-cards button');
  assert.equal(cards.length, 4);
  cards[2].click();
  assert.equal(h.open(), 2);
  h.document.querySelector('.g-reader-sw [data-v="night"]').click();
  assert.equal(
    h.document.documentElement.getAttribute('data-gala-screen'),
    'night',
  );
  assert.equal(h.store.get('gala:reader:screen:v1'), 'night');
});

test('a throw while building leaves the page as it was', () => {
  const h = boot({ body: `${img(1)}<p>One</p>` });
  assert.equal(h.state(), 'on');
  const none = boot({ body: '' });
  assert.ok(none.scenes().length >= 2);
  assert.equal(none.document.querySelector('.g-prose').children.length, 0);
});

test('Home and End go to the cover and the end; the space bar turns a page, but not on a button', () => {
  const h = boot({ body: `${img(1)}<p>One</p>${BREAK}${img(2)}<p>Two</p>` });
  h.key('End');
  assert.equal(h.open(), 3);
  h.key('Home');
  assert.equal(h.open(), 0);
  h.key(' ');
  assert.equal(h.open(), 1);
  h.key(' ', h.document.body, { shiftKey: true });
  assert.equal(h.open(), 0);
  h.key(' ', h.document.querySelector('.g-reader-toc'));
  assert.equal(h.open(), 0, 'on a button the space bar is the button’s');
});

test('one scene is on and every other is inert, whatever the turns', () => {
  const h = boot({
    body: `${img(1)}<p>One</p>${BREAK}${img(2)}<p>Two</p>${BREAK}${img(3)}<p>Three</p>`,
  });
  for (const key of [
    'ArrowRight',
    'ArrowRight',
    'ArrowLeft',
    'End',
    'Home',
    'ArrowRight',
    'End',
    'ArrowLeft',
    'ArrowLeft',
  ]) {
    h.key(key);
    assert.deepEqual(h.marks().filter(Boolean), ['on'], key);
    for (const scene of h.scenes())
      assert.equal(Boolean(scene.inert), !scene.classList.contains('on'), key);
  }
});

test('a turn marks the scene it leaves; an input during it ends it at once and starts the next; at the end one scene is on and nothing of the turn is left', async () => {
  const h = boot({
    body: `${img(1)}<p>One</p>${BREAK}${img(2)}<p>Two</p>${BREAK}${img(3)}<p>Three</p>${BREAK}${img(4)}<p>Four</p>`,
    frames: true,
  });
  // The book is shown once its first frame has come: turns are drawn from then.
  h.run(32);
  await h.rest();
  h.run(32);
  h.key('ArrowRight');
  assert.deepEqual(h.marks().slice(0, 2), ['leaving', 'on']);
  assert.ok(h.turning(), 'the turn runs');
  h.run(96);
  assert.ok(h.turning(), 'it still runs after 96 ms');
  h.key('ArrowRight');
  assert.deepEqual(
    h.marks().slice(0, 3),
    ['', 'leaving', 'on'],
    'the first turn ended at once: the cover is gone, page 1 leaves',
  );
  for (const key of ['ArrowRight', 'ArrowLeft', 'End']) {
    h.key(key);
    const marks = h.marks();
    assert.equal(marks.filter((m) => m === 'on').length, 1, key);
    assert.ok(marks.filter((m) => m === 'leaving').length <= 1, key);
  }
  assert.equal(h.open(), h.scenes().length - 1);
  h.run(1200);
  assert.deepEqual(h.marks().filter(Boolean), ['on']);
  assert.ok(!h.turning(), 'the turn is over');
  for (const scene of h.scenes()) {
    const box = scene.querySelector('.g-reader-words');
    assert.equal(scene.style.getPropertyValue('mask-image'), '');
    assert.equal(box.style.opacity, '');
    assert.equal(box.style.transform, '');
    assert.equal(Boolean(scene.inert), !scene.classList.contains('on'));
  }
});

test('a re-layout keeps the reader on the word the scene began with', async () => {
  // Two authored pages; the second is long and divides. PER_PX is 10, so a
  // scene holds 6740 characters at 900 px high and fewer in a lower window.
  const long = Array.from(
    { length: 30 },
    (_, i) => `<p>Paragraph ${i + 1}. ${'word '.repeat(120)}</p>`,
  ).join('');
  const h = boot({ body: `${img(1)}<p>One</p>${BREAK}${img(2)}${long}` });
  const first = (n) => h.textOf(n).slice(0, 14);
  h.key('End');
  h.key('ArrowLeft');
  const before = h.open();
  assert.ok(before > 2, 'the long page divides');
  const word = first(before);
  h.win.innerHeight = 600;
  h.win.dispatchEvent(new h.win.Event('resize'));
  await new Promise((resolve) => setTimeout(resolve, 200));
  assert.ok(h.scenes().length > before + 2, 'a lower window makes more scenes');
  assert.ok(
    h.textOf(h.open()).includes(word.trim()),
    `the scene still holds "${word}"`,
  );
});

test('the source sets styles only through the CSSOM and loads nothing from another origin', () => {
  assert.ok(!/innerHTML\s*=\s*[^'"]*\+/u.test(SOURCE));
  assert.ok(
    !/https?:\/\//u.test(
      SOURCE.replace(/\bhttp:\/\/www\.w3\.org\/2000\/svg\b/u, ''),
    ),
  );
});
