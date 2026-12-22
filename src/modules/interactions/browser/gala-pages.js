/**
 * The pages script, emitted by the renderer as `assets/gala-pages-v1.js` on
 * pages whose post holds at least one page break. A same-origin external file
 * (CSP `script-src 'self'`), loaded with `defer`. Plain ES2020, no
 * dependencies, one IIFE.
 *
 * A page break is a server-rendered empty `<figure class="g-pagebreak">`
 * between the post's blocks. The whole post is in the one document, so search
 * engines, feeds, email and readers without scripts get all of it (the marker
 * shows as a quiet rule). With this script the prose container's top-level
 * children are split at the markers into `div.g-page` wrappers, one page is
 * shown, and a `div.g-pagenav` row (Previous, "Page 2 of 5", Next) turns pages.
 * The other pages are `hidden="until-found"` where the browser supports it, so
 * its find-in-page reaches them (a `beforematch` event turns to the page).
 *
 * Also: ArrowRight and ArrowLeft, a horizontal swipe, links to a target inside
 * a hidden page (the contents list, heading anchors, footnotes), the address
 * `#page-N`, and every page shown while printing. If anything throws, every
 * page is left visible. Its sentences come from `data-*` attributes on this
 * script's own tag. The script creates only `g-page` and `g-pagenav` (and the
 * existing `g-btn` on its two buttons) and sets no colour.
 */

(function () {
  'use strict';

  var SCRIPT =
    document.currentScript ||
    document.querySelector('script[data-gala-pages-script]');
  var MARKER = 'figure.g-pagebreak[data-gala-block="pagebreak"]';
  var ADDRESS = /^page-(\d+)$/;
  var SWIPE_MIN = 60;
  var SWIPE_RATIO = 2;

  /**
   * @param {string} name the attribute's name after `data-`
   * @param {string} fallback the sentence when the tag has none
   * @returns {string} the sentence
   */
  function say(name, fallback) {
    return (SCRIPT && SCRIPT.getAttribute('data-' + name)) || fallback;
  }

  var PREVIOUS = say('pages-previous', 'Previous');
  var NEXT = say('pages-next', 'Next');
  var STATUS = say('pages-status', 'Page {current} of {total}');

  /** @type {HTMLElement | null} */
  var prose = null;
  /** @type {HTMLElement[]} */
  var pages = [];
  /** @type {HTMLElement | null} */
  var nav = null;
  /** @type {HTMLButtonElement | null} */
  var previous = null;
  /** @type {HTMLButtonElement | null} */
  var next = null;
  /** @type {HTMLElement | null} */
  var status = null;
  var at = 0;
  var printing = false;
  var untilFound = 'onbeforematch' in HTMLElement.prototype;

  /**
   * @returns {boolean} whether the reader asks for no motion
   */
  function reducedMotion() {
    return (
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    );
  }

  /**
   * @returns {boolean} whether a native dialog (search, a diagram) is open
   */
  function dialogOpen() {
    return document.querySelector('dialog[open]') !== null;
  }

  /**
   * @param {Node} node a top-level child of the prose container
   * @returns {boolean} whether it is a page-break marker
   */
  function isMarker(node) {
    return node.nodeType === 1 && /** @type {Element} */ (node).matches(MARKER);
  }

  /**
   * Split the prose container's top-level children at the markers into page
   * wrappers, drop the markers and any page with no element. Does nothing
   * (the markers stay as rules) when fewer than two pages result.
   *
   * @param {HTMLElement} container the prose container
   * @returns {HTMLElement[]} the pages, or none
   */
  function split(container) {
    /** @type {Node[][]} */
    var groups = [[]];
    /** @type {Element[]} */
    var markers = [];
    Array.prototype.forEach.call(container.childNodes, function (node) {
      if (isMarker(node)) {
        markers.push(/** @type {Element} */ (node));
        groups.push([]);
      } else {
        groups[groups.length - 1].push(node);
      }
    });
    var filled = groups.filter(function (group) {
      return group.some(function (node) {
        return node.nodeType === 1;
      });
    });
    if (filled.length < 2) return [];
    var made = filled.map(function (group) {
      var page = document.createElement('div');
      page.className = 'g-page';
      container.insertBefore(page, group[0]);
      group.forEach(function (node) {
        page.appendChild(node);
      });
      return page;
    });
    markers.forEach(function (marker) {
      marker.remove();
    });
    return made;
  }

  /**
   * @param {Node | null} node a node
   * @returns {number} the index of the page that holds it, or -1
   */
  function pageOf(node) {
    for (var i = 0; i < pages.length; i += 1) {
      if (pages[i].contains(node)) return i;
    }
    return -1;
  }

  /**
   * @returns {boolean} whether the post reads right to left
   */
  function rtl() {
    return (
      prose !== null &&
      typeof window.getComputedStyle === 'function' &&
      window.getComputedStyle(prose).direction === 'rtl'
    );
  }

  /**
   * Show or hide every page by the current state (all of them while printing).
   */
  function paint() {
    pages.forEach(function (page, i) {
      if (printing || i === at) {
        page.removeAttribute('hidden');
      } else {
        page.setAttribute('hidden', untilFound ? 'until-found' : '');
      }
    });
    if (status) {
      status.textContent = STATUS.replace('{current}', String(at + 1)).replace(
        '{total}',
        String(pages.length),
      );
    }
    if (previous) previous.disabled = at === 0;
    if (next) next.disabled = at === pages.length - 1;
  }

  /**
   * Write `#page-N` (page 1 clears the hash) without adding a history entry.
   */
  function writeAddress() {
    try {
      var base = window.location.pathname + window.location.search;
      window.history.replaceState(
        window.history.state,
        '',
        at === 0 ? base : base + '#page-' + (at + 1),
      );
    } catch {
      // A frame that may not rewrite its address keeps the page as it is.
    }
  }

  /**
   * Turn to a page.
   *
   * @param {number} index the page, clamped to the range
   * @param {{scroll?: boolean, focus?: boolean, address?: boolean}} [how]
   *   `scroll` brings the top of the prose into view, `focus` moves focus to
   *   the page, `address` writes `#page-N`
   */
  function show(index, how) {
    var options = how || {};
    at = Math.max(0, Math.min(pages.length - 1, index));
    paint();
    if (options.address) writeAddress();
    if (options.focus) {
      pages[at].setAttribute('tabindex', '-1');
      pages[at].focus({ preventScroll: true });
    }
    if (options.scroll && prose) {
      prose.scrollIntoView({
        block: 'start',
        behavior: reducedMotion() ? 'auto' : 'smooth',
      });
    }
  }

  /**
   * A reader's turn: scroll, focus and address.
   *
   * @param {number} index the page
   */
  function turn(index) {
    if (index < 0 || index > pages.length - 1 || index === at) return;
    show(index, { scroll: true, focus: true, address: true });
  }

  /**
   * Turn to the page that holds an element and bring the element into view.
   *
   * @param {Element} target an element of the post
   * @returns {boolean} whether it was inside a page
   */
  function reveal(target) {
    var index = pageOf(target);
    if (index < 0) return false;
    if (index !== at) show(index);
    target.scrollIntoView();
    return true;
  }

  /**
   * Follow the address: a real element id first, then `#page-N`.
   *
   * @param {boolean} initial whether this is the load
   * @returns {boolean} whether the address named something here
   */
  function follow(initial) {
    var raw = window.location.hash.slice(1);
    if (raw === '') return false;
    var id;
    try {
      id = decodeURIComponent(raw);
    } catch {
      id = raw;
    }
    var target = document.getElementById(id);
    if (target) {
      reveal(target);
      return true;
    }
    var match = ADDRESS.exec(id);
    if (!match) return false;
    show(Number(match[1]) - 1, { scroll: !initial });
    return true;
  }

  /**
   * @param {Element | null} element where a key or touch began
   * @returns {boolean} whether it is a place that keeps its own arrow keys
   */
  function typing(element) {
    if (!element || element.nodeType !== 1) return false;
    var tag = element.tagName;
    return (
      tag === 'INPUT' ||
      tag === 'TEXTAREA' ||
      tag === 'SELECT' ||
      /** @type {HTMLElement} */ (element).isContentEditable === true ||
      (element.closest !== undefined &&
        element.closest('[contenteditable=""], [contenteditable="true"]') !==
          null)
    );
  }

  /**
   * @param {KeyboardEvent} event the key
   */
  function onKey(event) {
    if (event.defaultPrevented) return;
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) {
      return;
    }
    if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
    if (typing(/** @type {Element | null} */ (event.target)) || dialogOpen()) {
      return;
    }
    var forward = (event.key === 'ArrowRight') !== rtl();
    turn(at + (forward ? 1 : -1));
  }

  /**
   * @param {Element | null} element where a touch began
   * @returns {boolean} whether it began inside something that scrolls sideways
   */
  function inSideScroller(element) {
    for (
      var node = element;
      node && node !== prose && node.nodeType === 1;
      node = node.parentElement
    ) {
      if (node.scrollWidth > node.clientWidth) {
        var overflow = window.getComputedStyle(node).overflowX;
        if (overflow === 'auto' || overflow === 'scroll') return true;
      }
    }
    return false;
  }

  /** @type {{x: number, y: number} | null} */
  var swipe = null;

  /**
   * @param {TouchEvent} event the touch
   */
  function onTouchStart(event) {
    swipe = null;
    if (event.touches.length !== 1 || dialogOpen()) return;
    var target = /** @type {Element | null} */ (event.target);
    if (inSideScroller(target) || typing(target)) return;
    swipe = { x: event.touches[0].clientX, y: event.touches[0].clientY };
  }

  /**
   * @param {TouchEvent} event the touch
   */
  function onTouchEnd(event) {
    var start = swipe;
    swipe = null;
    if (!start || !event.changedTouches.length || dialogOpen()) return;
    var dx = event.changedTouches[0].clientX - start.x;
    var dy = event.changedTouches[0].clientY - start.y;
    if (Math.abs(dx) < SWIPE_MIN || Math.abs(dx) < SWIPE_RATIO * Math.abs(dy)) {
      return;
    }
    var forward = dx < 0 !== rtl();
    turn(at + (forward ? 1 : -1));
  }

  /**
   * @param {MouseEvent} event the click
   */
  function onClick(event) {
    if (event.defaultPrevented || event.button !== 0) return;
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) {
      return;
    }
    var node = /** @type {Element | null} */ (event.target);
    var link = node && node.closest ? node.closest('a[href^="#"]') : null;
    if (!link) return;
    var href = link.getAttribute('href') || '';
    if (href.length < 2) return;
    var id = href.slice(1);
    try {
      id = decodeURIComponent(id);
    } catch {
      return;
    }
    var target = document.getElementById(id);
    if (target) reveal(target);
  }

  /**
   * Leave the whole post visible and take the controls away.
   */
  function fail() {
    pages.forEach(function (page) {
      page.removeAttribute('hidden');
    });
    if (nav) nav.remove();
    pages = [];
  }

  /**
   * @param {Function} handler an event handler
   * @returns {EventListener} the handler, leaving the post whole when it throws
   */
  function guarded(handler) {
    return function (event) {
      try {
        handler(event);
      } catch {
        fail();
      }
    };
  }

  /**
   * @param {string} label a button's sentence
   * @param {number} step the page change it makes
   * @returns {HTMLButtonElement} the button
   */
  function button(label, step) {
    var node = document.createElement('button');
    node.type = 'button';
    node.className = 'g-btn';
    node.textContent = label;
    node.addEventListener(
      'click',
      guarded(function () {
        turn(at + step);
      }),
    );
    return node;
  }

  function start() {
    var first = document.querySelector('div.g-prose > ' + MARKER);
    if (!first) return;
    prose = /** @type {HTMLElement} */ (first.parentElement);
    pages = split(prose);
    if (pages.length < 2) {
      pages = [];
      return;
    }
    nav = document.createElement('div');
    nav.className = 'g-pagenav';
    previous = button(PREVIOUS, -1);
    next = button(NEXT, 1);
    status = document.createElement('span');
    status.setAttribute('aria-live', 'polite');
    nav.appendChild(previous);
    nav.appendChild(status);
    nav.appendChild(next);
    prose.insertBefore(nav, pages[pages.length - 1].nextSibling);
    pages.forEach(function (page, i) {
      page.addEventListener(
        'beforematch',
        guarded(function () {
          show(i, { address: true });
        }),
      );
    });
    document.addEventListener('keydown', guarded(onKey));
    document.addEventListener('click', guarded(onClick));
    document.addEventListener('touchstart', guarded(onTouchStart), {
      passive: true,
    });
    document.addEventListener('touchend', guarded(onTouchEnd), {
      passive: true,
    });
    document.addEventListener('touchcancel', function () {
      swipe = null;
    });
    window.addEventListener(
      'hashchange',
      guarded(function () {
        follow(false);
      }),
    );
    window.addEventListener(
      'beforeprint',
      guarded(function () {
        printing = true;
        paint();
      }),
    );
    window.addEventListener(
      'afterprint',
      guarded(function () {
        printing = false;
        paint();
      }),
    );
    show(0);
    follow(true);
  }

  try {
    start();
  } catch {
    fail();
  }
})();
