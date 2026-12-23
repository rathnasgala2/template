/**
 * The reading view's script, emitted by the renderer as
 * `assets/gala-reader-v1.js` on pages rendered with the book article layout
 * (the Reader composition). A same-origin external file (CSP
 * `script-src 'self'`), loaded with `defer`. Plain ES2020, no dependencies,
 * one IIFE.
 *
 * Without it the book layout is one scrolling column: the title, a quiet
 * author line, the whole post, then the page's other sections and footer. With
 * it the post becomes an e-reader screen: the title, the byline and the body
 * (footnotes and a short back matter last) are set in CSS columns inside a
 * fixed-height viewport and turned by translating the flow; nothing else is
 * on the screen but a footer line ("Page 3 of 8", a percentage). A tap on the
 * right three quarters goes forward, on the left quarter back, on the top
 * opens the menu (site name, contents, text size, Paper or Dark, More). The
 * keys, a swipe and two visually hidden buttons turn pages too. "Comments"
 * and "Subscribe" on the end page leave the paged view and show the page's own
 * sections as an ordinary page, with a "Back to the story" button.
 *
 * Paper and Dark drive the site's own colour-mode mechanism (the same storage
 * key and root attributes the site script uses). Text size and the last page
 * read are kept on the device in `localStorage`, guarded. The address is
 * `#page-N`, written on each turn and honoured on load unless it names an
 * element. If anything throws, the post is put back where it was and the page
 * is the no-script page. Its sentences come from `data-*` attributes on this
 * script's own tag. Styles are set only through the CSSOM. The script creates
 * only `g-reader*` structure classes (styled in the base layer) and reuses
 * `g-sr`, `g-btn` and `g-dek`.
 *
 * The page arithmetic (`countPages`, `pageAt`, `keepPlace`) is kept apart from
 * the measuring so that it can be tested with stubbed numbers.
 */

(function () {
  'use strict';

  var SCRIPT =
    document.currentScript ||
    document.querySelector('script[data-gala-reader-script]');
  var ROOT = document.documentElement;
  var STATE = 'data-gala-reader';
  var ADDRESS = /^page-(\d+)$/;
  var SIZES = [14, 15.5, 17, 19, 21, 24];
  var SIZE_DEFAULT = 2;
  var SIZE_KEY = 'gala:reader:size:v1';
  var PLACE_KEY = 'gala:reader:place:v1:';
  var PROGRESS_KEY = 'gala:reader:progress:v1:';
  var MODE_KEY = 'gala:appearance:color-mode:v1';
  var MODE_RESOLVED = 'data-gala-resolved-color-mode';
  var MODE_SELECTION = 'data-gala-color-mode-selection';
  var MODE_ALLOWED = 'data-gala-color-mode-allowed';
  var GUIDE_KEY = 'gala:reader:guide:v1';
  var GAP = 40;
  var SWIPE_MIN = 50;
  var SWIPE_RATIO = 2;
  var SWIPE_CLICK_MS = 450;
  var MENU_ZONE = 0.14;
  var BACK_ZONE = 0.25;
  var INTERACTIVE =
    'a[href], button, input, select, textarea, summary, label, audio, video, ' +
    'iframe, dialog, details > summary, [role="button"], [role="link"], ' +
    '[contenteditable=""], [contenteditable="true"], ' +
    '[tabindex]:not([tabindex="-1"]), figure.g-video, figure.g-diagram';

  /**
   * @param {string} name the attribute's name after `data-`
   * @param {string} fallback the sentence when the tag has none
   * @returns {string} the sentence
   */
  function say(name, fallback) {
    return (SCRIPT && SCRIPT.getAttribute('data-' + name)) || fallback;
  }

  var WORDS = {
    previous: say('reader-previous', 'Previous'),
    next: say('reader-next', 'Next'),
    status: say('reader-status', 'Page {current} of {total}'),
    contents: say('reader-contents', 'Contents'),
    textSize: say('reader-text-size', 'Text size'),
    textScreen: say('reader-text-screen', 'Text and screen'),
    smaller: say('reader-smaller', 'Smaller text'),
    larger: say('reader-larger', 'Larger text'),
    screen: say('reader-screen', 'Screen'),
    paper: say('reader-paper', 'Paper'),
    dark: say('reader-dark', 'Dark'),
    more: say('reader-more', 'More'),
    comments: say('reader-comments', 'Comments'),
    subscribe: say('reader-subscribe', 'Subscribe'),
    menu: say('reader-menu', 'Menu'),
    guideTop: say('reader-guide-top', 'Top: the menu'),
    guideTopHint: say(
      'reader-guide-top-hint',
      'Contents, text size, back to the site',
    ),
    guideLeft: say('reader-guide-left', 'Left edge'),
    guideLeftHint: say('reader-guide-left-hint', 'back a page'),
    guideRest: say('reader-guide-rest', 'Anywhere else'),
    guideRestHint: say('reader-guide-rest-hint', 'next page'),
    guideStart: say('reader-guide-start', 'Tap anywhere to start reading'),
    back: say('reader-back', 'Back to the story'),
  };

  // ---- the page arithmetic: pure, no DOM -----------------------------------

  /**
   * @param {number} extent the distance from the flow's start edge to the end
   *   edge of its last box
   * @param {number} step one page's advance (column width plus gap)
   * @param {number} gap the gap between columns
   * @returns {number} how many pages the flow holds (at least one)
   */
  function countPages(extent, step, gap) {
    if (!(step > 0)) return 1;
    return Math.max(1, Math.round((extent + gap) / step));
  }

  /**
   * @param {number} offset the distance from the flow's start edge to an
   *   element's start edge
   * @param {number} step one page's advance
   * @returns {number} the page (from zero) that holds the element's start
   */
  function pageAt(offset, step) {
    if (!(step > 0)) return 0;
    return Math.max(0, Math.floor((offset + 2) / step));
  }

  /**
   * Keep the reader's place, by proportion, when the page count changes.
   *
   * @param {number} page the page now (from zero)
   * @param {number} before how many pages there were
   * @param {number} after how many pages there are
   * @returns {number} the page to show
   */
  function keepPlace(page, before, after) {
    var fraction = before > 1 ? page / (before - 1) : 0;
    return Math.max(0, Math.min(after - 1, Math.round(fraction * (after - 1))));
  }

  /**
   * @param {number} x the pointer's distance from the screen's start, 0 to 1
   *   of its width, counted from the left
   * @param {number} y the pointer's distance from the top, 0 to 1
   * @param {boolean} rtl whether the post reads right to left
   * @returns {'menu' | 'back' | 'forward'} what a tap there does
   */
  function zoneOf(x, y, rtl) {
    if (y < MENU_ZONE) return 'menu';
    var back = rtl ? x > 1 - BACK_ZONE : x < BACK_ZONE;
    return back ? 'back' : 'forward';
  }

  // ---- state ---------------------------------------------------------------

  /** @type {HTMLElement | null} */
  var article = null;
  /** @type {HTMLElement | null} */
  var flow = null;
  /** @type {HTMLElement | null} */
  var reader = null;
  /** @type {HTMLElement | null} */
  var viewport = null;
  /** @type {HTMLElement | null} */
  var page_ = null;
  /** @type {HTMLElement | null} */
  var where = null;
  /** @type {HTMLElement | null} */
  var percent = null;
  /** @type {HTMLElement | null} */
  var live = null;
  /** @type {HTMLElement | null} */
  var menu = null;
  /** @type {HTMLElement | null} */
  var endPage = null;
  /** @type {HTMLElement | null} */
  var backBar = null;
  /** @type {HTMLButtonElement | null} */
  var smallerButton = null;
  /** @type {HTMLButtonElement | null} */
  var largerButton = null;
  /** @type {HTMLButtonElement | null} */
  var paperButton = null;
  /** @type {HTMLButtonElement | null} */
  var darkButton = null;
  /** @type {HTMLAnchorElement | null} */
  var moreLink = null;
  /** @type {HTMLButtonElement | null} */
  var previousButton = null;
  /** @type {HTMLButtonElement | null} */
  var nextButton = null;
  /** @type {HTMLElement | null} */
  var contentsList = null;
  /** @type {{node: Node, parent: Node, next: Node | null}[]} */
  var moved = [];
  /** @type {ResizeObserver | null} */
  var observer = null;
  var page = 0;
  var pages = 1;
  var step = 1;
  var width = 0;
  var height = 0;
  var sizeIndex = SIZE_DEFAULT;
  var failed = false;
  var started = false;
  var lastSwipe = 0;
  /** @type {Element | null} */
  var returnFocus = null;
  var announce = false;
  /** @type {HTMLElement | null} */
  var guide = null;

  // ---- small helpers -------------------------------------------------------

  /**
   * @param {string} tag the element name
   * @param {string} [className] its classes
   * @param {string} [text] its text
   * @returns {HTMLElement} a new element
   */
  function make(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  /**
   * @param {string} label the button's text
   * @param {string} [className] its classes
   * @returns {HTMLButtonElement} a button
   */
  function button(label, className) {
    var node = /** @type {HTMLButtonElement} */ (
      make('button', className, label)
    );
    node.type = 'button';
    return node;
  }

  /**
   * @param {string} key the storage key
   * @returns {string | null} the stored text, or null when none or blocked
   */
  function stored(key) {
    try {
      return window.localStorage.getItem(key);
    } catch {
      return null;
    }
  }

  /**
   * @param {string} key the storage key
   * @param {string} value the text to keep
   */
  function keep(key, value) {
    try {
      window.localStorage.setItem(key, value);
    } catch {
      // Storage blocked: the choice simply does not persist.
    }
  }

  /**
   * @returns {boolean} whether the post reads right to left
   */
  function rtl() {
    return (
      flow !== null &&
      typeof window.getComputedStyle === 'function' &&
      window.getComputedStyle(flow).direction === 'rtl'
    );
  }

  /**
   * @returns {boolean} whether a native dialog (search, a diagram) is open
   */
  function dialogOpen() {
    return document.querySelector('dialog[open]') !== null;
  }

  /**
   * @param {Element | null} element where a key or a touch began
   * @returns {boolean} whether it is a place that keeps its own keys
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
   * @param {Element | null} element where a tap began
   * @returns {boolean} whether it is (inside) an element with its own job
   */
  function interactive(element) {
    if (
      element === null ||
      element.nodeType !== 1 ||
      element.closest === undefined
    ) {
      return false;
    }
    var hit = element.closest(INTERACTIVE);
    // The reading view itself is focusable; it is not an element with a job.
    return hit !== null && hit !== reader;
  }

  /**
   * @param {Element | null} element where a touch began
   * @returns {boolean} whether it began inside something that scrolls sideways
   */
  function inSideScroller(element) {
    for (
      var node = element;
      node && node !== reader && node.nodeType === 1;
      node = node.parentElement
    ) {
      if (node.scrollWidth > node.clientWidth) {
        var overflow = window.getComputedStyle(node).overflowX;
        if (overflow === 'auto' || overflow === 'scroll') return true;
      }
    }
    return false;
  }

  /**
   * @param {string} text a sentence with `{current}` and `{total}`
   * @returns {string} the sentence for the page now
   */
  function statusText(text) {
    return text
      .replace('{current}', String(page + 1))
      .replace('{total}', String(pages));
  }

  /**
   * @returns {string} the key this post's furthest page is kept under: the
   *   post's own path, without a trailing slash or `index.html`, so the
   *   library finds it from the post's link
   */
  function progressKey() {
    return PROGRESS_KEY + ownPath();
  }

  /**
   * @param {string | null} href a link's own text (never its resolved form)
   * @returns {string} its site path, without origin, query, hash, trailing
   *   slash or `index.html`; no document address is needed
   */
  function sitePath(href) {
    return String(href || '')
      .replace(/^[a-z][a-z0-9+.-]*:\/\/[^/]*/i, '')
      .replace(/[?#].*$/, '')
      .replace(/\/index\.html$/, '')
      .replace(/\/+$/, '');
  }

  /**
   * @returns {string} this post's site path: the one its own markup carries,
   *   else its canonical link, else (only on a page with a real address) the
   *   address. A frame with no address (`about:srcdoc`) still has a key.
   */
  function ownPath() {
    var marked = article && article.getAttribute('data-path');
    if (marked) return sitePath(marked);
    var canonical = document.querySelector('link[rel="canonical"]');
    if (canonical) return sitePath(canonical.getAttribute('href'));
    try {
      return sitePath(window.location.pathname);
    } catch {
      return '';
    }
  }

  /**
   * @returns {boolean} whether this is the App's preview frame: the preview
   *   runtime's own data block is in the page
   */
  function inPreview() {
    return (
      document.querySelector(
        'script[type="application/json"][data-gala-preview-data]',
      ) !== null
    );
  }

  /**
   * Keep the furthest page this device has read of the post, and how many
   * pages the post had then, for the library's state column.
   */
  function recordProgress() {
    if (inPreview()) return;
    var furthest = page;
    var text = stored(progressKey());
    if (text) {
      try {
        var old = JSON.parse(text);
        if (typeof old.furthest === 'number' && typeof old.pages === 'number') {
          furthest = Math.max(page, keepPlace(old.furthest, old.pages, pages));
        }
      } catch {
        // An unreadable row is replaced.
      }
    }
    keep(progressKey(), JSON.stringify({ furthest: furthest, pages: pages }));
  }

  /**
   * @returns {string} a cheap mark of the post's text: its length and a short
   *   hash of its first and last characters; it changes when the post does
   *   and not with the window or the text size
   */
  function contentMarker() {
    var text = /** @type {HTMLElement} */ (flow).textContent || '';
    var sample = text.slice(0, 200) + '|' + text.slice(-200);
    var hash = 5381;
    for (var i = 0; i < sample.length; i += 1) {
      hash = ((hash * 33) ^ sample.charCodeAt(i)) >>> 0;
    }
    return text.length + ':' + hash.toString(36);
  }

  /**
   * @returns {string} the key this post's place is kept under
   */
  function placeKey() {
    return PLACE_KEY + ownPath();
  }

  // ---- measuring (the only code that reads layout) -------------------------

  /**
   * @param {Element} element an element of the flow
   * @returns {number} its start edge's distance from the flow's start edge
   */
  function offsetOf(element) {
    var a = element.getBoundingClientRect();
    var f = /** @type {HTMLElement} */ (flow).getBoundingClientRect();
    return rtl() ? f.right - a.right : a.left - f.left;
  }

  /**
   * @param {Element} element the flow's last box
   * @returns {number} its end edge's distance from the flow's start edge
   */
  function extentOf(element) {
    var a = element.getBoundingClientRect();
    var f = /** @type {HTMLElement} */ (flow).getBoundingClientRect();
    return rtl() ? f.right - a.left : a.right - f.left;
  }

  /**
   * @param {Element} element an element of the flow
   * @returns {number} the page that holds it
   */
  function pageOfElement(element) {
    return Math.min(pages - 1, pageAt(offsetOf(element), step));
  }

  /**
   * Keep a block that is taller than a page inside one: an image is limited
   * in height, a long table, code block or card scrolls inside its own box.
   *
   * A picture is limited by what shares its authored page (the span between
   * two forced breaks): the page's other content is measured in one column
   * and the picture gets the height left, so a picture and its short text
   * stay on one screen page. The share never falls below a third of the page
   * (a picture is never a stamp); when the text is too long for that, the
   * picture keeps the old limit of 78% of the page and the page splits.
   */
  function fitTall() {
    var limit = height;
    var f = /** @type {HTMLElement} */ (flow);
    /** @type {HTMLElement[][]} */
    var segments = [];
    /** @type {HTMLElement[]} */
    var current = [];
    Array.prototype.forEach.call(
      f.children,
      function (/** @type {HTMLElement} */ node) {
        if (node.matches(FORCED)) {
          if (current.length) segments.push(current);
          current = node.matches('figure.g-pagebreak') ? [] : [node];
        } else {
          current.push(node);
        }
      },
    );
    if (current.length) segments.push(current);
    /**
     * @param {HTMLElement[]} nodes the segment
     * @returns {HTMLElement[]} its pictures (a video card's poster is the card's)
     */
    var picturesOf = function (nodes) {
      /** @type {HTMLElement[]} */
      var found = [];
      nodes.forEach(function (node) {
        if (node.matches('img, video')) found.push(node);
        Array.prototype.forEach.call(
          node.querySelectorAll('img, video'),
          function (/** @type {HTMLElement} */ picture) {
            if (!picture.closest('.g-block')) found.push(picture);
          },
        );
      });
      return found;
    };
    segments.forEach(function (segment) {
      var head = segment[0];
      if (head.matches('h1, h2')) {
        head.style.paddingTop = picturesOf(segment).length ? '4%' : '';
      }
    });
    // Measure in one column, where a block's box is whole.
    f.style.columnWidth = 'auto';
    f.style.columnCount = '1';
    f.style.height = 'auto';
    var caps = segments.map(function (segment) {
      var pictures = picturesOf(segment);
      if (!pictures.length) return null;
      pictures.forEach(function (picture) {
        picture.style.maxHeight = '';
      });
      var first = segment[0].getBoundingClientRect();
      var last = segment[segment.length - 1].getBoundingClientRect();
      var own = 0;
      pictures.forEach(function (picture) {
        own += picture.getBoundingClientRect().height;
      });
      // The usual limit of each picture: 78% of the page, shared by a gallery.
      var usual = pictures.map(function (picture) {
        var gallery = picture.closest('.g-gallery');
        var count = gallery
          ? Math.max(1, gallery.querySelectorAll('img').length)
          : 1;
        return Math.max(48, Math.floor((limit * 0.78) / count));
      });
      var wanted = usual.reduce(function (sum, value) {
        return sum + value;
      }, 0);
      var room = limit - Math.max(0, last.bottom - first.top - own) - 2;
      // Shrink them in proportion to fit the page, but never below 35/78 of
      // the usual limit: with that much text the page splits as before.
      var scale = Math.min(1, room / wanted);
      return scale >= 0.35 / 0.78
        ? usual.map(function (value) {
            return Math.max(48, Math.floor(value * scale));
          })
        : usual;
    });
    f.style.columnCount = '';
    f.style.columnWidth = width + 'px';
    f.style.height = height + 'px';
    segments.forEach(function (segment, index) {
      var cap = caps[index];
      if (cap === null) return;
      picturesOf(segment).forEach(function (picture, n) {
        picture.style.maxHeight = /** @type {number[]} */ (cap)[n] + 'px';
        picture.style.objectFit = 'contain';
        picture.style.width = 'auto';
        picture.style.maxWidth = '100%';
      });
    });
    Array.prototype.forEach.call(
      f.querySelectorAll('pre, table, figure'),
      function (/** @type {HTMLElement} */ node) {
        node.style.maxHeight = '';
        node.style.overflowY = '';
        if (node.getBoundingClientRect().height > limit) {
          node.style.maxHeight = Math.floor(limit * 0.92) + 'px';
          node.style.overflowY = 'auto';
          node.style.breakInside = 'avoid';
          if (node.tagName === 'TABLE') node.style.display = 'block';
        }
      },
    );
  }

  /**
   * @returns {boolean} whether the browser cannot force a column break
   *   (`break-before: column` is unknown to it, as it is to Firefox); a
   *   browser that cannot tell is taken to support it
   */
  function lacksColumnBreaks() {
    try {
      return (
        typeof CSS !== 'undefined' &&
        typeof CSS.supports === 'function' &&
        !CSS.supports('break-before', 'column')
      );
    } catch {
      return false;
    }
  }

  /**
   * The elements the reader stylesheet forces onto a new column
   * (`break-before: column`); `test/reader-script.test.js` pins this list to
   * the stylesheet's.
   */
  var FORCED = 'figure.g-pagebreak, h2';
  var SPACER = 'data-gala-reader-spacer';

  /**
   * @returns {HTMLElement[]} the spacers this script put in the flow
   */
  function spacers() {
    return Array.prototype.slice.call(
      /** @type {HTMLElement} */ (flow).querySelectorAll('[' + SPACER + ']'),
    );
  }

  /**
   * Take away what `forceBreaks` added: the spacers and the markers' heights.
   */
  function clearBreaks() {
    spacers().forEach(function (spacer) {
      if (spacer.parentNode) spacer.parentNode.removeChild(spacer);
    });
    Array.prototype.forEach.call(
      /** @type {HTMLElement} */ (flow).querySelectorAll('figure.g-pagebreak'),
      function (/** @type {HTMLElement} */ mark) {
        mark.style.height = '';
      },
    );
  }

  /**
   * Start a new page at each forced break in a browser that ignores
   * `break-before: column`. A page break marker (empty) is given the height
   * left in its column; any other element (a heading) gets an
   * empty spacer of that height before it, so its own box is not changed. An
   * element already at the top of a column (after a marker, or after a full
   * page) needs none, so a marker followed by a heading breaks once. The
   * elements are measured in turn, because each one moves the text after it.
   */
  function forceBreaks() {
    clearBreaks();
    if (!lacksColumnBreaks()) return;
    var f = /** @type {HTMLElement} */ (flow);
    var marks = Array.prototype.slice.call(f.querySelectorAll(FORCED));
    marks.forEach(function (/** @type {HTMLElement} */ node) {
      var y = node.getBoundingClientRect().top - f.getBoundingClientRect().top;
      if (!(y > 1 && y < height)) return;
      if (node.matches('figure.g-pagebreak')) {
        node.style.height = Math.max(0, Math.floor(height - y)) + 'px';
        return;
      }
      var spacer = document.createElement('div');
      spacer.setAttribute(SPACER, '');
      spacer.setAttribute('aria-hidden', 'true');
      spacer.style.height = Math.max(0, Math.floor(height - y)) + 'px';
      spacer.style.margin = '0';
      spacer.style.padding = '0';
      spacer.style.border = '0';
      /** @type {Node} */ (node.parentNode).insertBefore(spacer, node);
    });
  }

  /**
   * Lay the flow out in columns one viewport wide and count the pages.
   *
   * @returns {boolean} whether it could (the view may be hidden)
   */
  function measure() {
    var v = /** @type {HTMLElement} */ (viewport);
    var f = /** @type {HTMLElement} */ (flow);
    if (!(v.clientWidth > 0) || !(v.clientHeight > 0)) return false;
    // The box's exact size: a rounded width would add its error to every page.
    var box = v.getBoundingClientRect();
    width = box.width > 0 ? box.width : v.clientWidth;
    height = box.height > 0 ? box.height : v.clientHeight;
    step = width + GAP;
    f.style.transform = 'none';
    f.style.height = height + 'px';
    f.style.columnWidth = width + 'px';
    f.style.columnGap = GAP + 'px';
    clearBreaks();
    fitTall();
    forceBreaks();
    var last = f.lastElementChild;
    pages = last ? countPages(extentOf(last), step, GAP) : 1;
    return true;
  }

  // ---- painting ------------------------------------------------------------

  /**
   * Show the current page: translate the flow, write the footer line and tell
   * assistive technology.
   */
  function paint() {
    page = Math.max(0, Math.min(pages - 1, page));
    var shift = page * step;
    /** @type {HTMLElement} */ (flow).style.transform =
      'translateX(' + (rtl() ? shift : -shift) + 'px)';
    var text = statusText(WORDS.status);
    /** @type {HTMLElement} */ (where).textContent = text;
    /** @type {HTMLElement} */ (percent).textContent =
      Math.round(((page + 1) / pages) * 100) + '%';
    if (announce) /** @type {HTMLElement} */ (live).textContent = text;
    if (previousButton) previousButton.disabled = page === 0;
    if (nextButton) nextButton.disabled = page === pages - 1;
  }

  /**
   * Write `#page-N` (page 1 clears the hash) without adding a history entry,
   * and keep the place on this device.
   */
  function remember() {
    try {
      var base = window.location.pathname + window.location.search;
      window.history.replaceState(
        window.history.state,
        '',
        page === 0 ? base : '#page-' + (page + 1),
      );
    } catch {
      // A frame that may not rewrite its address keeps the page as it is.
    }
    if (inPreview()) return;
    keep(
      placeKey(),
      JSON.stringify({ page: page, pages: pages, marker: contentMarker() }),
    );
    recordProgress();
  }

  /**
   * @param {number} index the page to go to, clamped
   * @param {boolean} [quiet] true to leave the address and the memory alone
   */
  function go(index, quiet) {
    var before = page;
    page = Math.max(0, Math.min(pages - 1, index));
    announce = true;
    paint();
    if (!quiet && page !== before) remember();
  }

  /**
   * Re-paginate (the viewport, the text size or the fonts changed) and keep
   * the reader's place by proportion.
   *
   * @param {boolean} [keepFraction] false on the first layout
   */
  function layout(keepFraction) {
    if (failed || ROOT.getAttribute(STATE) !== 'on') return;
    var before = pages;
    if (!measure()) return;
    if (keepFraction) page = keepPlace(page, before, pages);
    paint();
    if (contentsList && !(/** @type {HTMLElement} */ (menu).hidden)) {
      fillContents();
    }
    if (moreLink && endPage) {
      moreLink.setAttribute('href', '#page-' + (pageOfElement(endPage) + 1));
    }
  }

  // ---- the menu ------------------------------------------------------------

  /**
   * @returns {boolean} whether the menu is showing
   */
  function menuOpen() {
    return menu !== null && !menu.hidden;
  }

  /**
   * @param {string} name which panel (`contents` or `type`)
   * @returns {HTMLElement | null} the panel
   */
  function panelOf(name) {
    return /** @type {HTMLElement} */ (menu).querySelector(
      '[data-panel="' + name + '"]',
    );
  }

  /**
   * Open one panel and close the other (a second press closes it).
   *
   * @param {string} name which panel
   */
  function togglePanel(name) {
    ['contents', 'type'].forEach(function (key) {
      var panel = /** @type {HTMLElement} */ (panelOf(key));
      var opener = /** @type {HTMLElement} */ (
        /** @type {HTMLElement} */ (menu).querySelector(
          '[data-opens="' + key + '"]',
        )
      );
      var open = key === name && panel.hidden;
      panel.hidden = !open;
      opener.setAttribute('aria-expanded', String(open));
    });
    if (name === 'contents') fillContents();
  }

  function openMenu() {
    if (!menu || menuOpen()) return;
    returnFocus = document.activeElement;
    menu.hidden = false;
    var first = menu.querySelector('a, button');
    if (first) /** @type {HTMLElement} */ (first).focus();
  }

  /**
   * @param {boolean} [restore] whether focus goes back to where it was
   */
  function closeMenu(restore) {
    if (!menu || !menuOpen()) return;
    var box = menu;
    box.hidden = true;
    ['contents', 'type'].forEach(function (key) {
      /** @type {HTMLElement} */ (panelOf(key)).hidden = true;
      /** @type {HTMLElement} */ (
        box.querySelector('[data-opens="' + key + '"]')
      ).setAttribute('aria-expanded', 'false');
    });
    if (restore !== false) {
      var target = /** @type {HTMLElement | null} */ (returnFocus);
      returnFocus = null;
      var back =
        target && document.contains(target) && target !== document.body
          ? target
          : reader;
      if (back) back.focus({ preventScroll: true });
    }
  }

  /**
   * The contents: the title and each `h2`, each with its page number.
   */
  function fillContents() {
    if (!contentsList || !flow) return;
    contentsList.textContent = '';
    var rows = [];
    var title = flow.querySelector('h1');
    if (title) rows.push(title);
    Array.prototype.forEach.call(flow.querySelectorAll('h2'), function (h) {
      rows.push(h);
    });
    rows.forEach(function (heading) {
      var item = make('li');
      var entry = button('');
      var name = make('span', '', heading.textContent || '');
      var target = pageOfElement(heading);
      var number = make('span', '', String(target + 1));
      entry.appendChild(name);
      entry.appendChild(number);
      entry.addEventListener(
        'click',
        guarded(function (/** @type {Event} */ event) {
          event.stopPropagation();
          closeMenu();
          go(target);
        }),
      );
      item.appendChild(entry);
      /** @type {HTMLElement} */ (contentsList).appendChild(item);
    });
  }

  // ---- text size and screen ------------------------------------------------

  /**
   * @param {number} index the step in {@link SIZES}
   * @param {boolean} [relayout] whether to re-paginate
   */
  function setSize(index, relayout) {
    sizeIndex = Math.max(0, Math.min(SIZES.length - 1, index));
    /** @type {HTMLElement} */ (reader).style.fontSize =
      SIZES[sizeIndex] + 'px';
    if (smallerButton) smallerButton.disabled = sizeIndex === 0;
    if (largerButton) largerButton.disabled = sizeIndex === SIZES.length - 1;
    if (relayout) {
      keep(SIZE_KEY, String(sizeIndex));
      layout(true);
    }
  }

  /**
   * @returns {'light' | 'dark'} the colour mode the page shows now
   */
  function currentMode() {
    return ROOT.getAttribute(MODE_RESOLVED) === 'dark' ? 'dark' : 'light';
  }

  /**
   * Use the site's colour-mode mechanism: the same stored choice and the same
   * root attributes its own toggle writes, so the choice holds on every page.
   *
   * @param {'light' | 'dark'} mode the mode
   */
  function setMode(mode) {
    keep(MODE_KEY, mode);
    ROOT.setAttribute(MODE_SELECTION, mode);
    ROOT.setAttribute(MODE_RESOLVED, mode);
    syncMode();
  }

  function syncMode() {
    var mode = currentMode();
    if (paperButton) {
      paperButton.setAttribute('aria-pressed', String(mode === 'light'));
    }
    if (darkButton) {
      darkButton.setAttribute('aria-pressed', String(mode === 'dark'));
    }
  }

  /**
   * @returns {boolean} whether the author lets the reader choose both modes
   */
  function bothModesAllowed() {
    var listed = (ROOT.getAttribute(MODE_ALLOWED) || '').split(' ');
    return (
      listed.join('') === '' ||
      (listed.indexOf('light') !== -1 && listed.indexOf('dark') !== -1)
    );
  }

  // ---- finding a place -----------------------------------------------------

  /**
   * Turn to the page that holds an element.
   *
   * @param {Element} target an element of the flow
   */
  function reveal(target) {
    go(pageOfElement(target));
  }

  /**
   * @param {string} raw a hash without its `#`
   * @returns {string} it decoded
   */
  function decode(raw) {
    try {
      return decodeURIComponent(raw);
    } catch {
      return raw;
    }
  }

  /**
   * Follow the address: a real element id first, then `#page-N`.
   *
   * @param {boolean} initial whether this is the load
   * @returns {boolean} whether the address named something here
   */
  function follow(initial) {
    var raw = '';
    try {
      raw = window.location.hash.slice(1);
    } catch {
      // A frame with no address has no hash.
    }
    if (raw === '') return false;
    var id = decode(raw);
    var target = document.getElementById(id);
    if (target && /** @type {HTMLElement} */ (flow).contains(target)) {
      go(pageOfElement(target), initial);
      return true;
    }
    var match = ADDRESS.exec(id);
    if (!match) return false;
    go(Number(match[1]) - 1, initial);
    return true;
  }

  /**
   * @returns {boolean} whether a remembered place was reopened
   */
  function reopen() {
    if (inPreview()) return false;
    var text = stored(placeKey());
    if (!text) return false;
    try {
      var saved = JSON.parse(text);
      if (typeof saved.page !== 'number' || typeof saved.pages !== 'number') {
        return false;
      }
      // A place kept for other text (an edited post, or a value written
      // before there was a marker) is not this post's place; a finished book
      // opens at its first page.
      if (saved.marker !== contentMarker()) return false;
      if (saved.page >= saved.pages - 1) return false;
      page = keepPlace(saved.page, saved.pages, pages);
      return true;
    } catch {
      return false;
    }
  }

  // ---- the other sections --------------------------------------------------

  /**
   * Leave the paged view and show the page's own sections as an ordinary
   * page, scrolled to one of them.
   *
   * @param {Element | null} target the section to scroll to
   */
  function showMore(target) {
    closeMenu(false);
    ROOT.setAttribute(STATE, 'more');
    if (!backBar) {
      backBar = make('div', 'g-reader-back');
      var back = button(WORDS.back, 'g-btn');
      back.addEventListener(
        'click',
        guarded(function () {
          backToStory();
        }),
      );
      backBar.appendChild(back);
    }
    document.body.insertBefore(backBar, document.body.firstChild);
    if (target) target.scrollIntoView();
    else window.scrollTo(0, 0);
  }

  function backToStory() {
    ROOT.setAttribute(STATE, 'on');
    if (backBar && backBar.parentNode) backBar.parentNode.removeChild(backBar);
    window.scrollTo(0, 0);
    layout(true);
    /** @type {HTMLElement} */ (reader).focus({ preventScroll: true });
  }

  // ---- events --------------------------------------------------------------

  /**
   * @param {Function} handler an event handler
   * @returns {EventListener} the handler, leaving the post whole when it throws
   */
  function guarded(handler) {
    return function (event) {
      if (failed) return;
      try {
        handler(event);
      } catch {
        fail();
      }
    };
  }

  /**
   * @param {number} by pages forward (or back, when negative)
   */
  function turn(by) {
    go(page + by);
  }

  /**
   * @param {MouseEvent} event the click
   */
  function onClick(event) {
    if (ROOT.getAttribute(STATE) !== 'on') return;
    if (event.defaultPrevented || event.button !== 0) return;
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) {
      return;
    }
    var target = /** @type {Element | null} */ (event.target);
    if (guideOpen()) {
      endGuide();
      return;
    }
    var box = /** @type {HTMLElement} */ (menu);
    if (target && box.contains(target)) return;
    if (menuOpen()) {
      closeMenu();
      if (!interactive(target)) return;
    }
    if (Date.now() - lastSwipe < SWIPE_CLICK_MS) return;
    var link = target && target.closest ? target.closest('a[href^="#"]') : null;
    if (link) {
      var id = decode((link.getAttribute('href') || '').slice(1));
      var place = id === '' ? null : document.getElementById(id);
      if (place && /** @type {HTMLElement} */ (flow).contains(place)) {
        event.preventDefault();
        reveal(place);
      }
      return;
    }
    if (interactive(target)) return;
    // Up and down are the screen's; left and right are the page's: on a wide
    // screen everything left of the page's first quarter goes back, and
    // everything right of it goes forward.
    var rect = /** @type {HTMLElement} */ (reader).getBoundingClientRect();
    var column = /** @type {HTMLElement} */ (page_).getBoundingClientRect();
    var zone = zoneOf(
      (event.clientX - column.left) / column.width,
      (event.clientY - rect.top) / rect.height,
      rtl(),
    );
    if (zone === 'menu') openMenu();
    else if (zone === 'back') turn(-1);
    else turn(1);
  }

  /**
   * A link to a place in the post goes to the page that holds it.
   *
   * @param {MouseEvent} event the click
   */
  function onPostLink(event) {
    if (ROOT.getAttribute(STATE) !== 'on' || event.button !== 0) return;
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) {
      return;
    }
    var target = /** @type {Element | null} */ (event.target);
    var link = target && target.closest ? target.closest('a[href^="#"]') : null;
    if (!link || !(/** @type {HTMLElement} */ (flow).contains(link))) return;
    var id = decode((link.getAttribute('href') || '').slice(1));
    var place = id === '' ? null : document.getElementById(id);
    if (!place || !(/** @type {HTMLElement} */ (flow).contains(place))) return;
    event.preventDefault();
    event.stopPropagation();
    reveal(place);
  }

  /**
   * @param {KeyboardEvent} event the key
   */
  function onKey(event) {
    if (ROOT.getAttribute(STATE) !== 'on' || event.defaultPrevented) return;
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    var target = /** @type {Element | null} */ (event.target);
    if (event.key === 'Escape') {
      if (menuOpen()) {
        event.preventDefault();
        closeMenu();
      }
      return;
    }
    if (guideOpen() || typing(target) || dialogOpen()) return;
    var inMenu =
      target !== null && /** @type {HTMLElement} */ (menu).contains(target);
    if (inMenu) return;
    var onButton = target !== null && interactive(target);
    var flip = rtl();
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      turn(flip ? -1 : 1);
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      turn(flip ? 1 : -1);
    } else if (event.key === 'PageDown' || (event.key === ' ' && !onButton)) {
      event.preventDefault();
      turn(event.shiftKey && event.key === ' ' ? -1 : 1);
    } else if (event.key === 'PageUp') {
      event.preventDefault();
      turn(-1);
    } else if (
      event.key === 'Enter' &&
      !onButton &&
      (target === reader || target === document.body || target === null)
    ) {
      event.preventDefault();
      if (menuOpen()) closeMenu();
      else openMenu();
    }
  }

  /** @type {{x: number, y: number} | null} */
  var swipe = null;

  /**
   * @param {TouchEvent} event the touch
   */
  function onTouchStart(event) {
    swipe = null;
    if (ROOT.getAttribute(STATE) !== 'on' || menuOpen() || guideOpen()) return;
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
    if (!start || !event.changedTouches.length || menuOpen()) return;
    var dx = event.changedTouches[0].clientX - start.x;
    var dy = event.changedTouches[0].clientY - start.y;
    if (Math.abs(dx) < SWIPE_MIN || Math.abs(dx) < SWIPE_RATIO * Math.abs(dy)) {
      return;
    }
    lastSwipe = Date.now();
    turn(dx < 0 !== rtl() ? 1 : -1);
  }

  // ---- building the reading view -------------------------------------------

  /**
   * Move a node and remember where it was, to put it back if anything fails.
   *
   * @param {Node} node the node
   * @param {Node} parent its new parent
   * @param {Node | null} before the sibling it goes before
   */
  function relocate(node, parent, before) {
    if (node.parentNode) {
      moved.push({
        node: node,
        parent: node.parentNode,
        next: node.nextSibling,
      });
    }
    parent.insertBefore(node, before);
  }

  /**
   * @param {string} selector what to look for in the page's footer legal list
   * @returns {HTMLAnchorElement | null} the link, if the site has it
   */
  function legalLink(selector) {
    var links = document.querySelectorAll('.g-footer-legal a[href]');
    for (var i = 0; i < links.length; i += 1) {
      var path = sitePath(links[i].getAttribute('href'));
      if (new RegExp('/' + selector + '(\\.html)?$').test(path)) {
        return /** @type {HTMLAnchorElement} */ (links[i]);
      }
    }
    return null;
  }

  /**
   * @returns {{href: string, label: string, name: string} | null} the way
   *   back to the site's home, written as the site's name
   */
  function homeLink() {
    var brand = document.querySelector('header a.g-brand');
    if (!brand) return null;
    var named = brand.querySelector('.g-brand-name');
    var name = ((named && named.textContent) || brand.textContent || '').trim();
    return {
      href: brand.getAttribute('href') || '/',
      label: (rtl() ? '\u203A ' : '\u2039 ') + name,
      name: name,
    };
  }

  /**
   * @returns {boolean} whether the first-time guide is showing
   */
  function guideOpen() {
    return guide !== null && !guide.hidden;
  }

  function endGuide() {
    if (!guide) return;
    guide.hidden = true;
    /** @type {HTMLElement} */ (reader).focus({ preventScroll: true });
  }

  /**
   * @returns {HTMLElement} the guide that marks the three tap zones
   */
  function buildGuide() {
    var box = make('div', 'g-reader-guide');
    box.setAttribute('role', 'button');
    box.setAttribute('tabindex', '0');
    box.setAttribute('aria-label', WORDS.guideStart);
    /**
     * @param {string} name the zone's name
     * @param {string} hint what a tap there does
     * @returns {HTMLElement} one marked zone
     */
    function zone(name, hint) {
      var cell = make('div', 'g-reader-zone');
      var text = make('span', '', name);
      text.appendChild(make('small', '', hint));
      cell.appendChild(text);
      return cell;
    }
    var rest = make('div', 'g-reader-zones');
    var left = zone(WORDS.guideLeft, WORDS.guideLeftHint);
    var other = zone(WORDS.guideRest, WORDS.guideRestHint);
    if (rtl()) {
      rest.appendChild(other);
      rest.appendChild(left);
      rest.setAttribute('data-mirrored', '');
    } else {
      rest.appendChild(left);
      rest.appendChild(other);
    }
    box.appendChild(zone(WORDS.guideTop, WORDS.guideTopHint));
    box.appendChild(rest);
    box.appendChild(make('p', '', WORDS.guideStart));
    box.addEventListener(
      'click',
      guarded(function (/** @type {Event} */ event) {
        event.stopPropagation();
        endGuide();
      }),
    );
    box.addEventListener(
      'keydown',
      guarded(function (/** @type {KeyboardEvent} */ event) {
        if (
          event.key === 'Enter' ||
          event.key === ' ' ||
          event.key === 'Escape'
        ) {
          event.preventDefault();
          event.stopPropagation();
          endGuide();
        }
      }),
    );
    return box;
  }

  /**
   * @returns {HTMLElement} the quiet line at the top: the way back to the
   *   site's home, and the menu
   */
  function buildHead() {
    var head = make('div', 'g-reader-head');
    var home = homeLink();
    if (home) {
      var link = make('a', 'g-reader-home', home.label);
      link.setAttribute('href', home.href);
      head.appendChild(link);
    } else {
      head.appendChild(make('span'));
    }
    var open = button(WORDS.menu, 'g-reader-menu-button');
    open.setAttribute('aria-haspopup', 'true');
    open.addEventListener(
      'click',
      guarded(function (/** @type {Event} */ event) {
        event.stopPropagation();
        if (menuOpen()) closeMenu();
        else openMenu();
      }),
    );
    head.appendChild(open);
    return head;
  }

  /**
   * @param {string} href where it goes
   * @param {string} label its text
   * @param {string} [note] a quiet line above the label
   * @returns {HTMLAnchorElement} a link of the back matter
   */
  function endLink(href, label, note) {
    var link = /** @type {HTMLAnchorElement} */ (make('a', 'g-reader-link'));
    link.setAttribute('href', href);
    if (note) link.appendChild(make('small', '', note));
    link.appendChild(make('span', '', label));
    return link;
  }

  /**
   * The end page: the footnotes, then a short back matter.
   *
   * @param {HTMLElement} prose the flow
   * @returns {HTMLElement | null} it, or null when there is nothing for it
   */
  function buildEnd(prose) {
    var end = make('div', 'g-reader-end');
    var notes = prose.querySelector('section.g-footnotes');
    if (notes) relocate(notes, end, null);
    var links = make('nav', 'g-reader-links');
    var olderLink = document.querySelector('nav.g-pager a[rel="next"]');
    if (olderLink) {
      var spans = olderLink.querySelectorAll('span');
      var title = spans.length ? spans[spans.length - 1].textContent : '';
      links.appendChild(
        endLink(olderLink.getAttribute('href') || '', title || '', WORDS.next),
      );
    }
    var comments = document.querySelector('section.g-interactions');
    // Only a section that says comments are on has a comments region to show.
    if (comments && comments.getAttribute('data-comments-enabled') === 'true') {
      var commentsLink = endLink(
        '#' + (comments.id || 'comments'),
        WORDS.comments,
      );
      commentsLink.addEventListener(
        'click',
        guarded(function (/** @type {Event} */ event) {
          event.preventDefault();
          showMore(comments);
        }),
      );
      links.appendChild(commentsLink);
    }
    var subscribe = document.querySelector('section.g-newsletter');
    if (subscribe) {
      var subscribeLink = endLink('#newsletter-title', WORDS.subscribe);
      subscribeLink.addEventListener(
        'click',
        guarded(function (/** @type {Event} */ event) {
          event.preventDefault();
          showMore(subscribe);
        }),
      );
      links.appendChild(subscribeLink);
    }
    ['terms', 'privacy'].forEach(function (name) {
      var found = legalLink(name);
      if (found) {
        links.appendChild(
          endLink(found.getAttribute('href') || '', found.textContent || ''),
        );
      }
    });
    var home = homeLink();
    if (home) {
      links.appendChild(endLink(home.href, home.label));
    }
    if (links.childNodes.length) end.appendChild(links);
    if (!end.childNodes.length) return null;
    prose.appendChild(end);
    return end;
  }

  /**
   * @returns {HTMLElement} the menu
   */
  function buildMenu() {
    var box = make('div', 'g-reader-menu');
    box.hidden = true;
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-label', WORDS.textScreen);
    var row = make('div', 'g-reader-row');
    var brand = document.querySelector('header a.g-brand');
    var siteName = brand ? brand.querySelector('.g-brand-name') : null;
    if (brand) {
      var site = make(
        'a',
        'g-reader-site',
        (siteName && siteName.textContent) || brand.textContent || '',
      );
      site.setAttribute('href', brand.getAttribute('href') || '/');
      row.appendChild(site);
    } else {
      row.appendChild(make('span', 'g-reader-site'));
    }
    var contents = button(WORDS.contents);
    contents.setAttribute('data-opens', 'contents');
    contents.setAttribute('aria-expanded', 'false');
    contents.addEventListener(
      'click',
      guarded(function () {
        togglePanel('contents');
      }),
    );
    var aa = button('Aa');
    aa.setAttribute('data-opens', 'type');
    aa.setAttribute('aria-expanded', 'false');
    aa.setAttribute('aria-label', WORDS.textScreen);
    aa.addEventListener(
      'click',
      guarded(function () {
        togglePanel('type');
      }),
    );
    row.appendChild(contents);
    row.appendChild(aa);
    if (endPage) {
      moreLink = /** @type {HTMLAnchorElement} */ (
        make('a', 'g-reader-more', WORDS.more)
      );
      moreLink.setAttribute('href', '#');
      moreLink.addEventListener(
        'click',
        guarded(function (/** @type {Event} */ event) {
          event.preventDefault();
          closeMenu();
          reveal(/** @type {HTMLElement} */ (endPage));
        }),
      );
      row.appendChild(moreLink);
    }
    box.appendChild(row);

    var contentsPanel = make('div', 'g-reader-panel');
    contentsPanel.setAttribute('data-panel', 'contents');
    contentsPanel.setAttribute('aria-label', WORDS.contents);
    contentsPanel.hidden = true;
    contentsList = make('ol');
    contentsPanel.appendChild(contentsList);
    box.appendChild(contentsPanel);

    var typePanel = make('div', 'g-reader-panel');
    typePanel.setAttribute('data-panel', 'type');
    typePanel.hidden = true;
    var sizeLine = make('div', 'g-reader-line');
    sizeLine.appendChild(make('span', '', WORDS.textSize));
    var sizeGroup = make('div', 'g-reader-group');
    smallerButton = button('A−');
    smallerButton.setAttribute('aria-label', WORDS.smaller);
    smallerButton.addEventListener(
      'click',
      guarded(function () {
        setSize(sizeIndex - 1, true);
      }),
    );
    largerButton = button('A+');
    largerButton.setAttribute('aria-label', WORDS.larger);
    largerButton.addEventListener(
      'click',
      guarded(function () {
        setSize(sizeIndex + 1, true);
      }),
    );
    sizeGroup.appendChild(smallerButton);
    sizeGroup.appendChild(largerButton);
    sizeLine.appendChild(sizeGroup);
    typePanel.appendChild(sizeLine);
    if (bothModesAllowed()) {
      var screenLine = make('div', 'g-reader-line');
      screenLine.appendChild(make('span', '', WORDS.screen));
      var screenGroup = make('div', 'g-reader-group');
      paperButton = button(WORDS.paper);
      paperButton.addEventListener(
        'click',
        guarded(function () {
          setMode('light');
        }),
      );
      darkButton = button(WORDS.dark);
      darkButton.addEventListener(
        'click',
        guarded(function () {
          setMode('dark');
        }),
      );
      screenGroup.appendChild(paperButton);
      screenGroup.appendChild(darkButton);
      screenLine.appendChild(screenGroup);
      typePanel.appendChild(screenLine);
    }
    box.appendChild(typePanel);
    return box;
  }

  /**
   * Put everything back where it was and leave the no-script page.
   */
  function fail() {
    if (failed) return;
    failed = true;
    if (observer) observer.disconnect();
    if (endPage && endPage.parentNode) endPage.parentNode.removeChild(endPage);
    for (var i = moved.length - 1; i >= 0; i -= 1) {
      var entry = moved[i];
      try {
        entry.parent.insertBefore(entry.node, entry.next);
      } catch {
        // The reference sibling is gone: append instead.
        entry.parent.appendChild(entry.node);
      }
    }
    moved = [];
    if (flow) {
      flow.classList.remove('g-reader-flow');
      flow.removeAttribute('style');
      clearBreaks();
    }
    if (reader && reader.parentNode) reader.parentNode.removeChild(reader);
    if (backBar && backBar.parentNode) backBar.parentNode.removeChild(backBar);
    ROOT.setAttribute(STATE, 'off');
  }

  /**
   * Re-paginate after the viewport, the fonts or the size changed.
   */
  function relayout() {
    if (failed) return;
    try {
      layout(true);
    } catch {
      fail();
    }
  }

  /**
   * Build the reading view from the article's DOM.
   */
  function build() {
    article = document.querySelector(
      'article[data-gala-article-layout="book"]',
    );
    if (!article) return;
    var prose = /** @type {HTMLElement | null} */ (
      article.querySelector('.g-prose')
    );
    var title = article.querySelector('.g-article-head h1');
    var subtitle = article.querySelector('.g-article-head .g-subtitle');
    var byline = article.querySelector('.g-article-head .g-dek');
    if (!prose || !title) {
      ROOT.setAttribute(STATE, 'off');
      return;
    }
    started = true;
    flow = prose;
    var first = prose.firstChild;
    relocate(title, prose, first);
    if (subtitle) relocate(subtitle, prose, first);
    if (byline) relocate(byline, prose, first);
    endPage = buildEnd(prose);

    reader = make('div', 'g-reader');
    reader.setAttribute('role', 'region');
    reader.setAttribute('aria-label', title.textContent || '');
    reader.setAttribute('tabindex', '0');
    viewport = make('div', 'g-reader-viewport');
    relocate(prose, viewport, null);
    prose.classList.add('g-reader-flow');
    // A picture that has not loaded has no size yet: load them all now, and
    // paginate again as each one arrives.
    Array.prototype.forEach.call(
      prose.querySelectorAll('img'),
      function (/** @type {HTMLImageElement} */ image) {
        image.setAttribute('loading', 'eager');
        if (!image.complete) {
          image.addEventListener('load', relayout);
          image.addEventListener('error', relayout);
        }
      },
    );
    page_ = make('div', 'g-reader-page');
    reader.appendChild(page_);
    page_.appendChild(viewport);
    var foot = make('div', 'g-reader-foot');
    foot.setAttribute('aria-hidden', 'true');
    where = make('span');
    percent = make('span');
    foot.appendChild(where);
    foot.appendChild(percent);
    page_.appendChild(foot);
    live = make('p', 'g-sr');
    live.setAttribute('aria-live', 'polite');
    page_.appendChild(live);
    var hidden = make('div', 'g-sr');
    previousButton = button(WORDS.previous);
    previousButton.addEventListener(
      'click',
      guarded(function () {
        turn(-1);
      }),
    );
    nextButton = button(WORDS.next);
    nextButton.addEventListener(
      'click',
      guarded(function () {
        turn(1);
      }),
    );
    hidden.appendChild(previousButton);
    hidden.appendChild(nextButton);
    page_.appendChild(hidden);
    menu = buildMenu();
    page_.appendChild(buildHead());
    guide = buildGuide();
    guide.hidden = true;
    page_.appendChild(guide);
    page_.appendChild(menu);
    document.body.appendChild(reader);

    var savedSize = Number(stored(SIZE_KEY));
    setSize(
      stored(SIZE_KEY) !== null && isFinite(savedSize)
        ? savedSize
        : SIZE_DEFAULT,
      false,
    );
    syncMode();
    ROOT.setAttribute(STATE, 'on');

    reader.addEventListener('click', guarded(onClick));
    reader.addEventListener('touchstart', guarded(onTouchStart), {
      passive: true,
    });
    reader.addEventListener('touchend', guarded(onTouchEnd), { passive: true });
    reader.addEventListener('touchcancel', function () {
      swipe = null;
    });
    // The preview runtime handles every link click in the capture phase; a
    // link to a place in the post is this view's, so it is taken first.
    window.addEventListener('click', guarded(onPostLink), true);
    document.addEventListener('keydown', guarded(onKey));
    window.addEventListener(
      'hashchange',
      guarded(function () {
        if (ROOT.getAttribute(STATE) === 'on') follow(false);
      }),
    );
    window.addEventListener(
      'resize',
      guarded(function () {
        layout(true);
      }),
    );
    if (typeof ResizeObserver === 'function') {
      observer = new ResizeObserver(relayout);
      observer.observe(viewport);
    }
    if (document.fonts) {
      if (document.fonts.ready) document.fonts.ready.then(relayout);
      if (document.fonts.addEventListener) {
        document.fonts.addEventListener('loadingdone', relayout);
      }
    }

    layout(false);
    announce = false;
    if (!follow(true)) {
      if (reopen()) paint();
    }
    recordProgress();
    // The preview frame keeps no storage between draws and is redrawn as the
    // writer types: the guide never shows there.
    if (!inPreview() && stored(GUIDE_KEY) === null) {
      keep(GUIDE_KEY, '1');
      guide.hidden = false;
      guide.focus({ preventScroll: true });
    } else if (!inPreview()) {
      // (A preview frame refuses focus without a tap.)
      reader.focus({ preventScroll: true });
    }
    announce = true;
  }

  try {
    build();
  } catch {
    if (started) fail();
    else ROOT.setAttribute(STATE, 'off');
  }
})();
