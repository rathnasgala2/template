/**
 * The library script, emitted by the renderer as `assets/gala-library-v1.js`
 * on the home page and every post listing of a site rendered with the Reader
 * composition's `library` layout. A same-origin external file (CSP
 * `script-src 'self'`), loaded with `defer`. Plain ES2020, no dependencies,
 * one IIFE.
 *
 * Without it the page is a plain scrolling page: the site name and
 * description, the shelf's heading and count, one row per post (cover, title,
 * first tag and reading time), the listing's pagination links, the tags and
 * series as a list, and the footer. With it the page is one screen with no
 * scrolling: the site name, Collections and View buttons, the heading, five
 * rows (or six covers, three by two) and a footer line "‹ Page 1 of 2 ›". Each
 * row is a real link to the post and shows the reader's own state for it on
 * this device: a percentage once started, "Read" at the last page, "New" for a
 * post published in the last 14 days that was never opened here. The state is
 * read from the progress the reading view writes (`gala:reader:progress:v1:`
 * plus the post's path).
 *
 * The arrows, ArrowRight and ArrowLeft, PageDown and PageUp, and a horizontal
 * swipe move one screen of posts; past the first or last screen they follow
 * the listing's own previous or next page link when it has one. Collections
 * lists every post collection with its count, then Search, About, Subscribe,
 * Terms, Privacy and the site's credit, all taken from the page's own markup.
 * View chooses List or Covers (kept on the device) and Paper or Dark (the
 * site's own colour-mode storage and attributes). If anything throws, the
 * plain page is left as it is. Styles are set only through the CSSOM; the
 * script creates only `g-lib*` structure classes, styled in the base layer.
 *
 * Nothing of the screen is selected or dragged by a press: it is a shelf of
 * links. A pressed row stays pressed while its book loads, the browser's bars
 * take the screen's colour, and when the browser brings the page in with a
 * view transition (back from a book) the shelf's own coming-in is left out.
 * Back from a book kept in the browser's page cache, the rows are drawn again
 * with what was read since.
 *
 * The arithmetic (`perScreen`, `screenCount`, `stateOf`) is kept apart from
 * the DOM so that it can be tested with stubbed numbers.
 */

(function () {
  'use strict';

  var SCRIPT =
    document.currentScript ||
    document.querySelector('script[data-gala-library-script]');
  var ROOT = document.documentElement;
  var STATE = 'data-gala-library';
  var VIEW_KEY = 'gala:library:view:v1';
  var PROGRESS_KEY = 'gala:reader:progress:v1:';
  var SCREEN_KEY = 'gala:reader:screen:v1';
  var MODE_KEY = 'gala:appearance:color-mode:v1';
  var MODE_RESOLVED = 'data-gala-resolved-color-mode';
  var MODE_SELECTION = 'data-gala-color-mode-selection';
  var MODE_ALLOWED = 'data-gala-color-mode-allowed';
  var NEW_DAYS = 14;
  var SWIPE_MIN = 50;
  var SWIPE_RATIO = 2;

  /**
   * @param {string} name the attribute's name after `data-`
   * @param {string} fallback the sentence when the tag has none
   * @returns {string} the sentence
   */
  function say(name, fallback) {
    return (SCRIPT && SCRIPT.getAttribute('data-' + name)) || fallback;
  }

  var WORDS = {
    previous: say('library-previous', 'Previous'),
    next: say('library-next', 'Next'),
    status: say('library-status', 'Page {current} of {total}'),
    collections: say('library-collections', 'Collections'),
    view: say('library-view', 'View'),
    showAs: say('library-show-as', 'Show as'),
    list: say('library-list', 'List'),
    covers: say('library-covers', 'Covers'),
    isNew: say('library-new', 'New'),
    isRead: say('library-read', 'Read'),
    screen: say('library-screen', 'Screen'),
    paper: say('library-paper', 'Paper'),
    white: say('library-white', 'White'),
    night: say('library-night', 'Night'),
    search: say('library-search', 'Search'),
    subscribe: say('library-subscribe', 'Subscribe'),
  };

  // ---- the arithmetic: pure, no DOM ----------------------------------------

  /**
   * @param {'list' | 'grid'} view the view
   * @returns {number} how many posts one screen holds
   */
  function perScreen(view) {
    return view === 'grid' ? 6 : 5;
  }

  /**
   * @param {number} posts how many posts the page holds
   * @param {number} per how many one screen holds
   * @returns {number} how many screens (at least one)
   */
  function screenCount(posts, per) {
    return Math.max(1, Math.ceil(posts / per));
  }

  /**
   * The reader's state for one post.
   *
   * @param {{furthest: number, pages: number} | null} progress what the
   *   reading view stored, or null when the post was never opened here
   * @param {string} published the post's publication date (ISO 8601)
   * @param {number} now the time now, in milliseconds
   * @returns {{kind: '' | 'new' | 'read' | 'percent', percent?: number}}
   */
  function stateOf(progress, published, now) {
    if (progress) {
      if (progress.furthest >= progress.pages - 1) return { kind: 'read' };
      return {
        kind: 'percent',
        percent: Math.round(((progress.furthest + 1) / progress.pages) * 100),
      };
    }
    var date = Date.parse(published);
    if (isFinite(date) && now - date <= NEW_DAYS * 86400000 && now >= date) {
      return { kind: 'new' };
    }
    return { kind: '' };
  }

  // ---- state ---------------------------------------------------------------

  /** @type {HTMLElement | null} */
  var screen = null;
  /** @type {HTMLElement | null} */
  var shelf = null;
  /** @type {HTMLElement | null} */
  var statusNode = null;
  /** @type {HTMLButtonElement | null} */
  var previousButton = null;
  /** @type {HTMLButtonElement | null} */
  var nextButton = null;
  /** @type {{href: string, title: string, meta: string, letter: string, cover: string, published: string}[]} */
  var posts = [];
  var view = /** @type {'list' | 'grid'} */ ('list');
  var at = 0;
  var failed = false;
  var lastSwipe = 0;
  /** @type {HTMLElement | null} */
  var previousLink = null;
  /** @type {HTMLElement | null} */
  var nextLink = null;
  /** @type {Element | null} */
  var opener = null;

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
   * @returns {boolean} whether the page reads right to left
   */
  function rtl() {
    return (
      typeof window.getComputedStyle === 'function' &&
      window.getComputedStyle(ROOT).direction === 'rtl'
    );
  }

  /**
   * @param {string} href a post's address
   * @returns {string} the key the reading view kept its progress under
   */
  function progressKeyOf(href) {
    return PROGRESS_KEY + sitePath(href);
  }

  /**
   * @param {string | null} href a link's own text (never its resolved form)
   * @returns {string} its site path, without origin, query, hash, trailing
   *   slash or `index.html`; no document address is needed (a preview frame
   *   has none)
   */
  function sitePath(href) {
    return String(href || '')
      .replace(/^[a-z][a-z0-9+.-]*:\/\/[^/]*/i, '')
      .replace(/[?#].*$/, '')
      .replace(/\/index\.html$/, '')
      .replace(/\/+$/, '');
  }

  /**
   * @returns {string} this page's site path: its canonical link, else (only on
   *   a page with a real address) the address
   */
  function ownPath() {
    var canonical = document.querySelector('link[rel="canonical"]');
    if (canonical) return sitePath(canonical.getAttribute('href'));
    try {
      return sitePath(window.location.pathname);
    } catch {
      return '';
    }
  }

  /**
   * @param {string} href a post's address
   * @param {string} published its publication date
   * @returns {{kind: string, percent?: number}} the reader's state for it
   */
  function stateFor(href, published) {
    var progress = null;
    var text = stored(progressKeyOf(href));
    if (text) {
      try {
        var saved = JSON.parse(text);
        if (
          typeof saved.furthest === 'number' &&
          typeof saved.pages === 'number'
        ) {
          progress = saved;
        }
      } catch {
        // An unreadable row counts as never opened.
      }
    }
    return stateOf(progress, published, Date.now());
  }

  /**
   * @param {{kind: string, percent?: number}} state a state
   * @returns {string} its words
   */
  function stateText(state) {
    if (state.kind === 'new') return WORDS.isNew;
    if (state.kind === 'read') return WORDS.isRead;
    if (state.kind === 'percent') return state.percent + '%';
    return '';
  }

  // ---- the shelf -----------------------------------------------------------

  /**
   * @param {typeof posts[number]} post the post
   * @returns {HTMLElement} its cover: the picture, or a typeset one
   */
  function coverOf(post) {
    var cover = make(
      'span',
      'g-lib-cover' + (post.cover ? ' g-lib-picture' : ''),
    );
    if (post.cover) {
      var image = /** @type {HTMLImageElement} */ (make('img'));
      image.setAttribute('src', post.cover);
      image.setAttribute('alt', '');
      image.setAttribute('loading', 'lazy');
      cover.appendChild(image);
    } else if (view === 'list') {
      cover.appendChild(make('span', '', post.letter));
    } else {
      cover.appendChild(make('span', '', post.title));
      cover.appendChild(make('i'));
    }
    return cover;
  }

  function draw() {
    var per = perScreen(view);
    var total = screenCount(posts.length, per);
    at = Math.max(0, Math.min(total - 1, at));
    var box = /** @type {HTMLElement} */ (shelf);
    box.setAttribute('data-view', view);
    box.textContent = '';
    posts.slice(at * per, at * per + per).forEach(function (post) {
      var state = stateText(stateFor(post.href, post.published));
      var item = make('a', view === 'list' ? 'g-lib-row' : 'g-lib-tile');
      item.setAttribute('href', post.href);
      var title = make('span', 'g-lib-title', post.title);
      var meta = make(
        'span',
        'g-lib-meta',
        view === 'list' ? post.meta : state,
      );
      if (view === 'list') {
        var text = make('span', 'g-lib-text');
        text.appendChild(title);
        text.appendChild(meta);
        item.appendChild(coverOf(post));
        item.appendChild(text);
        var stateNode = make('span', 'g-lib-state', state);
        if (state === WORDS.isNew) stateNode.className += ' g-lib-new';
        item.appendChild(stateNode);
      } else {
        item.appendChild(coverOf(post));
        item.appendChild(title);
        item.appendChild(meta);
      }
      box.appendChild(item);
    });
    /** @type {HTMLElement} */ (statusNode).textContent = WORDS.status
      .replace('{current}', String(at + 1))
      .replace('{total}', String(total));
    /** @type {HTMLButtonElement} */ (previousButton).disabled =
      at === 0 && previousLink === null;
    /** @type {HTMLButtonElement} */ (nextButton).disabled =
      at === total - 1 && nextLink === null;
  }

  /**
   * One screen forward or back; past the first or last, the listing's own
   * previous or next page.
   *
   * @param {number} by 1 or -1
   */
  function turn(by) {
    var total = screenCount(posts.length, perScreen(view));
    var target = at + by;
    if (target >= 0 && target <= total - 1) {
      at = target;
      draw();
    } else if (by > 0 && nextLink) {
      // The listing's own link, so that whoever handles links (the site, or the
      // preview's runtime) handles this turn too.
      nextLink.click();
    } else if (by < 0 && previousLink) {
      previousLink.click();
    }
  }

  // ---- panels --------------------------------------------------------------

  /**
   * @param {string} name `shelves` or `view`
   * @returns {HTMLElement} the panel
   */
  function panelOf(name) {
    return /** @type {HTMLElement} */ (
      /** @type {HTMLElement} */ (screen).querySelector(
        '[data-panel="' + name + '"]',
      )
    );
  }

  /**
   * @param {boolean} [restore] whether focus goes back to the opener
   */
  function closePanels(restore) {
    var any = false;
    ['shelves', 'view'].forEach(function (name) {
      var panel = panelOf(name);
      if (!panel.hidden) any = true;
      panel.hidden = true;
      /** @type {HTMLElement} */ (
        /** @type {HTMLElement} */ (screen).querySelector(
          '[data-opens="' + name + '"]',
        )
      ).setAttribute('aria-expanded', 'false');
    });
    if (any && restore !== false && opener) {
      /** @type {HTMLElement} */ (opener).focus({ preventScroll: true });
    }
  }

  /**
   * @param {string} name `shelves` or `view`
   * @param {Element} from the button that asked
   */
  function togglePanel(name, from) {
    var panel = panelOf(name);
    var wasOpen = !panel.hidden;
    closePanels(false);
    if (wasOpen) return;
    opener = from;
    if (name === 'shelves') fillShelves(panel);
    panel.hidden = false;
    from.setAttribute('aria-expanded', 'true');
    var first = panel.querySelector('a, button');
    if (first)
      /** @type {HTMLElement} */ (first).focus({ preventScroll: true });
  }

  /**
   * @param {string} selector what to look for in the footer's legal list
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
   * @param {string} href where it goes
   * @param {string} label its text
   * @param {string} [count] a number at the end
   * @returns {HTMLAnchorElement} one line of the panel
   */
  function line(href, label, count) {
    var link = /** @type {HTMLAnchorElement} */ (make('a', 'g-lib-line'));
    link.setAttribute('href', href);
    link.appendChild(make('span', '', label));
    if (count !== undefined) link.appendChild(make('span', '', count));
    return link;
  }

  /**
   * The Collections panel: every collection with its count, then the site's
   * own links, taken from the page.
   *
   * @param {HTMLElement} panel the panel
   */
  function fillShelves(panel) {
    panel.textContent = '';
    var here = ownPath();
    Array.prototype.forEach.call(
      document.querySelectorAll('.g-library-links li'),
      function (/** @type {Element} */ item) {
        var link = item.querySelector('a');
        var count = item.querySelector('span');
        if (!link) return;
        var row = line(
          link.getAttribute('href') || '',
          link.textContent || '',
          count ? count.textContent || '' : undefined,
        );
        if (sitePath(link.getAttribute('href')) === here) {
          row.setAttribute('aria-current', 'page');
        }
        panel.appendChild(row);
      },
    );
    var rule = make('div', 'g-lib-rule');
    panel.appendChild(rule);
    var search = document.querySelector('button[data-action="search"]');
    if (search) {
      var open = button(WORDS.search, 'g-lib-line');
      open.addEventListener(
        'click',
        guarded(function () {
          closePanels(false);
          /** @type {HTMLElement} */ (search).click();
        }),
      );
      panel.appendChild(open);
    }
    var nav = document.querySelectorAll('header nav a[href]');
    for (var i = 0; i < nav.length; i += 1) {
      var target = sitePath(nav[i].getAttribute('href'));
      if (/\/about(\.html)?$/.test(target)) {
        panel.appendChild(
          line(nav[i].getAttribute('href') || '', nav[i].textContent || ''),
        );
        break;
      }
    }
    var subscribe = document.querySelector(
      'section.g-newsletter a.g-btn[href]',
    );
    if (subscribe) {
      panel.appendChild(
        line(subscribe.getAttribute('href') || '', WORDS.subscribe),
      );
    }
    ['terms', 'privacy'].forEach(function (name) {
      var found = legalLink(name);
      if (found) {
        panel.appendChild(
          line(found.getAttribute('href') || '', found.textContent || ''),
        );
      }
    });
    var credit = document.querySelector('.g-footer-legal a[target="_blank"]');
    if (credit) {
      var last = make('div', 'g-lib-credit');
      last.appendChild(credit.cloneNode(true));
      panel.appendChild(last);
    }
  }

  // ---- view and screen -----------------------------------------------------

  /**
   * @param {'list' | 'grid'} next the view
   */
  function setView(next) {
    view = next;
    at = 0;
    keep(VIEW_KEY, view);
    syncView();
    draw();
  }

  function syncView() {
    var panel = panelOf('view');
    var buttons = panel.querySelectorAll('[data-view-choice]');
    Array.prototype.forEach.call(
      buttons,
      function (/** @type {HTMLElement} */ node) {
        node.setAttribute(
          'aria-pressed',
          String(node.getAttribute('data-view-choice') === view),
        );
      },
    );
    var mode = currentScreen();
    var modes = panel.querySelectorAll('[data-mode-choice]');
    Array.prototype.forEach.call(
      modes,
      function (/** @type {HTMLElement} */ node) {
        node.setAttribute(
          'aria-pressed',
          String(node.getAttribute('data-mode-choice') === mode),
        );
      },
    );
  }

  /**
   * @returns {string} the screen in use: the one the reader picked (shared
   *   with the book), else Night when the site is dark, else Paper
   */
  function currentScreen() {
    var picked = ROOT.getAttribute('data-gala-screen');
    if (picked === 'paper' || picked === 'white' || picked === 'night') {
      return picked;
    }
    return ROOT.getAttribute(MODE_RESOLVED) === 'dark' ? 'night' : 'paper';
  }

  /**
   * Paper, White or Night, kept under the key the book uses, so moving between
   * the library and a book does not change the look. The site's own colour
   * mode follows (Night is its dark mode).
   *
   * @param {string} screenName the screen
   */
  function setMode(screenName) {
    keep(SCREEN_KEY, screenName);
    ROOT.setAttribute('data-gala-screen', screenName);
    var mode = screenName === 'night' ? 'dark' : 'light';
    keep(MODE_KEY, mode);
    ROOT.setAttribute(MODE_SELECTION, mode);
    ROOT.setAttribute(MODE_RESOLVED, mode);
    syncView();
    tint();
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

  // ---- events --------------------------------------------------------------

  /**
   * @param {Function} handler an event handler
   * @returns {EventListener} the handler, leaving the plain page when it throws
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
   * @param {Element | null} element where a key began
   * @returns {boolean} whether it is a place that keeps its own keys
   */
  function typing(element) {
    if (!element || element.nodeType !== 1) return false;
    var tag = element.tagName;
    return (
      tag === 'INPUT' ||
      tag === 'TEXTAREA' ||
      tag === 'SELECT' ||
      /** @type {HTMLElement} */ (element).isContentEditable === true
    );
  }

  /**
   * @param {KeyboardEvent} event the key
   */
  function onKey(event) {
    if (ROOT.getAttribute(STATE) !== 'on' || event.defaultPrevented) return;
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    var target = /** @type {Element | null} */ (event.target);
    if (event.key === 'Escape') {
      if (!panelOf('shelves').hidden || !panelOf('view').hidden) {
        event.preventDefault();
        closePanels();
      }
      return;
    }
    if (typing(target) || document.querySelector('dialog[open]')) return;
    var flip = rtl();
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      turn(flip ? -1 : 1);
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      turn(flip ? 1 : -1);
    } else if (event.key === 'PageDown') {
      event.preventDefault();
      turn(1);
    } else if (event.key === 'PageUp') {
      event.preventDefault();
      turn(-1);
    }
  }

  /** @type {{x: number, y: number} | null} */
  var swipe = null;

  /**
   * @param {TouchEvent} event the touch
   */
  function onTouchStart(event) {
    swipe = null;
    if (ROOT.getAttribute(STATE) !== 'on' || event.touches.length !== 1) return;
    var target = /** @type {Element | null} */ (event.target);
    if (target && target.closest && target.closest('.g-lib-panel')) return;
    swipe = { x: event.touches[0].clientX, y: event.touches[0].clientY };
  }

  /**
   * @param {TouchEvent} event the touch
   */
  function onTouchEnd(event) {
    var start = swipe;
    swipe = null;
    if (!start || !event.changedTouches.length) return;
    var dx = event.changedTouches[0].clientX - start.x;
    var dy = event.changedTouches[0].clientY - start.y;
    if (Math.abs(dx) < SWIPE_MIN || Math.abs(dx) < SWIPE_RATIO * Math.abs(dy)) {
      return;
    }
    lastSwipe = Date.now();
    turn(dx < 0 !== rtl() ? 1 : -1);
  }

  /**
   * @param {MouseEvent} event the click
   */
  function onClick(event) {
    var target = /** @type {Element | null} */ (event.target);
    if (!target || !target.closest) return;
    if (Date.now() - lastSwipe < 450) {
      event.preventDefault();
      return;
    }
    if (!target.closest('.g-lib-panel') && !target.closest('.g-lib-btn')) {
      closePanels(false);
    }
    // A row that opens its book in this tab stays pressed until the book has
    // come, so the tap is answered at once.
    var row = target.closest('a.g-lib-row, a.g-lib-tile');
    if (
      row &&
      !event.defaultPrevented &&
      !event.metaKey &&
      !event.ctrlKey &&
      !event.shiftKey &&
      !event.altKey &&
      event.button === 0
    ) {
      row.classList.add('g-lib-going');
    }
  }

  // ---- the page's colour behind the screen ----------------------------------

  /** @type {{node: Element, content: string | null}[] | null} */
  var tints = null;

  /**
   * The browser's bars take the library's own colour: every `theme-color` of
   * the page says it (one is made when the page has none).
   */
  function tint() {
    if (failed || !screen || typeof window.getComputedStyle !== 'function')
      return;
    var colour = window.getComputedStyle(screen).backgroundColor;
    // No colour yet (the theme's sheet has not come): the bars keep theirs.
    if (!colour || colour === 'transparent' || /,\s*0\)$/.test(colour)) return;
    if (!tints) {
      /** @type {{node: Element, content: string | null}[]} */
      var found = [];
      Array.prototype.forEach.call(
        document.querySelectorAll('meta[name="theme-color"]'),
        function (/** @type {Element} */ node) {
          found.push({ node: node, content: node.getAttribute('content') });
        },
      );
      if (found.length === 0 && document.head) {
        var made = document.createElement('meta');
        made.setAttribute('name', 'theme-color');
        document.head.appendChild(made);
        found.push({ node: made, content: null });
      }
      tints = found;
    }
    tints.forEach(function (entry) {
      entry.node.setAttribute('content', colour);
    });
  }

  function untint() {
    (tints || []).forEach(function (entry) {
      if (entry.content === null) {
        if (entry.node.parentNode)
          entry.node.parentNode.removeChild(entry.node);
      } else {
        entry.node.setAttribute('content', entry.content);
      }
    });
    tints = null;
  }

  // ---- building the screen -------------------------------------------------

  function fail() {
    if (failed) return;
    failed = true;
    untint();
    if (screen && screen.parentNode) screen.parentNode.removeChild(screen);
    ROOT.setAttribute(STATE, 'off');
  }

  function build() {
    var section = document.querySelector('section[data-gala-library]');
    if (!section) return;
    var rows = section.querySelectorAll('.g-shelf-link');
    var siteName = section.querySelector('.g-library-title');
    var about = section.querySelector('.g-library-about');
    var heading = section.querySelector(
      '.g-library-head > h1, .g-library-head > h2',
    );
    var count = section.querySelector('.g-library-head > span');
    if (!siteName || !heading) {
      ROOT.setAttribute(STATE, 'off');
      return;
    }
    Array.prototype.forEach.call(rows, function (/** @type {Element} */ row) {
      var image = row.querySelector('img');
      var letter = row.querySelector('.g-cover span');
      posts.push({
        href: row.getAttribute('href') || '',
        title: (row.querySelector('.g-shelf-title') || {}).textContent || '',
        meta: (row.querySelector('.g-shelf-meta') || {}).textContent || '',
        letter: letter ? letter.textContent || '' : '',
        cover: image ? image.getAttribute('src') || '' : '',
        published: row.getAttribute('data-published') || '',
      });
    });
    var previous = section.querySelector('.g-pagination a[rel="prev"]');
    var next = section.querySelector('.g-pagination a[rel="next"]');
    previousLink = /** @type {HTMLElement | null} */ (previous);
    nextLink = /** @type {HTMLElement | null} */ (next);
    view = stored(VIEW_KEY) === 'grid' ? 'grid' : 'list';

    screen = make('div', 'g-lib');
    var page = make('div', 'g-lib-page');
    screen.setAttribute('role', 'region');
    screen.setAttribute('aria-label', siteName.textContent || '');
    var top = make('div', 'g-lib-top');
    var name = make('div', 'g-lib-name');
    name.appendChild(make('p', 'g-lib-site', siteName.textContent || ''));
    if (about)
      name.appendChild(make('p', 'g-lib-about', about.textContent || ''));
    top.appendChild(name);
    var shelves = button(WORDS.collections, 'g-lib-btn');
    shelves.setAttribute('data-opens', 'shelves');
    shelves.setAttribute('aria-expanded', 'false');
    shelves.addEventListener(
      'click',
      guarded(function () {
        togglePanel('shelves', shelves);
      }),
    );
    var views = button(WORDS.view, 'g-lib-btn');
    views.setAttribute('data-opens', 'view');
    views.setAttribute('aria-expanded', 'false');
    views.addEventListener(
      'click',
      guarded(function () {
        togglePanel('view', views);
      }),
    );
    top.appendChild(shelves);
    top.appendChild(views);
    page.appendChild(top);

    var head = make('div', 'g-lib-head');
    head.appendChild(make('b', '', heading.textContent || ''));
    head.appendChild(make('span', '', count ? count.textContent || '' : ''));
    page.appendChild(head);

    var shelvesPanel = make('div', 'g-lib-panel');
    shelvesPanel.setAttribute('data-panel', 'shelves');
    shelvesPanel.hidden = true;
    page.appendChild(shelvesPanel);

    var viewPanel = make('div', 'g-lib-panel');
    viewPanel.setAttribute('data-panel', 'view');
    viewPanel.hidden = true;
    var showAs = make('div', 'g-lib-choice');
    showAs.appendChild(make('span', '', WORDS.showAs));
    var showGroup = make('div', 'g-lib-group');
    [
      ['list', WORDS.list],
      ['grid', WORDS.covers],
    ].forEach(function (choice) {
      var node = button(choice[1]);
      node.setAttribute('data-view-choice', choice[0]);
      node.addEventListener(
        'click',
        guarded(function () {
          setView(/** @type {'list' | 'grid'} */ (choice[0]));
        }),
      );
      showGroup.appendChild(node);
    });
    showAs.appendChild(showGroup);
    viewPanel.appendChild(showAs);
    if (bothModesAllowed()) {
      var modeLine = make('div', 'g-lib-choice');
      modeLine.appendChild(make('span', '', WORDS.screen));
      var modeGroup = make('div', 'g-lib-group');
      [
        ['paper', WORDS.paper],
        ['white', WORDS.white],
        ['night', WORDS.night],
      ].forEach(function (choice) {
        var node = button(choice[1]);
        node.setAttribute('data-mode-choice', choice[0]);
        node.addEventListener(
          'click',
          guarded(function () {
            setMode(choice[0]);
          }),
        );
        modeGroup.appendChild(node);
      });
      modeLine.appendChild(modeGroup);
      viewPanel.appendChild(modeLine);
    }
    page.appendChild(viewPanel);

    shelf = make('div', 'g-lib-shelf');
    page.appendChild(shelf);

    var foot = make('div', 'g-lib-foot');
    previousButton = button(rtl() ? '›' : '‹');
    previousButton.setAttribute('aria-label', WORDS.previous);
    previousButton.addEventListener(
      'click',
      guarded(function () {
        turn(-1);
      }),
    );
    statusNode = make('span');
    statusNode.setAttribute('aria-live', 'polite');
    nextButton = button(rtl() ? '‹' : '›');
    nextButton.setAttribute('aria-label', WORDS.next);
    nextButton.addEventListener(
      'click',
      guarded(function () {
        turn(1);
      }),
    );
    foot.appendChild(previousButton);
    foot.appendChild(statusNode);
    foot.appendChild(nextButton);
    page.appendChild(foot);

    screen.appendChild(page);
    document.body.appendChild(screen);
    var savedScreen = stored(SCREEN_KEY);
    if (
      savedScreen === 'paper' ||
      savedScreen === 'white' ||
      savedScreen === 'night'
    ) {
      setMode(savedScreen);
    }
    syncView();
    draw();
    ROOT.setAttribute(STATE, 'on');
    tint();

    screen.addEventListener('click', guarded(onClick));
    screen.addEventListener('touchstart', guarded(onTouchStart), {
      passive: true,
    });
    screen.addEventListener('touchend', guarded(onTouchEnd), { passive: true });
    // Nothing of the shelf is dragged off it, and a second press close to
    // the first selects nothing.
    screen.addEventListener(
      'dragstart',
      guarded(function (/** @type {Event} */ event) {
        event.preventDefault();
      }),
    );
    screen.addEventListener(
      'mousedown',
      guarded(function (/** @type {MouseEvent} */ event) {
        if (event.detail > 1) event.preventDefault();
      }),
    );
    document.addEventListener('keydown', guarded(onKey));
    // A browser that moves between two pages of the site with a view
    // transition brings the shelf in itself: its own coming-in is left out.
    window.addEventListener(
      'pagereveal',
      guarded(function (/** @type {any} */ event) {
        if (event.viewTransition && screen) {
          screen.classList.add('g-lib-still');
        }
      }),
    );
    // Back from a book the browser kept this page as it was: the rows then
    // show what was read since. The page's colour is read again once every
    // style sheet has come.
    window.addEventListener(
      'pageshow',
      guarded(function (/** @type {PageTransitionEvent} */ event) {
        if (event.persisted) draw();
        tint();
      }),
    );
  }

  try {
    build();
  } catch {
    fail();
  }
})();
