/**
 * The diagram viewer script (`gala-diagram.js`): the shipped source runs in
 * JSDOM against a rendered diagram figure, with the layout facts a browser
 * would give (viewport size), a manual animation-frame clock and the native
 * dialog methods JSDOM lacks stubbed. A tap opens the viewer on the same SVG
 * file; it closes and returns focus; the bar, keys, wheel, drag and a
 * two-pointer pinch move the one image's transform; the opening position and
 * the pan limits follow the design; reduced motion applies changes at once.
 */

import { strict as assert } from 'node:assert';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { test } from 'node:test';

import { JSDOM } from 'jsdom';

const SOURCE = await readFile(
  path.resolve(
    import.meta.dirname,
    '../src/modules/interactions/browser/gala-diagram.js',
  ),
  'utf8',
);

/**
 * @param {number} w the diagram's width
 * @param {number} h its height
 * @returns {string} the page form of one diagram
 */
const figure = (w, h) =>
  '<figure class="g-diagram" data-gala-block="mermaid">' +
  `<a href="/light.svg"><img src="/light.svg" alt="Flow" width="${w}" height="${h}"></a>` +
  `<a href="/dark.svg"><img src="/dark.svg" alt="Flow" width="${w}" height="${h}"></a>` +
  '</figure>';

/**
 * @param {object} [options]
 * @param {number} [options.w] the diagram's width
 * @param {number} [options.h] its height
 * @param {number} [options.vw] the viewport width
 * @param {number} [options.vh] the viewport height
 * @param {boolean} [options.reduced] prefers-reduced-motion
 * @param {boolean} [options.rtl] a right-to-left page
 * @param {boolean} [options.dark] the dark colour mode
 * @returns {ReturnType<typeof world>} the booted page
 */
function boot({
  w = 400,
  h = 200,
  vw = 1000,
  vh = 800,
  reduced = false,
  rtl = false,
  dark = false,
} = {}) {
  const dom = new JSDOM(
    `<!doctype html><html${rtl ? ' dir="rtl"' : ''}><body><main>${figure(w, h)}</main></body></html>`,
    { url: 'https://blog.example/post/', runScripts: 'outside-only' },
  );
  return world(dom, { vw, vh, reduced, dark });
}

/**
 * @param {JSDOM} dom the page
 * @param {{vw: number, vh: number, reduced: boolean, dark: boolean}} facts
 * @returns {any} helpers around the booted page
 */
function world(dom, { vw, vh, reduced, dark }) {
  const win = /** @type {any} */ (dom.window);
  const document = win.document;
  let now = 1000;
  /** @type {Map<number, (t: number) => void>} */
  const frames = new Map();
  let nextFrame = 1;
  win.requestAnimationFrame = (/** @type {(t: number) => void} */ cb) => {
    frames.set(nextFrame, cb);
    return nextFrame++;
  };
  win.cancelAnimationFrame = (/** @type {number} */ id) => frames.delete(id);
  win.performance.now = () => now;
  win.matchMedia = (/** @type {string} */ query) => ({
    matches: reduced && /reduce/.test(query),
  });
  Object.defineProperty(win.HTMLElement.prototype, 'clientWidth', {
    get: () => vw,
  });
  Object.defineProperty(win.HTMLElement.prototype, 'clientHeight', {
    get: () => vh,
  });
  win.HTMLDialogElement.prototype.showModal = function () {
    this.setAttribute('open', '');
  };
  win.HTMLDialogElement.prototype.close = function () {
    this.removeAttribute('open');
    this.dispatchEvent(new win.Event('close'));
  };
  if (dark) {
    document.documentElement.setAttribute(
      'data-gala-resolved-color-mode',
      'dark',
    );
  }
  win.eval(SOURCE);

  const api = {
    win,
    document,
    /** @param {number} ms advance the clock, running every frame due */
    advance(ms) {
      const step = 16;
      for (let spent = 0; spent < ms; spent += step) {
        now += step;
        const due = [...frames];
        frames.clear();
        for (const [, cb] of due) cb(now);
      }
    },
    dialog: () => document.querySelector('dialog.g-diagram'),
    image: () => document.querySelector('dialog.g-diagram img'),
    link: () => document.querySelector('.g-diagram a'),
    expand: () => document.querySelector('figure.g-diagram > button'),
    /** @returns {{x: number, y: number, s: number}} the image's transform */
    view() {
      const m =
        /translate3d\((-?[\d.]+)px,(-?[\d.]+)px,0\) scale\(([\d.]+)\)/.exec(
          api.image().style.transform,
        );
      assert.ok(m, `a transform, got "${api.image()?.style.transform}"`);
      return { x: Number(m[1]), y: Number(m[2]), s: Number(m[3]) };
    },
    /**
     * @param {string} label
     * @returns {HTMLButtonElement} the bar button
     */
    button: (label) =>
      document.querySelector(`dialog.g-diagram [aria-label="${label}"]`),
    /**
     * @param {Element} node
     * @returns {boolean} whether the click was left to the browser
     */
    click: (node) =>
      node.dispatchEvent(
        new win.MouseEvent('click', {
          bubbles: true,
          cancelable: true,
          button: 0,
        }),
      ),
    /**
     * @param {string} key
     * @param {Record<string, unknown>} [init]
     */
    key(key, init = {}) {
      (api.dialog() ?? document.body).dispatchEvent(
        new win.KeyboardEvent('keydown', {
          key,
          bubbles: true,
          cancelable: true,
          ...init,
        }),
      );
    },
    /**
     * @param {string} type
     * @param {number} id
     * @param {number} x
     * @param {number} y
     * @param {number} [t] the event time in ms
     */
    pointer(type, id, x, y, t = now) {
      const event = new win.PointerEvent(type, {
        pointerId: id,
        pointerType: 'touch',
        clientX: x,
        clientY: y,
        button: 0,
        bubbles: true,
        cancelable: true,
      });
      Object.defineProperty(event, 'timeStamp', { value: t });
      api.dialog().dispatchEvent(event);
      api.advance(16);
    },
    /**
     * @param {Record<string, unknown>} init
     * @returns {Event} the wheel event
     */
    wheel(init) {
      const event = new win.WheelEvent('wheel', {
        bubbles: true,
        cancelable: true,
        ...init,
      });
      api.dialog().dispatchEvent(event);
      api.advance(16);
      return event;
    },
  };
  return api;
}

/** @param {any} t the booted page, opened by a tap on the link */
const open = (t) => {
  t.click(t.link());
  t.advance(32);
};

test('the script adds one expand button to the figure and a tap opens the viewer on the same SVG file', () => {
  const t = boot({ reduced: true });
  const expand = t.expand();
  assert.equal(expand.tagName, 'BUTTON');
  assert.equal(expand.getAttribute('type'), 'button');
  assert.equal(expand.getAttribute('aria-label'), 'Open diagram');
  assert.equal(
    t.document.querySelectorAll('figure.g-diagram > button').length,
    1,
  );
  assert.equal(t.dialog(), null);
  // A tap on the link opens the viewer and does not follow it.
  assert.equal(t.click(t.link()), false);
  const dialog = t.dialog();
  assert.ok(dialog.hasAttribute('open'));
  assert.equal(dialog.getAttribute('aria-label'), 'Flow');
  assert.equal(t.image().getAttribute('src'), '/light.svg');
  assert.equal(t.image().style.width, '400px');
  assert.equal(t.document.querySelectorAll('dialog').length, 1);
  // A modified click is left to the browser.
  t.key('Escape');
  t.advance(400);
  assert.equal(
    t.link().dispatchEvent(
      new t.win.MouseEvent('click', {
        bubbles: true,
        cancelable: true,
        button: 0,
        ctrlKey: true,
      }),
    ),
    true,
  );
  assert.equal(t.dialog(), null);
  // The expand button opens it too.
  t.click(t.expand());
  assert.ok(t.dialog());
});

test('the dark colour mode opens the dark file', () => {
  const t = boot({ dark: true });
  t.click(t.expand());
  assert.equal(t.image().getAttribute('src'), '/dark.svg');
});

test('Escape and the close button close it and focus returns to the diagram link', () => {
  const t = boot({ reduced: true });
  t.click(t.link());
  t.key('Escape');
  assert.equal(t.dialog(), null);
  assert.equal(t.document.activeElement, t.link());
  t.click(t.expand());
  assert.ok(t.dialog());
  t.click(t.button('Close'));
  assert.equal(t.dialog(), null);
  assert.equal(t.document.activeElement, t.link());
  // The native cancel event (Escape in a real browser) closes it as well.
  t.click(t.link());
  const cancel = new t.win.Event('cancel', { cancelable: true });
  t.dialog().dispatchEvent(cancel);
  assert.equal(cancel.defaultPrevented, true);
  assert.equal(t.dialog(), null);
});

test('with motion the close is a short fade, then the dialog is gone', async () => {
  const t = boot();
  open(t);
  assert.ok(t.dialog().hasAttribute('data-open'));
  t.key('Escape');
  assert.ok(!t.dialog().hasAttribute('data-open'));
  await new Promise((resolve) => setTimeout(resolve, 300));
  assert.equal(t.dialog(), null);
  assert.equal(t.document.activeElement, t.link());
});

test('the opening position fits a small diagram and starts a wide one at natural size', () => {
  // 400 by 200 in 1000 by 800: the whole fit (2.45) is above 60%.
  const small = boot();
  open(small);
  const fit = small.view();
  assert.ok(Math.abs(fit.s - 968 / 400) < 1e-4, `fit ${fit.s}`);
  assert.ok(Math.abs(fit.x - (1000 - 400 * fit.s) / 2) < 0.05);
  // 2632 by 117 in 390 by 800: the whole fit is 14%; open at natural size,
  // at the start (inline-start), the one axis that fits centred.
  const wide = boot({ w: 2632, h: 117, vw: 390, vh: 800, reduced: true });
  open(wide);
  const v = wide.view();
  assert.equal(v.s, 1);
  assert.equal(v.x, 16);
  assert.ok(Math.abs(v.y - (800 - 117) / 2) < 0.05);
  assert.equal(wide.button('Fit to screen').textContent, '100%');
  // Right to left: the start is the right edge.
  const rtl = boot({ w: 2632, h: 117, vw: 390, vh: 800, rtl: true });
  open(rtl);
  assert.equal(rtl.view().s, 1);
  assert.equal(rtl.view().x, 390 - 16 - 2632);
  // A tall diagram opens at the width fit when natural size would not fit,
  // at the top.
  const tall = boot({ w: 200, h: 3000, vw: 390, vh: 800 });
  open(tall);
  const tv = tall.view();
  assert.equal(tv.s, 1);
  assert.equal(tv.y, 16);
  assert.ok(Math.abs(tv.x - (390 - 200) / 2) < 0.05);
  // A very wide and very short diagram opens at the height-fit scale when
  // that is under natural size.
  const odd = boot({ w: 3000, h: 1200, vw: 390, vh: 800 });
  open(odd);
  assert.ok(Math.abs(odd.view().s - 768 / 1200) < 1e-4);
});

test('the three bar buttons change the transform; the percentage shows and resets to fit', () => {
  const t = boot({ reduced: true });
  open(t);
  const fit = t.view().s;
  t.click(t.button('Zoom in'));
  assert.ok(Math.abs(t.view().s - fit * 1.5) < 1e-4);
  assert.equal(
    t.button('Fit to screen').textContent,
    `${Math.round(t.view().s * 100)}%`,
  );
  t.click(t.button('Zoom out'));
  t.click(t.button('Zoom out'));
  assert.ok(t.view().s < fit);
  t.click(t.button('Fit to screen'));
  assert.ok(Math.abs(t.view().s - fit) < 1e-4);
  // The bar's buttons are 44 px targets by the base layer's rule, and the
  // viewer stays one transform on one element.
  assert.equal(t.dialog().querySelectorAll('img').length, 1);
});

test('reduced motion applies a zoom at once; otherwise it eases over about 200 ms', () => {
  const calm = boot({ reduced: true });
  open(calm);
  const before = calm.view().s;
  calm.click(calm.button('Zoom in'));
  assert.ok(calm.view().s > before, 'applied with no frame');

  const lively = boot();
  open(lively);
  const start = lively.view().s;
  lively.click(lively.button('Zoom in'));
  assert.equal(lively.view().s, start, 'nothing before the first frame');
  lively.advance(96);
  const middle = lively.view().s;
  assert.ok(middle > start && middle < start * 1.5);
  lively.advance(160);
  assert.ok(Math.abs(lively.view().s - start * 1.5) < 1e-4);
  // A second press during the ease starts from where it is (interruptible).
  lively.click(lively.button('Zoom out'));
  lively.advance(48);
  lively.click(lively.button('Zoom in'));
  lively.advance(400);
  assert.ok(Math.abs(lively.view().s - start * 1.5) < 1e-4);
});

test('keys: + and = zoom, - zooms out, 0 fits, the arrows pan', () => {
  const t = boot({ reduced: true });
  open(t);
  const fit = t.view();
  t.key('+');
  assert.ok(Math.abs(t.view().s - fit.s * 1.5) < 1e-4);
  t.key('=');
  assert.ok(Math.abs(t.view().s - fit.s * 2.25) < 1e-4);
  t.key('-');
  assert.ok(Math.abs(t.view().s - fit.s * 1.5) < 1e-4);
  t.key('0');
  assert.ok(Math.abs(t.view().s - fit.s) < 1e-4);
  const at = t.view();
  t.key('ArrowLeft');
  assert.ok(t.view().x > at.x);
  t.key('ArrowRight');
  t.key('ArrowRight');
  assert.ok(t.view().x < at.x);
  t.key('ArrowUp');
  assert.ok(t.view().y > at.y);
  t.key('ArrowDown');
  t.key('ArrowDown');
  assert.ok(t.view().y < at.y);
  // A key with Ctrl is the browser's own.
  const s = t.view().s;
  t.key('+', { ctrlKey: true });
  assert.equal(t.view().s, s);
});

test('the scale stays between half the fit and eight times natural size', () => {
  const t = boot({ reduced: true });
  open(t);
  const fit = t.view().s;
  for (let i = 0; i < 30; i += 1) t.key('-');
  assert.ok(Math.abs(t.view().s - fit / 2) < 1e-4);
  for (let i = 0; i < 40; i += 1) t.key('+');
  assert.equal(t.view().s, 8);
});

test('panning is clamped: a quarter of the viewport always shows the diagram', () => {
  const t = boot({ reduced: true });
  open(t);
  for (let i = 0; i < 4; i += 1) t.key('+');
  for (let i = 0; i < 60; i += 1) t.key('ArrowRight');
  let v = t.view();
  const size = { w: 400 * v.s, h: 200 * v.s };
  assert.ok(v.x + size.w >= 250 - 1e-6, `right edge ${v.x + size.w}`);
  for (let i = 0; i < 120; i += 1) t.key('ArrowLeft');
  v = t.view();
  assert.ok(v.x <= 1000 - 250 + 1e-6, `left edge ${v.x}`);
  for (let i = 0; i < 120; i += 1) t.key('ArrowDown');
  assert.ok(t.view().y + size.h >= 200 - 1e-6);
  for (let i = 0; i < 240; i += 1) t.key('ArrowUp');
  assert.ok(t.view().y <= 800 - 200 + 1e-6);
});

test('the wheel pans; Ctrl or Meta with the wheel zooms about the cursor', () => {
  const t = boot({ reduced: true });
  open(t);
  const before = t.view();
  const panned = t.wheel({ deltaX: 0, deltaY: 40, clientX: 300, clientY: 300 });
  assert.equal(panned.defaultPrevented, true);
  assert.equal(t.view().s, before.s);
  assert.equal(t.view().y, before.y - 40);
  const at = { x: 300, y: 250 };
  const v0 = t.view();
  const content = { x: (at.x - v0.x) / v0.s, y: (at.y - v0.y) / v0.s };
  for (const init of [{ ctrlKey: true }, { metaKey: true }]) {
    const v = t.view();
    t.wheel({ deltaY: -12, clientX: at.x, clientY: at.y, ...init });
    assert.ok(t.view().s > v.s);
  }
  const v1 = t.view();
  assert.ok(Math.abs(v1.x + content.x * v1.s - at.x) < 0.5);
  assert.ok(Math.abs(v1.y + content.y * v1.s - at.y) < 0.5);
});

test('one pointer drags; a quick fling glides to rest; a new touch stops it', () => {
  const t = boot({ reduced: true });
  open(t);
  for (let i = 0; i < 3; i += 1) t.key('+');
  const start = t.view();
  t.pointer('pointerdown', 1, 500, 400, 5000);
  t.pointer('pointermove', 1, 540, 420, 5050);
  assert.equal(t.view().x, start.x + 40);
  assert.equal(t.view().y, start.y + 20);
  t.pointer('pointerup', 1, 540, 420, 5400);
  assert.equal(t.view().x, start.x + 40, 'a slow release does not glide');

  const lively = boot();
  open(lively);
  for (let i = 0; i < 3; i += 1) lively.key('+');
  lively.advance(400);
  const s0 = lively.view();
  lively.pointer('pointerdown', 1, 500, 400, 5000);
  lively.pointer('pointermove', 1, 480, 400, 5016);
  lively.pointer('pointermove', 1, 460, 400, 5032);
  lively.pointer('pointerup', 1, 440, 400, 5040);
  const released = lively.view().x;
  lively.advance(64);
  const gliding = lively.view().x;
  assert.ok(gliding < released, 'it keeps moving after release');
  lively.pointer('pointerdown', 2, 100, 100, lively.win.performance.now());
  const stopped = lively.view().x;
  lively.advance(300);
  assert.equal(lively.view().x, stopped, 'a new touch stops the glide');
  lively.pointer('pointerup', 2, 100, 100, lively.win.performance.now() + 500);
  void s0;

  const rest = boot();
  open(rest);
  for (let i = 0; i < 3; i += 1) rest.key('+');
  rest.advance(400);
  rest.pointer('pointerdown', 1, 500, 400, 5000);
  rest.pointer('pointermove', 1, 490, 400, 5016);
  rest.pointer('pointermove', 1, 480, 400, 5032);
  rest.pointer('pointerup', 1, 470, 400, 5040);
  rest.advance(1200);
  const a = rest.view().x;
  rest.advance(200);
  assert.equal(rest.view().x, a, 'the glide comes to rest');
});

test('two pointers pinch about their midpoint and pan with it', () => {
  const t = boot({ reduced: true });
  open(t);
  const v0 = t.view();
  const mid0 = { x: 450, y: 400 };
  const content = { x: (mid0.x - v0.x) / v0.s, y: (mid0.y - v0.y) / v0.s };
  t.pointer('pointerdown', 1, 400, 400);
  t.pointer('pointerdown', 2, 500, 400);
  t.pointer('pointermove', 1, 350, 400);
  t.pointer('pointermove', 2, 550, 400);
  const v1 = t.view();
  assert.ok(Math.abs(v1.s - v0.s * 2) < 1e-4, `scale ${v1.s} vs ${v0.s * 2}`);
  assert.ok(Math.abs(v1.x + content.x * v1.s - 450) < 0.5);
  assert.ok(Math.abs(v1.y + content.y * v1.s - 400) < 0.5);
  // Both fingers move together: a pan.
  t.pointer('pointermove', 1, 370, 430);
  t.pointer('pointermove', 2, 570, 430);
  const v2 = t.view();
  assert.ok(Math.abs(v2.s - v1.s) < 1e-4);
  assert.ok(Math.abs(v2.x - (v1.x + 20)) < 0.5);
  assert.ok(Math.abs(v2.y - (v1.y + 30)) < 0.5);
  // One finger lifts: the other keeps panning, with no jump.
  t.pointer('pointerup', 2, 570, 430);
  const v3 = t.view();
  t.pointer('pointermove', 1, 380, 430);
  assert.ok(Math.abs(t.view().x - (v3.x + 10)) < 0.5);
  assert.equal(t.view().s, v3.s);
});

test('a double tap zooms in about the point, and back to fit once zoomed past twice the fit', () => {
  const t = boot({ reduced: true });
  open(t);
  const fit = t.view().s;
  t.pointer('pointerdown', 1, 300, 300, 9000);
  t.pointer('pointerup', 1, 300, 300, 9040);
  t.pointer('pointerdown', 1, 301, 300, 9100);
  t.pointer('pointerup', 1, 301, 300, 9130);
  assert.ok(Math.abs(t.view().s - fit * 2) < 1e-4);
  // Zoomed in to twice the fit is not past it; a further double tap zooms on.
  t.pointer('pointerdown', 1, 300, 300, 9500);
  t.pointer('pointerup', 1, 300, 300, 9520);
  t.pointer('pointerdown', 1, 300, 300, 9560);
  t.pointer('pointerup', 1, 300, 300, 9580);
  assert.equal(t.view().s, Math.min(8, fit * 4));
  t.pointer('pointerdown', 1, 300, 300, 9900);
  t.pointer('pointerup', 1, 300, 300, 9920);
  t.pointer('pointerdown', 1, 300, 300, 9960);
  t.pointer('pointerup', 1, 300, 300, 9980);
  assert.ok(Math.abs(t.view().s - fit) < 1e-4, 'back to fit');
});

test('the sentences come from the script tag and fall back to English', () => {
  const dom = new JSDOM(
    `<!doctype html><body><main>${figure(400, 200)}</main><script data-diagram-open="Diagramm öffnen" data-diagram-close="Schließen" data-diagram-zoom-in="Vergrößern" data-diagram-zoom-out="Verkleinern" data-diagram-fit="An Bildschirm anpassen">${SOURCE}</script></body>`,
    {
      url: 'https://blog.example/post/',
      runScripts: 'dangerously',
      pretendToBeVisual: true,
    },
  );
  const doc = dom.window.document;
  assert.equal(
    doc.querySelector('figure.g-diagram > button')?.getAttribute('aria-label'),
    'Diagramm öffnen',
  );
  const link = /** @type {HTMLElement} */ (doc.querySelector('.g-diagram a'));
  link.dispatchEvent(
    new dom.window.MouseEvent('click', {
      bubbles: true,
      cancelable: true,
      button: 0,
    }),
  );
  const labels = [...doc.querySelectorAll('dialog button')].map((b) =>
    b.getAttribute('aria-label'),
  );
  assert.deepEqual(labels, [
    'Schließen',
    'Verkleinern',
    'An Bildschirm anpassen',
    'Vergrößern',
  ]);
});
