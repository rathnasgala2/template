/**
 * The reading view's script, emitted by the renderer as
 * `assets/gala-reader-v1.js` on pages rendered with the book article layout
 * (the Reader composition). A same-origin external file (CSP
 * `script-src 'self'`), loaded with `defer`. Plain ES2020, no dependencies,
 * one IIFE.
 *
 * A post becomes a picture book. The article's own DOM is read once and left
 * where it is (hidden); the book shows clones of it:
 *
 *  - a cover (title, description, "by", "Open the story", the lead picture),
 *  - story scenes (the whole picture and its words side by side on a wide
 *    screen, stacked on a narrow one; the space around the picture is filled by
 *    its own soft reflection, drawn by a WebGL backdrop that also turns the
 *    page like spreading ink),
 *  - an end scene (closing words, the video, "Read it again", links).
 *
 * Scene rules: an authored page is the content between page-break fences (an
 * `h2` also starts one); its first picture is the scene's picture, the other
 * blocks are its words; a second picture starts a new scene. Words that do not
 * fit at the smallest allowed scale continue on following scenes with the same
 * picture (between blocks, then between sentences, then between words; a list
 * or a quote divides between its items and then inside one; inline markup
 * survives a cut). Ordinary words never scroll: after the layout a proof on the
 * real scenes packs again any scene whose words overflow. Only a block that
 * cannot be divided (a table, code, an embed) scrolls under a fade mask. Page
 * numbers count scenes.
 *
 * Which scene shows is one state: the current scene and, while a page turns,
 * the one leaving. Every other scene is hidden and inert. An input that comes
 * during a turn finishes that turn at once and starts the next from the scene
 * it reached, so never more than two scenes show. A turn between two scenes
 * with different pictures is the ink spreading (both scenes are wiped along
 * the same front); one picture on both sides glides to its new place while
 * the words change. Without WebGL or with a lost context the same turns run
 * on the plain pictures; with reduced motion pages turn at once. One text
 * scale holds for the whole book.
 *
 * If anything throws before the book is shown the article is left as the
 * no-script page. Its sentences come from `data-*` attributes on this script's
 * own tag. The script creates only `g-reader*` structure classes (styled in
 * the reader layer).
 */

(function () {
  'use strict';

  const SCRIPT =
    document.currentScript ||
    document.querySelector('script[data-gala-reader-script]');
  const ROOT = document.documentElement;
  const STATE = 'data-gala-reader';
  const SIZES = [0.86, 1, 1.16, 1.34, 1.55];
  const SIZE_KEY = 'gala:reader:size:v2';
  const SCREEN_KEY = 'gala:reader:screen:v1';
  const PLACE_KEY = 'gala:reader:place:v1:';
  const PROGRESS_KEY = 'gala:reader:progress:v1:';
  const DOCK = 134;
  const SVG_NS = 'http://www.w3.org/2000/svg';

  const say = (/** @type {any} */ name, /** @type {any} */ fallback) =>
    (SCRIPT && SCRIPT.getAttribute('data-' + name)) || fallback;
  const T = {
    open: say('reader-open', 'Open the story'),
    again: say('reader-again', 'Read it again'),
    backTo: say('reader-back-to', 'Back to {site}'),
    nextStory: say('reader-next-story', 'Next story: {title}'),
    theEnd: say('reader-the-end', 'The end'),
    by: say('reader-by', 'by {authors}'),
    minutes: say('reader-minutes', 'About {minutes} min left'),
    night: say('reader-night', 'Night'),
    white: say('reader-white', 'White'),
    paper: say('reader-paper', 'Paper'),
    goTo: say('reader-go-to-page', 'Go to page'),
    pick: say('reader-pick-page', 'Pick a page'),
    close: say('reader-close', 'Close'),
    cover: say('reader-cover', 'Cover'),
    conversation: say('reader-conversation', 'Conversation ({count})'),
    previous: say('reader-previous', 'Previous'),
    next: say('reader-next', 'Next'),
    status: say('reader-status', 'Page {current} of {total}'),
    contents: say('reader-contents', 'Contents'),
    textSize: say('reader-text-size', 'Text size'),
    textScreen: say('reader-text-screen', 'Text and screen'),
    screen: say('reader-screen', 'Screen'),
    comments: say('reader-comments', 'Comments'),
  };
  const fill = (/** @type {any} */ text, /** @type {any} */ values) =>
    text.replace(
      /\{(\w+)\}/g,
      (/** @type {any} */ all, /** @type {any} */ key) =>
        key in values ? String(values[key]) : all,
    );

  // ---- small helpers -------------------------------------------------------

  const cssEscape = (/** @type {any} */ value) =>
    window.CSS && window.CSS.escape
      ? window.CSS.escape(value)
      : String(value).replace(/["\\]/g, '\\$&');
  const clamp = (
    /** @type {any} */ v,
    /** @type {any} */ a,
    /** @type {any} */ b,
  ) => Math.max(a, Math.min(b, v));
  const smooth = (/** @type {number} */ x) =>
    x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x);
  /**
   * A CSS `cubic-bezier()` timing function, so that what the script moves and
   * what the stylesheet moves share their curves.
   *
   * @param {number} x1 the first control point's x
   * @param {number} y1 the first control point's y
   * @param {number} x2 the second control point's x
   * @param {number} y2 the second control point's y
   * @returns {(x: number) => number} progress for a share of the time
   */
  function bezier(x1, y1, x2, y2) {
    const at = (
      /** @type {number} */ a,
      /** @type {number} */ b,
      /** @type {number} */ t,
    ) => (((1 - 3 * b + 3 * a) * t + (3 * b - 6 * a)) * t + 3 * a) * t;
    return (x) => {
      if (x <= 0) return 0;
      if (x >= 1) return 1;
      let lo = 0;
      let hi = 1;
      for (let i = 0; i < 22; i += 1) {
        const mid = (lo + hi) / 2;
        if (at(x1, x2, mid) < x) lo = mid;
        else hi = mid;
      }
      return at(y1, y2, (lo + hi) / 2);
    };
  }
  // A picture that travels starts at once and lands softly; a colour follows
  // the stylesheet's own `ease`.
  const GLIDE = bezier(0.32, 0.72, 0, 1);
  const EASE = bezier(0.25, 0.1, 0.25, 1);
  const rtl = () => {
    try {
      return (
        (
          ROOT.getAttribute('dir') ||
          document.body.getAttribute('dir') ||
          ''
        ).toLowerCase() === 'rtl' || getComputedStyle(ROOT).direction === 'rtl'
      );
    } catch {
      return false;
    }
  };
  /**
   * @param {string} tag the element name
   * @param {string} [cls] its class
   * @param {string} [text] its text
   * @returns {any} the element
   */
  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  }
  /**
   * @param {string} paths the svg's inner markup (static strings only)
   * @param {string} [size] a class
   * @returns {SVGElement} the icon
   */
  function icon(paths, size) {
    const s = document.createElementNS(SVG_NS, 'svg');
    s.setAttribute('viewBox', '0 0 24 24');
    s.setAttribute('aria-hidden', 'true');
    if (size) s.setAttribute('class', size);
    s.innerHTML = paths;
    return s;
  }
  const ICONS = {
    grid: '<rect x="3.5" y="4" width="7" height="7" rx="1.5"/><rect x="13.5" y="4" width="7" height="7" rx="1.5"/><rect x="3.5" y="14" width="7" height="6" rx="1.5"/><rect x="13.5" y="14" width="7" height="6" rx="1.5"/>',
    moon: '<path d="M20 14.500A8.500 8.500 0 0 1 9.500 4a8.500 8.500 0 1 0 10.500 10.500z"/>',
    prev: '<path d="M15 5l-7 7 7 7"/>',
    next: '<path d="M9 5l7 7-7 7"/>',
    x: '<path d="M5 5l14 14M19 5L5 19"/>',
    play: '<path d="M5 3v18l16-9z"/>',
  };
  /**
   * @param {string} [label] its accessible name
   * @param {string} [cls] its class
   * @param {string} [svg] the name of its icon
   * @returns {any} the button
   */
  function button(label, cls, svg) {
    const b = el('button', cls);
    b.type = 'button';
    if (label) b.setAttribute('aria-label', label);
    if (svg)
      b.appendChild(icon(/** @type {Record<string, string>} */ (ICONS)[svg]));
    return b;
  }
  function stored(/** @type {any} */ key) {
    try {
      return window.localStorage.getItem(key);
    } catch {
      return null;
    }
  }
  function keep(/** @type {any} */ key, /** @type {any} */ value) {
    try {
      window.localStorage.setItem(key, value);
    } catch {
      // Storage may be blocked.
    }
  }
  function sitePath(/** @type {any} */ href) {
    return String(href || '')
      .replace(/^[a-z][a-z0-9+.-]*:\/\/[^/]*/i, '')
      .replace(/[?#].*$/, '')
      .replace(/\/index\.html$/, '')
      .replace(/\/+$/, '');
  }
  const inPreview = () =>
    document.querySelector(
      'script[type="application/json"][data-gala-preview-data]',
    ) !== null;
  const words = (/** @type {any} */ text) =>
    (text || '').split(/\s+/).filter((/** @type {any} */ w) => w !== '').length;
  const textOf = (/** @type {any} */ node) =>
    (node.textContent || '').replace(/\s+/g, ' ').trim();

  // ---- reading the article -------------------------------------------------

  /** @type {HTMLElement | null} */
  let article = null;
  /** @type {HTMLElement | null} */
  let prose = null;
  /** @type {any} */
  let model = null;

  const isVideo = (/** @type {any} */ n) =>
    n.nodeType === 1 && n.matches('figure[data-gala-video]');
  const isBreak = (/** @type {any} */ n) =>
    n.nodeType === 1 && n.matches('figure.g-pagebreak');
  const isFootnotes = (/** @type {any} */ n) =>
    n.nodeType === 1 && n.matches('section.g-footnotes');

  /**
   * @param {Element} block a direct child of the post
   * @returns {Element | null} the picture it is (an img, a picture, or a
   *   figure or paragraph holding only one), never a video card or a gallery
   */
  function pictureOf(block) {
    if (
      isVideo(block) ||
      block.matches('.g-gallery,.g-diagram,figure.g-diagram')
    )
      return null;
    if (block.tagName === 'IMG' || block.tagName === 'PICTURE') return block;
    if (block.tagName === 'P' || block.tagName === 'FIGURE') {
      const img = block.querySelector('img');
      if (!img || block.querySelector('video,iframe,table,pre')) return null;
      if (block.tagName === 'P') {
        const rest = textOf(block);
        if (rest !== '' || block.querySelectorAll('img').length !== 1)
          return null;
      }
      return img.closest('picture') || img;
    }
    return null;
  }

  /**
   * Rules 1 to 5: the article's blocks to authored pages, scenes' pictures and
   * words, the end page and the footnotes.
   *
   * @param {Element} body the post's container
   * @returns {{units: {pic: Element | null, blocks: Element[]}[], notes: Element | null, end: object | null}}
   */
  function readScenes(body) {
    /** @type {any[][]} */
    const authored = [[]];
    /** @type {any} */
    let notes = null;
    for (const block of Array.from(body.children)) {
      if (isBreak(block)) {
        authored.push([]);
      } else if (isFootnotes(block)) {
        notes = block;
      } else if (block.tagName === 'H2') {
        authored.push([block]);
      } else {
        authored[authored.length - 1].push(block);
      }
    }
    const pages = authored.filter((blocks) => blocks.length > 0);
    // The end page: the last authored page when it is short, or holds a video.
    /** @type {any} */
    let end = null;
    const last = pages[pages.length - 1];
    if (last && last.length > 0) {
      const videos = last.filter(isVideo);
      const rest = last.filter((b) => !isVideo(b));
      const short = rest.every(
        (b) => b.tagName === 'P' && !pictureOf(b) && textOf(b).length <= 140,
      );
      if (short && rest.length <= 2 && (videos.length > 0 || rest.length > 0)) {
        pages.pop();
        end = { lines: rest.map(textOf), video: videos[0] || null };
      }
    }
    const units = [];
    for (const blocks of pages) {
      /** @type {{pic: any, blocks: any[]}} */
      let current = { pic: null, blocks: [] };
      for (const block of blocks) {
        const pic = pictureOf(block);
        if (pic) {
          if (current.pic) {
            units.push(current);
            current = { pic: null, blocks: [] };
          }
          current.pic = pic;
          const caption = block.querySelector('figcaption');
          if (caption) current.blocks.push(caption);
        } else {
          current.blocks.push(block);
        }
      }
      if (current.pic || current.blocks.length > 0) units.push(current);
    }
    return { units, notes, end };
  }

  function readModel() {
    article = document.querySelector(
      'article[data-gala-article-layout="book"]',
    );
    if (!article) return null;
    prose = article.querySelector('.g-prose');
    const h1 = article.querySelector('.g-article-head h1');
    if (!prose || !h1) return null;
    const scenes = readScenes(prose);
    const sub = article.querySelector('.g-article-head .g-subtitle');
    const dek = article.querySelector('.g-article-head .g-dek');
    const firstPicture = scenes.units.map((u) => u.pic).find((p) => p) || null;
    return {
      title: textOf(h1),
      subtitle: sub ? textOf(sub) : '',
      by: dek ? textOf(dek) : '',
      units: scenes.units,
      notes: scenes.notes,
      end: scenes.end,
      lead: firstPicture,
      marker: markerOf(prose),
    };
  }

  function markerOf(/** @type {any} */ node) {
    const text = node.textContent || '';
    const sample = text.slice(0, 200) + '|' + text.slice(-200);
    let hash = 5381;
    for (let i = 0; i < sample.length; i += 1) {
      hash = ((hash * 33) ^ sample.charCodeAt(i)) >>> 0;
    }
    return text.length + ':' + hash.toString(36);
  }

  // ---- site facts read from the page ---------------------------------------

  function homeLink() {
    const brand = document.querySelector('header a.g-brand');
    if (!brand) return null;
    const named = brand.querySelector('.g-brand-name');
    return {
      href: brand.getAttribute('href') || '/',
      name: textOf(named || brand),
    };
  }
  function legalLinks() {
    /** @type {{href: string | null, label: string}[]} */
    const out = [];
    for (const a of Array.from(
      document.querySelectorAll('.g-footer-legal a[href]'),
    )) {
      const path = sitePath(a.getAttribute('href'));
      if (/\/(terms|privacy)$/.test(path)) {
        out.push({ href: a.getAttribute('href'), label: textOf(a) });
      }
    }
    return out;
  }
  function ownPath() {
    const marked = article && article.getAttribute('data-path');
    if (marked) return sitePath(marked);
    const canonical = document.querySelector('link[rel="canonical"]');
    if (canonical) return sitePath(canonical.getAttribute('href'));
    try {
      return sitePath(window.location.pathname);
    } catch {
      return '';
    }
  }

  // ---- state ---------------------------------------------------------------

  let started = false;
  let failed = false;
  /** @type {any} */
  let book; // the overlay
  /** @type {HTMLCanvasElement} */
  let canvas;
  /** @type {any} */
  let main;
  /** @type {any} */
  let top;
  /** @type {any} */
  let dock;
  /** @type {any} */
  let panel;
  /** @type {any} */
  let toc;
  /** @type {any} */
  let sheet = null;
  /** @type {any} */
  let gauge;
  /** @type {any[]} */
  let scenes = []; // {kind, el, pic, box, node, src, txt, cap, nWords, unit, part, parts, rect, edge}
  // Which scene shows. `cur` is the scene the book is on; `leaving` is the
  // scene a running turn takes away (a scene of the book, or the ghost a
  // re-layout keeps of the old one), else null; `turn` is that turn. Only
  // `show`, `finish` and `relayout` write them, each in one synchronous step
  // that ends with `sweep`, which marks every scene: one is on, at most one is
  // leaving, all others are hidden and inert.
  let cur = -1;
  /** @type {any} */
  let leaving = null;
  /** @type {any} */
  let turn = null;
  // The book is shown once its fonts and first picture are there (or after a
  // short wait): nothing moves before that.
  let shown = false;
  let size = 1;
  // The one text scale of the book's story scenes.
  let scale = 1;
  let screen = 'paper';
  let picked = false;
  let W = 0;
  let H = 0;
  let spread = true;
  let isRtl = false;
  /** @type {HTMLElement | null} */
  let sheetOpener = null;
  /** @type {{node: Element, parent: Node, next: Node | null} | null} */
  let moved = null; // the interactions section and where it came from
  /** @type {Record<string, number>} */
  const ratios = {};
  const watched = new WeakSet();
  const calm = window.matchMedia
    ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
    : false;
  // Motion needs animation frames; without them every change is at once.
  const moves = !calm && typeof window.requestAnimationFrame === 'function';

  const LAST = () => scenes.length - 1;
  const STORY = () => scenes.length - 2;

  // ---- pictures ------------------------------------------------------------

  function lazyImg(/** @type {any} */ root) {
    return root.tagName === 'IMG' ? root : root.querySelector('img');
  }
  function srcOf(/** @type {any} */ node) {
    const img = lazyImg(node);
    return img ? img.currentSrc || img.getAttribute('src') || '' : '';
  }
  function ratioOf(/** @type {any} */ node) {
    if (!node) return 0;
    const img = lazyImg(node);
    if (!img) return 0;
    const src = srcOf(node);
    if (img.naturalWidth > 0) {
      ratios[src] = img.naturalWidth / img.naturalHeight;
    } else if (!ratios[src]) {
      const w = Number(img.getAttribute('width'));
      const h = Number(img.getAttribute('height'));
      if (w > 0 && h > 0) ratios[src] = w / h;
    }
    return ratios[src] || 0;
  }
  function watch(/** @type {any} */ node) {
    const img = lazyImg(node);
    if (!img || watched.has(img)) return;
    watched.add(img);
    img.setAttribute('loading', 'eager');
    if (!img.complete) {
      // Only a picture whose shape was not known changes the layout; a copy
      // that loads again after a re-layout must not start another one.
      img.addEventListener('load', () => {
        const known = ratios[srcOf(img)];
        const now = ratioOf(img);
        if (!known || Math.abs(known - now) > 0.001) soon(true);
      });
    }
  }
  // A fresh copy of a picture for one scene.
  function copyOf(/** @type {any} */ node) {
    const c = node.cloneNode(true);
    for (const e of [c, ...c.querySelectorAll('[id]')]) {
      if (e.id) {
        e.setAttribute('data-gala-id', e.id);
        e.removeAttribute('id');
      }
    }
    watch(c);
    return c;
  }
  // A fresh copy of a block of the post (ids kept as data).
  function blockCopy(/** @type {any} */ block) {
    const c = block.cloneNode(true);
    const own = [c, ...c.querySelectorAll('[id]')];
    for (const e of own) {
      if (e.getAttribute && e.id) {
        e.setAttribute('data-gala-id', e.id);
        e.removeAttribute('id');
      }
    }
    return c;
  }

  // ---- geometry shared by the splitter and the fit -------------------------

  function metrics() {
    W = window.innerWidth;
    H = window.innerHeight;
    // A phone on its side is too short for a picture above its words.
    spread = (W >= 860 && W / H > 1.1) || (W >= 560 && H <= 480 && W / H > 1.5);
    isRtl = rtl();
  }
  const gutter = () => (W < 600 ? 18 : Math.min(48, W * 0.034));
  // The text scales a book may take so that an authored page stays on one
  // scene. None is as small as one text-size step (the sizes are at least
  // 1.155 apart, and 0.88 * 1.155 is more than 1): a larger text size never
  // gives smaller words.
  const SCALES_WIDE = [1, 0.95, 0.9];
  const SCALES_NARROW = [1, 0.94, 0.88];

  /**
   * @param {number} a the picture's width over height (0 when there is none)
   * @returns {{cl: number, cw: number, fs: number, cap: number, most: number, steps: number[], pw: number, w: number}}
   *   the words column of a story scene, the room its words must fit (`cap`
   *   beside the picture as it is drawn first, `most` beside the picture at
   *   its smallest) and the text scales an authored page may take to stay whole
   */
  function pageGeometry(a) {
    const gx = gutter();
    const has = a > 0;
    if (spread) {
      const w = has ? Math.min(W * 0.61, H * 0.88 * a) : 0;
      const pw = has ? clamp(w, W * 0.4, W * 0.61) : 0;
      const cl = has ? pw + W * 0.075 : Math.max(gx, (W - 760) / 2);
      const cw = has ? Math.min(W - cl - gx, 640) : Math.min(760, W - 2 * gx);
      return {
        cl,
        cw,
        pw,
        w,
        fs: clamp(cw * (has ? 0.061 : 0.038), 20, 36),
        cap: H - 92 - DOCK,
        most: H - 92 - DOCK,
        steps: SCALES_WIDE,
      };
    }
    const cw = Math.min(680, W - 2 * gx - 4);
    const picture = has ? Math.min(W / a, H * 0.34) : 0;
    // The room beside the picture as it is drawn first; when that is small, the
    // room the fit can still make by drawing the picture at its smallest.
    const roomNow = H - 78 - 34 - DOCK - picture;
    const roomMin = H - 78 - 34 - DOCK - (has ? Math.min(H * 0.26, W / a) : 0);
    return {
      cl: (W - cw) / 2,
      cw,
      pw: 0,
      w: 0,
      fs: W < 600 ? 19 : 24,
      cap: roomNow >= 120 ? roomNow : roomMin,
      most: roomMin,
      steps: SCALES_NARROW,
    };
  }

  // ---- splitting words over scenes (rule 3) --------------------------------

  const SENTENCE = /[^.!?]+[.!?]*[”"’')]*\s*/g;

  // Keep only the first `n` characters under a node; returns what is left of n.
  function keepFirst(/** @type {any} */ node, /** @type {any} */ n) {
    for (const child of Array.from(node.childNodes)) {
      if (n <= 0) {
        node.removeChild(child);
      } else if (child.nodeType === 3) {
        if (child.data.length > n) {
          child.data = child.data.slice(0, n);
          n = 0;
        } else {
          n -= child.data.length;
        }
      } else if (child.nodeType === 1) {
        n = keepFirst(child, n);
      } else {
        node.removeChild(child);
      }
    }
    return n;
  }
  function pointAt(/** @type {any} */ node, /** @type {any} */ offset) {
    const walker = document.createTreeWalker(node, 4);
    let at = 0;
    /** @type {any} */
    let last = null;
    while (walker.nextNode()) {
      const t = /** @type {any} */ (walker.currentNode);
      last = t;
      if (offset <= at + t.data.length) return { node: t, offset: offset - at };
      at += t.data.length;
    }
    return last ? { node: last, offset: last.data.length } : null;
  }

  const TEXTY = /^(P|H[1-6]|LI|BLOCKQUOTE|DD|DT)$/;
  const BLOCKY = /^(P|UL|OL|BLOCKQUOTE|LI|DIV|PRE|TABLE|FIGURE|H[1-6]|DL)$/;
  const holdsBlocks = (/** @type {any} */ node) =>
    Array.from(node.children).some((/** @type {any} */ c) =>
      BLOCKY.test(c.tagName),
    );

  // A copy of a block with only its first `n` characters.
  function trialAt(/** @type {any} */ block, /** @type {any} */ n) {
    const trial = block.cloneNode(true);
    keepFirst(trial, n);
    return trial;
  }

  /**
   * @param {any} block a block of running words
   * @param {number} n where the head ends (a character offset)
   * @returns {{head: any, rest: any} | null} the two halves
   */
  function cutAt(block, n) {
    const stop = pointAt(block, n);
    if (!stop) return null;
    const range = document.createRange();
    range.setStart(block, 0);
    range.setEnd(stop.node, stop.offset);
    const head = block.cloneNode(false);
    head.appendChild(range.extractContents());
    if (head.hasAttribute('data-gala-id')) head.removeAttribute('data-gala-id');
    return { head, rest: block };
  }

  /**
   * Divide running words: after the last sentence that fits and, when that
   * leaves nothing and `byWords` is set, after the last word that fits. Inline
   * markup is cut with the range, so bold, italic and links survive.
   *
   * @param {any} block the block
   * @param {(node: any) => boolean} fits whether the node fits alone
   * @param {boolean} byWords whether a word boundary may be used
   * @returns {{head: any, rest: any} | null} the two halves
   */
  function splitText(block, fits, byWords) {
    const text = block.textContent || '';
    const cuts = [];
    let end = 0;
    for (const m of text.match(SENTENCE) || []) {
      end += m.length;
      cuts.push(end);
    }
    cuts.pop(); // the whole paragraph is not a cut
    for (let k = cuts.length - 1; k >= 0; k -= 1) {
      if (fits(trialAt(block, cuts[k]))) return cutAt(block, cuts[k]);
    }
    if (!byWords) return null;
    const stops = [];
    const gap = /\s+/g;
    let m;
    while ((m = gap.exec(text)) !== null) {
      const at = m.index + m[0].length;
      if (m.index > 0 && at < text.length) stops.push(at);
    }
    let lo = 0;
    let hi = stops.length - 1;
    let best = -1;
    while (lo <= hi) {
      const mid = (lo + hi) >> 1;
      if (fits(trialAt(block, stops[mid]))) {
        best = mid;
        lo = mid + 1;
      } else {
        hi = mid - 1;
      }
    }
    return best >= 0 ? cutAt(block, stops[best]) : null;
  }

  /**
   * Split one block that does not fit on its own into a part that fits and
   * the rest, or `null` when it cannot be split (code, table, embed,
   * diagram, one word). A list or a quote divides between its items, then
   * inside its first item the way running words do.
   *
   * @param {any} block the block (inside the gauge)
   * @param {(node: any) => boolean} fits whether the node fits alone
   * @param {boolean} [byWords] whether a word boundary may be used
   * @returns {{head: any, rest: any} | null} the two halves
   */
  function splitBlock(block, fits, byWords = false) {
    const tag = block.tagName;
    const list = tag === 'UL' || tag === 'OL';
    if (list || tag === 'BLOCKQUOTE' || (tag === 'LI' && holdsBlocks(block))) {
      const items = Array.from(block.children);
      for (let k = items.length - 1; k >= 1; k -= 1) {
        const trial = block.cloneNode(false);
        items
          .slice(0, k)
          .forEach((li) => trial.appendChild(li.cloneNode(true)));
        if (fits(trial)) {
          const head = block.cloneNode(false);
          items.slice(0, k).forEach((li) => head.appendChild(li));
          if (tag === 'OL') {
            const start = Number(block.getAttribute('start')) || 1;
            block.setAttribute('start', String(start + k));
          }
          return { head, rest: block };
        }
      }
      if (items.length === 0) return null;
      const first = items[0];
      const inner = splitBlock(
        first,
        (node) => {
          const wrap = block.cloneNode(false);
          wrap.appendChild(node);
          return fits(wrap);
        },
        byWords,
      );
      if (!inner) return null;
      // The rest of the item goes on without a number or bullet of its own.
      if (first.tagName === 'LI') first.style.listStyleType = 'none';
      const head = block.cloneNode(false);
      head.appendChild(inner.head);
      return { head, rest: block };
    }
    if (TEXTY.test(tag) && !holdsBlocks(block)) {
      return splitText(block, fits, byWords);
    }
    return null;
  }

  /**
   * Set the gauge to measure a story scene's words at a text scale.
   *
   * @param {ReturnType<typeof pageGeometry>} g the scene's geometry
   * @param {number} f the text scale
   * @returns {any} the gauge's words element
   */
  function gaugeAt(g, f) {
    gauge.style.setProperty('--cw', g.cw + 'px');
    gauge.style.setProperty('--fs', g.fs + 'px');
    gauge.style.setProperty('--f', String(f));
    gauge.style.setProperty('--z', String(SIZES[size]));
    return gauge.querySelector('.g-reader-txt');
  }

  /**
   * The largest text scale at which an authored page's words stay on one
   * scene (beside its picture at its smallest), or 0 when no allowed scale
   * holds them.
   *
   * @param {any[]} blocks the authored page's words (fresh copies)
   * @param {number} a the picture's ratio, 0 for none
   * @param {number} [trim] pixels taken off the room (a proof found the real scene smaller)
   * @returns {number} the scale, or 0
   */
  function wholeAt(blocks, a, trim = 0) {
    const g = pageGeometry(a);
    const txt = gaugeAt(g, 1);
    txt.textContent = '';
    for (const block of blocks) txt.appendChild(block);
    let found = 0;
    for (const f of g.steps) {
      gauge.style.setProperty('--f', String(f));
      if (txt.offsetHeight <= g.most - trim) {
        found = f;
        break;
      }
    }
    txt.textContent = '';
    return found;
  }

  /**
   * @param {any[]} blocks an authored scene's words (fresh copies)
   * @param {number} a the picture's ratio, 0 for none
   * @param {number} [trim] pixels taken off the room (a proof found the real scene smaller)
   * @param {number} [f] the book's text scale
   * @returns {any[][]} the words of each scene it takes
   */
  function pack(blocks, a, trim = 0, f = 1) {
    const g = pageGeometry(a);
    const txt = gaugeAt(g, f);
    // Never less than one line: a scene cannot hold less.
    const line = g.fs * SIZES[size] * f * 1.52 + 2;
    const cap = Math.max(line, g.cap - trim);
    const fitsNow = () => txt.offsetHeight <= cap;
    const out = [];
    /** @type {any[]} */
    let now = [];
    const flush = () => {
      if (now.length > 0) out.push(now);
      now = [];
      txt.textContent = '';
    };
    const queue = blocks.slice();
    while (queue.length > 0) {
      const block = queue.shift();
      txt.appendChild(block);
      if (fitsNow()) {
        now.push(block);
        continue;
      }
      txt.removeChild(block);
      // Words are cut only on a page of their own: beside other blocks the
      // block moves to the next page whole first.
      const parts = splitBlock(
        block,
        (trial) => {
          txt.appendChild(trial);
          const ok = fitsNow();
          txt.removeChild(trial);
          return ok;
        },
        now.length === 0,
      );
      if (parts) {
        parts.rest.classList.remove('g-reader-drop');
        txt.appendChild(parts.head);
        now.push(parts.head);
        flush();
        queue.unshift(parts.rest);
        continue;
      }
      if (now.length > 0) {
        flush();
        queue.unshift(block);
        continue;
      }
      // Alone and indivisible (a table, code, an embed, one word): it scrolls.
      out.push([block]);
      txt.textContent = '';
    }
    flush();
    return out.length > 0 ? out : [[]];
  }

  // ---- building the scenes -------------------------------------------------

  function words_(/** @type {any} */ inner) {
    const box = el('div', 'g-reader-words');
    box.appendChild(inner);
    return box;
  }

  function sceneShell(/** @type {any} */ kind, /** @type {any} */ label) {
    const s = el(
      'section',
      'g-reader-scene' +
        (kind === 'page' ? ' g-reader-page' : ' g-reader-dark'),
    );
    s.setAttribute('aria-label', label);
    s.inert = true;
    return s;
  }

  /**
   * @param {string} label its text
   * @param {string} [href] set for a link (opens in a new tab)
   * @param {boolean} [line] the outlined look
   * @returns {any} the button or link
   */
  function cta(label, href, line) {
    const a = el(href ? 'a' : 'button', 'g-reader-cta' + (line ? ' line' : ''));
    if (href) {
      a.setAttribute('href', href);
      a.setAttribute('target', '_blank');
      a.setAttribute('rel', 'noopener noreferrer');
    } else {
      a.type = 'button';
    }
    a.textContent = label;
    return a;
  }

  // A picture shows once it is there, so it comes in softly and does not pop.
  function arrived(/** @type {any} */ pic) {
    const img = lazyImg(pic);
    if (!img) return;
    const got = () => pic.classList.add('g-reader-got');
    if (img.complete) got();
    else {
      img.addEventListener('load', got);
      img.addEventListener('error', got);
    }
  }

  function picWrap(/** @type {any} */ node) {
    const w = el('div', 'g-reader-pic');
    if (node) w.appendChild(node);
    arrived(w);
    return w;
  }

  function buildCover() {
    const s = sceneShell('cover', T.cover);
    const lead = model.lead ? copyOf(model.lead) : null;
    const pic = lead ? picWrap(lead) : null;
    if (pic) s.appendChild(pic);
    const inner = el('div');
    inner.appendChild(el('h1', '', model.title));
    if (model.subtitle)
      inner.appendChild(el('p', 'g-reader-sub', model.subtitle));
    if (model.by) {
      inner.appendChild(
        el('p', 'g-reader-by', fill(T.by, { authors: model.by })),
      );
    }
    const acts = el('div', 'g-reader-acts');
    const open = cta(T.open);
    open.addEventListener('click', () => goTo(1));
    acts.appendChild(open);
    inner.appendChild(acts);
    const box = words_(inner);
    s.appendChild(box);
    return {
      kind: 'cover',
      el: s,
      pic,
      box,
      src: lead ? srcOf(lead) : '',
      node: lead,
      cap: model.title,
      nWords: 0,
    };
  }

  function buildEnd() {
    const e = model.end;
    const s = sceneShell('end', T.theEnd);
    let pic = null;
    let node = null;
    let src = '';
    let poster = false;
    let watchHref = '';
    let watchLabel = '';
    let sub = '';
    if (e && e.video) {
      const card = blockCopy(e.video);
      const posterImg = card.querySelector('img');
      const media = card.querySelector('.g-block__media');
      if (!posterImg && model.lead && media) {
        media.insertBefore(copyOf(lazyImg(model.lead)), media.firstChild);
      }
      poster = Boolean(posterImg);
      const link = card.querySelector('a');
      watchHref = link ? link.getAttribute('href') || '' : '';
      const meta = card.querySelector('.g-block__meta');
      watchLabel = meta ? textOf(meta) : '';
      const title = card.querySelector('.g-block__title');
      if (title) {
        const clone = title.cloneNode(true);
        for (const sr of Array.from(clone.querySelectorAll('.g-sr')))
          sr.remove();
        sub = textOf(clone);
      }
      card.classList.add('g-reader-pic');
      pic = card;
      node = lazyImg(card);
      watch(card);
      arrived(card);
      src = node ? srcOf(node) : '';
      s.appendChild(card);
    } else if (model.lead) {
      node = copyOf(model.lead);
      pic = picWrap(node);
      src = srcOf(node);
      s.appendChild(pic);
    }
    const inner = el('div');
    inner.appendChild(el('h1', '', (e && e.lines[0]) || T.theEnd));
    const more = e ? e.lines.slice(1).join(' ') : '';
    if (more || sub) {
      const p = el('p', 'g-reader-sub');
      if (more) p.appendChild(document.createTextNode(more + (sub ? ' ' : '')));
      if (sub) p.appendChild(el('b', '', sub));
      inner.appendChild(p);
    }
    const acts = el('div', 'g-reader-acts');
    if (watchHref) acts.appendChild(cta(watchLabel || watchHref, watchHref));
    const again = cta(T.again, '', true);
    again.addEventListener('click', () => goTo(1));
    acts.appendChild(again);
    inner.appendChild(acts);
    const links = el('div', 'g-reader-links');
    const home = homeLink();
    const plain = (/** @type {any} */ label, /** @type {any} */ href) => {
      const a = el('a', '', label);
      a.setAttribute('href', href);
      links.appendChild(a);
      return a;
    };
    if (home) plain(fill(T.backTo, { site: home.name }), home.href);
    const older = document.querySelector('nav.g-pager a[rel="next"]');
    if (older) {
      const spans = older.querySelectorAll('span');
      const title = textOf(spans.length ? spans[spans.length - 1] : older);
      plain(fill(T.nextStory, { title }), older.getAttribute('href') || '');
    }
    const comments = document.querySelector('section.g-interactions');
    if (comments && comments.getAttribute('data-comments-enabled') === 'true') {
      const b = el('button', 'g-reader-linkbutton', T.comments);
      b.type = 'button';
      b.addEventListener('click', () => openSheet(b));
      links.appendChild(b);
    }
    for (const l of legalLinks()) plain(l.label, l.href);
    inner.appendChild(links);
    const box = words_(inner);
    s.appendChild(box);
    return {
      kind: 'end',
      el: s,
      pic,
      box,
      src,
      node,
      colour: poster,
      cap: (e && e.lines[0]) || T.theEnd,
      nWords: 0,
    };
  }

  const snip = (/** @type {any} */ t) => {
    const parts = t.split(/\s+/);
    let s = '';
    for (const x of parts) {
      if ((s + x).length > 30) break;
      s += x + ' ';
    }
    s = s.trim();
    return s.length < t.length ? s.replace(/[,.;:]$/, '') + '…' : s;
  };

  function buildStory(
    /** @type {any} */ unit,
    /** @type {any} */ blocks,
    /** @type {any} */ part,
    /** @type {any} */ parts,
    /** @type {any} */ ui,
    /** @type {any} */ uiParts,
  ) {
    const s = sceneShell('page', '');
    const node = unit.pic ? copyOf(unit.pic) : null;
    const pic = node ? picWrap(node) : null;
    if (pic) s.appendChild(pic);
    const txt = el('div', 'g-reader-txt g-prose');
    for (const b of blocks) txt.appendChild(b);
    const box = words_(txt);
    s.appendChild(box);
    const text = textOf(txt);
    return {
      kind: 'page',
      el: s,
      pic,
      box,
      node,
      src: node ? srcOf(node) : '',
      txt,
      cap: snip(text),
      nWords: words(text),
      unit: ui,
      part,
      parts: uiParts,
    };
  }

  /** @type {Record<number, number>} */
  let trim = {}; // unit index -> pixels the proof took off its pages' room
  // Whether the book's first letter is drawn large: not when the first scene
  // is too low for it (the proof finds that).
  let drop = true;

  function renderBook() {
    metrics();
    main.textContent = '';
    gauge.querySelector('.g-reader-txt').textContent = '';
    for (const u of model.units) if (u.pic) watch(u.pic);
    /** @type {any[]} */
    const list = [buildCover()];
    // One text scale for the whole book: the largest at which every authored
    // page that can stay whole does. A page too long for any scale divides at
    // that same scale, so no two scenes differ in their type size.
    const plans = model.units.map(
      (/** @type {any} */ unit, /** @type {any} */ ui) => {
        const copies = unit.blocks.map(blockCopy);
        // The first letter of the book is drawn large: measure with it.
        const lead = copies[0];
        if (
          drop &&
          ui === 0 &&
          lead &&
          lead.tagName === 'P' &&
          /^\p{L}/u.test(textOf(lead))
        )
          lead.classList.add('g-reader-drop');
        const a = ratioOf(unit.pic);
        return {
          unit,
          ui,
          copies,
          a,
          whole: wholeAt(copies, a, trim[ui] || 0),
        };
      },
    );
    const kept = plans
      .filter((/** @type {any} */ p) => p.whole > 0)
      .map((/** @type {any} */ p) => p.whole);
    scale = kept.length > 0 ? Math.min(...kept) : 1;
    for (const p of plans) {
      const groups =
        p.whole > 0 ? [p.copies] : pack(p.copies, p.a, trim[p.ui] || 0, scale);
      groups.forEach((/** @type {any} */ blocks, /** @type {any} */ part) => {
        list.push(
          buildStory(p.unit, blocks, part, groups.length, p.ui, groups.length),
        );
      });
    }
    if (model.notes && list.length > 1) {
      // The footnotes close the last story scene.
      const last = list[list.length - 1];
      if (last.kind === 'page') last.txt.appendChild(blockCopy(model.notes));
    } else if (model.notes) {
      const only = buildStory(
        { pic: null, blocks: [] },
        [blockCopy(model.notes)],
        0,
        1,
        0,
        1,
      );
      list.push(only);
    }
    list.push(buildEnd());
    scenes = list;
    scenes.forEach((s, n) => {
      main.appendChild(s.el);
      if (s.kind === 'page') {
        s.el.setAttribute(
          'aria-label',
          fill(T.status, { current: n, total: STORY() }),
        );
      }
    });
    const first = scenes.find((s) => s.kind === 'page' && s.txt);
    if (first && drop) {
      const p = first.txt.firstElementChild;
      if (p && p.tagName === 'P' && /^\p{L}/u.test(textOf(p)))
        p.classList.add('g-reader-drop');
    }
    fillFilm();
    fillCards();
  }

  // ---- layout (the preview's `fit`) ----------------------------------------

  function grow(
    /** @type {any} */ h1,
    /** @type {any} */ box,
    /** @type {any} */ max,
    /** @type {any} */ over,
  ) {
    let s = max;
    for (; s > 28; s -= 2) {
      box.style.setProperty('--t', s + 'px');
      if (
        h1.scrollWidth <= h1.clientWidth &&
        over() <= 0 &&
        (s < 60 || h1.offsetHeight <= s * 0.93 * 4.2)
      )
        break;
    }
  }

  function fit() {
    metrics();
    const gx = gutter();
    ROOT.style.setProperty('--gala-reader-gx', gx + 'px');
    ROOT.style.setProperty('--gala-reader-z', String(SIZES[size]));
    book.classList.toggle('g-reader-wide', spread && W >= 1240);
    book.classList.toggle('g-reader-rtl', isRtl);
    scenes.forEach((p) => {
      const s = p.el;
      const a = p.node ? ratioOf(p.node) || 16 / 9 : 0;
      const box = s.querySelector('.g-reader-words');
      const in1 = box.firstElementChild;
      const dark = p.kind !== 'page';
      const put = (
        /** @type {any} */ x,
        /** @type {any} */ w,
        /** @type {any} */ y,
        /** @type {any} */ h,
      ) => {
        if (isRtl) x = W - x - w;
        box.style.setProperty('--cl', x + 'px');
        box.style.setProperty('--cw', w + 'px');
        box.style.setProperty('--ct', y + 'px');
        box.style.setProperty('--ch', h + 'px');
      };
      let r = [0, 0, 1, 1];
      let e = [0, 0, 1, 0];
      if (spread) {
        let w = 0;
        let h = 0;
        if (a) {
          w = Math.min(W * (dark ? 0.62 : 0.61), H * (dark ? 0.9 : 0.88) * a);
          h = w / a;
        }
        if (dark) {
          const x = W - w;
          const cw = a ? x - gx - W * 0.03 : Math.min(900, W - 2 * gx);
          put(gx, cw, 92, H - 92 - 24);
          r = a ? [x, (H - h) / 2, w, h] : r;
          e = a ? [3, 0, W * 0.42, 0] : [3, 0, 1, 0];
          grow(
            in1.querySelector('h1'),
            box,
            Math.min(W * 0.095, 150),
            () => in1.offsetHeight - (H - 116),
          );
        } else {
          const g = pageGeometry(a);
          put(g.cl, g.cw, 92, H - 92 - DOCK);
          box.style.setProperty('--fs', g.fs + 'px');
          box.style.setProperty('--f', String(scale));
          if (a) {
            r = [(g.pw - w) / 2, (H - h) / 2, w, h];
            e = [1, Math.max(g.pw - 1, r[0] + w), W * 0.07, 0];
          }
        }
      } else {
        const g = pageGeometry(a);
        const top = dark ? 92 : 78;
        const gap = dark ? 26 : 34;
        const foot = dark ? 20 : DOCK;
        put(g.cl, g.cw, 0, H);
        if (dark) {
          grow(
            in1.querySelector('h1'),
            box,
            Math.min(104, W * 0.17),
            () =>
              in1.offsetHeight -
              (H - foot - top - gap - Math.min(H * 0.3, W / (a || 1e9))),
          );
        } else {
          box.style.setProperty('--fs', g.fs + 'px');
          box.style.setProperty('--f', String(scale));
        }
        const need = in1.offsetHeight;
        let h = a
          ? clamp(H - foot - need - top - gap, Math.min(H * 0.26, W / a), W / a)
          : 0;
        const w = h * a;
        const slack = Math.max(0, H - foot - need - top - gap - h);
        const y = top + (dark ? slack * 0.45 : Math.min(slack * 0.3, 40));
        if (a) {
          r = [(W - w) / 2, y, w, h];
          e = dark ? [3, 0, H * 0.3, 0] : [2, y + h, gap + 14, 0];
        } else {
          e = [dark ? 3 : 0, 0, 1, 0];
        }
        const ct = a ? y + h + gap : top;
        put(g.cl, g.cw, ct, H - foot - ct);
      }
      box.classList.remove('more');
      const scrolls = box.scrollHeight > box.clientHeight + 1;
      box.classList.toggle('more', scrolls);
      if (scrolls) {
        box.tabIndex = 0;
        box.setAttribute('role', 'region');
        box.setAttribute('aria-label', s.getAttribute('aria-label') || '');
      } else {
        box.removeAttribute('tabindex');
        box.removeAttribute('role');
        box.removeAttribute('aria-label');
      }
      if (isRtl) {
        r = [W - r[0] - r[2], r[1], r[2], r[3]];
        if (e[0] === 1) e[1] = W - e[1];
      }
      e[3] = isRtl ? -1 : 1;
      p.rect = r;
      p.edge = e;
      p.z = SIZES[size];
      p.laid = [W, H, p.z, scale].join();
      if (p.pic) {
        Object.assign(p.pic.style, {
          left: r[0] + 'px',
          top: r[1] + 'px',
          width: r[2] + 'px',
          height: r[3] + 'px',
        });
      }
    });
    const dw = spread ? Math.min(W * 0.355, 560) : Math.min(640, W - 20);
    const dl = spread ? W - dw - gx * 0.5 : (W - dw) / 2;
    ROOT.style.setProperty('--gala-reader-dw', dw + 'px');
    ROOT.style.setProperty(
      '--gala-reader-dl',
      (isRtl ? W - dl - dw : dl) + 'px',
    );
    const d = Math.min(
      window.devicePixelRatio || 1,
      W * H > 1.6e6 ? 1.25 : 1.75,
    );
    const cw = Math.round(W * d);
    const ch = Math.round(H * d);
    if (canvas.width !== cw || canvas.height !== ch) {
      canvas.width = cw;
      canvas.height = ch;
    }
    ask();
  }

  /**
   * Whether a scene's words could still be divided over more scenes.
   *
   * @param {any} s a story scene
   * @returns {boolean} true when it is more than one block, or one that divides
   */
  function divisible(s) {
    const box = s.el.querySelector('.g-reader-words');
    const kids = Array.from(s.txt.children);
    const line = parseFloat(getComputedStyle(s.txt).lineHeight) || 20;
    if (s.txt.offsetHeight < line * 1.6) return false;
    const lone = kids.filter(
      (/** @type {any} */ b) =>
        !(
          b.tagName === 'UL' ||
          b.tagName === 'OL' ||
          (TEXTY.test(b.tagName) && !holdsBlocks(b))
        ),
    );
    // A table or a code block taller than the room scrolls however the rest is cut.
    return !lone.some(
      (/** @type {any} */ b) => b.offsetHeight > box.clientHeight,
    );
  }

  /**
   * The proof on the real scenes: any scene whose words box overflows although
   * its words could be divided is packed again with less room for its unit.
   * A bounded number of rounds; only an indivisible block is left to scroll.
   * The book's large first letter is three lines tall: a first scene whose
   * first paragraph has fewer lines gets a plain first letter (the large one
   * would hang below its words).
   */
  function prove() {
    const over = (/** @type {any} */ s) =>
      s.box.scrollHeight > s.box.clientHeight + 1;
    for (let round = 0; round < 8; round += 1) {
      const first = scenes.find((s) => s.kind === 'page' && s.txt);
      const letter = drop && first && first.txt.querySelector('.g-reader-drop');
      const line = letter
        ? parseFloat(getComputedStyle(first.txt).lineHeight) || 0
        : 0;
      if (letter && line > 0 && letter.offsetHeight < line * 2.5) {
        drop = false;
        renderBook();
        fit();
        continue;
      }
      const bad = scenes.filter(
        (s) => s.kind === 'page' && s.txt && over(s) && divisible(s),
      );
      if (bad.length === 0) return;
      for (const s of bad) {
        const more = s.box.scrollHeight - s.box.clientHeight + 2;
        trim[s.unit] = Math.min(
          (trim[s.unit] || 0) + more,
          s.box.clientHeight * 0.6,
        );
      }
      renderBook();
      fit();
    }
  }

  // How many font faces have loaded: a new one changes every line break.
  function facesNow() {
    let n = 0;
    if (document.fonts && document.fonts.forEach) {
      document.fonts.forEach((/** @type {any} */ face) => {
        if (face.status === 'loaded') n += 1;
      });
    }
    return n;
  }
  let faces = 0;

  /**
   * @param {any} s a scene
   * @returns {string} what its layout is: two equal ones look the same
   */
  const layoutOf = (s) =>
    [
      s.kind,
      s.src,
      s.laid,
      s.rect.map(Math.round).join(),
      s.box.getAttribute('style'),
      s.txt ? s.txt.textContent.length : 0,
    ].join('|');

  /**
   * Split again and lay out again, keeping the place.
   *
   * @param {boolean} [soft] the old scene gives way to the new one in one
   *   short move (a text-size step, a font that came late); without it (a
   *   resize) the change is at once
   */
  function relayout(soft) {
    if (failed || !model) return;
    try {
      finish();
      const was = scenes[cur];
      // The reader's place is the first word of the scene: how many
      // characters of its authored page come before it.
      const lengthOf = (/** @type {any} */ s) =>
        s.txt ? textOf(s.txt).length : 0;
      let chars = 0;
      if (was && was.kind === 'page') {
        for (const s of scenes) {
          if (s === was) break;
          if (s.kind === 'page' && s.unit === was.unit) chars += lengthOf(s);
        }
      }
      const place = was && was.kind === 'page' ? { u: was.unit, chars } : null;
      const kind = was ? was.kind : 'cover';
      const held = document.activeElement;
      const heldCard =
        held && held.closest ? held.closest('.g-reader-cards button') : null;
      const heldCardAt = heldCard
        ? Number(heldCard.getAttribute('data-n'))
        : -1;
      const heldLink =
        held &&
        held.classList &&
        held.classList.contains('g-reader-linkbutton');
      const before = was ? layoutOf(was) : '';
      trim = {};
      drop = true;
      renderBook();
      fit();
      prove();
      faces = facesNow();
      let n = 0;
      if (kind === 'end') n = LAST();
      else if (place) {
        // The scene of the same authored page that now holds that word (a
        // cut may move a space: two characters of slack).
        n = 1;
        let seen = 0;
        scenes.forEach((s, i) => {
          if (s.kind !== 'page' || s.unit !== place.u) return;
          if (seen <= place.chars + 2) n = i;
          seen += lengthOf(s);
        });
      }
      n = clamp(n, 0, LAST());
      // The scene as it was stays for the length of the move, as a ghost
      // that is no scene of the book.
      const ghost =
        soft && shown && moves && was && layoutOf(scenes[n]) !== before
          ? was
          : null;
      if (ghost) {
        ghost.ghost = true;
        // It keeps the text size it was laid out at.
        ghost.el.style.setProperty('--z', String(ghost.z));
        ghost.el.classList.remove('g-reader-scene', 'on');
        ghost.el.classList.add('g-reader-ghost');
        ghost.el.inert = true;
        ghost.el.setAttribute('aria-hidden', 'true');
        main.appendChild(ghost.el);
      }
      cur = -1;
      show(n, { silent: true, instant: !ghost, keepOverlays: true, ghost });
      // The end scene is built again: the Comments button that opened an open
      // sheet is a new one.
      if (sheet && !sheet.hidden) {
        sheetOpener = main.querySelector('.g-reader-linkbutton');
      }
      if (heldLink) refocus(main.querySelector('.g-reader-linkbutton'));
      // Contents lists the scenes: its cards are new, so focus goes to the
      // card for the same scene (or the last one).
      if (heldCard) {
        const cards = toc.querySelectorAll('.g-reader-cards button');
        refocus(cards[Math.min(heldCardAt, cards.length - 1)]);
      }
    } catch {
      fail();
    }
  }
  let soonTimer = 0;
  /** @type {{soft: boolean, fonts: boolean} | null} the re-layout that waits */
  let pending = null;
  /**
   * Lay out again shortly: several reasons close together make one re-layout,
   * and one that is not soft (a resize) makes the whole change at once. When
   * the only reason is that a font may have come, and the last layout already
   * had every loaded face, nothing is done.
   *
   * @param {boolean} [soft] as `relayout`
   * @param {number} [wait] how long to wait for more reasons, in ms
   * @param {boolean} [fonts] the reason is only that a font may have loaded
   */
  function soon(soft, wait = 120, fonts = false) {
    if (failed) return;
    window.clearTimeout(soonTimer);
    pending = {
      soft: (pending ? pending.soft : true) && soft === true,
      fonts: (pending ? pending.fonts : true) && fonts,
    };
    soonTimer = window.setTimeout(flush, wait);
  }
  /** Do the re-layout that waits, now. */
  function flush() {
    window.clearTimeout(soonTimer);
    const todo = pending;
    pending = null;
    if (!todo || failed) return;
    if (todo.fonts && facesNow() === faces) return;
    relayout(todo.soft);
  }

  // ---- the WebGL backdrop and the ink page turn ----------------------------

  const FRAGMENT = `
precision highp float;
uniform vec2 R;uniform float D,K,M,DIR,P,N,CA,CB;
uniform sampler2D gA,bA,gB,bB;
uniform vec4 rA,rB,eA,eB;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){return n(p)*.5+n(p*2.1+7.)*.27+n(p*4.3+3.)*.15+n(p*9.1)*.08;}
float l(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}
vec3 tint(sampler2D t,vec2 u,float C){vec3 c=texture2D(t,u).rgb;return C>.5?c:vec3(l(c));}
vec3 pic(sampler2D g,sampler2D b,vec4 r,vec4 e,vec2 x,float C){
  if(e.x<.5)return vec3(P);
  vec2 u=(x-r.xy)/r.zw,c=1.-abs(mod(u,2.)-1.);
  vec2 o=max(max(r.xy-x,x-r.xy-r.zw),0.);float d=length(o);
  vec3 v=tint(g,c,C);
  if(d>0.){vec2 j=(vec2(n(x/40.),n(x/40.+9.))-.5)*.014;vec3 s=tint(b,clamp(c+j,.02,.98),C);v=mix(v,s,smoothstep(0.,16.,d));}
  if(e.x>2.5)return d>0.?max(vec3(.04),v*.9*exp(-d/(e.z*.34))*(.86+.28*fbm(x/90.))):v;
  v*=N*mix(1.,.74,smoothstep(0.,R.y*.24,d));
  float z=(e.x>1.5?x.y-e.y:(x.x-e.y)*e.w),al=1.-smoothstep(.0,1.,z/e.z+(fbm(x/58.)-.5)*1.5*smoothstep(0.,e.z*.35,z));
  al=z<=0.?1.:clamp((al-(1.-al)*h(floor(x*D))*.6),0.,1.);
  return mix(vec3(P),v,al);
}
void main(){
  vec2 x=vec2(gl_FragCoord.x,R.y*D-gl_FragCoord.y)/D;vec3 c;
  if(K>=1.)c=pic(gB,bB,rB,eB,x,CB);
  else if(M>.5)c=mix(pic(gA,bA,rA,eA,x,CA),pic(gB,bB,rB,eB,x,CB),K);
  else{float w=DIR>0.?1.-x.x/R.x:x.x/R.x,f=fbm(x/110.)*.62+w*.62+n(x/9.)*.05,t=K*1.5-.18,z=smoothstep(t+.02,t-.04,f);
    c=mix(pic(gA,bA,rA,eA,x,CA),pic(gB,bB,rB,eB,x,CB),z);c*=1.-.8*smoothstep(.09,.0,abs(f-t))*(1.-K);}
  c+=(h(x*D)-.5)*.012;gl_FragColor=vec4(c,1.);
}`;

  /** @type {any} */
  let gl = null;
  /** @type {any} */
  let blank = null;
  /** @type {Record<string, any>} */
  const U = {};
  /** @type {Record<string, any>} */
  const tex = {};
  /** @type {Record<string, any>} */
  const decoded = {};
  let queued = false;
  // The paper's grey and the night's dimming as the canvas draws them now, and
  // the change of screen they are on the way through.
  const TONES = {
    paper: [0.912, 1],
    white: [0.984, 1],
    night: [0.063, 0.88],
  };
  let tone = TONES.paper.slice();
  /** @type {{from: number[], to: number[], t0: number} | null} */
  let toning = null;
  /** @type {{t0: number, k: number} | null} a picture that came late fades into the canvas */
  let mend = null;

  function startGl() {
    gl = canvas.getContext('webgl', { antialias: false, alpha: false });
    if (!gl) throw new Error('no webgl');
    const sh = (/** @type {any} */ t, /** @type {any} */ s) => {
      const o = gl.createShader(t);
      gl.shaderSource(o, s);
      gl.compileShader(o);
      if (!gl.getShaderParameter(o, gl.COMPILE_STATUS))
        throw new Error(gl.getShaderInfoLog(o));
      return o;
    };
    const pr = gl.createProgram();
    gl.attachShader(
      pr,
      sh(
        gl.VERTEX_SHADER,
        'attribute vec2 a;void main(){gl_Position=vec4(a,0,1);}',
      ),
    );
    gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FRAGMENT.trim()));
    gl.bindAttribLocation(pr, 0, 'a');
    gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS))
      throw new Error(gl.getProgramInfoLog(pr));
    gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 3, -1, -1, 3]),
      gl.STATIC_DRAW,
    );
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    for (const k of [
      'R',
      'D',
      'K',
      'M',
      'DIR',
      'P',
      'N',
      'CA',
      'CB',
      'gA',
      'bA',
      'gB',
      'bB',
      'rA',
      'rB',
      'eA',
      'eB',
    ])
      U[k] = gl.getUniformLocation(pr, k);
    ['gA', 'bA', 'gB', 'bB'].forEach((k, i) => gl.uniform1i(U[k], i));
    const c = document.createElement('canvas');
    c.width = c.height = 1;
    blank = upload(c);
  }
  function upload(/** @type {any} */ image) {
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, image);
    for (const [k, v] of [
      [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
      [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
      [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
      [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
    ])
      gl.texParameteri(gl.TEXTURE_2D, k, v);
    return t;
  }
  function decode(/** @type {any} */ src) {
    if (!decoded[src]) {
      decoded[src] = (async () => {
        const i = new Image();
        i.src = src;
        await i.decode();
        return i;
      })().catch((error) => {
        // A failure is not kept: the scene's next visit tries again.
        delete decoded[src];
        throw error;
      });
    }
    return decoded[src];
  }
  const small = (
    /** @type {any} */ i,
    /** @type {any} */ w,
    /** @type {any} */ h,
  ) => {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const g = /** @type {CanvasRenderingContext2D} */ (c.getContext('2d'));
    g.imageSmoothingQuality = 'high';
    g.drawImage(i, 0, 0, w, h);
    return c;
  };
  async function load(/** @type {any} */ n) {
    const p = scenes[n];
    if (!p || !p.src) return;
    const src = p.src;
    const i = await decode(src);
    if (!gl || tex[src]) return;
    const s = Math.min(1, 2048 / Math.max(i.naturalWidth, i.naturalHeight));
    // Always through a 2D canvas: a browser may have let a decoded picture
    // go again, and WebGL then refuses the image itself (a 2D canvas draws
    // it whatever its state).
    const g = small(
      i,
      Math.round(i.naturalWidth * s),
      Math.round(i.naturalHeight * s),
    );
    gl.getError();
    const pair = [
      upload(g),
      upload(small(small(small(small(i, 512, 512), 128, 128), 32, 32), 96, 96)),
    ];
    if (gl.getError() !== gl.NO_ERROR) {
      // A texture that was not taken is not kept: the next visit tries again.
      for (const t of pair) gl.deleteTexture(t);
      return;
    }
    tex[src] = pair;
    // A texture only changes what the canvas draws, never which scene shows.
    // One that comes while its scene is at rest fades in.
    const here = scenes[cur];
    if (here && here.src === src && !turn && shown && moves)
      mend = { t0: 0, k: 0 };
    ask();
  }
  function keepsColour(/** @type {any} */ p) {
    let filter = '';
    try {
      filter = getComputedStyle(ROOT)
        .getPropertyValue('--gala-media-filter')
        .trim();
    } catch {
      // Colours stay as the page has them.
    }
    return filter === 'none' || filter === '' || Boolean(p.colour);
  }
  /**
   * What the canvas draws for a scene: its picture's two textures, where the
   * picture is, how it meets the page, and whether it keeps its colours.
   *
   * @param {any} s the scene
   * @param {any} [pair] the textures to draw (a turn draws those it began with)
   * @param {number[] | null} [at] the picture's rectangle while it is on its way
   * @returns {{pair: any[], rect: number[], edge: number[], colour: boolean}} the look
   */
  function look(s, pair = s.src ? tex[s.src] : null, at = null) {
    let rect = at || s.rect;
    let edge = s.edge;
    if (at) {
      // The edge keeps its distance from the picture as the picture moves.
      const r = s.rect;
      edge = edge.slice();
      if (edge[0] === 2) edge[1] += at[1] + at[3] - r[1] - r[3];
      else if (edge[0] === 1)
        edge[1] += edge[3] > 0 ? at[0] + at[2] - r[0] - r[2] : at[0] - r[0];
    }
    if (!pair) {
      // A picture that is not there yet: a page is the paper alone, a dark
      // scene its own dark.
      if (s.kind === 'page') edge = [0, 0, 1, edge[3]];
      else rect = [-9999, -9999, 1, 1];
    }
    return {
      pair: pair || [blank, blank],
      rect,
      edge,
      colour: keepsColour(s),
    };
  }
  function side(
    /** @type {string} */ name,
    /** @type {number} */ unit,
    /** @type {ReturnType<typeof look>} */ l,
  ) {
    l.pair.forEach((/** @type {any} */ t, /** @type {any} */ i) => {
      gl.activeTexture(gl.TEXTURE0 + unit + i);
      gl.bindTexture(gl.TEXTURE_2D, t);
    });
    gl.uniform4f(U['r' + name], ...l.rect);
    gl.uniform4f(U['e' + name], ...l.edge);
    gl.uniform1f(U['C' + name], l.colour ? 1 : 0);
  }

  // ---- which scene shows: the turn -----------------------------------------

  // The ink turn. `INK_FROM` is the shader's K when the turn begins (the first
  // drops fall at once); `frontAt` is where the ink's front stands for a K (0
  // at the edge it starts from, 1 at the far edge). The two scenes are wiped
  // along that front: the leaving one is gone `INK_GAP` before it, the
  // arriving one comes `INK_GAP` after it, each over `INK_SOFT` (shares of the
  // width), so the two pages' words never lie on each other.
  const INK_FROM = 0.24;
  const INK_GAP = 0.08;
  const INK_SOFT = 0.2;
  const frontAt = (/** @type {number} */ k) => (1.5 * k - 0.515) / 0.62;

  /**
   * Mask a scene with a soft edge between two x positions.
   *
   * @param {HTMLElement} node the scene
   * @param {number} x0 where the edge begins
   * @param {number} x1 where it ends
   * @param {boolean} first whether the scene shows before the edge (else after it)
   */
  function wipe(node, x0, x1, first) {
    const v =
      'linear-gradient(to right, ' +
      (first ? '#000 ' : 'transparent ') +
      x0.toFixed(1) +
      'px, ' +
      (first ? 'transparent ' : '#000 ') +
      x1.toFixed(1) +
      'px)';
    node.style.setProperty('-webkit-mask-image', v);
    node.style.setProperty('mask-image', v);
  }

  // Take every mark a turn left off a scene.
  function still(/** @type {any} */ s) {
    const st = s.el.style;
    st.removeProperty('-webkit-mask-image');
    st.removeProperty('mask-image');
    st.removeProperty('--gala-reader-bg');
    s.el.classList.remove('g-reader-inked', 'g-reader-moved');
    s.box.style.removeProperty('opacity');
    s.box.style.removeProperty('transform');
    if (s.pic) {
      s.pic.style.removeProperty('transform');
      s.pic.style.removeProperty('filter');
    }
  }

  /**
   * Mark every scene of the book: the current one is on, the one a turn takes
   * away is leaving, every other is neither, and all but the current are
   * inert. Every scene is written each time, so none keeps an old mark.
   */
  function sweep() {
    const on = scenes[cur] || null;
    for (const s of scenes) {
      s.el.classList.toggle('on', s === on);
      s.el.classList.toggle('g-reader-leaving', s === leaving);
      s.el.inert = s !== on;
    }
    if (leaving && leaving.ghost) leaving.el.classList.add('g-reader-leaving');
  }

  /**
   * End the running turn at once: the arriving scene is whole, the leaving
   * one is gone. Does nothing when no turn runs.
   */
  function finish() {
    if (!turn && !leaving) return;
    const gone = leaving;
    const here = scenes[cur];
    // A picture that came during the turn fades into the canvas after it.
    const late =
      turn && !turn.pairB && here && here.src && Boolean(tex[here.src]);
    turn = null;
    leaving = null;
    if (gone && gone.ghost && gone.el.parentNode)
      gone.el.parentNode.removeChild(gone.el);
    sweep();
    for (const s of scenes) still(s);
    book.classList.remove('g-reader-turning');
    if (late && moves) mend = { t0: 0, k: 0 };
    ask();
  }

  const dimOf = (/** @type {any} */ s) =>
    screen === 'night' && s.kind === 'page' ? 0.88 : 1;

  /**
   * Start the turn from one scene to another (both already marked).
   *
   * @param {any} was the leaving scene
   * @param {any} into the arriving scene
   * @param {number} dir 1 forward in the book, -1 back
   * @param {boolean} soft the same scene laid out again
   */
  function begin(was, into, dir, soft) {
    // One picture on both sides glides; anything else is the ink.
    const glides = soft || (Boolean(was.src) && was.src === into.src);
    const pairB = gl && into.src ? tex[into.src] || null : null;
    /** @type {any} */
    const t = {
      glides,
      from: was,
      to: into,
      dir,
      t0: 0,
      k: 0,
      at: null,
      pairA: glides ? pairB : gl && was.src ? tex[was.src] || null : null,
      pairB,
    };
    if (glides) {
      const a = was.rect;
      const b = into.rect;
      const far =
        was.pic && into.pic
          ? Math.max(
              Math.abs(a[0] - b[0]),
              Math.abs(a[1] - b[1]),
              Math.abs(a[0] + a[2] - b[0] - b[2]),
              Math.abs(a[1] + a[3] - b[1] - b[3]),
            )
          : 0;
      t.far = far > 0.5;
      // The further the picture goes, the longer it takes.
      t.dur = clamp(260 + far * 0.42, 260, 560);
      // Stacked pages: the words keep to the picture's lower edge.
      t.ride = t.far && !spread && was.kind === 'page' && into.kind === 'page';
      // The leaving words are gone by `out` and the arriving ones come from
      // `in` to `full` (shares of the turn). A picture that crosses the
      // words has them go before it comes and come once it has gone by.
      const over = t.far && !t.ride;
      t.out = over ? 0.3 : 0.5;
      t.in = 0.3;
      t.full = over ? 0.78 : 1;
      t.slide =
        !soft && was.kind === 'page' && into.kind === 'page'
          ? 12 * (isRtl ? -dir : dir)
          : 0;
      t.dim = [dimOf(was), dimOf(into)];
      was.el.classList.add('g-reader-moved');
    } else {
      t.dur = gl ? 640 : 460;
      // The canvas draws the pictures it has through the ink.
      if (t.pairA) was.el.classList.add('g-reader-inked');
      if (t.pairB) into.el.classList.add('g-reader-inked');
    }
    turn = t;
    book.classList.add('g-reader-turning');
    step(0);
  }

  /**
   * Put the two scenes of the running turn where they are at a share of its
   * time.
   *
   * @param {number} p the share of the turn's time that is gone, 0 to 1
   * @returns {boolean} true when nothing is left to draw (the turn may end)
   */
  function step(p) {
    const t = turn;
    const from = t.from;
    const to = t.to;
    if (!t.glides) {
      const k = INK_FROM + (1 - INK_FROM) * (1 - (1 - p) ** 1.25);
      t.k = k;
      const front = frontAt(k);
      const a0 = (front + INK_GAP) * W;
      const a1 = a0 + INK_SOFT * W;
      const b0 = (front - INK_GAP) * W;
      const b1 = b0 - INK_SOFT * W;
      if ((isRtl ? -t.dir : t.dir) > 0) {
        // The ink comes from the right edge.
        wipe(from.el, W - a1, W - a0, true);
        wipe(to.el, W - b0, W - b1, false);
      } else {
        wipe(from.el, a0, a1, false);
        wipe(to.el, b1, b0, true);
      }
      return !gl && b1 >= W;
    }
    const k = GLIDE(p);
    t.k = k;
    let dyFrom = 0;
    let dyTo = 0;
    if (t.far) {
      const a = from.rect;
      const b = to.rect;
      const at = a.map(
        (/** @type {number} */ v, /** @type {number} */ i) =>
          v + (b[i] - v) * k,
      );
      t.at = at;
      to.pic.style.transform =
        'translate(' +
        (at[0] - b[0]).toFixed(2) +
        'px, ' +
        (at[1] - b[1]).toFixed(2) +
        'px) scale(' +
        (at[2] / b[2]).toFixed(5) +
        ', ' +
        (at[3] / b[3]).toFixed(5) +
        ')';
      if (t.ride) {
        dyFrom = at[1] + at[3] - a[1] - a[3];
        dyTo = at[1] + at[3] - b[1] - b[3];
      }
      if (t.dim[0] !== t.dim[1]) {
        to.pic.style.filter =
          'brightness(' +
          (t.dim[0] + (t.dim[1] - t.dim[0]) * k).toFixed(3) +
          ')';
      }
    }
    const gone = smooth(p / t.out);
    const come = clamp((p - t.in) / (t.full - t.in), 0, 1);
    const move = (/** @type {number} */ x, /** @type {number} */ y) =>
      x || y
        ? 'translate3d(' + x.toFixed(2) + 'px, ' + y.toFixed(2) + 'px, 0)'
        : 'none';
    from.box.style.opacity = (1 - gone).toFixed(3);
    from.box.style.transform = move(-t.slide * gone, dyFrom);
    to.box.style.opacity = smooth(come).toFixed(3);
    to.box.style.transform = move(t.slide * (1 - GLIDE(come)), dyTo);
    // Without the canvas each scene carries its own paper: the arriving one's
    // comes in over the leaving one's.
    if (!gl) {
      to.el.style.setProperty(
        '--gala-reader-bg',
        from.kind === to.kind ? '0' : k.toFixed(3),
      );
    }
    return false;
  }
  /** Draw the canvas for the state as it is now. */
  function draw() {
    if (!gl) return;
    const here = scenes[cur];
    let k = 1;
    let mix = 0;
    let a = null;
    let b;
    if (turn && !turn.glides) {
      k = turn.k;
      a = look(turn.from, turn.pairA);
      b = look(turn.to, turn.pairB);
    } else if (turn) {
      // One picture where it is now, in the setting it leaves and in the one
      // it comes to.
      k = Math.min(turn.k, 0.9999);
      mix = 1;
      a = look(turn.from, turn.pairB, turn.at);
      b = look(turn.to, turn.pairB, turn.at);
    } else if (mend) {
      k = Math.min(smooth(mend.k), 0.9999);
      mix = 1;
      a = look(here, null);
      b = look(here);
    } else {
      b = look(here);
    }
    gl.uniform2f(U.R, W, H);
    gl.uniform1f(U.D, canvas.width / W);
    gl.uniform1f(U.K, k);
    gl.uniform1f(U.M, mix);
    gl.uniform1f(U.DIR, turn && (isRtl ? -turn.dir : turn.dir) < 0 ? -1 : 1);
    gl.uniform1f(U.P, tone[0]);
    gl.uniform1f(U.N, tone[1]);
    side('A', 0, a || b);
    side('B', 2, b);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  /**
   * One animation frame: the running turn moves on (or ends), a change of
   * screen moves on, the canvas is drawn. Nothing here chooses a scene.
   *
   * @param {number} now the frame's time
   */
  function frame(now) {
    queued = false;
    if (failed || cur < 0 || !scenes[cur]) return;
    let more = false;
    if (turn) {
      if (!turn.t0) turn.t0 = now;
      const p = (now - turn.t0) / turn.dur;
      if (p >= 1 || step(p)) finish();
      else more = true;
    }
    if (toning) {
      if (!toning.t0) toning.t0 = now;
      const p = Math.min(1, (now - toning.t0) / 300);
      const k = EASE(p);
      const { from, to } = toning;
      tone = from.map((v, i) => v + (to[i] - v) * k);
      if (p >= 1) toning = null;
      else more = true;
    }
    if (mend && turn) mend = null;
    if (mend) {
      if (!mend.t0) mend.t0 = now;
      mend.k = Math.min(1, (now - mend.t0) / 360);
      if (mend.k >= 1) mend = null;
      else more = true;
    }
    draw();
    if (more) ask();
  }
  function ask() {
    if (queued || typeof window.requestAnimationFrame !== 'function') return;
    queued = true;
    window.requestAnimationFrame(frame);
  }

  // ---- turning pages -------------------------------------------------------

  const hashOf = (/** @type {any} */ n) =>
    n === 0 ? '#cover' : n === LAST() ? '#end' : '#page-' + n;

  /** @returns {number} the scene the address names, or -1 */
  function fromHash() {
    let raw;
    try {
      raw = window.location.hash;
    } catch {
      return -1;
    }
    if (raw === '' || raw === '#') return -1;
    if (raw === '#cover') return 0;
    if (raw === '#end') return LAST();
    const m = /^#page-(\d+)$/.exec(raw);
    if (m) return clamp(Number(m[1]), 1, STORY());
    let id = raw.slice(1);
    try {
      id = decodeURIComponent(id);
    } catch {
      // Keep the raw text.
    }
    const target = main.querySelector('[data-gala-id="' + cssEscape(id) + '"]');
    return target ? scenes.findIndex((s) => s.el.contains(target)) : -1;
  }

  function minutesLeft(/** @type {any} */ n) {
    let count = 0;
    for (let i = n; i <= STORY(); i += 1) count += scenes[i].nWords || 0;
    return Math.max(1, Math.ceil(count / 120));
  }

  function mark(/** @type {any} */ n) {
    const film = dock.querySelector('.g-reader-film');
    Array.from(film.children).forEach((e, i) =>
      e.classList.toggle('is', i === n),
    );
  }

  /**
   * Show a scene. The one place where a scene becomes the current one. A turn
   * that is running is finished at once; this one then starts from the scene
   * it reached. Everything is done in this one step: the marks, the dock and
   * the status, the address; only the drawing of the turn follows, frame by
   * frame.
   *
   * @param {number} n the scene
   * @param {{silent?: boolean, instant?: boolean, keepOverlays?: boolean, ghost?: any}} [opts] no address or place written; no turn; a re-layout leaves an open panel or dialog open; the old scene a re-layout kept, to leave in the turn
   */
  function show(n, opts = {}) {
    if (failed) return;
    n = clamp(n, 0, LAST());
    if (!opts.keepOverlays) closeOverlays();
    if (n === cur) {
      mark(n);
      return;
    }
    finish();
    book.classList.remove('g-reader-arrive');
    // Words selected on a scene are let go when the scene goes.
    const held = selected();
    if (held && held.anchorNode && main.contains(held.anchorNode))
      held.removeAllRanges();
    const was = opts.ghost || scenes[cur] || null;
    const into = scenes[n];
    const dir = cur >= 0 && n < cur ? -1 : 1;
    cur = n;
    mend = null;
    const turns = Boolean(was) && shown && moves && !opts.instant;
    leaving = turns ? was : null;
    if (opts.ghost && !turns && was.el.parentNode)
      was.el.parentNode.removeChild(was.el);
    sweep();
    chrome(n, opts);
    if (turns) begin(was, into, dir, Boolean(opts.ghost));
    ask();
    for (const q of [n, n + 1, n - 1]) {
      if (gl && q >= 0 && q <= LAST()) load(q).catch(() => {});
    }
  }

  /**
   * Everything around the scene that follows it: the page's colour, the top
   * bar, the dock and its status, Contents, the address, the place, focus.
   *
   * @param {number} n the current scene
   * @param {{silent?: boolean}} opts as `show`
   */
  function chrome(n, opts) {
    const dark = scenes[n].kind !== 'page';
    // The page behind the book (the strip under a browser toolbar) and the
    // browser's own bars keep the scene's colour.
    ROOT.setAttribute('data-gala-scene', dark ? 'dark' : 'page');
    tint();
    top.classList.toggle('g-reader-dark', dark);
    dock.classList.toggle('off', dark);
    const modal = !toc.hidden || Boolean(sheet && !sheet.hidden);
    dock.inert = dark || modal;
    if (!dark) {
      dock.querySelector('.g-reader-no').textContent = fill(T.status, {
        current: n,
        total: STORY(),
      });
      dock.querySelector('.g-reader-left').textContent = fill(T.minutes, {
        minutes: minutesLeft(n),
      });
    }
    const scrub = dock.querySelector('input');
    scrub.value = String(n);
    scrub.setAttribute('aria-valuetext', scenes[n].cap);
    mark(n);
    Array.from(toc.querySelectorAll('.g-reader-cards button')).forEach(
      (b, i) =>
        i === n
          ? b.setAttribute('aria-current', 'page')
          : b.removeAttribute('aria-current'),
    );
    scenes[n].box.scrollTop = 0;
    if (!opts.silent) {
      try {
        window.history.replaceState(null, '', hashOf(n));
      } catch {
        // A frame with no address.
      }
    }
    if (!opts.silent) remember();
    const active = document.activeElement;
    if (
      !modal &&
      (!active ||
        active === document.body ||
        (active.closest && active.closest('[inert]')))
    ) {
      if (!inPreview()) main.focus({ preventScroll: true });
    }
  }

  /**
   * `show` for every caller: a failure falls back to the plain article.
   *
   * @param {number} n the scene
   * @param {{silent?: boolean, instant?: boolean, keepOverlays?: boolean}} [opts] as `show`
   */
  function goTo(n, opts) {
    try {
      show(n, opts);
    } catch {
      fail();
    }
  }

  // One page forward or back.
  const leaf = (/** @type {any} */ d) => {
    const n = cur + d;
    if (n >= 0 && n <= LAST()) goTo(n);
  };

  // ---- the page's colour behind the book -----------------------------------

  const PAPERS = { paper: '#e9e9e6', white: '#fbfbfa', night: '#101010' };
  /** @type {{node: Element, content: string | null}[] | null} */
  let tints = null;
  /**
   * The browser's bars take the scene's colour: every `theme-color` of the
   * page says it (one is made when the page has none).
   */
  function tint() {
    if (!tints) {
      tints = Array.from(
        document.querySelectorAll('meta[name="theme-color"]'),
      ).map((node) => ({ node, content: node.getAttribute('content') }));
      if (tints.length === 0 && document.head) {
        const node = document.createElement('meta');
        node.setAttribute('name', 'theme-color');
        document.head.appendChild(node);
        tints.push({ node, content: null });
      }
    }
    const here = scenes[cur];
    const colour =
      here && here.kind !== 'page'
        ? '#0b0b0b'
        : /** @type {Record<string, string>} */ (PAPERS)[screen];
    for (const t of tints) t.node.setAttribute('content', colour);
  }
  function untint() {
    for (const t of tints || []) {
      if (t.content === null) t.node.remove();
      else t.node.setAttribute('content', t.content);
    }
    tints = null;
  }

  // ---- the reader's place --------------------------------------------------

  const keepPlace = (
    /** @type {any} */ page,
    /** @type {any} */ before,
    /** @type {any} */ after,
  ) => {
    const fraction = before > 1 ? page / (before - 1) : 0;
    return clamp(Math.round(fraction * (after - 1)), 0, after - 1);
  };
  function remember() {
    if (inPreview()) return;
    keep(
      PLACE_KEY + ownPath(),
      JSON.stringify({ page: cur, pages: scenes.length, marker: model.marker }),
    );
    let furthest = cur;
    const text = stored(PROGRESS_KEY + ownPath());
    if (text) {
      try {
        const old = JSON.parse(text);
        if (typeof old.furthest === 'number' && typeof old.pages === 'number') {
          furthest = Math.max(
            cur,
            keepPlace(old.furthest, old.pages, scenes.length),
          );
        }
      } catch {
        // An unreadable row is replaced.
      }
    }
    keep(
      PROGRESS_KEY + ownPath(),
      JSON.stringify({ furthest, pages: scenes.length }),
    );
  }
  /** @returns {number} the remembered scene, or -1 (first visit, other text, finished book) */
  function reopen() {
    if (inPreview()) return -1;
    const text = stored(PLACE_KEY + ownPath());
    if (!text) return -1;
    try {
      const saved = JSON.parse(text);
      if (typeof saved.page !== 'number' || typeof saved.pages !== 'number')
        return -1;
      if (saved.marker !== model.marker) return -1;
      if (saved.page >= saved.pages - 1) return -1;
      return keepPlace(saved.page, saved.pages, scenes.length);
    } catch {
      return -1;
    }
  }

  // ---- screens, text size, panels ------------------------------------------

  function setScreen(/** @type {any} */ v) {
    screen = v;
    ROOT.setAttribute('data-gala-screen', v);
    for (const b of Array.from(panel.querySelectorAll('.g-reader-sw button'))) {
      b.setAttribute('aria-pressed', String(b.getAttribute('data-v') === v));
    }
    top
      .querySelector('.g-reader-night')
      .setAttribute('aria-pressed', String(v === 'night'));
    // The canvas follows the stylesheet's change of colours over the same time.
    const to = /** @type {Record<string, number[]>} */ (TONES)[v];
    if (shown && moves) toning = { from: tone.slice(), to, t0: 0 };
    else {
      tone = to.slice();
      toning = null;
    }
    if (cur >= 0) tint();
    ask();
  }
  function followSystem() {
    if (failed || picked) return;
    const mode = ROOT.getAttribute('data-gala-resolved-color-mode');
    const dark = mode
      ? mode === 'dark'
      : window.matchMedia &&
        window.matchMedia('(prefers-color-scheme: dark)').matches;
    setScreen(dark ? 'night' : 'paper');
  }
  function pick(/** @type {any} */ v) {
    picked = true;
    keep(SCREEN_KEY, v);
    setScreen(v);
  }

  function closeOverlays() {
    if (!panel.hidden) {
      panel.hidden = true;
      top.querySelector('.g-reader-aa').setAttribute('aria-expanded', 'false');
    }
    if (!toc.hidden) closeToc();
  }
  /** @type {HTMLElement | null} */
  let tocOpener = null;
  function setInert(/** @type {any} */ on) {
    for (const e of [main, top, dock]) e.inert = on;
    if (!on) dock.inert = scenes[cur] ? scenes[cur].kind !== 'page' : true;
  }
  // Put focus back on what opened a dialog; a browser that has not yet taken
  // the dialog's inert state off the book gets a second try a frame later.
  function refocus(/** @type {any} */ node) {
    if (!node) return;
    node.focus({ preventScroll: true });
    if (document.activeElement !== node) {
      window.requestAnimationFrame(() => node.focus({ preventScroll: true }));
    }
  }
  function closeToc() {
    toc.hidden = true;
    setInert(false);
    refocus(tocOpener);
  }

  /**
   * Make a panel or dialog come and go softly. The `hidden` attribute takes
   * an element away at once (the base stylesheet says so, and wins), so these
   * stay laid out when closed: the stylesheet lets them fade and then hides
   * them. `hidden` still reads and writes whether they are closed.
   *
   * @param {any} node the panel or dialog
   * @returns {any} the same node
   */
  function soft(node) {
    let closed = false;
    Object.defineProperty(node, 'hidden', {
      configurable: true,
      get: () => closed,
      set(value) {
        closed = Boolean(value);
        node.classList.toggle('g-reader-closed', closed);
        node.inert = closed;
        if (closed) node.setAttribute('aria-hidden', 'true');
        else node.removeAttribute('aria-hidden');
      },
    });
    return node;
  }

  // ---- the comments sheet --------------------------------------------------

  function buildSheet() {
    const s = soft(el('div', 'g-reader-sheet'));
    s.setAttribute('role', 'dialog');
    s.setAttribute('aria-modal', 'true');
    s.setAttribute('aria-label', T.comments);
    s.hidden = true;
    const head = el('div', 'g-reader-thead');
    head.appendChild(el('h2', '', T.comments));
    const x = button(T.close, 'g-reader-x', 'x');
    x.addEventListener('click', closeSheet);
    head.appendChild(x);
    s.appendChild(head);
    const body = el('div', 'g-reader-sheetbody');
    body.appendChild(el('p', 'g-reader-sheettitle', model.title));
    if (model.by)
      body.appendChild(
        el('p', 'g-reader-by', fill(T.by, { authors: model.by })),
      );
    const tags = Array.from(document.querySelectorAll('ul.g-tags a')).map(
      textOf,
    );
    if (tags.length > 0)
      body.appendChild(el('p', 'g-reader-tags', tags.join(' · ')));
    const section = document.querySelector('section.g-interactions');
    if (section) {
      moved = {
        node: section,
        parent: /** @type {Node} */ (section.parentNode),
        next: section.nextSibling,
      };
      body.appendChild(section);
      const count = section.querySelector('[data-gala-comment-count]');
      const title = section.querySelector('.g-comments__title');
      if (title) {
        const update = () => {
          const n = count
            ? (count.textContent || '').replace(/\D/g, '') || '0'
            : '0';
          title.setAttribute('data-label', fill(T.conversation, { count: n }));
        };
        title.classList.add('g-reader-conversation');
        update();
        if (count && window.MutationObserver) {
          new MutationObserver(update).observe(count, {
            childList: true,
            characterData: true,
            subtree: true,
          });
        }
      }
    }
    const home = homeLink();
    const line = el('p', 'g-reader-fine');
    line.appendChild(
      document.createTextNode(
        '© ' +
          new Date().getFullYear() +
          ' ' +
          (home ? home.name : textOf(document.querySelector('title') || '')),
      ),
    );
    for (const l of legalLinks()) {
      line.appendChild(document.createTextNode(' · '));
      const a = el('a', '', l.label);
      a.setAttribute('href', l.href);
      line.appendChild(a);
    }
    const made = document.querySelector('.g-footer-legal a[target="_blank"]');
    if (made) {
      line.appendChild(document.createTextNode(' · '));
      line.appendChild(made.cloneNode(true));
    }
    body.appendChild(line);
    s.appendChild(body);
    return s;
  }
  function openSheet(/** @type {any} */ opener) {
    if (!sheet) {
      sheet = buildSheet();
      book.appendChild(sheet);
    }
    closeOverlays();
    sheetOpener = opener;
    sheet.hidden = false;
    setInert(true);
    sheet.querySelector('.g-reader-x').focus({ preventScroll: true });
  }
  function closeSheet() {
    if (!sheet || sheet.hidden) return;
    sheet.hidden = true;
    setInert(false);
    refocus(sheetOpener);
  }

  // ---- chrome --------------------------------------------------------------

  function fillFilm() {
    const film = dock.querySelector('.g-reader-film');
    film.textContent = '';
    for (const s of scenes) {
      const span = el('span');
      if (s.src)
        span.style.backgroundImage =
          'url("' + s.src.replace(/"/g, '%22') + '")';
      film.appendChild(span);
    }
    dock.querySelector('input').max = String(LAST());
  }
  function fillCards() {
    const cards = toc.querySelector('.g-reader-cards');
    cards.textContent = '';
    scenes.forEach((s, i) => {
      const b = el('button');
      b.type = 'button';
      b.setAttribute('data-n', String(i));
      const frame = el('span');
      if (s.src) {
        const img = el('img');
        img.src = s.src;
        img.alt = '';
        img.loading = 'lazy';
        frame.appendChild(img);
      }
      b.appendChild(frame);
      b.appendChild(document.createTextNode(s.cap));
      cards.appendChild(b);
    });
  }

  function buildChrome() {
    // The book waits, unseen, until `gate` shows it.
    book = el('div', 'g-reader g-reader-wait');
    canvas = el('canvas', 'g-reader-gl');
    canvas.setAttribute('aria-hidden', 'true');
    main = el('main', 'g-reader-book');
    main.tabIndex = -1;
    main.setAttribute(
      'aria-label',
      textOf(
        /** @type {HTMLElement} */ (article).querySelector(
          '.g-article-head h1',
        ),
      ),
    );
    top = el('header', 'g-reader-top');
    const home = homeLink();
    const brand = el('a', 'g-reader-brand');
    brand.appendChild(el('span', '', home ? home.name : ''));
    if (home) brand.setAttribute('href', home.href);
    top.appendChild(brand);
    const set = el('div', 'g-reader-set');
    const tocBtn = button(T.contents, 'g-reader-toc', 'grid');
    const aa = button(T.textScreen, 'g-reader-aa');
    aa.textContent = 'Aa';
    aa.setAttribute('aria-expanded', 'false');
    const night = button(T.night, 'g-reader-night', 'moon');
    night.setAttribute('aria-pressed', 'false');
    set.append(tocBtn, aa, night);
    top.appendChild(set);

    dock = el('nav', 'g-reader-dock off');
    dock.setAttribute('aria-label', T.goTo);
    const info = el('div', 'g-reader-info');
    info.append(el('b', 'g-reader-no'), el('span', 'g-reader-left'));
    const keys = el('div', 'g-reader-keys');
    const prev = button(T.previous, 'g-reader-prev', 'prev');
    const next = button(T.next, 'g-reader-next', 'next');
    const strip = el('div', 'g-reader-strip');
    const film = el('div', 'g-reader-film');
    film.setAttribute('aria-hidden', 'true');
    const scrub = document.createElement('input');
    scrub.type = 'range';
    scrub.min = '0';
    scrub.value = '0';
    scrub.setAttribute('aria-label', T.goTo);
    strip.append(film, scrub);
    keys.append(prev, strip, next);
    dock.append(info, keys);

    panel = soft(el('div', 'g-reader-panel'));
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-label', T.textScreen);
    panel.hidden = true;
    const sizeBox = el('div');
    const label = el('label', '', T.textSize);
    const row = el('div', 'g-reader-size');
    const range = document.createElement('input');
    range.type = 'range';
    range.min = '0';
    range.max = String(SIZES.length - 1);
    range.value = String(size);
    range.id = 'g-reader-size';
    label.setAttribute('for', range.id);
    row.append(el('b', '', 'A'), range, el('b', '', 'A'));
    sizeBox.append(label, row);
    const screens = el('div');
    screens.appendChild(el('h2', '', T.screen));
    const sw = el('div', 'g-reader-sw');
    for (const [v, text, bg, ink] of [
      ['paper', T.paper, '#e9e9e6', '#101010'],
      ['white', T.white, '#fff', '#101010'],
      ['night', T.night, '#101010', '#ecece9'],
    ]) {
      const b = el('button');
      b.type = 'button';
      b.setAttribute('data-v', v);
      const i = el('i');
      i.style.setProperty('--b', bg);
      i.style.setProperty('--l', ink);
      b.append(i, document.createTextNode(text));
      sw.appendChild(b);
    }
    screens.appendChild(sw);
    panel.append(sizeBox, screens);

    toc = soft(el('div', 'g-reader-contents'));
    toc.setAttribute('role', 'dialog');
    toc.setAttribute('aria-modal', 'true');
    toc.setAttribute('aria-label', T.contents);
    toc.hidden = true;
    const thead = el('div', 'g-reader-thead');
    thead.appendChild(el('h2', '', T.pick));
    const tocX = button(T.close, 'g-reader-x', 'x');
    thead.appendChild(tocX);
    toc.append(thead, el('div', 'g-reader-cards'));

    gauge = el('div', 'g-reader-gauge');
    gauge.setAttribute('aria-hidden', 'true');
    const gbox = el('div', 'g-reader-words');
    // As in a story scene, the words are the box's own child: a flex item,
    // so the margins of its first and last block stay inside its height.
    gbox.appendChild(el('div', 'g-reader-txt g-prose'));
    gauge.appendChild(gbox);

    book.append(canvas, main, top, dock, panel, toc, gauge);
    document.body.appendChild(book);

    tocBtn.addEventListener('click', () => {
      closeOverlays();
      tocOpener = tocBtn;
      toc.hidden = false;
      setInert(true);
      tocX.focus({ preventScroll: true });
    });
    tocX.addEventListener('click', closeToc);
    toc
      .querySelector('.g-reader-cards')
      .addEventListener('click', (/** @type {any} */ e) => {
        const b = e.target.closest('button');
        // Contents closes on the chosen scene: no page turns under it.
        if (b) goTo(Number(b.getAttribute('data-n')), { instant: true });
      });
    aa.addEventListener('click', () => {
      const open = panel.hidden;
      panel.hidden = !open;
      aa.setAttribute('aria-expanded', String(open));
    });
    night.addEventListener('click', () =>
      pick(screen === 'night' ? 'paper' : 'night'),
    );
    sw.addEventListener('click', (/** @type {any} */ e) => {
      const b = e.target.closest('button');
      if (b) pick(b.getAttribute('data-v'));
    });
    range.addEventListener('input', () => {
      size = Number(range.value);
      keep(SIZE_KEY, String(size));
      soon(true, 60);
    });
    prev.addEventListener('click', () => leaf(-1));
    next.addEventListener('click', () => leaf(1));
    scrub.addEventListener('input', () => mark(Number(scrub.value)));
    scrub.addEventListener('change', () => goTo(Number(scrub.value)));
  }

  // ---- events --------------------------------------------------------------

  let sx = 0;
  let sy = 0;
  let swipedAt = -1e9;
  // The last press: where and when it began, when it ended, and whether words
  // were selected before it.
  const press = { x: 0, y: 0, t: 0, up: -1e9, held: false };
  const clock = () =>
    window.performance && window.performance.now
      ? window.performance.now()
      : Date.now();
  const selected = () => {
    const selection = window.getSelection ? window.getSelection() : null;
    return selection && String(selection) !== '' ? selection : null;
  };
  function onDown(/** @type {any} */ e) {
    const t = clock();
    // Presses that follow each other fast turn pages: they cannot select the
    // story's words (a slow press or a drag still can).
    book.classList.toggle('g-reader-rapid', t - press.up < 500);
    press.x = e.clientX;
    press.y = e.clientY;
    press.t = t;
    press.held = selected() !== null;
  }
  const BLOCKING =
    'a,button,input,select,textarea,summary,label,audio,video,iframe,details,pre,table,[tabindex]:not([tabindex="-1"]):not(.g-reader-words),figure[data-gala-video],figure.g-diagram';

  function direction() {
    return isRtl ? -1 : 1;
  }
  function onClick(/** @type {any} */ e) {
    if (clock() - swipedAt < 400) return;
    const t = e.target;
    if (t.closest && t.closest(BLOCKING)) return;
    if (!panel.hidden) {
      closeOverlays();
      return;
    }
    // A press that began with words selected only ends the selection; a drag
    // or a long press that selected words keeps them. A plain tap never
    // leaves anything selected.
    if (press.held) {
      press.held = false;
      return;
    }
    const selection = selected();
    if (selection) {
      const tap =
        Math.abs(e.clientX - press.x) < 8 &&
        Math.abs(e.clientY - press.y) < 8 &&
        clock() - press.t < 400;
      if (!tap) return;
      selection.removeAllRanges();
    }
    if (scenes[cur].kind === 'end') return;
    const back = isRtl ? e.clientX > W * 0.78 : e.clientX < W * 0.22;
    leaf(back ? -1 : 1);
  }
  function onKey(/** @type {any} */ e) {
    if (failed) return;
    if (e.key === 'Escape') {
      if (sheet && !sheet.hidden) {
        closeSheet();
        return;
      }
      if (!panel.hidden) {
        panel.hidden = true;
        const aa = top.querySelector('.g-reader-aa');
        aa.setAttribute('aria-expanded', 'false');
        aa.focus({ preventScroll: true });
        return;
      }
      if (!toc.hidden) closeToc();
      return;
    }
    if (!toc.hidden || (sheet && !sheet.hidden)) return;
    const t = e.target;
    if (t && t.closest && t.closest('input,textarea,select')) return;
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    // A words box that scrolls (a table or code block too tall for a page)
    // takes the keys while it can still move that way.
    const box = t && t.closest ? t.closest('.g-reader-words.more') : null;
    if (box) {
      let way = 0;
      if (e.key === 'PageDown' || e.key === 'ArrowDown') way = 1;
      else if (e.key === 'PageUp' || e.key === 'ArrowUp') way = -1;
      else if (e.key === ' ') way = e.shiftKey ? -1 : 1;
      // Home and End move inside the box while it can still move that way.
      const edge = e.key === 'End' ? 1 : e.key === 'Home' ? -1 : 0;
      if (
        edge !== 0 &&
        (edge > 0
          ? box.scrollHeight - box.clientHeight - box.scrollTop > 1
          : box.scrollTop > 0)
      )
        return;
      const room =
        way > 0
          ? box.scrollHeight - box.clientHeight - box.scrollTop > 1
          : box.scrollTop > 0;
      if (way !== 0 && room) {
        const far = e.key === 'ArrowDown' || e.key === 'ArrowUp' ? 0.2 : 0.9;
        box.scrollBy({ top: way * box.clientHeight * far, behavior: 'auto' });
        e.preventDefault();
        return;
      }
    }
    // The space bar turns a page unless it is on something it presses.
    const space =
      e.key === ' ' &&
      !(t && t.closest && t.closest('a,button,summary,[role="button"]'));
    const forward =
      e.key === 'PageDown' ||
      e.key === (isRtl ? 'ArrowLeft' : 'ArrowRight') ||
      (space && !e.shiftKey);
    const backward =
      e.key === 'PageUp' ||
      e.key === (isRtl ? 'ArrowRight' : 'ArrowLeft') ||
      (space && e.shiftKey);
    if (forward) {
      leaf(1);
      e.preventDefault();
    } else if (backward) {
      leaf(-1);
      e.preventDefault();
    } else if (e.key === 'Home') {
      goTo(0);
      e.preventDefault();
    } else if (e.key === 'End') {
      goTo(LAST());
      e.preventDefault();
    }
  }
  function onPostLink(/** @type {any} */ e) {
    if (failed) return;
    const a = e.target.closest ? e.target.closest('a[href^="#"]') : null;
    if (!a || !main.contains(a)) return;
    let id = (a.getAttribute('href') || '').slice(1);
    try {
      id = decodeURIComponent(id);
    } catch {
      // Keep the raw text.
    }
    const target = main.querySelector('[data-gala-id="' + cssEscape(id) + '"]');
    if (!target) return;
    e.preventDefault();
    e.stopPropagation();
    const n = scenes.findIndex((s) => s.el.contains(target));
    if (n < 0) return;
    goTo(n);
    if (!failed) target.scrollIntoView({ block: 'nearest' });
  }

  function fail() {
    if (failed) return;
    failed = true;
    turn = null;
    leaving = null;
    window.clearTimeout(soonTimer);
    untint();
    if (moved && moved.parent) {
      moved.parent.insertBefore(moved.node, moved.next);
    }
    if (book && book.parentNode) book.parentNode.removeChild(book);
    ROOT.setAttribute(STATE, 'off');
  }

  // ---- start ---------------------------------------------------------------

  function build() {
    model = readModel();
    if (!model) {
      if (article) ROOT.setAttribute(STATE, 'off');
      return;
    }
    started = true;
    const savedSize = Number(stored(SIZE_KEY));
    size =
      stored(SIZE_KEY) !== null && savedSize >= 0 && savedSize < SIZES.length
        ? savedSize
        : 1;
    buildChrome();
    top.querySelector('.g-reader-night');
    const range = panel.querySelector('input');
    range.value = String(size);
    renderBook();
    ROOT.setAttribute(STATE, 'on');
    const saved = stored(SCREEN_KEY);
    if (saved === 'paper' || saved === 'white' || saved === 'night') {
      picked = true;
      setScreen(saved);
    } else {
      followSystem();
    }
    try {
      startGl();
    } catch {
      gl = null;
      canvas.hidden = true;
      // Each scene then carries its own paper.
      book.classList.add('g-reader-plain');
    }
    canvas.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      gl = null;
      canvas.hidden = true;
      book.classList.add('g-reader-plain');
      finish();
    });
    fit();
    prove();
    faces = facesNow();
    let start = fromHash();
    if (start < 0) start = Math.max(0, reopen());
    goTo(start, { silent: true, instant: true });
    if (failed) return;
    gate();

    main.addEventListener('click', onClick);
    book.addEventListener('pointerdown', onDown, true);
    book.addEventListener(
      'pointerup',
      () => {
        press.up = clock();
      },
      true,
    );
    // A second or third press close to the first turns pages or presses a
    // button again: it never selects a word or a line. (The comments sheet
    // is ordinary text and keeps the browser's own ways.)
    book.addEventListener('mousedown', (/** @type {any} */ e) => {
      if (
        e.detail > 1 &&
        !(
          e.target.closest &&
          e.target.closest('input,textarea,select,.g-reader-sheetbody')
        )
      )
        e.preventDefault();
    });
    // No picture or link of the book is dragged off it.
    book.addEventListener('dragstart', (/** @type {any} */ e) =>
      e.preventDefault(),
    );
    book.addEventListener(
      'touchstart',
      (/** @type {any} */ e) => {
        sx = e.touches[0].clientX;
        sy = e.touches[0].clientY;
      },
      { passive: true },
    );
    book.addEventListener(
      'touchend',
      (/** @type {any} */ e) => {
        if (!toc.hidden || (sheet && !sheet.hidden)) return;
        if (
          e.target.closest &&
          e.target.closest('.g-reader-dock,.g-reader-panel')
        )
          return;
        const t = e.changedTouches[0];
        const dx = t.clientX - sx;
        if (
          Math.abs(dx) > 50 &&
          Math.abs(dx) > 1.5 * Math.abs(t.clientY - sy)
        ) {
          // The click a browser may send after the swipe turns nothing.
          swipedAt = clock();
          leaf(dx < 0 ? direction() : -direction());
        }
      },
      { passive: true },
    );
    window.addEventListener('click', onPostLink, true);
    document.addEventListener('keydown', onKey);
    window.addEventListener('hashchange', () => {
      if (failed) return;
      const n = fromHash();
      // An address the book does not know (another anchor) leaves the reader
      // where it is; only an empty one goes back to the cover.
      if (n < 0 && window.location.hash.length > 1) return;
      if (ROOT.getAttribute(STATE) === 'on')
        goTo(n < 0 ? 0 : n, { silent: true });
    });
    window.addEventListener('resize', () => soon(false));
    if (window.matchMedia) {
      const mq = window.matchMedia('(prefers-color-scheme: dark)');
      if (mq.addEventListener) mq.addEventListener('change', followSystem);
    }
    if (window.MutationObserver) {
      new MutationObserver(followSystem).observe(ROOT, {
        attributes: true,
        attributeFilter: ['data-gala-resolved-color-mode'],
      });
    }
    // A font that arrives later (a face loads on first use) changes every
    // line break: pack again, and let the page give way softly.
    if (document.fonts && document.fonts.addEventListener) {
      document.fonts.addEventListener('loadingdone', () => {
        if (facesNow() !== faces) soon(true, 120, true);
      });
    }
    if (!inPreview()) main.focus({ preventScroll: true });
  }

  /**
   * When the page has come in. A browser that moves between two pages of the
   * site with a view transition lets the old page give way first; the book
   * arrives after that, not under it (what the browser shows of the new page
   * meanwhile may be a still picture). Without one it is the first animation
   * frame.
   *
   * @returns {Promise<any> | null} settled when the page is in, or null when there is nothing to wait for
   */
  function entered() {
    if (!moves) return null;
    return new Promise((resolve) => {
      /** @type {any} */
      let passing = null;
      window.addEventListener(
        'pagereveal',
        (/** @type {any} */ e) => {
          if (e.viewTransition && e.viewTransition.finished)
            passing = e.viewTransition.finished;
        },
        { once: true },
      );
      // The event comes before a frame's callbacks: by the first callback it
      // has come, or it will not.
      window.requestAnimationFrame(() => {
        if (passing) passing.then(resolve, resolve);
        else resolve(null);
      });
    });
  }

  /**
   * Show the book once the page is in and its fonts and first picture are
   * there, or after a short wait, so that it arrives whole: the type does not
   * change under the reader and the picture does not pop in.
   */
  function gate() {
    /** @type {Promise<any>[]} */
    const waits = [];
    const page = entered();
    if (page) waits.push(page);
    if (document.fonts && document.fonts.ready) {
      waits.push(
        document.fonts.ready.then(() => {
          if (!failed && facesNow() !== faces) relayout();
        }),
      );
    }
    const first = scenes[cur];
    if (first && first.src) waits.push(gl ? load(cur) : decode(first.src));
    let timer = 0;
    const reveal = () => {
      if (shown || failed) return;
      window.clearTimeout(timer);
      // A re-layout that waits (a font, a picture's shape) is done first: the
      // book arrives in its final layout.
      flush();
      if (failed) return;
      shown = true;
      book.classList.remove('g-reader-wait');
      if (moves) {
        book.classList.add('g-reader-arrive');
        // The arrival's mark goes when the last part of it has ended (a turn
        // takes it off sooner).
        const over = () => {
          const left = book.getAnimations
            ? book
                .getAnimations({ subtree: true })
                .filter(
                  (/** @type {any} */ a) =>
                    /^g-reader-(in|rise)$/.test(a.animationName || '') &&
                    a.playState !== 'finished',
                )
            : [null];
          if (left.length > 0) return;
          book.removeEventListener('animationend', over);
          book.classList.remove('g-reader-arrive');
        };
        book.addEventListener('animationend', over);
      }
      ask();
    };
    if (waits.length === 0) {
      reveal();
      return;
    }
    timer = window.setTimeout(reveal, 700);
    Promise.all(waits.map((w) => w.catch(() => {}))).then(reveal);
  }

  try {
    build();
  } catch {
    if (started) fail();
    else ROOT.setAttribute(STATE, 'off');
  }
})();
