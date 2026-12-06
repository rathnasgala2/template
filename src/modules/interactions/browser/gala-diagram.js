/**
 * The diagram viewer script, emitted by the renderer as
 * `assets/gala-diagram-v1.js` on pages that carry a drawn diagram. A same-origin
 * external file (CSP `script-src 'self'`), loaded with `defer`. Plain ES2020,
 * no dependencies, one IIFE.
 *
 * A diagram is a server-rendered figure holding two links (the first shown in
 * the light colour mode, the second in the dark one), each wrapping the
 * diagram's own SVG file as an image. The page reads and works without this
 * script: a tap follows the link to the SVG file. With the script, a tap or a
 * click (and the "expand" button it adds) opens a full-viewport native
 * `<dialog>` that shows the same SVG file on a stage that pans and zooms, the
 * way a canvas does: drag or one finger pans, two fingers pinch, the wheel
 * pans, Ctrl or Meta with the wheel (a trackpad pinch) zooms, a double tap
 * zooms, and `+` `-` `0` and the arrow keys work.
 *
 * Movement is one `transform: translate3d() scale()` on the one image, written
 * through the CSSOM in a `requestAnimationFrame` loop (never a layout property,
 * never a `style` attribute in markup). Its sentences come from `data-*`
 * attributes on this script's own tag. The pure geometry (fit, opening
 * position, clamp, zoom about a point) is in the small functions at the top.
 */

(function () {
  'use strict';

  /** @typedef {{s: number, x: number, y: number}} View */
  /** @typedef {{x: number, y: number, x0: number, y0: number, t0: number}} Touch */

  var SCRIPT = document.currentScript;
  var MARGIN = 16;
  var STEP = 1.5;
  var MAX_SCALE = 8;
  var TAP_MOVE = 8;
  var TAP_MS = 300;
  var TWEEN_MS = 200;
  var GLIDE_TAU = 110;
  var GLIDE_MIN = 0.02;
  var ARROW_PX = 96;
  var NS = 'http://www.w3.org/2000/svg';
  var ICONS = {
    expand: '<path d="M14 4h6v6M10 20H4v-6M20 4l-7 7M4 20l7-7"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    minus: '<path d="M5 12h14"/>',
    close: '<path d="M6 6l12 12M18 6 6 18"/>',
  };

  // ---- pure geometry ----

  /**
   * @param {number} value
   * @param {number} low
   * @param {number} high
   * @returns {number}
   */
  function clamp(value, low, high) {
    return Math.min(Math.max(value, low), high);
  }

  /**
   * The scale that draws the whole diagram inside the viewport with a margin.
   *
   * @param {number} vw viewport width
   * @param {number} vh viewport height
   * @param {number} w diagram width
   * @param {number} h diagram height
   * @returns {number} the scale
   */
  function fitScale(vw, vh, w, h) {
    return Math.max(
      0.001,
      Math.min((vw - 2 * MARGIN) / w, (vh - 2 * MARGIN) / h),
    );
  }

  /**
   * Where one axis starts: centred when the scaled diagram fits inside the
   * margins, otherwise at its start edge (`rtl` puts the start at the far
   * end of the horizontal axis).
   *
   * @param {number} view viewport length on the axis
   * @param {number} size scaled diagram length on the axis
   * @param {boolean} atEnd whether the start edge is the far one
   * @returns {number} the translation
   */
  function startOffset(view, size, atEnd) {
    if (size <= view - 2 * MARGIN) return (view - size) / 2;
    return atEnd ? view - MARGIN - size : MARGIN;
  }

  /**
   * The opening view. The whole diagram fits when that draws it at 60% of its
   * natural size or more; otherwise (a wide or tall diagram) it opens at the
   * smaller of natural size and the scale that fits its short side, at the
   * diagram's start, so the first text is readable at once.
   *
   * @param {number} vw
   * @param {number} vh
   * @param {number} w
   * @param {number} h
   * @param {boolean} rtl
   * @returns {{s: number, x: number, y: number}}
   */
  function openingView(vw, vh, w, h, rtl) {
    var fit = fitScale(vw, vh, w, h);
    if (fit >= 0.6) return fitView(vw, vh, w, h);
    var shortSide = w >= h ? (vh - 2 * MARGIN) / h : (vw - 2 * MARGIN) / w;
    var s = Math.max(fit, Math.min(1, shortSide));
    return {
      s: s,
      x: startOffset(vw, w * s, rtl),
      y: startOffset(vh, h * s, false),
    };
  }

  /**
   * @param {number} vw
   * @param {number} vh
   * @param {number} w
   * @param {number} h
   * @returns {{s: number, x: number, y: number}} the whole diagram, centred
   */
  function fitView(vw, vh, w, h) {
    var s = fitScale(vw, vh, w, h);
    return { s: s, x: (vw - w * s) / 2, y: (vh - h * s) / 2 };
  }

  /**
   * Keep at least a quarter of the viewport (or the whole diagram, when it is
   * smaller) showing the diagram on each axis.
   *
   * @param {number} t translation on the axis
   * @param {number} view viewport length
   * @param {number} size scaled diagram length
   * @returns {number} the clamped translation
   */
  function clampAxis(t, view, size) {
    var keep = Math.min(view / 4, size);
    return clamp(t, keep - size, view - keep);
  }

  /**
   * @param {number} s the scale to reach
   * @param {number} px the point to hold still (viewport x)
   * @param {number} py (viewport y)
   * @param {{s: number, x: number, y: number}} from the current view
   * @returns {{s: number, x: number, y: number}} the view with the content
   *   point under (px, py) still under it
   */
  function zoomAbout(s, px, py, from) {
    var k = s / from.s;
    return { s: s, x: px - (px - from.x) * k, y: py - (py - from.y) * k };
  }

  // ---- small DOM helpers ----

  /**
   * @param {string} name
   * @param {string} fallback
   * @returns {string}
   */
  function say(name, fallback) {
    return (SCRIPT && SCRIPT.getAttribute('data-' + name)) || fallback;
  }

  /**
   * @param {string} paths
   * @returns {SVGElement}
   */
  function icon(paths) {
    var node = /** @type {SVGElement} */ (document.createElementNS(NS, 'svg'));
    node.setAttribute('class', 'g-icon');
    node.setAttribute('viewBox', '0 0 24 24');
    node.setAttribute('aria-hidden', 'true');
    node.setAttribute('focusable', 'false');
    node.innerHTML = paths;
    return node;
  }

  /**
   * @param {string} label
   * @param {string} [paths]
   * @returns {HTMLButtonElement}
   */
  function button(label, paths) {
    var node = document.createElement('button');
    node.type = 'button';
    node.setAttribute('aria-label', label);
    if (paths) node.appendChild(icon(paths));
    return node;
  }

  function reduced() {
    return !!(
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    );
  }

  /**
   * @param {Element} figure
   * @returns {boolean}
   */
  function isRtl(figure) {
    var holder = figure.closest('[dir]');
    if (holder) return holder.getAttribute('dir') === 'rtl';
    var style = window.getComputedStyle
      ? window.getComputedStyle(figure)
      : null;
    return !!style && style.direction === 'rtl';
  }

  function darkMode() {
    return (
      document.documentElement.getAttribute('data-gala-resolved-color-mode') ===
      'dark'
    );
  }

  // ---- the viewer ----

  /** @type {boolean} */
  var openViewer = false;

  /**
   * @param {HTMLElement} figure the diagram's figure
   * @param {HTMLAnchorElement} link the link the reader used (and gets focus
   *   back)
   * @returns {boolean} whether the viewer is open
   */
  function open(figure, link) {
    if (openViewer) return true;
    var links = figure.querySelectorAll('a');
    var shown = darkMode() && links.length > 1 ? links[1] : links[0];
    var thumb = shown.querySelector('img') || link.querySelector('img');
    var w = Number(thumb && thumb.getAttribute('width')) || 0;
    var h = Number(thumb && thumb.getAttribute('height')) || 0;
    var href = shown.getAttribute('href');
    if (!thumb || !(w > 0) || !(h > 0) || !href) return false;
    var rtl = isRtl(figure);

    var dialog = document.createElement('dialog');
    dialog.className = 'g-diagram';
    dialog.setAttribute('aria-label', thumb.getAttribute('alt') || '');
    var close = button(say('diagram-close', 'Close'), ICONS.close);
    var img = document.createElement('img');
    img.setAttribute('src', href);
    img.setAttribute('alt', thumb.getAttribute('alt') || '');
    img.setAttribute('draggable', 'false');
    img.style.width = w + 'px';
    img.style.height = h + 'px';
    var bar = document.createElement('div');
    bar.setAttribute('role', 'toolbar');
    var zoomOut = button(say('diagram-zoom-out', 'Zoom out'), ICONS.minus);
    var percent = button(say('diagram-fit', 'Fit to screen'));
    var zoomIn = button(say('diagram-zoom-in', 'Zoom in'), ICONS.plus);
    bar.appendChild(zoomOut);
    bar.appendChild(percent);
    bar.appendChild(zoomIn);
    dialog.appendChild(close);
    dialog.appendChild(img);
    dialog.appendChild(bar);
    document.body.appendChild(dialog);
    if (typeof dialog.showModal === 'function') dialog.showModal();
    else dialog.setAttribute('open', '');

    var vw = 0;
    var vh = 0;
    var view = { s: 1, x: 0, y: 0 };
    var minScale = 0.01;
    var maxScale = MAX_SCALE;
    var frame = 0;
    /** @type {{from: View, to: View, start: number, ms: number} | null} */
    var tween = null;
    /** @type {{vx: number, vy: number, last: number | null} | null} */
    var glide = null;
    /** @type {Record<string, Touch>} */
    var pointers = {};
    var count = 0;
    /** @type {{x: number, y: number, vx: number, vy: number} | null} */
    var pan = null;
    /** @type {{dist: number, s: number, cx: number, cy: number} | null} */
    var pinch = null;
    /** @type {{t: number, x: number, y: number} | null} */
    var tapAt = null;
    var willChangeTimer = 0;
    var closing = false;
    /** @type {{t: number, x: number, y: number}[]} */
    var samples = [];

    function measure() {
      vw = dialog.clientWidth || window.innerWidth || 0;
      vh = dialog.clientHeight || window.innerHeight || 0;
      var fit = fitScale(vw, vh, w, h);
      minScale = fit / 2;
      maxScale = Math.max(MAX_SCALE, fit);
    }

    /**
     * @param {{s: number, x: number, y: number}} next
     * @returns {{s: number, x: number, y: number}} within the limits
     */
    function limited(next) {
      var s = clamp(next.s, minScale, maxScale);
      var k = s / next.s;
      var x = next.x;
      var y = next.y;
      if (k !== 1) {
        // A scale that was out of range: re-anchor on the viewport centre.
        var z = zoomAbout(s, vw / 2, vh / 2, next);
        x = z.x;
        y = z.y;
      }
      return {
        s: s,
        x: clampAxis(x, vw, w * s),
        y: clampAxis(y, vh, h * s),
      };
    }

    function write() {
      frame = 0;
      var tf =
        'translate3d(' +
        view.x.toFixed(2) +
        'px,' +
        view.y.toFixed(2) +
        'px,0) scale(' +
        view.s.toFixed(5) +
        ')';
      img.style.transform = tf;
      percent.textContent = Math.round(view.s * 100) + '%';
    }

    function motion() {
      img.style.willChange = 'transform';
      clearTimeout(willChangeTimer);
      willChangeTimer = setTimeout(function () {
        if (!tween && !glide && count === 0) img.style.willChange = '';
      }, 180);
    }

    function schedule() {
      motion();
      if (!frame) frame = window.requestAnimationFrame(tick);
    }

    /** @param {number} now */
    function tick(now) {
      frame = 0;
      var more = false;
      if (tween) {
        var t = clamp((now - tween.start) / tween.ms, 0, 1);
        var e = 1 - Math.pow(1 - t, 3);
        view = {
          s: tween.from.s + (tween.to.s - tween.from.s) * e,
          x: tween.from.x + (tween.to.x - tween.from.x) * e,
          y: tween.from.y + (tween.to.y - tween.from.y) * e,
        };
        if (t >= 1) tween = null;
        else more = true;
      } else if (glide) {
        var dt = glide.last === null ? 16 : Math.min(now - glide.last, 50);
        glide.last = now;
        var decay = Math.exp(-dt / GLIDE_TAU);
        var wantX = view.x + glide.vx * GLIDE_TAU * (1 - decay);
        var wantY = view.y + glide.vy * GLIDE_TAU * (1 - decay);
        var gx = clampAxis(wantX, vw, w * view.s);
        var gy = clampAxis(wantY, vh, h * view.s);
        // A bound stops the glide on that axis at once.
        glide.vx = gx === wantX ? glide.vx * decay : 0;
        glide.vy = gy === wantY ? glide.vy * decay : 0;
        view = { s: view.s, x: gx, y: gy };
        if (Math.abs(glide.vx) < GLIDE_MIN && Math.abs(glide.vy) < GLIDE_MIN) {
          glide = null;
        } else {
          more = true;
        }
      }
      write();
      if (more) frame = window.requestAnimationFrame(tick);
      else motion();
    }

    function stopMotion() {
      tween = null;
      glide = null;
    }

    /**
     * Go to a view: at once under reduced motion, else over about 200 ms.
     *
     * @param {{s: number, x: number, y: number}} to
     */
    function go(to) {
      var target = limited(to);
      glide = null;
      if (reduced()) {
        tween = null;
        view = target;
        write();
        return;
      }
      tween = {
        from: view,
        to: target,
        start: window.performance.now(),
        ms: TWEEN_MS,
      };
      schedule();
    }

    /** @returns {{s: number, x: number, y: number}} where a step starts from */
    function base() {
      return tween ? tween.to : view;
    }

    /**
     * @param {number} factor
     * @param {number} [px]
     * @param {number} [py]
     */
    function zoomBy(factor, px, py) {
      var from = base();
      var s = clamp(from.s * factor, minScale, maxScale);
      go(
        zoomAbout(
          s,
          px === undefined ? vw / 2 : px,
          py === undefined ? vh / 2 : py,
          from,
        ),
      );
    }

    function toFit() {
      go(fitView(vw, vh, w, h));
    }

    /**
     * An immediate change from a gesture or the wheel.
     *
     * @param {{s: number, x: number, y: number}} next
     */
    function jump(next) {
      stopMotion();
      view = limited(next);
      schedule();
    }

    // ---- pointers ----

    /** @param {PointerEvent} event */
    function pointerDown(event) {
      var from = /** @type {Element | null} */ (event.target);
      // A button keeps its own press.
      if (from && from.closest && from.closest('button')) return;
      if (event.pointerType === 'mouse' && event.button !== 0) return;
      stopMotion();
      if (!pointers[event.pointerId]) count += 1;
      pointers[event.pointerId] = {
        x: event.clientX,
        y: event.clientY,
        x0: event.clientX,
        y0: event.clientY,
        t0: event.timeStamp,
      };
      try {
        dialog.setPointerCapture(event.pointerId);
      } catch {
        // Not capturable (a synthetic pointer): the dialog still hears it.
      }
      samples = [];
      if (count === 1) {
        pan = { x: event.clientX, y: event.clientY, vx: view.x, vy: view.y };
        dialog.setAttribute('data-grabbing', '');
      } else if (count === 2) {
        startPinch();
      }
    }

    function twoPointers() {
      var ids = Object.keys(pointers);
      return [pointers[ids[0]], pointers[ids[1]]];
    }

    function startPinch() {
      pan = null;
      var two = twoPointers();
      var mx = (two[0].x + two[1].x) / 2;
      var my = (two[0].y + two[1].y) / 2;
      pinch = {
        dist: Math.max(1, Math.hypot(two[0].x - two[1].x, two[0].y - two[1].y)),
        s: view.s,
        cx: (mx - view.x) / view.s,
        cy: (my - view.y) / view.s,
      };
    }

    /** @param {PointerEvent} event */
    function pointerMove(event) {
      var p = pointers[event.pointerId];
      if (!p) return;
      p.x = event.clientX;
      p.y = event.clientY;
      if (count >= 2 && pinch) {
        var two = twoPointers();
        var mx = (two[0].x + two[1].x) / 2;
        var my = (two[0].y + two[1].y) / 2;
        var dist = Math.max(
          1,
          Math.hypot(two[0].x - two[1].x, two[0].y - two[1].y),
        );
        var s = clamp((pinch.s * dist) / pinch.dist, minScale, maxScale);
        view = limited({ s: s, x: mx - pinch.cx * s, y: my - pinch.cy * s });
        schedule();
      } else if (pan) {
        view = limited({
          s: view.s,
          x: pan.vx + (event.clientX - pan.x),
          y: pan.vy + (event.clientY - pan.y),
        });
        samples.push({
          t: event.timeStamp,
          x: event.clientX,
          y: event.clientY,
        });
        while (samples.length > 2 && event.timeStamp - samples[0].t > 100) {
          samples.shift();
        }
        schedule();
      }
    }

    /** @param {PointerEvent} event */
    function pointerUp(event) {
      var p = pointers[event.pointerId];
      if (!p) return;
      delete pointers[event.pointerId];
      count -= 1;
      try {
        dialog.releasePointerCapture(event.pointerId);
      } catch {
        // Already released.
      }
      if (count === 0) dialog.removeAttribute('data-grabbing');
      if (event.type === 'pointercancel') {
        pan = null;
        pinch = null;
        return;
      }
      var wasPinch = !!pinch;
      pinch = null;
      if (count === 1) {
        // One finger of a pinch lifted: the other carries on as a pan.
        var rest = pointers[Object.keys(pointers)[0]];
        pan = { x: rest.x, y: rest.y, vx: view.x, vy: view.y };
        return;
      }
      if (count !== 0 || wasPinch) {
        pan = null;
        return;
      }
      pan = null;
      var moved = Math.hypot(event.clientX - p.x0, event.clientY - p.y0);
      var quick = event.timeStamp - p.t0 <= TAP_MS;
      if (moved <= TAP_MOVE && quick) {
        var last = tapAt;
        if (
          last &&
          event.timeStamp - last.t <= TAP_MS &&
          Math.hypot(event.clientX - last.x, event.clientY - last.y) <= 30
        ) {
          tapAt = null;
          doubleTap(event.clientX, event.clientY);
        } else {
          tapAt = { t: event.timeStamp, x: event.clientX, y: event.clientY };
        }
        return;
      }
      tapAt = null;
      startGlide(event.timeStamp);
    }

    /** @param {number} now the release time */
    function startGlide(now) {
      if (reduced() || samples.length < 2) return;
      var first = samples[0];
      var lastSample = samples[samples.length - 1];
      var dt = lastSample.t - first.t;
      if (dt <= 0 || now - lastSample.t > 80) return;
      var vx = (lastSample.x - first.x) / dt;
      var vy = (lastSample.y - first.y) / dt;
      if (Math.hypot(vx, vy) < 0.1) return;
      glide = { vx: vx, vy: vy, last: null };
      schedule();
    }

    /**
     * @param {number} px
     * @param {number} py
     */
    function doubleTap(px, py) {
      var fit = fitScale(vw, vh, w, h);
      if (view.s > 2 * fit) toFit();
      else zoomBy(2, px, py);
    }

    // ---- wheel and keys ----

    /** @param {WheelEvent} event */
    function wheel(event) {
      event.preventDefault();
      var unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? vh : 1;
      if (event.ctrlKey || event.metaKey) {
        var dy = clamp(event.deltaY * unit, -30, 30);
        var s = clamp(view.s * Math.exp(-dy * 0.01), minScale, maxScale);
        jump(zoomAbout(s, event.clientX, event.clientY, view));
        return;
      }
      var dx = event.deltaX * unit;
      var dyy = event.deltaY * unit;
      if (event.shiftKey && dx === 0) {
        dx = dyy;
        dyy = 0;
      }
      jump({ s: view.s, x: view.x - dx, y: view.y - dyy });
    }

    /** @param {KeyboardEvent} event */
    function key(event) {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      var handled = true;
      var from = base();
      switch (event.key) {
        case 'Escape':
          closeViewer();
          break;
        case '+':
        case '=':
          zoomBy(STEP);
          break;
        case '-':
        case '_':
          zoomBy(1 / STEP);
          break;
        case '0':
          toFit();
          break;
        case 'ArrowLeft':
          go({ s: from.s, x: from.x + ARROW_PX, y: from.y });
          break;
        case 'ArrowRight':
          go({ s: from.s, x: from.x - ARROW_PX, y: from.y });
          break;
        case 'ArrowUp':
          go({ s: from.s, x: from.x, y: from.y + ARROW_PX });
          break;
        case 'ArrowDown':
          go({ s: from.s, x: from.x, y: from.y - ARROW_PX });
          break;
        default:
          handled = false;
      }
      if (handled) event.preventDefault();
    }

    // ---- open and close ----

    function finish() {
      if (!openViewer) return;
      openViewer = false;
      window.removeEventListener('resize', onResize);
      clearTimeout(willChangeTimer);
      if (frame) window.cancelAnimationFrame(frame);
      if (dialog.open && typeof dialog.close === 'function') dialog.close();
      if (dialog.parentNode) dialog.parentNode.removeChild(dialog);
      var back = link && link.isConnected ? link : shown;
      if (back && back.focus) back.focus();
    }

    function closeViewer() {
      if (closing) return;
      closing = true;
      stopMotion();
      dialog.removeAttribute('data-open');
      if (reduced()) {
        finish();
        return;
      }
      var done = false;
      function once() {
        if (done) return;
        done = true;
        finish();
      }
      dialog.addEventListener('transitionend', once);
      setTimeout(once, 220);
    }

    function onResize() {
      var fitBefore = fitScale(vw, vh, w, h);
      measure();
      var fit = fitScale(vw, vh, w, h);
      view = limited({
        s: view.s * (fit / fitBefore),
        x: view.x,
        y: view.y,
      });
      write();
    }

    openViewer = true;
    measure();
    view = limited(openingView(vw, vh, w, h, rtl));
    write();
    percent.addEventListener('click', toFit);
    zoomIn.addEventListener('click', function () {
      zoomBy(STEP);
    });
    zoomOut.addEventListener('click', function () {
      zoomBy(1 / STEP);
    });
    close.addEventListener('click', closeViewer);
    dialog.addEventListener('pointerdown', pointerDown);
    dialog.addEventListener('pointermove', pointerMove);
    dialog.addEventListener('pointerup', pointerUp);
    dialog.addEventListener('pointercancel', pointerUp);
    dialog.addEventListener('wheel', wheel, { passive: false });
    dialog.addEventListener('keydown', key);
    dialog.addEventListener('cancel', function (event) {
      event.preventDefault();
      closeViewer();
    });
    dialog.addEventListener('dragstart', function (event) {
      event.preventDefault();
    });
    window.addEventListener('resize', onResize);
    if (reduced()) dialog.setAttribute('data-open', '');
    else
      window.requestAnimationFrame(function () {
        dialog.setAttribute('data-open', '');
      });
    close.focus();
    return true;
  }

  // ---- the page ----

  /** @param {HTMLElement} figure */
  function enhance(figure) {
    for (var k = 0; k < figure.children.length; k += 1) {
      if (figure.children[k].tagName === 'BUTTON') return;
    }
    var expand = button(say('diagram-open', 'Open diagram'), ICONS.expand);
    expand.addEventListener('click', function () {
      var links = figure.querySelectorAll('a');
      var visible = darkMode() && links.length > 1 ? links[1] : links[0];
      open(figure, /** @type {HTMLAnchorElement} */ (visible));
    });
    figure.appendChild(expand);
  }

  document.addEventListener('click', function (event) {
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    ) {
      return;
    }
    var target = /** @type {Element | null} */ (event.target);
    var link = target && target.closest ? target.closest('a') : null;
    var figure = link
      ? link.closest('figure[data-gala-block="mermaid"]')
      : null;
    if (!link || !figure) return;
    if (
      open(
        /** @type {HTMLElement} */ (figure),
        /** @type {HTMLAnchorElement} */ (link),
      )
    ) {
      event.preventDefault();
    }
  });

  var figures = document.querySelectorAll('figure[data-gala-block="mermaid"]');
  for (var i = 0; i < figures.length; i += 1) {
    enhance(/** @type {HTMLElement} */ (figures[i]));
  }
})();
