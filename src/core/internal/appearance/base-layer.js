/**
 * The template-owned `gala-base` cascade layer: the stylesheet this renderer
 * itself writes on every build, independent of whether a theme is selected.
 * Since contract 3.0.0 it owns the whole layout and every component rule of
 * the site (header, cards, article, prose, code, search dialog, footer,
 * responsive breakpoints, scroll-driven and view-transition motion). A theme
 * supplies only design values (the closed token catalog, `--gala-<token-key>`
 * custom properties declared in the `gala-tokens` layer) plus optional skin
 * CSS; no component rule below contains a literal colour, font family or
 * radius, so restyling the site is a token change.
 *
 * Two parts, both inside one `@layer gala-base { ... }` block:
 *
 * 1. {@link GALA_BASE_DEFAULT_TOKEN_CSS}: a compact default value for every
 *    token, light and dark, so a publication with no theme selected is still
 *    legible. Being in the lowest layer, any theme token declaration wins
 *    regardless of selector specificity.
 * 2. {@link GALA_BASE_COMPONENT_CSS}: the component rules, which read tokens
 *    only (`test/base-layer-tokens.test.js` enforces that every `var()` names
 *    a catalog token and that no component rule carries a colour literal).
 *
 * The layer-order statement (`@layer gala-base, gala-tokens, ...;`) is the
 * stylesheet's first line, so layer order is independent of `<link>` order
 * and needs no inline `<style>` (CSP `style-src 'self'`). A top-level
 * `@view-transition { navigation: auto; }` (inside
 * `prefers-reduced-motion: no-preference`) opts every page into
 * cross-document view transitions; the optional site script names the cover
 * image so it morphs between a card and its article.
 *
 * Its bytes are a pure function of this module's own source, never of any
 * per-publication or per-theme input, so a fixed output path carries no
 * collision risk.
 */

import { readerFontFaceCss } from '../reader-assets.js';
import { ORDERED_LAYERS } from './styling-contract.js';

/** @type {string} the candidate-output-directory-relative path this
 * stylesheet is always written to (never content-addressed). */
export const GALA_BASE_STYLESHEET_PATH = 'assets/gala-base-v1.css';

/** @type {string} the `manifestAsset`/`manifestRoute` `mediaType` for this
 * stylesheet. */
export const GALA_BASE_STYLESHEET_MEDIA_TYPE = 'text/css; charset=utf-8';

/**
 * Default value of every token as `[light, dark]` (a bare string is the same
 * in both palettes), mirroring the reference "Default" theme. The key order
 * is the catalog's own byte order.
 *
 * @type {Readonly<Record<string, string | string[]>>}
 */
export const GALA_BASE_DEFAULT_TOKENS = Object.freeze({
  'border-button': 'none',
  'border-card': ['1px solid #e2e6ec', '1px solid #232a34'],
  'border-chip': 'none',
  'border-code': ['none', '1px solid #232a34'],
  'border-media-divider': 'none',
  'border-quote': ['4px solid #2b59ff', '4px solid #7b97ff'],
  'border-row-divider': 'none',
  'border-section-rule': 'none',
  'border-width': '1px',
  'card-inset': '0.5rem',
  'card-pad': '0.75rem 0.9rem 1.1rem',
  'card-title-size': '1.25rem',
  'chip-pad': '0.28rem 0.65rem',
  'color-accent': ['#2b59ff', '#7b97ff'],
  'color-accent-2': ['#00a3a3', '#3fd0c9'],
  'color-border': ['#e2e6ec', '#232a34'],
  'color-btn-panel': '#ffffff',
  'color-btn-panel-text': ['#2b59ff', '#18245c'],
  'color-btn-text': ['#ffffff', '#0b1020'],
  'color-canvas': ['#f7f8fa', '#0b0d11'],
  'color-chip-text': ['#1d3fc4', '#b5c6ff'],
  'color-code-canvas': ['#0f1520', '#0f1319'],
  'color-code-text': '#e6edf6',
  'color-danger': ['#c92a2a', '#ff8787'],
  'color-focus': ['#2b59ff', '#9db2ff'],
  'color-footer': ['#ffffff', '#12161c'],
  'color-header': ['#f7f8facc', '#0b0d11b8'],
  'color-icon-accent': ['#2b59ff', '#7b97ff'],
  'color-input': '#ffffff1a',
  'color-input-border': '#ffffff4d',
  'color-link': ['#2148e0', '#9db2ff'],
  'color-link-underline': ['#2148e059', '#9db2ff59'],
  'color-link-underline-hover': ['#2148e0', '#9db2ff'],
  'color-link-visited': ['#5b3fc4', '#b79dff'],
  'color-on-accent': ['#ffffff', '#0b1020'],
  'color-overlay': ['#0a0e1473', '#00000099'],
  'color-panel-muted': '#ffffffc7',
  'color-panel-text': '#ffffff',
  'color-selection': ['#cfdbff', '#2a3a7a'],
  'color-success': ['#1f8a4c', '#5fd18b'],
  'color-surface': ['#ffffff', '#12161c'],
  'color-surface-raised': ['#eef1f5', '#1a1f27'],
  'color-syntax-comment': '#7d8aa0',
  'color-syntax-function': '#7cc7ff',
  'color-syntax-keyword': '#c4a7ff',
  'color-syntax-number': '#ffc27a',
  'color-syntax-string': '#9be3a5',
  'color-text': ['#0f1419', '#e8ecf2'],
  'color-text-faint': ['#8a94a3', '#6b7686'],
  'color-text-muted': ['#556070', '#9aa5b5'],
  'color-toc-active': '#00000000',
  'color-toc-active-text': ['#0f1419', '#e8ecf2'],
  'color-warning': ['#b26a00', '#ffb454'],
  'content-measure': '42rem',
  'decor-size': '100% 46rem',
  'display-max': '4rem',
  'display-style': 'normal',
  'duration-base': '320ms',
  'duration-fast': '160ms',
  'duration-slow': '700ms',
  'ease-spring': 'cubic-bezier(0.34, 1.4, 0.64, 1)',
  'ease-standard': 'cubic-bezier(0.2, 0.8, 0.2, 1)',
  'focus-width': '3px',
  'font-body':
    'ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
  'font-display':
    'ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
  'font-label':
    'ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
  'font-mono': 'ui-monospace, "SF Mono", Menlo, Consolas, monospace',
  'font-ui':
    'ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
  'label-transform': 'uppercase',
  'lift-x': '0',
  'lift-y': '-4px',
  'link-offset': '0.22em',
  'link-offset-hover': '0.3em',
  'link-skip-ink': 'auto',
  'link-thickness': '0.08em',
  'media-filter': 'none',
  'media-filter-hover': 'none',
  'media-zoom': '1.045',
  'paint-button': ['#2b59ff', '#7b97ff'],
  'paint-chip': ['#e8eeff', '#1a2346'],
  'paint-page-decor': [
    'radial-gradient(60rem 28rem at 88% -8%, #dfe7ff 0%, transparent 62%)',
    'radial-gradient(60rem 28rem at 88% -8%, #17204a 0%, transparent 62%)',
  ],
  'paint-panel': [
    'linear-gradient(135deg, #1d3fc4, #2b59ff 55%, #00a3a3)',
    'linear-gradient(135deg, #18245c, #2a3f9e 55%, #0f6f6c)',
  ],
  'prose-leading': '1.75',
  'prose-size': '1.125rem',
  'quote-align': 'start',
  'quote-mark': 'none',
  'quote-pad': '0.25em 0 0.25em 1.25em',
  'quote-style': 'normal',
  'quote-transform': 'none',
  'radius-avatar': '50%',
  'radius-large': '22px',
  'radius-media': '10px',
  'radius-medium': '14px',
  'radius-pill': '999px',
  'radius-small': '8px',
  'row-pad': '0',
  'shadow-avatar-ring': [
    '0 0 0 2px #f7f8fa, 0 0 0 3px #e2e6ec',
    '0 0 0 2px #0b0d11, 0 0 0 3px #232a34',
  ],
  'shadow-button': [
    '0 1px 2px #1018281f, 0 6px 16px -8px #2b59ff8c',
    '0 6px 18px -8px #7b97ff99',
  ],
  'shadow-card': [
    '0 1px 2px #1018280d, 0 10px 24px -14px #1018282e',
    'inset 0 1px 0 #ffffff08, 0 12px 28px -16px #000000b3',
  ],
  'shadow-card-hover': [
    '0 2px 4px #1018280f, 0 28px 48px -22px #10182852',
    'inset 0 1px 0 #ffffff0d, 0 30px 50px -24px #000000d9',
  ],
  'shadow-dialog': [
    '0 40px 80px -20px #0a0e1473',
    '0 40px 80px -20px #000000cc',
  ],
  'space-1': '0.25rem',
  'space-2': '0.5rem',
  'space-3': '0.75rem',
  'space-4': '1rem',
  'space-6': '1.5rem',
  'space-8': '2rem',
  'title-transform': 'none',
  'tracking-display': '-0.035em',
  'tracking-label': '0.08em',
  'tracking-title': '-0.015em',
  'weight-display': '800',
  'weight-normal': '400',
  'weight-strong': '700',
  'weight-title': '700',
  'weight-ui': '600',
});

/** @type {readonly string[]} every token key this layer defaults, sorted. */
export const GALA_BASE_DEFAULT_TOKEN_KEYS = Object.freeze(
  Object.keys(GALA_BASE_DEFAULT_TOKENS),
);

/**
 * @param {number} index 0 for light, 1 for dark
 * @returns {string} the declaration list for one palette
 */
function defaultDeclarations(index) {
  return Object.entries(GALA_BASE_DEFAULT_TOKENS)
    .map(([key, value]) => {
      const resolved = typeof value === 'string' ? value : (value[index] ?? '');
      return `--gala-${key}:${resolved};`;
    })
    .join('');
}

/**
 * Default token values, light then dark, in the template's own layer.
 *
 * @type {string}
 */
export const GALA_BASE_DEFAULT_TOKEN_CSS =
  `[data-gala-publication-root]{color-scheme:light;${defaultDeclarations(0)}}\n` +
  `[data-gala-publication-root][data-gala-resolved-color-mode="dark"]{color-scheme:dark;${defaultDeclarations(1)}}\n`;

/**
 * The component rules: tokens only, no colour literal.
 *
 * @type {string}
 */
export const GALA_BASE_COMPONENT_CSS = `
  /* ---------- root ---------- */
  [data-gala-publication-root] {
    min-height: 100vh;
    scroll-padding-top: 6rem;
    background: var(--gala-paint-page-decor) no-repeat, var(--gala-color-canvas);
    background-size: var(--gala-decor-size), auto;
    color: var(--gala-color-text);
    font-family: var(--gala-font-body);
    font-weight: var(--gala-weight-normal);
    font-size: 1rem;
    line-height: 1.55;
    -webkit-font-smoothing: antialiased;
    text-rendering: optimizeLegibility;
    -webkit-text-size-adjust: 100%;
    text-size-adjust: 100%;
  }
  [data-gala-publication-root] :where(body) {
    margin: 0;
    transition: background-color var(--gala-duration-base) var(--gala-ease-standard), color var(--gala-duration-base) var(--gala-ease-standard);
  }
  [data-gala-publication-root] *, [data-gala-publication-root] *::before, [data-gala-publication-root] *::after { box-sizing: border-box; }
  [data-gala-publication-root] [hidden] { display: none !important; }
  [data-gala-publication-root] ::selection { background: var(--gala-color-selection); color: var(--gala-color-text); }
  /* The one rule that makes the focus tokens paint a ring: outline-style is
     never set by a token, and this layer's low precedence lets a theme's
     outline-color/outline-width still win. */
  [data-gala-publication-root] :focus-visible {
    outline-style: solid;
    outline-width: var(--gala-focus-width);
    outline-color: var(--gala-color-focus);
    outline-offset: 3px;
  }
  [data-gala-publication-root] :where(img) { display: block; max-width: 100%; height: auto; }
  [data-gala-publication-root] :where(a) { color: inherit; text-decoration: none; }
  [data-gala-publication-root] :where(h1, h2, h3, p) { margin: 0; }
  [data-gala-publication-root] :where(button) { font: inherit; color: inherit; }
  [data-gala-publication-root] :where(ul, ol) { margin: 0; padding: 0; list-style: none; }

  .g-wrap { width: 100%; max-width: 76rem; margin-inline: auto; padding-inline: clamp(16px, 4vw, 40px); }
  .g-sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
  .g-main { outline: none; }
  .g-icon { width: 1.1em; height: 1.1em; flex: none; fill: none; stroke: currentColor; stroke-width: 1.9; stroke-linecap: round; stroke-linejoin: round; }
  .g-dot { display: inline-block; width: 3px; height: 3px; border-radius: 50%; background: currentColor; opacity: .55; margin-inline: .55em; vertical-align: middle; }
  .g-skip { position: absolute; left: var(--gala-space-4); top: -4rem; z-index: 50; padding: var(--gala-space-3) var(--gala-space-4); background: var(--gala-paint-button); color: var(--gala-color-btn-text); border-radius: var(--gala-radius-small); font-family: var(--gala-font-ui); }
  .g-skip:focus { top: var(--gala-space-4); }

  /* ---------- type primitives ---------- */
  .g-label {
    display: inline-flex; align-items: center; gap: .45em;
    font-family: var(--gala-font-label); font-size: .75rem; font-weight: var(--gala-weight-ui);
    text-transform: var(--gala-label-transform); letter-spacing: var(--gala-tracking-label); color: var(--gala-color-text-muted);
  }
  .g-hero h2, .g-article-head h1, .g-topic-hero h1 {
    font-family: var(--gala-font-display); font-weight: var(--gala-weight-display); font-style: var(--gala-display-style);
    font-size: clamp(2.25rem, 1.2rem + 3.6vw, var(--gala-display-max)); line-height: 1.02;
    letter-spacing: var(--gala-tracking-display); text-transform: var(--gala-title-transform); text-wrap: balance;
  }
  .g-topic-hero h1 { font-size: clamp(2rem, 1.2rem + 2.8vw, calc(var(--gala-display-max) * .8)); }
  .g-hero h2 a { background: linear-gradient(currentColor, currentColor) 0 100% / 0 .06em no-repeat; transition: background-size var(--gala-duration-slow) var(--gala-ease-standard); }
  .g-hero h2 a:hover { background-size: 100% .06em; }
  .g-dek { font-size: clamp(1.075rem, 1rem + .35vw, 1.3rem); line-height: 1.5; color: var(--gala-color-text-muted); text-wrap: pretty; max-width: 40rem; }
  .g-section-head h2, .g-series-card h2, .g-panel h2 {
    font-family: var(--gala-font-display); font-weight: var(--gala-weight-title); font-size: clamp(1.45rem, 1.2rem + .9vw, 2rem);
    letter-spacing: var(--gala-tracking-title); text-transform: var(--gala-title-transform); line-height: 1.15;
  }
  .g-meta { display: inline-flex; align-items: center; flex-wrap: wrap; font-family: var(--gala-font-ui); font-size: .8125rem; color: var(--gala-color-text-muted); font-variant-numeric: tabular-nums; }
  .g-meta > span:last-child { display: inline-flex; align-items: center; gap: .3em; }
  .g-meta .g-icon { width: .95em; height: .95em; }
  .g-kbd { font-family: var(--gala-font-mono); font-size: .7rem; padding: .1rem .4rem; border-radius: var(--gala-radius-small); border: var(--gala-border-width) solid var(--gala-color-border); color: var(--gala-color-text-muted); background: var(--gala-color-surface); }

  /* ---------- controls ---------- */
  .g-btn {
    display: inline-flex; align-items: center; justify-content: center; gap: .55em;
    min-height: 2.75rem; padding: .7rem 1.2rem; border-radius: var(--gala-radius-pill);
    background: var(--gala-paint-button); color: var(--gala-color-btn-text); border: var(--gala-border-button); box-shadow: var(--gala-shadow-button);
    font-family: var(--gala-font-ui); font-weight: var(--gala-weight-ui); font-size: .9375rem; letter-spacing: -0.005em;
    cursor: pointer; white-space: nowrap;
    transition: transform var(--gala-duration-fast) var(--gala-ease-standard), box-shadow var(--gala-duration-base) var(--gala-ease-standard), filter var(--gala-duration-base) var(--gala-ease-standard);
  }
  .g-btn .g-icon { transition: transform var(--gala-duration-base) var(--gala-ease-spring); }
  .g-btn:hover { filter: brightness(1.07) saturate(1.05); transform: translateY(-2px); }
  .g-btn:hover .g-icon { transform: translateX(3px); }
  .g-btn:active { transform: scale(.97); }

  .g-icon-btn {
    display: inline-grid; place-items: center; width: 2.5rem; height: 2.5rem; flex: none; padding: 0;
    border-radius: var(--gala-radius-pill); border: var(--gala-border-width) solid transparent; background: transparent; color: var(--gala-color-text-muted); cursor: pointer;
    transition: background-color var(--gala-duration-fast) var(--gala-ease-standard), color var(--gala-duration-fast) var(--gala-ease-standard), transform var(--gala-duration-fast) var(--gala-ease-standard);
  }
  .g-icon-btn .g-icon { width: 1.2rem; height: 1.2rem; }
  .g-icon-btn:hover { background: var(--gala-color-surface-raised); color: var(--gala-color-text); }
  .g-icon-btn:active { transform: scale(.92); }
  .g-icon-btn[aria-pressed="true"] { color: var(--gala-color-accent); }
  .g-icon-btn[aria-pressed="true"] .g-icon { fill: currentColor; }
  .g-mode-icon { display: none; animation: g-spin-in var(--gala-duration-slow) var(--gala-ease-spring); }
  .g-mode-system { display: inline-grid; }
  [data-gala-color-mode-selection="light"] .g-mode-system, [data-gala-color-mode-selection="dark"] .g-mode-system { display: none; }
  [data-gala-color-mode-selection="light"] .g-mode-light, [data-gala-color-mode-selection="dark"] .g-mode-dark { display: inline-grid; }
  @keyframes g-spin-in { from { transform: rotate(-90deg) scale(.6); opacity: 0; } }

  .g-chip {
    display: inline-flex; align-items: center; gap: .35em; position: relative; z-index: 2;
    padding: var(--gala-chip-pad); border-radius: var(--gala-radius-pill); border: var(--gala-border-chip);
    background: var(--gala-paint-chip); color: var(--gala-color-chip-text);
    font-family: var(--gala-font-label); font-size: .72rem; font-weight: var(--gala-weight-ui);
    text-transform: var(--gala-label-transform); letter-spacing: var(--gala-tracking-label); line-height: 1.3;
    transition: filter var(--gala-duration-fast) var(--gala-ease-standard), transform var(--gala-duration-fast) var(--gala-ease-standard);
  }
  .g-chip:hover { filter: brightness(.96) saturate(1.2); }
  /* Language chips. Themes restyle .g-chip in the later gala-components layer
     (text-transform, background, sometimes colour), so a plain declaration here
     cannot win; the chip instead overrides the tokens those theme rules read,
     on the element itself, which beats the inherited root values. */
  .g-lang-chip {
    --gala-label-transform: none; --gala-tracking-label: 0;
    --gala-chip-pad: .1rem .6rem; --gala-border-chip: 1px solid var(--gala-color-border);
    --gala-paint-chip: transparent; --gala-color-chip-text: var(--gala-color-text-muted);
    margin-inline-end: .4rem; margin-block: .1rem; text-transform: none; letter-spacing: 0;
    font-family: var(--gala-font-ui); font-size: .78rem; line-height: 1.55; white-space: nowrap;
  }
  .g-lang-chip[aria-current] { --gala-color-chip-text: var(--gala-color-text); --gala-border-chip: 1px solid var(--gala-color-text-muted); font-weight: 600; }
  a.g-lang-chip:hover { --gala-paint-chip: var(--gala-color-surface-raised); --gala-color-chip-text: var(--gala-color-text); filter: none; }
  [role="group"]:has(> .g-lang-chip) { display: inline-flex; flex-wrap: wrap; align-items: center; margin-inline: .5rem 0; }
  .g-lang-switch {
    display: inline-flex; align-items: center; gap: 2px; flex: none; padding: 2px;
    border: 1px solid var(--gala-color-border); border-radius: var(--gala-radius-pill); background: var(--gala-color-surface);
  }
  .g-lang-switch .g-lang-chip {
    --gala-border-chip: 1px solid transparent; --gala-chip-pad: 0 .85rem; --gala-color-chip-text: var(--gala-color-text-muted);
    justify-content: center; min-height: 2rem; min-width: 2.25rem; margin: 0; font-size: .875rem; line-height: 1.6;
  }
  @media (max-width: 359px) { .g-actions .g-lang-switch { display: none; } }
  .g-lang-switch .g-lang-chip[aria-current] { --gala-paint-chip: var(--gala-color-text); --gala-color-chip-text: var(--gala-color-surface); --gala-border-chip: 1px solid transparent; }
  .g-lang-switch a.g-lang-chip:hover { --gala-paint-chip: var(--gala-color-surface-raised); --gala-color-chip-text: var(--gala-color-text); }
  .g-badge { display: inline-flex; align-items: center; gap: .35em; font-family: var(--gala-font-label); font-size: .72rem; font-weight: var(--gala-weight-ui); text-transform: var(--gala-label-transform); letter-spacing: var(--gala-tracking-label); color: var(--gala-color-link); }
  .g-series-tag { display: inline-flex; align-items: center; gap: .35em; font-family: var(--gala-font-ui); font-size: .78rem; color: var(--gala-color-text-muted); }
  .g-avatar { display: inline-grid; place-items: center; width: 2.5rem; height: 2.5rem; aspect-ratio: 1 / 1; border-radius: var(--gala-radius-avatar); object-fit: cover; flex: none; box-shadow: var(--gala-shadow-avatar-ring); background: var(--gala-paint-button); color: var(--gala-color-btn-text); font-family: var(--gala-font-display); font-weight: var(--gala-weight-display); font-size: .9rem; overflow: hidden; }
  .g-byline { display: flex; align-items: center; gap: var(--gala-space-3); min-width: 0; }
  .g-byline-text { display: grid; gap: .1rem; min-width: 0; font-family: var(--gala-font-ui); font-weight: var(--gala-weight-ui); font-size: .9375rem; }
  .g-byline-text a:hover { text-decoration: underline; }
  .g-byline-text .g-meta { font-weight: var(--gala-weight-normal); }

  /* ---------- header ---------- */
  .g-progress {
    position: fixed; inset: env(safe-area-inset-top, 0px) 0 auto 0; height: 3px; z-index: 40;
    background: linear-gradient(90deg, var(--gala-color-accent), var(--gala-color-accent-2)); transform-origin: 0 50%; transform: scaleX(0);
  }
  .g-header {
    position: sticky; top: env(safe-area-inset-top, 0px); z-index: 30;
    background: var(--gala-color-header); border-bottom: var(--gala-border-width) solid var(--gala-color-border);
    -webkit-backdrop-filter: blur(16px) saturate(1.5); backdrop-filter: blur(16px) saturate(1.5);
  }
  .g-header-row { display: flex; align-items: center; gap: 1.75rem; min-height: 4.25rem; }
  .g-brand { display: inline-flex; align-items: center; gap: .7rem; min-width: 0; }
  .g-mark {
    display: inline-grid; place-items: center; width: 2.25rem; height: 2.25rem; flex: none; overflow: hidden;
    border-radius: var(--gala-radius-medium); background: var(--gala-paint-button); color: var(--gala-color-btn-text); border: var(--gala-border-button);
    font-family: var(--gala-font-display); font-weight: var(--gala-weight-display); font-size: .9rem; letter-spacing: -0.04em;
    transition: transform var(--gala-duration-base) var(--gala-ease-spring);
  }
  .g-mark img { width: 100%; height: 100%; object-fit: cover; }
  .g-brand:hover .g-mark { transform: rotate(-8deg) scale(1.06); }
  .g-brand-text { display: grid; grid-template-columns: minmax(0, 1fr); line-height: 1.15; min-width: 0; }
  .g-brand-name { overflow: hidden; text-overflow: ellipsis; font-family: var(--gala-font-display); font-weight: var(--gala-weight-title); font-size: 1.125rem; letter-spacing: var(--gala-tracking-title); text-transform: var(--gala-title-transform); white-space: nowrap; }
  .g-brand-tag { font-family: var(--gala-font-ui); font-size: .75rem; color: var(--gala-color-text-muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .g-nav { margin: 0; flex: none; }
  .g-nav > ul { display: flex; gap: .25rem; }
  .g-nav li { position: relative; }
  .g-nav a {
    position: relative; display: block; padding: .5rem .8rem; border-radius: var(--gala-radius-pill);
    font-family: var(--gala-font-ui); font-size: .9375rem; font-weight: var(--gala-weight-ui); color: var(--gala-color-text-muted);
    transition: color var(--gala-duration-fast) var(--gala-ease-standard), background-color var(--gala-duration-fast) var(--gala-ease-standard);
  }
  .g-nav a:hover { color: var(--gala-color-text); background: var(--gala-color-surface-raised); }
  .g-nav a[aria-current="page"] { color: var(--gala-color-text); }
  .g-nav a[aria-current="page"]::after { content: ""; position: absolute; left: .8rem; right: .8rem; bottom: .15rem; height: 2px; border-radius: 2px; background: var(--gala-color-accent); }
  .g-nav li > ul {
    display: none; position: absolute; left: 0; top: 100%; z-index: 5; min-width: 12rem; padding: var(--gala-space-2);
    background: var(--gala-color-surface); border: var(--gala-border-card); border-radius: var(--gala-radius-medium); box-shadow: var(--gala-shadow-card-hover);
  }
  .g-nav li:hover > ul, .g-nav li:focus-within > ul { display: grid; }
  .g-actions { display: flex; align-items: center; gap: .35rem; margin-inline-start: auto; flex: none; }
  .g-actions > [data-gala-slot] { display: contents; }
  .g-search-btn {
    display: inline-flex; align-items: center; gap: .5rem; height: 2.5rem; padding: 0 .55rem 0 .8rem; min-width: 11rem;
    border-radius: var(--gala-radius-pill); border: var(--gala-border-width) solid var(--gala-color-border); background: var(--gala-color-surface); color: var(--gala-color-text-muted);
    font-family: var(--gala-font-ui); font-size: .875rem; cursor: pointer; transition: border-color var(--gala-duration-fast) var(--gala-ease-standard), color var(--gala-duration-fast) var(--gala-ease-standard);
  }
  .g-search-btn:hover { color: var(--gala-color-text); border-color: var(--gala-color-text-muted); }
  .g-search-btn > span:not(.g-kbd) { margin-right: auto; }
  .g-menu { display: none; }
  .g-menu summary { display: grid; place-items: center; width: 2.5rem; height: 2.5rem; border-radius: var(--gala-radius-pill); color: var(--gala-color-text-muted); cursor: pointer; list-style: none; }
  .g-menu summary::-webkit-details-marker { display: none; }
  .g-menu summary:hover, .g-menu[open] summary { background: var(--gala-color-surface-raised); color: var(--gala-color-text); }
  .g-menu summary .g-icon { width: 1.3rem; height: 1.3rem; }
  .g-menu > ul {
    position: absolute; left: 0; right: 0; top: 100%; display: grid; max-height: calc(100vh - 5rem); overflow-y: auto;
    padding: var(--gala-space-2) clamp(16px, 4vw, 40px) var(--gala-space-6); background: var(--gala-color-surface); border-bottom: var(--gala-border-width) solid var(--gala-color-border);
    box-shadow: var(--gala-shadow-card-hover); animation: g-drop var(--gala-duration-base) var(--gala-ease-standard);
  }
  .g-menu li > a { display: flex; align-items: center; padding: .85rem .25rem; border-bottom: var(--gala-border-width) solid var(--gala-color-border); font-family: var(--gala-font-display); font-weight: var(--gala-weight-title); font-size: 1.15rem; }
  .g-menu li > a[aria-current="page"] { color: var(--gala-color-link); }
  .g-menu li ul { padding-left: var(--gala-space-4); }
  @keyframes g-drop { from { opacity: 0; transform: translateY(-8px); } }

  /* ---------- home: hero ---------- */
  .g-hero { display: grid; grid-template-columns: minmax(0, 7fr) minmax(0, 5fr); gap: clamp(1.5rem, 4vw, 3.5rem); align-items: center; padding-block: clamp(2rem, 5vw, 4rem) clamp(1.5rem, 3vw, 2.5rem); }
  .g-hero-media { display: block; aspect-ratio: 4 / 3; border-radius: var(--gala-radius-large); overflow: hidden; background: var(--gala-color-surface-raised); border: var(--gala-border-card); box-shadow: var(--gala-shadow-card); max-width: 100%; }
  .g-hero-media img { width: 100%; height: 100%; object-fit: cover; filter: var(--gala-media-filter); transition: transform 1.2s var(--gala-ease-standard), filter var(--gala-duration-slow) var(--gala-ease-standard); }
  .g-hero-media:hover img { transform: scale(var(--gala-media-zoom)); filter: var(--gala-media-filter-hover); }
  .g-hero-body { display: grid; gap: 1.25rem; justify-items: start; min-width: 0; }
  .g-eyebrow { display: flex; align-items: center; gap: var(--gala-space-3); flex-wrap: wrap; }
  .g-hero-body > * { animation: g-rise-in .8s var(--gala-ease-standard) both; }
  .g-hero-body > :nth-child(2) { animation-delay: 60ms; }
  .g-hero-body > :nth-child(3) { animation-delay: 120ms; }
  .g-hero-body > :nth-child(4) { animation-delay: 180ms; }
  .g-hero-body > :nth-child(5) { animation-delay: 240ms; }
  @keyframes g-rise-in { from { opacity: 0; transform: translateY(14px); } }

  /* topic pills */
  .g-topic-strip { padding-block: var(--gala-space-2) var(--gala-space-4); }
  .g-pills { display: flex; gap: var(--gala-space-2); overflow-x: auto; scrollbar-width: none; padding-block: var(--gala-space-1); }
  .g-pills::-webkit-scrollbar { display: none; }
  .g-pill {
    display: inline-flex; align-items: center; gap: var(--gala-space-2); padding: .55rem .9rem; white-space: nowrap;
    border-radius: var(--gala-radius-pill); border: var(--gala-border-width) solid var(--gala-color-border); background: var(--gala-color-surface);
    font-family: var(--gala-font-ui); font-size: .875rem; font-weight: var(--gala-weight-ui);
    transition: border-color var(--gala-duration-fast) var(--gala-ease-standard), transform var(--gala-duration-fast) var(--gala-ease-standard), background-color var(--gala-duration-fast) var(--gala-ease-standard);
  }
  .g-pill .g-icon { color: var(--gala-color-icon-accent); }
  .g-pill:hover { border-color: var(--gala-color-text); transform: translateY(-1px); }
  .g-pill[aria-current="page"] { background: var(--gala-paint-button); color: var(--gala-color-btn-text); border: var(--gala-border-button); }
  .g-pill[aria-current="page"] .g-icon { color: inherit; }
  .g-pill-count { font-size: .75rem; color: var(--gala-color-text-muted); font-variant-numeric: tabular-nums; padding-left: var(--gala-space-2); border-left: var(--gala-border-width) solid var(--gala-color-border); }

  /* ---------- sections ---------- */
  .g-section { padding-block: clamp(2rem, 5vw, 3.5rem); }
  .g-section-head { display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between; gap: var(--gala-space-4); padding-top: .9rem; margin-bottom: var(--gala-space-6); border-top: var(--gala-border-section-rule); }
  .g-more { display: inline-flex; align-items: center; gap: .35rem; font-family: var(--gala-font-ui); font-size: .875rem; font-weight: var(--gala-weight-ui); color: var(--gala-color-link); white-space: nowrap; }
  .g-more .g-icon { transition: transform var(--gala-duration-base) var(--gala-ease-spring); }
  .g-more:hover .g-icon { transform: translateX(4px); }

  /* ---------- cards ---------- */
  .g-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: clamp(1rem, 2.5vw, 1.75rem); }
  .g-card {
    position: relative; display: flex; flex-direction: column; min-width: 0;
    background: var(--gala-color-surface); border: var(--gala-border-card); border-radius: var(--gala-radius-large); padding: var(--gala-card-inset);
    box-shadow: var(--gala-shadow-card);
    transition: transform var(--gala-duration-base) var(--gala-ease-standard), box-shadow var(--gala-duration-base) var(--gala-ease-standard), border-color var(--gala-duration-base) var(--gala-ease-standard);
  }
  /* The title link stretches over the whole card through ::after, so the
     card stays one click target while the link has a real accessible name. */
  .g-card-link::after { content: ""; position: absolute; inset: 0; z-index: 1; border-radius: var(--gala-radius-large); }
  .g-card:hover { transform: translate(var(--gala-lift-x), var(--gala-lift-y)); box-shadow: var(--gala-shadow-card-hover); }
  .g-card-media { margin: 0; aspect-ratio: 16 / 10; overflow: hidden; border-radius: var(--gala-radius-media); background: var(--gala-color-surface-raised); border-bottom: var(--gala-border-media-divider); max-width: 100%; }
  .g-card-media img { width: 100%; height: 100%; object-fit: cover; filter: var(--gala-media-filter); transition: transform 1s var(--gala-ease-standard), filter var(--gala-duration-slow) var(--gala-ease-standard); }
  .g-card:hover .g-card-media img { transform: scale(var(--gala-media-zoom)); filter: var(--gala-media-filter-hover); }
  /* a post without a cover: no empty box (the markup keeps the placeholder) */
  .g-card-placeholder { display: none; }
  .g-hero:has(> .g-hero-media > .g-card-placeholder) { grid-template-columns: minmax(0, 1fr); }
  .g-hero-media:has(> .g-card-placeholder) { display: none; }
  .g-card-row:has(> .g-card-placeholder) { grid-template-columns: minmax(0, 1fr); }
  .g-card-body { display: flex; flex-direction: column; gap: .6rem; padding: var(--gala-card-pad); flex: 1; min-width: 0; }
  .g-card-top { display: flex; align-items: center; justify-content: space-between; gap: var(--gala-space-2); min-height: 1.6rem; }
  .g-card h2, .g-card h3 {
    font-family: var(--gala-font-display); font-weight: var(--gala-weight-title); font-size: var(--gala-card-title-size); line-height: 1.22;
    letter-spacing: var(--gala-tracking-title); text-transform: var(--gala-title-transform); text-wrap: balance;
    transition: color var(--gala-duration-fast) var(--gala-ease-standard);
  }
  .g-card:hover h2, .g-card:hover h3 { color: var(--gala-color-link); }
  .g-card-excerpt { color: var(--gala-color-text-muted); font-size: .9375rem; line-height: 1.55; display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; }
  .g-card-foot { display: flex; align-items: center; justify-content: space-between; margin-top: auto; padding-top: .35rem; }
  .g-card-foot > span[aria-hidden] { display: inline-grid; place-items: center; width: 2rem; height: 2rem; border-radius: var(--gala-radius-pill); color: var(--gala-color-icon-accent); opacity: 0; transform: translateX(-8px); transition: opacity var(--gala-duration-base) var(--gala-ease-standard), transform var(--gala-duration-base) var(--gala-ease-spring); }
  .g-card:hover .g-card-foot > span[aria-hidden], .g-card:focus-within .g-card-foot > span[aria-hidden] { opacity: 1; transform: none; }
  .g-card:focus-within { box-shadow: var(--gala-shadow-card-hover); }
  .g-card-link:focus-visible { outline-offset: 2px; }

  /* row variant (listings) */
  .g-list { display: grid; gap: clamp(1rem, 2.5vw, 1.5rem); }
  .g-card-row { display: grid; grid-template-columns: minmax(0, 2fr) minmax(0, 3fr); align-items: center; padding-bottom: var(--gala-row-pad); border-bottom: var(--gala-border-row-divider); }
  .g-card-row .g-card-media, .g-card-row .g-card-placeholder { aspect-ratio: 16 / 9; height: 100%; border-bottom: 0; border-right: var(--gala-border-media-divider); }
  .g-card-row .g-card-body { padding: clamp(1rem, 2.5vw, 1.75rem); }
  .g-card-row h2, .g-card-row h3 { font-size: clamp(1.3rem, 1rem + 1vw, 1.75rem); }
  .g-dated-list { gap: 0; }
  .g-dated-row { display: grid; grid-template-columns: minmax(8rem, 1fr) minmax(0, 5fr); gap: clamp(1rem, 3vw, 2rem); align-items: start; padding-block: var(--gala-space-4); border-top: var(--gala-border-row-divider); }
  .g-date-stamp { padding-top: var(--gala-space-3); color: var(--gala-color-text-muted); font-family: var(--gala-font-ui); font-size: .8125rem; font-variant-numeric: tabular-nums; }
  .g-dated-row .g-card-row { grid-template-columns: minmax(0, 1fr); padding: 0; border-bottom: 0; box-shadow: none; }
  .g-dated-row .g-card-row .g-card-media, .g-dated-row .g-card-row .g-card-placeholder { display: none; }
  .g-dated-row .g-card-foot .g-meta > time:first-child, .g-dated-row .g-card-foot .g-meta > time:first-child + .g-dot { display: none; }

  /* ---------- series ---------- */
  .g-series-card {
    position: relative; display: grid; gap: var(--gala-space-4); padding: clamp(1.25rem, 3vw, 1.75rem); overflow: hidden;
    border-radius: var(--gala-radius-large); background: var(--gala-color-surface); border: var(--gala-border-card); box-shadow: var(--gala-shadow-card);
  }
  .g-series-card::before { content: ""; position: absolute; inset: 0 0 auto 0; height: 4px; background: linear-gradient(90deg, var(--gala-color-accent), var(--gala-color-accent-2)); }
  .g-series-card h2 { font-size: 1.6rem; }
  .g-series-list { display: grid; gap: var(--gala-space-1); }
  .g-series-list a { display: flex; align-items: center; gap: var(--gala-space-3); padding: .55rem .5rem; border-radius: var(--gala-radius-small); font-family: var(--gala-font-ui); font-size: .9rem; transition: background-color var(--gala-duration-fast) var(--gala-ease-standard); }
  .g-series-list a:hover { background: var(--gala-color-surface-raised); }
  .g-series-n { display: inline-grid; place-items: center; width: 1.75rem; height: 1.75rem; flex: none; border-radius: var(--gala-radius-avatar); border: var(--gala-border-width) solid var(--gala-color-border); font-size: .78rem; font-weight: var(--gala-weight-ui); font-variant-numeric: tabular-nums; }
  .g-series-list [aria-current="true"] .g-series-n { background: var(--gala-paint-button); color: var(--gala-color-btn-text); border: var(--gala-border-button); }
  .g-series-here { margin-left: auto; font-size: .72rem; color: var(--gala-color-text-muted); white-space: nowrap; }
  .g-series-card .g-btn { justify-self: start; }

  /* ---------- newsletter panel ---------- */
  .g-newsletter { padding-block: clamp(1rem, 3vw, 2rem) clamp(3rem, 6vw, 5rem); }
  .g-panel {
    position: relative; display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: clamp(1.25rem, 4vw, 3rem); align-items: center;
    padding: clamp(1.5rem, 5vw, 3.25rem); border-radius: var(--gala-radius-large); overflow: hidden;
    background: var(--gala-paint-panel); color: var(--gala-color-panel-text); border: var(--gala-border-card); box-shadow: var(--gala-shadow-card);
  }
  .g-panel::after { content: ""; position: absolute; width: 22rem; height: 22rem; right: -6rem; top: -10rem; border-radius: 50%; background: radial-gradient(closest-side, var(--gala-color-panel-text), transparent); opacity: .12; pointer-events: none; }
  .g-panel-copy { display: grid; gap: var(--gala-space-3); min-width: 0; }
  .g-panel .g-label, .g-panel-copy p:not(.g-label) { color: var(--gala-color-panel-muted); }
  .g-panel h2 { font-weight: var(--gala-weight-display); font-size: clamp(1.6rem, 1.2rem + 1.6vw, 2.5rem); line-height: 1.08; letter-spacing: var(--gala-tracking-display); text-wrap: balance; }
  .g-panel-copy p:not(.g-label) { max-width: 30rem; }
  .g-panel .g-btn { position: relative; z-index: 1; min-height: 3rem; background: var(--gala-color-btn-panel); color: var(--gala-color-btn-panel-text); border: var(--gala-border-button); box-shadow: none; }

  /* ---------- article ---------- */
  .g-article-head { display: grid; gap: 1.1rem; justify-items: start; max-width: calc(var(--gala-content-measure) + 2 * clamp(16px, 4vw, 40px)); padding-block: clamp(1.5rem, 4vw, 3rem) clamp(1.5rem, 3vw, 2.25rem); }
  .g-crumbs { font-family: var(--gala-font-ui); font-size: .8125rem; color: var(--gala-color-text-muted); }
  .g-crumbs ol { display: flex; align-items: center; flex-wrap: wrap; gap: .35rem; }
  .g-crumbs li + li::before { content: "/"; margin-right: .35rem; color: var(--gala-color-text-faint); }
  .g-crumbs a:hover { color: var(--gala-color-text); }
  .g-crumbs [aria-current] { color: var(--gala-color-text); }
  .g-article-labels { display: flex; align-items: center; flex-wrap: wrap; gap: .5rem 1rem; }
  .g-article-head h1 { font-size: clamp(2.25rem, 1.2rem + 3.8vw, var(--gala-display-max)); }
  .g-article-meta { display: flex; align-items: center; justify-content: space-between; gap: var(--gala-space-4); width: 100%; padding-top: 1.1rem; border-top: var(--gala-border-width) solid var(--gala-color-border); flex-wrap: wrap; }
  .g-share { display: flex; flex-wrap: wrap; gap: var(--gala-space-1); }
  /* Public counts, at the end of a card's top row, the cover story's eyebrow and the article's label row, where each row already has the height of a line of them (so filling a slot moves nothing). The slots carry the hidden attribute until the counts script fills them, so they take no space before then. */
  .g-counts { display: inline-flex; align-items: center; gap: var(--gala-space-3); flex: none; margin-inline-start: auto; white-space: nowrap; font-family: var(--gala-font-ui); font-size: .8125rem; color: var(--gala-color-text-muted); font-variant-numeric: tabular-nums; }
  .g-count { display: inline-flex; align-items: center; gap: .3em; }
  .g-count .g-icon { width: .95em; height: .95em; }

  /* Audience features: the author Follow control, the newsletter signup and the contact form. All scripted parts are revealed by gala-audience-v1.js; the controls ship hidden, so nothing here shows without it. */
  .g-follow { display: inline-flex; align-items: center; flex-wrap: wrap; gap: var(--gala-space-2); font-family: var(--gala-font-ui); font-size: .875rem; }
  .g-follow-btn { min-height: 2.25rem; padding: .35rem .95rem; font-size: .875rem; }
  .g-follow-btn .g-icon { width: 1em; height: 1em; }
  .g-follow-on { display: inline-flex; align-items: center; gap: var(--gala-space-2); }
  .g-follow-state { display: inline-flex; align-items: center; gap: .35em; font-weight: var(--gala-weight-ui); color: var(--gala-color-text); }
  .g-follow-state .g-icon { width: 1em; height: 1em; color: var(--gala-color-success); }
  .g-follow-undo { min-height: 2.25rem; padding: .3rem .85rem; border-radius: var(--gala-radius-pill); border: var(--gala-border-width) solid var(--gala-color-border); background: transparent; color: var(--gala-color-text-muted); font-family: var(--gala-font-ui); font-size: .8125rem; cursor: pointer; }
  .g-follow-undo:hover { border-color: var(--gala-color-text); color: var(--gala-color-text); }
  @media (pointer: coarse) { .g-follow-btn, .g-follow-undo { min-height: 2.75rem; } }
  .g-follow[aria-busy="true"] button { cursor: progress; opacity: .7; }
  .g-follow-count { display: inline-flex; align-items: center; gap: .35em; flex: none; white-space: nowrap; font-size: .8125rem; color: var(--gala-color-text-muted); font-variant-numeric: tabular-nums; }
  .g-follow-count[hidden] { display: none; }
  .g-follow-count .g-icon { width: 1em; height: 1em; }
  .g-follow[data-state="following"] [data-follow-email] { display: none; }
  .g-follow-status { flex-basis: 100%; font-size: .8125rem; color: var(--gala-color-text-muted); }
  .g-follow-status:empty { display: none; }
  .g-follow[data-error] .g-follow-status { color: var(--gala-color-danger); }
  .g-byline .g-follow { margin-inline-start: var(--gala-space-2); }
  .g-author-card .g-follow, .g-topic-hero .g-follow { margin-top: var(--gala-space-3); }
  .g-form { display: grid; gap: var(--gala-space-4); min-width: 0; }
  .g-field { display: grid; gap: var(--gala-space-2); min-width: 0; }
  .g-field label { font-family: var(--gala-font-ui); font-size: .875rem; font-weight: var(--gala-weight-ui); color: var(--gala-color-text-muted); }
  .g-input {
    width: 100%; max-width: 100%; min-height: 2.75rem; padding: .7rem .9rem; border-radius: var(--gala-radius-medium); border: var(--gala-border-width) solid var(--gala-color-border);
    background: var(--gala-color-canvas); color: var(--gala-color-text); font-family: var(--gala-font-body); font-size: 1rem; line-height: 1.5;
  }
  textarea.g-input { min-height: 8rem; resize: vertical; }
  .g-input:hover { border-color: var(--gala-color-text-muted); }
  .g-input[aria-invalid="true"] { border-color: var(--gala-color-danger); }
  .g-field-error { margin: 0; font-family: var(--gala-font-ui); font-size: .8125rem; color: var(--gala-color-danger); }
  .g-form-status { margin: 0; font-family: var(--gala-font-ui); font-size: .875rem; color: var(--gala-color-text-muted); }
  .g-form-status:empty { display: none; }
  .g-form-note { font-size: .875rem; color: var(--gala-color-text-muted); }
  .g-form-submit { justify-self: start; }
  .g-form [aria-busy="true"] { cursor: progress; opacity: .75; }
  .g-hp, .g-sr-only { position: absolute; width: 1px; height: 1px; margin: -1px; padding: 0; overflow: hidden; clip: rect(0 0 0 0); clip-path: inset(50%); white-space: nowrap; border: 0; }
  .g-newsletter-form { position: relative; z-index: 1; grid-template-columns: minmax(0, 1fr) auto; gap: var(--gala-space-3); align-items: center; width: min(100%, 26rem); }
  .g-newsletter-form .g-input { background: var(--gala-color-input); border-color: var(--gala-color-input-border); color: var(--gala-color-panel-text); }
  .g-newsletter-form .g-input[aria-invalid="true"] { border-color: var(--gala-color-panel-text); }
  .g-newsletter-form .g-form-status { grid-column: 1 / -1; color: var(--gala-color-panel-text); }
  [data-gala-slot="edition-selector"] { display: grid; grid-template-columns: minmax(0, 1fr); gap: var(--gala-space-2); min-width: 0; max-width: 100%; }
  .g-article-cover { margin-block: 0; }
  .g-article-cover img { width: 100%; height: auto; aspect-ratio: 21 / 9; object-fit: cover; border-radius: var(--gala-radius-large); border: var(--gala-border-card); box-shadow: var(--gala-shadow-card); filter: var(--gala-media-filter); }
  .g-article-cover-full-bleed { width: 100%; max-width: none; margin: 0; padding-inline: 0; }
  .g-article-cover-full-bleed img { aspect-ratio: 16 / 9; border-inline: 0; border-radius: 0; }
  [data-gala-media-ratio="mixed"] .g-hero-media { aspect-ratio: 3 / 2; }
  [data-gala-media-ratio="mixed"] .g-grid > .g-card:nth-child(3n + 1) :is(.g-card-media, .g-card-placeholder) { aspect-ratio: 4 / 5; }
  [data-gala-media-ratio="mixed"] .g-grid > .g-card:nth-child(3n + 2) :is(.g-card-media, .g-card-placeholder) { aspect-ratio: 3 / 2; }
  [data-gala-media-ratio="mixed"] .g-grid > .g-card:nth-child(3n) :is(.g-card-media, .g-card-placeholder) { aspect-ratio: 1; }
  .g-article-grid { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, var(--gala-content-measure)) minmax(0, 1fr); gap: clamp(1.5rem, 4vw, 3.5rem); padding-block: clamp(2rem, 5vw, 3.5rem) var(--gala-space-4); }
  .g-article-grid > .g-prose { grid-column: 2; }
  /* A head inside the grid (personal composition, no cover): the title, the rail and the body share one grid. The rail spans the head row and the body row, so it starts beside the title and stays sticky down the post. */
  .g-article-grid:has(> .g-article-head) { row-gap: 0; padding-block-start: 0; }
  .g-article-grid > .g-article-head, .g-article-grid > .g-article-head ~ .g-prose { grid-column: 2; }
  .g-article-grid > .g-article-head { grid-row: 1; max-width: none; margin: 0; padding-inline: 0; }
  .g-article-grid > .g-article-head ~ .g-prose { grid-row: 2; padding-top: clamp(1rem, 2vw, 1.5rem); }
  .g-article-grid > .g-article-head ~ .g-toc { grid-column: 1; grid-row: 1 / span 2; margin-top: 9rem; }
  .g-toc { position: sticky; top: 6rem; align-self: start; justify-self: end; width: min(100%, 15rem); display: grid; gap: var(--gala-space-3); }
  .g-toc-list { display: grid; border-left: var(--gala-border-width) solid var(--gala-color-border); }
  .g-toc-list a { display: block; margin-left: -1px; padding: .4rem .9rem; border-left: var(--gala-border-width) solid transparent; font-family: var(--gala-font-ui); font-size: .85rem; line-height: 1.35; color: var(--gala-color-text-muted); transition: color var(--gala-duration-fast) var(--gala-ease-standard), border-color var(--gala-duration-fast) var(--gala-ease-standard); }
  .g-toc-list a:hover { color: var(--gala-color-text); }
  .g-toc-list a[aria-current="true"] { color: var(--gala-color-toc-active-text); background: var(--gala-color-toc-active); border-left-color: var(--gala-color-accent); font-weight: var(--gala-weight-ui); }
  .g-toc-mobile { display: none; margin-bottom: var(--gala-space-6); border: var(--gala-border-width) solid var(--gala-color-border); border-radius: var(--gala-radius-medium); background: var(--gala-color-surface); }
  .g-toc-mobile summary { display: flex; align-items: center; gap: var(--gala-space-2); padding: .8rem 1rem; cursor: pointer; font-family: var(--gala-font-ui); font-weight: var(--gala-weight-ui); font-size: .9rem; list-style: none; }
  .g-toc-mobile summary::-webkit-details-marker { display: none; }
  .g-toc-mobile .g-toc-list { margin: 0 1rem 1rem; }

  /* prose */
  .g-prose { font-family: var(--gala-font-body); font-size: var(--gala-prose-size); line-height: var(--gala-prose-leading); min-width: 0; overflow-wrap: anywhere; }
  .g-prose > * + * { margin-top: 1.35em; }
  .g-prose p { text-wrap: pretty; }
  .g-prose h2, .g-prose h3, .g-prose h4 { font-family: var(--gala-font-display); font-weight: var(--gala-weight-title); line-height: 1.2; letter-spacing: var(--gala-tracking-title); text-transform: var(--gala-title-transform); text-wrap: balance; scroll-margin-top: 6rem; }
  .gala-anchor { margin-inline-start: .35em; font-family: var(--gala-font-ui); font-size: .8em; font-weight: var(--gala-weight-ui); text-decoration: none; color: var(--gala-color-text-muted); opacity: 0; transition: opacity var(--gala-duration-fast) var(--gala-ease-standard); }
  .g-prose :is(h2, h3, h4, h5, h6):hover .gala-anchor, .gala-anchor:focus-visible { opacity: 1; }
  .gala-anchor:hover { color: var(--gala-color-text); }
  .g-prose h2 { margin-top: 2.2em; font-size: clamp(1.5rem, 1.25rem + .9vw, 1.95rem); }
  .g-prose h3 { margin-top: 1.8em; margin-bottom: 0; font-size: clamp(1.25rem, 1.1rem + .6vw, 1.5rem); }
  .g-prose h4 { margin-top: 1.6em; font-size: 1.125rem; }
  .g-prose strong, .g-prose b { font-weight: var(--gala-weight-strong); }
  .g-prose a:not(.g-tag, .g-btn, [data-toc]) { color: var(--gala-color-link); text-decoration: underline; text-decoration-color: var(--gala-color-link-underline); text-decoration-thickness: var(--gala-link-thickness); text-underline-offset: var(--gala-link-offset); text-decoration-skip-ink: var(--gala-link-skip-ink); transition: text-decoration-color var(--gala-duration-fast) var(--gala-ease-standard), text-underline-offset var(--gala-duration-fast) var(--gala-ease-standard); }
  .g-prose a:not(.g-tag, .g-btn, [data-toc]):visited { color: var(--gala-color-link-visited); }
  .g-prose a:not(.g-tag, .g-btn, [data-toc]):hover { text-decoration-color: var(--gala-color-link-underline-hover); text-underline-offset: var(--gala-link-offset-hover); }
  .g-prose ul:not(.g-tags), .g-prose ol:not(.g-toc-list) { padding-left: 1.4em; }
  .g-prose ul:not(.g-tags) { list-style: disc; }
  .g-prose ol:not(.g-toc-list) { list-style: decimal; }
  .g-prose li + li { margin-top: .5em; }
  .g-toc-list li + li { margin-top: 0; }
  .g-prose li::marker { color: var(--gala-color-icon-accent); font-weight: var(--gala-weight-ui); }
  .g-prose :not(pre) > code { font-family: var(--gala-font-mono); font-size: .86em; padding: .12em .4em; border-radius: var(--gala-radius-small); background: var(--gala-color-surface-raised); border: var(--gala-border-width) solid var(--gala-color-border); overflow-wrap: anywhere; }
  .g-prose blockquote {
    margin-inline: 0; margin-block: 2em; padding: var(--gala-quote-pad); border-left: var(--gala-border-quote); text-align: var(--gala-quote-align);
    font-family: var(--gala-font-display); font-weight: var(--gala-weight-title); font-style: var(--gala-quote-style); text-transform: var(--gala-quote-transform);
    font-size: clamp(1.4rem, 1.15rem + 1vw, 1.85rem); line-height: 1.3; letter-spacing: var(--gala-tracking-title); text-wrap: balance;
  }
  .g-prose blockquote::before { content: var(--gala-quote-mark); display: block; font-size: 3em; line-height: .6; color: var(--gala-color-accent); }
  .g-prose blockquote > * + * { margin-top: .6em; }
  .g-prose img { width: 100%; border-radius: var(--gala-radius-medium); border: var(--gala-border-card); filter: var(--gala-media-filter); }
  .g-prose figure { margin-inline: 0; }
  .g-prose figcaption { margin-top: .6rem; font-family: var(--gala-font-ui); font-size: .8125rem; color: var(--gala-color-text-muted); }
  .g-prose sup a { text-decoration: none; padding-inline: .1em; }
  .g-prose .g-footnotes { margin-top: 2.5em; padding-top: 1.25em; border-top: var(--gala-border-width) solid var(--gala-color-border); font-size: .9375rem; color: var(--gala-color-text-muted); }
  .g-prose .g-footnotes li { scroll-margin-block: 5rem; }
  .g-prose .g-footnotes li:target { color: var(--gala-color-text); }
  .g-prose sup:has(> a[id]) { scroll-margin-block: 5rem; }
  .g-prose hr { border: 0; border-top: var(--gala-border-width) solid var(--gala-color-border); margin-block: 2.5em; }
  .g-prose table { display: block; max-width: 100%; overflow-x: auto; border-collapse: collapse; font-size: .92em; }
  .g-prose th, .g-prose td { padding: .5em .8em; border: var(--gala-border-width) solid var(--gala-color-border); text-align: start; }
  .g-prose th { background: var(--gala-color-surface-raised); font-weight: var(--gala-weight-strong); }

  /* code blocks: the bare <pre> is already a finished block; the optional
     script wraps it in .g-codeblock with a language label and copy button. */
  .g-prose pre, .g-codeblock { margin-inline: 0; border-radius: var(--gala-radius-medium); overflow: hidden; background: var(--gala-color-code-canvas); color: var(--gala-color-code-text); border: var(--gala-border-code); box-shadow: var(--gala-shadow-card); }
  .g-prose pre { padding: 1rem 1.15rem 1.2rem; overflow-x: auto; font-family: var(--gala-font-mono); font-size: .85rem; line-height: 1.65; tab-size: 2; overflow-wrap: normal; }
  .g-prose pre code { font-family: inherit; }
  .g-prose .g-codeblock > pre { margin: 0; border: 0; border-radius: 0; box-shadow: none; background: transparent; }
  .g-codebar { display: flex; align-items: center; gap: var(--gala-space-3); padding: .55rem .6rem .55rem 1rem; border-bottom: var(--gala-border-width) solid var(--gala-color-input-border); font-family: var(--gala-font-ui); font-size: .78rem; }
  .g-codebar-lang { font-family: var(--gala-font-mono); text-transform: uppercase; letter-spacing: .06em; font-size: .7rem; padding: .15rem .45rem; border-radius: var(--gala-radius-small); background: var(--gala-color-input); }
  .g-copy { margin-left: auto; display: inline-flex; align-items: center; gap: .35rem; padding: .35rem .6rem; border-radius: var(--gala-radius-small); border: 0; background: transparent; color: inherit; cursor: pointer; opacity: .75; font-size: .75rem; transition: opacity var(--gala-duration-fast) var(--gala-ease-standard), background-color var(--gala-duration-fast) var(--gala-ease-standard); }
  .g-copy:hover { opacity: 1; background: var(--gala-color-input); }
  .g-copy .g-icon { width: .95rem; height: .95rem; }
  .g-copy-done { display: none; }
  .g-copy[data-copied] .g-copy-idle { display: none; }
  .g-copy[data-copied] .g-copy-done { display: inline-flex; align-items: center; gap: .35rem; color: var(--gala-color-success); animation: g-spin-in var(--gala-duration-base) var(--gala-ease-spring); }
  .token.keyword, .token.atrule, .token.selector, .token.tag, .token.important, .token.operator.keyword { color: var(--gala-color-syntax-keyword); }
  .token.string, .token.char, .token.attr-value, .token.template-string, .token.regex, .token.inserted { color: var(--gala-color-syntax-string); }
  .token.comment, .token.prolog, .token.doctype, .token.cdata { color: var(--gala-color-syntax-comment); font-style: italic; }
  .token.number, .token.boolean, .token.constant, .token.symbol, .token.null { color: var(--gala-color-syntax-number); }
  .token.function, .token.class-name, .token.builtin, .token.function-variable { color: var(--gala-color-syntax-function); }
  .token.deleted { color: var(--gala-color-danger); }
  .token.bold { font-weight: var(--gala-weight-strong); }
  .token.italic { font-style: italic; }

  .g-tags { display: flex; flex-wrap: wrap; gap: var(--gala-space-2); margin-top: 2.5em; font-size: 1rem; line-height: 1.5; }
  .g-prose .g-tags > li { margin-top: 0; }
  .g-tag { display: inline-flex; align-items: center; gap: var(--gala-space-1); padding: .3rem .7rem; border-radius: var(--gala-radius-pill); border: var(--gala-border-width) solid var(--gala-color-border); font-family: var(--gala-font-ui); font-size: .8rem; color: var(--gala-color-text-muted); transition: color var(--gala-duration-fast) var(--gala-ease-standard), border-color var(--gala-duration-fast) var(--gala-ease-standard); }
  .g-tag:hover { color: var(--gala-color-text); border-color: var(--gala-color-text); }
  .g-tag .g-icon { width: .85em; height: .85em; }

  /* article footer */
  .g-article-foot { display: grid; gap: var(--gala-space-6); max-width: calc(var(--gala-content-measure) + 2 * clamp(16px, 4vw, 40px)); padding-block: var(--gala-space-4) var(--gala-space-8); }
  .g-author-card { display: flex; gap: 1.25rem; align-items: flex-start; padding: var(--gala-space-6); border-radius: var(--gala-radius-large); background: var(--gala-color-surface); border: var(--gala-border-card); }
  .g-author-card .g-avatar { width: 4.5rem; height: 4.5rem; font-size: 1.4rem; }
  .g-author-name { font-family: var(--gala-font-display); font-weight: var(--gala-weight-title); font-size: 1.25rem; margin: .2rem 0 .35rem !important; }
  .g-author-name a:hover { color: var(--gala-color-link); }
  .g-author-bio { color: var(--gala-color-text-muted); font-size: .9375rem; }
  .g-series-box { display: grid; gap: var(--gala-space-3); padding: 1.25rem; border-radius: var(--gala-radius-large); border: var(--gala-border-width) dashed var(--gala-color-border); }
  .g-article-head > section[aria-labelledby="g-summary-title"], .g-prose > section[aria-labelledby="g-faq-title"] { display: grid; gap: var(--gala-space-3); padding: 1.25rem; border-radius: var(--gala-radius-large); border: var(--gala-border-width) solid var(--gala-color-border); background: var(--gala-color-surface-raised); color: var(--gala-color-text); max-width: 100%; overflow-wrap: anywhere; }
  .g-article-head > section[aria-labelledby="g-summary-title"] p, .g-prose > section[aria-labelledby="g-faq-title"] p { margin: 0; text-wrap: pretty; }
  #g-summary-title { margin: 0; }
  .g-prose > section[aria-labelledby="g-faq-title"] { margin-block: var(--gala-space-8) var(--gala-space-6); gap: var(--gala-space-4); }
  #g-faq-title { display: flex; align-items: center; gap: .45em; margin: 0; font-size: clamp(1.25rem, 1.1rem + .6vw, 1.5rem); }
  .g-prose > section[aria-labelledby="g-faq-title"] > div { display: grid; gap: var(--gala-space-2); }
  .g-prose > section[aria-labelledby="g-faq-title"] h3 { margin: 0; font-size: 1.0625rem; line-height: 1.35; }
  @media print { .g-article-head > section[aria-labelledby="g-summary-title"], .g-prose > section[aria-labelledby="g-faq-title"] { break-inside: avoid-page; border-color: currentColor; background: none; } }
  .g-prose > aside[data-gala-action] { display: grid; justify-items: start; gap: var(--gala-space-3); margin-block: var(--gala-space-8) var(--gala-space-6); padding: 1.25rem; border-radius: var(--gala-radius-large); border: var(--gala-border-width) solid var(--gala-color-border); background: var(--gala-color-surface-raised); color: var(--gala-color-text); max-width: 100%; overflow-wrap: anywhere; }
  .g-prose > aside[data-gala-action] > p { margin: 0; color: var(--gala-color-text-muted); text-wrap: pretty; }
  #g-post-action-title { margin: 0; font-size: clamp(1.25rem, 1.1rem + .6vw, 1.5rem); }
  .g-prose > aside[data-gala-action="follow"]:not(:has(.g-follow:not([hidden]))) { display: none; }
  .g-prose > aside[data-gala-action="newsletter"] { display: block; padding: 0; border: 0; background: none; }
  .g-prose > aside[data-gala-action="newsletter"] .g-newsletter { max-width: none; padding-inline: 0; padding-block: 0; }
  @media print { .g-prose > aside[data-gala-action] { break-inside: avoid-page; border-color: currentColor; background: none; } }
  .g-prose > figure[data-gala-embed] { margin-block: var(--gala-space-8) var(--gala-space-6); margin-inline: 0; max-width: 100%; overflow: hidden; }
  .g-prose > figure[data-gala-embed] > iframe { display: block; max-width: 100%; border: var(--gala-border-width) solid var(--gala-color-border); border-radius: var(--gala-radius-medium); background: var(--gala-color-surface-raised); }
  @media print { .g-prose > figure[data-gala-embed] { display: none; } }
  .g-pager { display: grid; grid-template-columns: 1fr 1fr; gap: var(--gala-space-4); }
  .g-pager-link { display: grid; align-content: start; gap: .4rem; padding: 1.1rem 1.25rem; border-radius: var(--gala-radius-medium); border: var(--gala-border-width) solid var(--gala-color-border); background: var(--gala-color-surface); transition: transform var(--gala-duration-base) var(--gala-ease-standard), border-color var(--gala-duration-base) var(--gala-ease-standard), box-shadow var(--gala-duration-base) var(--gala-ease-standard); }
  .g-pager-link:hover { border-color: var(--gala-color-text); transform: translate(var(--gala-lift-x), var(--gala-lift-y)); box-shadow: var(--gala-shadow-card-hover); }
  .g-pager-link > span:last-child { font-family: var(--gala-font-display); font-weight: var(--gala-weight-title); line-height: 1.3; text-wrap: balance; }
  .g-pager-next { grid-column: 2; text-align: right; justify-items: end; }
  .g-pager-next .g-label { flex-direction: row; }

  /* ---------- listing pages ---------- */
  .g-topic-hero { display: grid; gap: 1.25rem; justify-items: start; padding-block: clamp(1.5rem, 4vw, 3rem) var(--gala-space-2); }
  .g-topic-hero > .g-pills { max-width: 100%; }
  .g-topic-head { display: flex; align-items: center; gap: 1.25rem; }
  .g-topic-icon { display: inline-grid; place-items: center; width: clamp(3.5rem, 8vw, 5rem); aspect-ratio: 1; flex: none; overflow: hidden; border-radius: var(--gala-radius-large); background: var(--gala-paint-button); color: var(--gala-color-btn-text); border: var(--gala-border-button); box-shadow: var(--gala-shadow-button); }
  .g-topic-icon .g-icon { width: 45%; height: 45%; }
  .g-topic-icon .g-avatar { width: 100%; height: 100%; border-radius: 0; box-shadow: none; }

  /* pagination */
  .g-pagination { padding-block: var(--gala-space-8) var(--gala-space-2); font-family: var(--gala-font-ui); font-size: .9rem; }
  .g-pagination ul { display: flex; align-items: center; justify-content: center; flex-wrap: wrap; gap: var(--gala-space-3); }
  .g-pagination a, .g-pagination li > span { display: inline-flex; align-items: center; min-height: 2.5rem; padding: 0 1.1rem; border-radius: var(--gala-radius-pill); border: var(--gala-border-width) solid var(--gala-color-border); background: var(--gala-color-surface); font-weight: var(--gala-weight-ui); }
  .g-pagination a:hover { border-color: var(--gala-color-text); }
  .g-pagination li > span { color: var(--gala-color-text-muted); background: transparent; }
  .g-pagination li[aria-current="page"] { color: var(--gala-color-text-muted); }

  /* ---------- search dialog (built by the optional script) ---------- */
  .g-search {
    width: min(40rem, calc(100% - 32px)); max-height: min(34rem, 80vh); margin: 12vh auto auto; padding: 0;
    border: var(--gala-border-card); border-radius: var(--gala-radius-large); background: var(--gala-color-surface); color: var(--gala-color-text); box-shadow: var(--gala-shadow-dialog);
    overflow: hidden;
  }
  .g-search[open] { animation: g-pop var(--gala-duration-base) var(--gala-ease-spring); }
  .g-search::backdrop { background: var(--gala-color-overlay); -webkit-backdrop-filter: blur(4px); backdrop-filter: blur(4px); }
  @keyframes g-pop { from { opacity: 0; transform: translateY(-10px) scale(.97); } }
  .g-search-box { display: flex; align-items: center; gap: var(--gala-space-3); padding: .9rem 1.1rem; border-bottom: var(--gala-border-width) solid var(--gala-color-border); color: var(--gala-color-text-muted); }
  .g-search-input { flex: 1; min-width: 0; border: 0; background: transparent; color: var(--gala-color-text); font: inherit; font-family: var(--gala-font-ui); font-size: 1.05rem; outline: none; }
  .g-search-input::-webkit-search-cancel-button { display: none; }
  .g-search-input::placeholder { color: var(--gala-color-text-muted); opacity: 1; }
  .g-search-results { margin: 0; padding: var(--gala-space-2); overflow-y: auto; max-height: 26rem; }
  .g-search-hit { display: flex; align-items: center; gap: .9rem; padding: .6rem .7rem; border-radius: var(--gala-radius-medium); }
  .g-search-hit > .g-icon { margin-left: auto; color: var(--gala-color-text-faint); opacity: 0; transition: opacity var(--gala-duration-fast) var(--gala-ease-standard); }
  .g-search-hit-text { display: grid; gap: .1rem; min-width: 0; }
  .g-search-hit-title { font-family: var(--gala-font-ui); font-weight: var(--gala-weight-ui); }
  .g-search-hit-meta { font-family: var(--gala-font-ui); font-size: .8125rem; color: var(--gala-color-text-muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .g-search-hit[aria-selected="true"], .g-search-hit:hover { background: var(--gala-color-surface-raised); }
  .g-search-hit[aria-selected="true"] > .g-icon { opacity: 1; color: var(--gala-color-accent); }
  .g-search-empty { padding: var(--gala-space-6) var(--gala-space-4); color: var(--gala-color-text-muted); font-family: var(--gala-font-ui); text-align: center; }

  /* reader interactions: server-rendered section and the classes the browser script creates */
  .g-interactions { display: grid; gap: var(--gala-space-4); min-width: 0; padding: var(--gala-space-6); border-radius: var(--gala-radius-large); background: var(--gala-color-surface); border: var(--gala-border-card); font-family: var(--gala-font-ui); }
  .g-interactions__title { font-family: var(--gala-font-display); font-weight: var(--gala-weight-title); font-size: 1.25rem; letter-spacing: var(--gala-tracking-title); text-transform: var(--gala-title-transform); line-height: 1.2; }
  .g-interactions__notice, .g-interactions__status { font-size: .875rem; color: var(--gala-color-text-muted); overflow-wrap: anywhere; }
  .g-interactions__status:empty { display: none; }
  .g-interactions__signout { display: inline; padding: 0; border: 0; background: none; font: inherit; color: var(--gala-color-link); text-decoration: underline; text-underline-offset: var(--gala-link-offset); cursor: pointer; }
  .g-interactions__signout:hover { color: var(--gala-color-text); }
  .g-reactions { display: flex; flex-wrap: wrap; gap: var(--gala-space-2); }
  .g-reaction {
    display: inline-flex; align-items: center; gap: .5em; min-height: 2.75rem; max-width: 100%; padding: .45rem .95rem;
    border-radius: var(--gala-radius-pill); border: var(--gala-border-width) solid var(--gala-color-border); background: var(--gala-color-canvas); color: var(--gala-color-text-muted);
    font-family: var(--gala-font-ui); font-weight: var(--gala-weight-ui); font-size: .9rem; line-height: 1.2; cursor: pointer;
    transition: transform var(--gala-duration-fast) var(--gala-ease-standard), border-color var(--gala-duration-fast) var(--gala-ease-standard), color var(--gala-duration-fast) var(--gala-ease-standard), background-color var(--gala-duration-fast) var(--gala-ease-standard);
  }
  .g-reaction:hover:not(:disabled) { border-color: var(--gala-color-text); color: var(--gala-color-text); }
  .g-reaction:active:not(:disabled) { transform: scale(.96); }
  .g-reaction__icon { display: inline-grid; place-items: center; font-size: 1.1rem; line-height: 1; }
  .g-reaction__icon .g-icon { width: 1.15rem; height: 1.15rem; }
  .g-reaction__label { overflow-wrap: anywhere; }
  .g-reaction__count { font-variant-numeric: tabular-nums; font-size: .8rem; color: var(--gala-color-text-muted); padding-left: var(--gala-space-2); border-left: var(--gala-border-width) solid var(--gala-color-border); }
  .g-reaction__count:empty { display: none; }
  .g-reaction[aria-pressed="true"], .g-reaction--active { border-color: var(--gala-color-accent); background: var(--gala-paint-chip); color: var(--gala-color-chip-text); }
  .g-reaction[aria-pressed="true"] .g-icon, .g-reaction--active .g-icon { fill: currentColor; color: var(--gala-color-accent); }
  /* A count inside a painted chip follows the chip's own paired text colour. */
  .g-pill[aria-current="page"] .g-pill-count, .g-reaction[aria-pressed="true"] .g-reaction__count, .g-reaction--active .g-reaction__count { color: inherit; }
  .g-comments { display: grid; gap: var(--gala-space-4); min-width: 0; padding-top: var(--gala-space-4); border-top: var(--gala-border-width) solid var(--gala-color-border); }
  .g-comments__title { font-family: var(--gala-font-display); font-weight: var(--gala-weight-title); font-size: 1.05rem; }
  .g-comments__count { font-family: var(--gala-font-ui); font-weight: var(--gala-weight-normal); font-size: .875rem; color: var(--gala-color-text-muted); font-variant-numeric: tabular-nums; }
  .g-comments__more {
    justify-self: start; min-height: 2.75rem; padding: .5rem 1.1rem; border-radius: var(--gala-radius-pill); border: var(--gala-border-width) solid var(--gala-color-border); background: transparent; color: var(--gala-color-text);
    font-family: var(--gala-font-ui); font-weight: var(--gala-weight-ui); font-size: .9rem; cursor: pointer;
    transition: border-color var(--gala-duration-fast) var(--gala-ease-standard), transform var(--gala-duration-fast) var(--gala-ease-standard);
  }
  .g-comments__more:hover { border-color: var(--gala-color-text); }
  .g-comments__more:active { transform: scale(.97); }
  .g-composer { display: grid; gap: var(--gala-space-3); min-width: 0; }
  .g-composer label { font-size: .875rem; font-weight: var(--gala-weight-ui); color: var(--gala-color-text-muted); }
  .g-composer__input, .g-report select, .g-report textarea {
    width: 100%; max-width: 100%; min-height: 2.75rem; padding: .7rem .9rem; border-radius: var(--gala-radius-medium); border: var(--gala-border-width) solid var(--gala-color-border);
    background: var(--gala-color-canvas); color: var(--gala-color-text); font-family: var(--gala-font-body); font-size: 1rem; line-height: 1.5;
  }
  .g-composer__input, .g-report textarea { min-height: 6rem; resize: vertical; }
  .g-composer__input:hover, .g-report select:hover, .g-report textarea:hover { border-color: var(--gala-color-text-muted); }
  .g-composer__actions { display: flex; flex-wrap: wrap; align-items: center; gap: var(--gala-space-3); justify-content: space-between; font-size: .875rem; color: var(--gala-color-text-muted); }
  .g-composer__submit, .g-composer__signin, .g-report button[type="submit"] {
    display: inline-flex; align-items: center; justify-content: center; gap: .55em; min-height: 2.75rem; padding: .6rem 1.2rem; border-radius: var(--gala-radius-pill);
    background: var(--gala-paint-button); color: var(--gala-color-btn-text); border: var(--gala-border-button); box-shadow: var(--gala-shadow-button);
    font-family: var(--gala-font-ui); font-weight: var(--gala-weight-ui); font-size: .9375rem; cursor: pointer;
    transition: transform var(--gala-duration-fast) var(--gala-ease-standard), filter var(--gala-duration-base) var(--gala-ease-standard);
  }
  .g-composer__submit:hover:not(:disabled), .g-composer__signin:hover, .g-report button[type="submit"]:hover { filter: brightness(1.07) saturate(1.05); }
  .g-composer__submit:active:not(:disabled), .g-composer__signin:active { transform: scale(.97); }
  .g-composer__cancel, .g-report button[type="button"] {
    min-height: 2.75rem; padding: .6rem 1rem; border-radius: var(--gala-radius-pill); border: var(--gala-border-width) solid var(--gala-color-border); background: transparent; color: var(--gala-color-text);
    font-family: var(--gala-font-ui); font-weight: var(--gala-weight-ui); font-size: .9rem; cursor: pointer;
  }
  .g-composer__cancel:hover, .g-report button[type="button"]:hover { border-color: var(--gala-color-text); }
  /* Interaction-button states. Enabled: full-strength tokens and a pointer.
     Disabled (native or aria-disabled): muted surface and border tokens,
     faint text, reduced opacity, a dashed border and not-allowed. Working
     (aria-busy): enabled colours, a progress cursor and a spinner, never the
     muted look. Themes may tint these tokens, never remove the rule. */
  .g-reaction:is(:disabled, [aria-disabled="true"]):not([aria-busy="true"]),
  .g-comments__more:is(:disabled, [aria-disabled="true"]):not([aria-busy="true"]),
  .g-composer__cancel:is(:disabled, [aria-disabled="true"]):not([aria-busy="true"]),
  .g-report button[type="button"]:is(:disabled, [aria-disabled="true"]):not([aria-busy="true"]),
  .g-comment__action:is(:disabled, [aria-disabled="true"]):not([aria-busy="true"]),
  .g-composer__submit:is(:disabled, [aria-disabled="true"]):not([aria-busy="true"]),
  .g-composer__signin:is(:disabled, [aria-disabled="true"]):not([aria-busy="true"]),
  .g-report button[type="submit"]:is(:disabled, [aria-disabled="true"]):not([aria-busy="true"]) {
    background: var(--gala-color-surface-raised); background-image: none; color: var(--gala-color-text-faint);
    border: var(--gala-border-width) dashed var(--gala-color-border); box-shadow: none; filter: none; transform: none;
    opacity: .6; cursor: not-allowed;
  }
  .g-interactions__signout:is(:disabled, [aria-disabled="true"]):not([aria-busy="true"]) { color: var(--gala-color-text-faint); text-decoration-style: dashed; opacity: .6; cursor: not-allowed; }
  .g-reaction[aria-busy="true"], .g-comments__more[aria-busy="true"], .g-composer__cancel[aria-busy="true"], .g-comment__action[aria-busy="true"],
  .g-composer__submit[aria-busy="true"], .g-composer__signin[aria-busy="true"], .g-report button[aria-busy="true"] { cursor: progress; }
  .g-reaction[aria-busy="true"]::after, .g-comments__more[aria-busy="true"]::after, .g-comment__action[aria-busy="true"]::after,
  .g-composer__submit[aria-busy="true"]::after, .g-report button[aria-busy="true"]::after {
    content: ""; display: inline-block; flex: none; width: .9em; height: .9em; margin-left: .5em; border-radius: 50%;
    border: 2px solid currentColor; border-right-color: transparent; vertical-align: -.1em; animation: g-busy-spin .8s linear infinite;
  }
  @keyframes g-busy-spin { to { transform: rotate(360deg); } }
  @media (prefers-reduced-motion: reduce) {
    .g-reaction[aria-busy="true"]::after, .g-comments__more[aria-busy="true"]::after, .g-comment__action[aria-busy="true"]::after,
    .g-composer__submit[aria-busy="true"]::after, .g-report button[aria-busy="true"]::after { animation: none; border-right-color: currentColor; border-style: dotted; }
  }
  .g-comment-list { display: grid; gap: var(--gala-space-4); min-width: 0; }
  .g-comment { display: grid; gap: var(--gala-space-2); min-width: 0; }
  .g-comment__head { display: flex; align-items: center; gap: var(--gala-space-3); min-width: 0; }
  .g-comment__avatar { display: inline-grid; place-items: center; width: 2.25rem; height: 2.25rem; flex: none; border-radius: var(--gala-radius-avatar); background: var(--gala-paint-button); color: var(--gala-color-btn-text); box-shadow: var(--gala-shadow-avatar-ring); font-family: var(--gala-font-display); font-weight: var(--gala-weight-display); font-size: .8rem; text-transform: uppercase; }
  .g-comment__author { font-weight: var(--gala-weight-ui); font-size: .9375rem; overflow-wrap: anywhere; min-width: 0; }
  .g-comment__time { font-size: .8125rem; color: var(--gala-color-text-muted); font-variant-numeric: tabular-nums; white-space: nowrap; }
  .g-comment__body { margin: 0; font-family: var(--gala-font-body); font-size: 1rem; line-height: 1.6; white-space: pre-wrap; overflow-wrap: anywhere; }
  .g-comment__body a { color: var(--gala-color-link); text-decoration: underline; text-decoration-color: var(--gala-color-link-underline); text-underline-offset: var(--gala-link-offset); }
  .g-comment__body a:hover { text-decoration-color: var(--gala-color-link-underline-hover); }
  .g-comment__actions { display: flex; flex-wrap: wrap; gap: var(--gala-space-1) var(--gala-space-3); }
  .g-comment__action { min-height: 2.5rem; padding: 0 .5rem; margin-left: -.5rem; border: 0; border-radius: var(--gala-radius-small); background: transparent; color: var(--gala-color-text-muted); font-family: var(--gala-font-ui); font-weight: var(--gala-weight-ui); font-size: .8125rem; cursor: pointer; transition: color var(--gala-duration-fast) var(--gala-ease-standard), background-color var(--gala-duration-fast) var(--gala-ease-standard); }
  .g-comment__action:hover { color: var(--gala-color-text); background: var(--gala-color-surface-raised); }
  .g-comment__replies { display: grid; gap: var(--gala-space-4); min-width: 0; margin-top: var(--gala-space-2); padding-left: var(--gala-space-4); border-left: var(--gala-border-width) solid var(--gala-color-border); }
  .g-comment--tombstone > .g-comment__body { font-style: italic; color: var(--gala-color-text-muted); }
  .g-comment--mine > .g-comment__head .g-comment__avatar { box-shadow: 0 0 0 2px var(--gala-color-accent); }
  .g-report { width: min(28rem, calc(100% - 2rem)); max-width: 100%; padding: var(--gala-space-6); border-radius: var(--gala-radius-large); border: var(--gala-border-card); background: var(--gala-color-surface); color: var(--gala-color-text); box-shadow: var(--gala-shadow-dialog); font-family: var(--gala-font-ui); }
  .g-report::backdrop { background: var(--gala-color-overlay); }
  .g-report form { display: grid; gap: var(--gala-space-3); }
  .g-report menu { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: var(--gala-space-3); margin: 0; padding: 0; }

  /* toast */
  .g-toast {
    position: fixed; left: 50%; bottom: var(--gala-space-6); z-index: 60; max-width: calc(100% - 2rem); padding: .7rem 1.1rem;
    border-radius: var(--gala-radius-pill); background: var(--gala-color-accent); color: var(--gala-color-on-accent); box-shadow: var(--gala-shadow-dialog);
    font-family: var(--gala-font-ui); font-size: .875rem; text-align: center; opacity: 0; visibility: hidden; transform: translate(-50%, 1rem);
    transition: opacity var(--gala-duration-base) var(--gala-ease-standard), transform var(--gala-duration-base) var(--gala-ease-standard), visibility var(--gala-duration-base);
  }
  .g-toast[data-show] { opacity: 1; visibility: visible; transform: translate(-50%, 0); }
  .g-toast[data-tone="success"] { border-left: .35rem solid var(--gala-color-success); }
  .g-toast[data-tone="warning"] { border-left: .35rem solid var(--gala-color-warning); }
  .g-toast[data-tone="danger"] { border-left: .35rem solid var(--gala-color-danger); }

  /* ---------- content blocks: video, bookmark and file cards, galleries (fenced blocks and runs of images in a post) ---------- */
  .g-prose .g-block { display: flex; flex-direction: column; gap: var(--gala-space-3); min-width: 0; padding: var(--gala-space-3); border-radius: var(--gala-radius-large); background: var(--gala-color-surface); border: var(--gala-border-card); box-shadow: var(--gala-shadow-card); color: var(--gala-color-text); text-decoration: none; transition: box-shadow var(--gala-duration-base) var(--gala-ease-standard), transform var(--gala-duration-base) var(--gala-ease-standard); }
  .g-prose .g-block:hover { box-shadow: var(--gala-shadow-card-hover); transform: translate(var(--gala-lift-x), var(--gala-lift-y)); }
  .g-prose .g-block:focus-visible { outline-offset: 2px; }
  .g-block--file, .g-block--bookmark { flex-direction: row; align-items: center; }
  .g-block__text { display: flex; flex-direction: column; gap: var(--gala-space-1); min-width: 0; flex: 1; font-family: var(--gala-font-ui); }
  .g-block__title { font-family: var(--gala-font-display); font-weight: var(--gala-weight-title); font-size: 1.05rem; line-height: 1.3; overflow-wrap: anywhere; }
  .g-block__desc { font-size: .9rem; line-height: 1.45; color: var(--gala-color-text-muted); overflow-wrap: anywhere; }
  .g-block__meta { display: inline-flex; align-items: center; gap: .4em; font-size: .8125rem; font-weight: var(--gala-weight-ui); color: var(--gala-color-link); }
  .g-block__meta .g-icon { width: 1rem; height: 1rem; flex: none; }
  .g-block__media { position: relative; display: grid; place-items: center; aspect-ratio: 16 / 9; overflow: hidden; border-radius: var(--gala-radius-medium); background: var(--gala-color-surface-raised); }
  .g-block__media img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; border: 0; border-radius: 0; }
  .g-block__play { position: relative; display: grid; place-items: center; width: 3.5rem; height: 3.5rem; border-radius: var(--gala-radius-pill); background: var(--gala-color-accent); color: var(--gala-color-on-accent); box-shadow: var(--gala-shadow-card); transition: transform var(--gala-duration-base) var(--gala-ease-standard); }
  .g-block__play .g-icon { width: 1.5rem; height: 1.5rem; fill: currentColor; stroke: currentColor; margin-left: .15rem; }
  .g-block--video:hover .g-block__play { transform: scale(1.08); }
  .g-block__media--icon { flex: none; aspect-ratio: 1 / 1; width: 3.5rem; color: var(--gala-color-icon-accent); }
  .g-block__media--icon .g-icon { width: 1.75rem; height: 1.75rem; }
  .g-video__frame { position: relative; aspect-ratio: 16 / 9; overflow: hidden; border-radius: var(--gala-radius-large); background: var(--gala-color-surface-raised); border: var(--gala-border-card); }
  .g-video__frame iframe { position: absolute; inset: 0; width: 100%; height: 100%; border: 0; }
  .g-gallery { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: var(--gala-space-3); align-items: center; }
  .g-gallery[data-count="2"], .g-gallery[data-count="3"] { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .g-gallery > p { margin: 0; }
  .g-gallery img { display: block; width: 100%; height: auto; }
  @media (max-width: 480px) {
    .g-gallery, .g-gallery[data-count="2"], .g-gallery[data-count="3"] { grid-template-columns: minmax(0, 1fr); }
  }
  /* ---------- poll block (the figure's list is the page without scripts; the interactions script turns it into buttons and results) ---------- */
  .g-poll { display: grid; gap: var(--gala-space-3); min-width: 0; margin-inline: 0; padding: var(--gala-space-4); border-radius: var(--gala-radius-large); background: var(--gala-color-surface); border: var(--gala-border-card); box-shadow: var(--gala-shadow-card); color: var(--gala-color-text); font-family: var(--gala-font-ui); }
  .g-poll figcaption { font-family: var(--gala-font-display); font-weight: var(--gala-weight-title); font-size: 1.05rem; line-height: 1.35; overflow-wrap: anywhere; }
  .g-poll ul { display: grid; gap: var(--gala-space-2); margin: 0; padding-left: 1.25rem; }
  .g-poll li { min-width: 0; overflow-wrap: anywhere; }
  .g-poll[data-gala-poll-live] ul { padding-left: 0; list-style: none; }
  .g-poll__option { position: relative; display: flex; align-items: center; justify-content: space-between; gap: var(--gala-space-3); width: 100%; min-height: 2.75rem; padding: .6rem var(--gala-space-3); overflow: hidden; border-radius: var(--gala-radius-medium); border: var(--gala-border-width) solid var(--gala-color-border); background: var(--gala-color-surface); color: var(--gala-color-text); font: inherit; text-align: start; cursor: pointer; }
  .g-poll__option:hover:not(:disabled) { border-color: var(--gala-color-text); }
  .g-poll__option:disabled { cursor: progress; }
  .g-poll__option[aria-pressed="true"] { border-color: var(--gala-color-accent); }
  .g-poll__bar { position: absolute; inset-block: 0; inset-inline-start: 0; width: 0; background: var(--gala-paint-chip); pointer-events: none; transition: width var(--gala-duration-base) var(--gala-ease-standard); }
  .g-poll__text, .g-poll__percent { position: relative; min-width: 0; overflow-wrap: anywhere; }
  .g-poll__percent { flex: none; font-variant-numeric: tabular-nums; font-size: .875rem; color: var(--gala-color-text-muted); }
  .g-poll__option[aria-pressed="true"] .g-poll__percent { color: var(--gala-color-chip-text); font-weight: var(--gala-weight-ui); }
  .g-poll__meta { margin: 0; font-size: .8125rem; color: var(--gala-color-text-muted); }
  .g-poll__meta:empty { display: none; }
  @media (prefers-reduced-motion: reduce) {
    .g-poll__bar { transition: none; }
  }
  /* ---------- quote block (a testimonial: the quote, then who said it; the mark comes from the blockquote rule) ---------- */
  .g-quote { display: grid; gap: var(--gala-space-3); min-width: 0; margin-block: 2em; padding: var(--gala-quote-pad); border-left: var(--gala-border-quote); text-align: var(--gala-quote-align); }
  .g-quote > blockquote { margin: 0; padding: 0; border: 0; }
  .g-quote figcaption { display: flex; align-items: center; flex-wrap: wrap; gap: var(--gala-space-2); justify-content: var(--gala-quote-align); font-family: var(--gala-font-ui); font-size: .9375rem; line-height: 1.4; color: var(--gala-color-text-muted); overflow-wrap: anywhere; }
  .g-quote figcaption a { color: var(--gala-color-text); font-weight: var(--gala-weight-ui); }
  .g-quote figcaption img { flex: none; width: 2.75rem; height: 2.75rem; max-width: none; object-fit: cover; border-radius: 50%; border: var(--gala-border-card); }
  /* ---------- canvas blocks: callout (an alert block quote), steps, stats, compare, cta. Styled by structure only: no class of their own beyond the figure's, and logical properties so a right-to-left page mirrors. The doubled class lifts the rules over the prose list defaults. ---------- */
  figure.g-callout { display: grid; gap: var(--gala-space-2); min-width: 0; margin-inline: 0; margin-block: 2em; padding: var(--gala-space-4); border-radius: var(--gala-radius-medium); border: var(--gala-border-card); border-inline-start: .3rem solid var(--gala-color-accent); background: var(--gala-color-surface); color: var(--gala-color-text); font-family: var(--gala-font-ui); overflow-wrap: anywhere; }
  figure.g-callout[data-gala-callout="tip"] { border-inline-start-color: var(--gala-color-success); }
  figure.g-callout[data-gala-callout="important"] { border-inline-start-color: var(--gala-color-accent-2); }
  figure.g-callout[data-gala-callout="warning"] { border-inline-start-color: var(--gala-color-warning); }
  figure.g-callout[data-gala-callout="caution"] { border-inline-start-color: var(--gala-color-danger); }
  figure.g-callout > figcaption { display: flex; align-items: center; gap: .5em; margin: 0; font-size: .9375rem; font-weight: var(--gala-weight-ui); color: var(--gala-color-text); }
  figure.g-callout > figcaption .g-icon { width: 1.25rem; height: 1.25rem; color: var(--gala-color-accent); }
  figure.g-callout[data-gala-callout="tip"] > figcaption .g-icon { color: var(--gala-color-success); }
  figure.g-callout[data-gala-callout="important"] > figcaption .g-icon { color: var(--gala-color-accent-2); }
  figure.g-callout[data-gala-callout="warning"] > figcaption .g-icon { color: var(--gala-color-warning); }
  figure.g-callout[data-gala-callout="caution"] > figcaption .g-icon { color: var(--gala-color-danger); }
  figure.g-callout > blockquote { margin: 0; padding: 0; border: 0; text-align: start; font-family: var(--gala-font-body); font-size: 1rem; font-weight: normal; font-style: normal; line-height: 1.6; letter-spacing: normal; text-transform: none; text-wrap: wrap; }
  figure.g-callout > blockquote::before { content: none; }
  figure.g-callout > blockquote > :first-child { margin-block-start: 0; }
  figure.g-callout > blockquote > :last-child { margin-block-end: 0; }
  figure.g-steps, figure.g-stats, figure.g-compare { min-width: 0; margin-inline: 0; margin-block: 2em; }
  figure.g-steps > figcaption, figure.g-stats > figcaption, figure.g-compare > figcaption { margin: 0 0 var(--gala-space-4); font-family: var(--gala-font-display); font-weight: var(--gala-weight-title); font-size: 1.15rem; line-height: 1.3; color: var(--gala-color-text); overflow-wrap: anywhere; }
  figure.g-steps.g-steps > ol { display: grid; margin: 0; padding: 0; list-style: none; counter-reset: g-step; }
  figure.g-steps.g-steps > ol > li { position: relative; display: grid; gap: .15rem; min-width: 0; margin: 0; padding-inline-start: 3.5rem; padding-block-end: var(--gala-space-6); counter-increment: g-step; font-family: var(--gala-font-ui); overflow-wrap: anywhere; }
  figure.g-steps.g-steps > ol > li:last-child { padding-block-end: 0; }
  figure.g-steps > ol > li::marker { content: none; }
  figure.g-steps > ol > li::before { content: counter(g-step); position: absolute; inset-block-start: 0; inset-inline-start: 0; z-index: 1; display: grid; place-items: center; box-sizing: border-box; width: 2.25rem; height: 2.25rem; border-radius: var(--gala-radius-pill); background: var(--gala-color-accent); color: var(--gala-color-on-accent); font-family: var(--gala-font-display); font-weight: var(--gala-weight-title); font-size: 1rem; line-height: 1; font-variant-numeric: tabular-nums; }
  figure.g-steps > ol > li:not(:last-child)::after { content: ""; position: absolute; inset-block: 2.25rem 0; inset-inline-start: calc(1.125rem - 1px); width: 2px; background: var(--gala-color-border); }
  figure.g-steps > ol > li > strong { display: block; padding-block-start: .4rem; font-weight: var(--gala-weight-ui); font-size: 1rem; line-height: 1.4; color: var(--gala-color-text); }
  figure.g-steps > ol > li > small { display: block; font-size: .9375rem; line-height: 1.5; color: var(--gala-color-text-muted); }
  figure.g-stats.g-stats > ul { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: var(--gala-space-3); margin: 0; padding: 0; list-style: none; }
  figure.g-stats.g-stats > ul:has(> li:nth-child(3):last-child) { grid-template-columns: repeat(3, minmax(0, 1fr)); }
  figure.g-stats.g-stats > ul:has(> li:nth-child(4):last-child) { grid-template-columns: repeat(4, minmax(0, 1fr)); }
  figure.g-stats.g-stats > ul > li { display: grid; align-content: start; gap: var(--gala-space-1); min-width: 0; margin: 0; padding: var(--gala-space-3); border-radius: var(--gala-radius-medium); border: var(--gala-border-card); background: var(--gala-color-surface); font-family: var(--gala-font-ui); overflow-wrap: anywhere; }
  figure.g-stats > ul > li > strong { font-family: var(--gala-font-display); font-weight: var(--gala-weight-title); font-size: clamp(1.5rem, 1.1rem + 1.4vw, 2.25rem); line-height: 1.1; font-variant-numeric: tabular-nums; color: var(--gala-color-text); }
  figure.g-stats > ul:has(> li:nth-child(4):last-child) > li > strong { font-size: clamp(1.25rem, 1rem + 1vw, 1.75rem); }
  figure.g-stats > ul > li > small { font-size: .875rem; line-height: 1.4; color: var(--gala-color-text-muted); }
  @media (max-width: 480px) {
    figure.g-stats.g-stats > ul:has(> li:nth-child(3):last-child) { grid-template-columns: minmax(0, 1fr); }
  }
  @media (max-width: 640px) {
    figure.g-stats.g-stats > ul:has(> li:nth-child(4):last-child) { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  }
  figure.g-compare.g-compare > ul { display: grid; grid-template-columns: minmax(0, 1fr); gap: var(--gala-space-3); margin: 0; padding: 0; list-style: none; }
  figure.g-compare.g-compare > ul > li { display: grid; align-content: start; min-width: 0; margin: 0; padding: var(--gala-space-4); border-radius: var(--gala-radius-medium); border: var(--gala-border-card); background: var(--gala-color-surface); font-family: var(--gala-font-ui); overflow-wrap: anywhere; }
  figure.g-compare.g-compare > ul > li:last-child { border: 2px solid var(--gala-color-accent); }
  figure.g-compare > ul > li > strong { display: block; margin-block-end: var(--gala-space-2); font-family: var(--gala-font-display); font-weight: var(--gala-weight-title); font-size: 1.05rem; line-height: 1.3; color: var(--gala-color-text); }
  figure.g-compare.g-compare > ul > li > ul { display: grid; margin: 0; padding: 0; list-style: none; }
  figure.g-compare.g-compare > ul > li > ul > li { margin: 0; padding-block: var(--gala-space-2); border-block-start: var(--gala-border-width) solid var(--gala-color-border); font-size: .9375rem; line-height: 1.5; color: var(--gala-color-text); }
  @media (min-width: 560px) {
    figure.g-compare.g-compare > ul { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  }
  @supports (grid-template-rows: subgrid) {
    @media (min-width: 560px) {
      figure.g-compare.g-compare > ul { row-gap: 0; column-gap: var(--gala-space-3); }
      figure.g-compare.g-compare > ul > li { grid-row: 1 / span 9; grid-template-rows: subgrid; align-content: stretch; }
      figure.g-compare.g-compare > ul > li > strong { grid-row: 1; }
      figure.g-compare.g-compare > ul > li > ul { grid-row: 2 / span 8; grid-template-rows: subgrid; }
    }
  }
  figure.g-cta { display: grid; justify-items: center; gap: var(--gala-space-3); min-width: 0; margin-inline: 0; margin-block: 2em; padding: var(--gala-space-6) var(--gala-space-4); border-radius: var(--gala-radius-large); border: var(--gala-border-card); background: var(--gala-color-surface-raised); text-align: center; font-family: var(--gala-font-ui); }
  figure.g-cta > strong { font-family: var(--gala-font-display); font-weight: var(--gala-weight-title); font-size: 1.35rem; line-height: 1.25; color: var(--gala-color-text); overflow-wrap: anywhere; }
  figure.g-cta > small { max-width: 32rem; font-size: 1rem; line-height: 1.5; color: var(--gala-color-text-muted); overflow-wrap: anywhere; }
  figure.g-cta > .g-btn { max-width: 100%; white-space: normal; text-align: center; text-decoration: none; }
  /* ---------- diagram block (a Mermaid diagram drawn at build time as two images: the first shows in the light mode, the second in the dark mode) ---------- */
  figure.g-diagram { position: relative; width: fit-content; max-width: 100%; min-width: 0; margin-inline: auto; margin-block: 2em; }
  figure.g-diagram a { display: block; }
  figure.g-diagram img { display: block; max-width: 100%; height: auto; margin-inline: auto; }
  figure.g-diagram a:nth-child(2) { display: none; }
  [data-gala-resolved-color-mode="dark"] figure.g-diagram a:first-child { display: none; }
  [data-gala-resolved-color-mode="dark"] figure.g-diagram a:nth-child(2) { display: block; }
  /* The diagram viewer: created by the diagram script and styled by structure only (no class of its own): the expand button inside the figure, then a full-viewport native dialog whose one image is panned and zoomed by transform */
  figure.g-diagram > button, dialog.g-diagram button {
    display: inline-grid; place-items: center; box-sizing: border-box; min-width: 2.75rem; height: 2.75rem; padding: 0 .5rem; flex: none;
    border-radius: var(--gala-radius-pill); border: var(--gala-border-card); background: var(--gala-color-surface); color: var(--gala-color-text); font-family: var(--gala-font-ui); font-size: .875rem; font-variant-numeric: tabular-nums; cursor: pointer;
    transition: background-color var(--gala-duration-fast) var(--gala-ease-standard), opacity var(--gala-duration-fast) var(--gala-ease-standard);
  }
  figure.g-diagram > button .g-icon, dialog.g-diagram button .g-icon { width: 1.25rem; height: 1.25rem; }
  figure.g-diagram > button:hover, dialog.g-diagram button:hover { background: var(--gala-color-surface-raised); }
  figure.g-diagram > button { position: absolute; inset-block-start: var(--gala-space-2); inset-inline-end: var(--gala-space-2); opacity: 0; }
  figure.g-diagram:hover > button, figure.g-diagram:focus-within > button { opacity: 1; }
  @media (hover: none), (pointer: coarse) { figure.g-diagram > button { opacity: 1; } }
  dialog.g-diagram {
    position: fixed; inset: 0; box-sizing: border-box; width: 100%; height: 100%; max-width: none; max-height: none; margin: 0; padding: 0; border: 0; overflow: hidden;
    background: var(--gala-color-surface); color: var(--gala-color-text); touch-action: none; user-select: none; -webkit-user-select: none; -webkit-touch-callout: none; overscroll-behavior: contain; cursor: grab;
    opacity: 0; transition: opacity var(--gala-duration-base) var(--gala-ease-standard);
  }
  dialog.g-diagram[data-open] { opacity: 1; }
  dialog.g-diagram[data-grabbing] { cursor: grabbing; }
  dialog.g-diagram::backdrop { background: var(--gala-color-overlay); }
  dialog.g-diagram > img { position: absolute; left: 0; top: 0; max-width: none; max-height: none; margin: 0; transform-origin: 0 0; pointer-events: none; -webkit-user-drag: none; }
  dialog.g-diagram > button { position: absolute; inset-block-start: var(--gala-space-3); inset-inline-end: var(--gala-space-3); }
  dialog.g-diagram [role="toolbar"] { position: absolute; inset-block-end: max(var(--gala-space-3), env(safe-area-inset-bottom)); inset-inline: 0; margin-inline: auto; width: fit-content; display: flex; gap: var(--gala-space-2); }
  dialog.g-diagram :focus-visible { outline: 2px solid var(--gala-color-accent); outline-offset: 2px; }
  :root:has(dialog.g-diagram[open]) { overflow: hidden; }
  figure.g-pagebreak { height: 0; margin-block: 2.5em; border: 0; border-top: var(--gala-border-width) solid var(--gala-color-border); }
  div.g-page:focus { outline: none; }
  [data-gala-publication-root] div.g-page[hidden="until-found"] { display: block !important; content-visibility: hidden; }
  div.g-pagenav { display: flex; align-items: center; justify-content: space-between; gap: var(--gala-space-3); margin-block-start: var(--gala-space-8); }
  div.g-pagenav > span { flex: 1; text-align: center; font-family: var(--gala-font-ui); font-size: .875rem; color: var(--gala-color-text-muted); }
  div.g-pagenav > .g-btn { min-width: 2.75rem; }
  div.g-pagenav > .g-btn:disabled { opacity: .4; cursor: default; filter: none; transform: none; }
  @media print { div.g-pagenav { display: none; } }
  @media (prefers-reduced-motion: reduce) { dialog.g-diagram, figure.g-diagram > button, dialog.g-diagram button { transition: none; } }
  /* ---------- the book layout (the Reader composition) ---------- */
${readerFontFaceCss()}
  article[data-gala-article-layout="book"] .g-article-head { max-width: 38rem; margin-inline: auto; padding-block: var(--gala-space-8) var(--gala-space-4); text-align: center; }
  article[data-gala-article-layout="book"] .g-article-head h1 { font-family: Literata, var(--gala-font-body); font-weight: var(--gala-weight-strong); line-height: 1.25; text-wrap: balance; }
  article[data-gala-article-layout="book"] .g-article-head .g-dek { margin: var(--gala-space-3) 0 0; font-style: italic; color: var(--gala-color-text-muted); }
  article[data-gala-article-layout="book"] .g-article-grid { display: block; max-width: 38rem; margin-inline: auto; }
  article[data-gala-article-layout="book"] .g-prose { font-family: Literata, var(--gala-font-body); max-width: none; }
  article[data-gala-article-layout="book"] .g-prose h2 { text-align: center; }
  article[data-gala-article-layout="book"] .g-prose .g-article-cover { margin-inline: 0; }
  body:has(article[data-gala-article-layout="book"]) .g-header .g-header-row > :not(.g-brand) { display: none; }
  body:has(article[data-gala-article-layout="book"]) .g-header .g-brand-tag { display: none; }
  @media (scripting: enabled) {
    html:not([data-gala-reader="off"]) body:has(article[data-gala-article-layout="book"]) .g-header, html:not([data-gala-reader="off"]) body:has(article[data-gala-article-layout="book"]) .g-skip { display: none; }
  }
  /* A preview page (its styles are inline, marked data-gala-preview-style) opens on the reader's first screen even with no script: the site header is not part of it. */
  html:has(> head > style[data-gala-preview-style]) body:has(article[data-gala-article-layout="book"], .g-library) .g-header { display: none; }
  html[data-gala-reader="on"] { overflow: hidden; }
  html[data-gala-reader="on"] body > :is(header, main, footer, nav, .g-skip) { display: none; }
  html[data-gala-reader="more"] .g-reader { display: none; }
  html[data-gala-reader="more"] article[data-gala-article-layout="book"] > section > .g-article-grid { display: none; }
  html[data-gala-reader="more"] .g-header { display: none; }
  html[data-gala-reader="more"] :is(main, footer) .g-wrap { max-width: 38rem; }
  html[data-gala-reader="more"] div.g-reader-back { padding-inline: max(var(--gala-space-4), calc((100% - 38rem) / 2)); }
  div.g-reader-back { position: sticky; inset-block-start: 0; z-index: 5; display: flex; padding: var(--gala-space-3) var(--gala-space-4); background: var(--gala-color-canvas); border-block-end: var(--gala-border-width) solid var(--gala-color-border); }
  div.g-reader { position: fixed; inset: 0; z-index: 30; overflow: hidden; background: var(--gala-color-canvas); color: var(--gala-color-text); font-family: Literata, var(--gala-font-body); font-size: 17px; line-height: 1.5; -webkit-user-select: none; user-select: none; outline: none; touch-action: pan-y; -webkit-tap-highlight-color: transparent; }
  /* The page: one centred column no wider than 36 text-em (about 38rem at the default size, and wider as the text grows). */
  div.g-reader-page { position: absolute; inset-block: 0; inset-inline: 0; margin-inline: auto; width: min(100%, 36em); }
  div.g-reader-viewport { position: absolute; inset-block: max(8.5%, 48px) 8%; inset-inline: 7.5%; overflow: hidden; }
  div.g-reader-head { position: absolute; inset-block-start: 1.2%; inset-inline: calc(7.5% - 10px); display: flex; justify-content: space-between; align-items: center; gap: 10px; z-index: 1; font-family: var(--gala-font-ui); font-size: .7em; color: var(--gala-color-text-muted); }
  div.g-reader-head > a.g-reader-home { display: inline-flex; align-items: center; min-height: 38px; padding: 8px 10px; min-width: 0; flex: 0 1 auto; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: inherit; text-decoration: none; }
  div.g-reader-head > button { font: inherit; font-weight: 500; color: inherit; background: transparent; border: 0; padding: 8px 10px; min-height: 38px; cursor: pointer; flex: none; }
  div.g-reader-head a:focus-visible, div.g-reader-head button:focus-visible { outline-offset: -2px; }
  div.g-reader-guide { position: absolute; inset: 0; z-index: 5; background: var(--gala-color-canvas); color: var(--gala-color-text); display: grid; grid-template-rows: 14% 1fr auto; font-family: var(--gala-font-ui); font-size: .8em; line-height: 1.35; font-weight: 500; cursor: pointer; }
  div.g-reader-guide div.g-reader-zone { border: 1px dashed var(--gala-color-text); margin: 6px; display: flex; align-items: center; justify-content: center; text-align: center; padding: 8px; }
  div.g-reader-guide div.g-reader-zones { display: grid; grid-template-columns: 25% 75%; }
  div.g-reader-guide div.g-reader-zones[data-mirrored] { grid-template-columns: 75% 25%; }
  div.g-reader-guide small { display: block; font-weight: 400; color: var(--gala-color-text-muted); }
  div.g-reader-guide p { margin: 0; padding: 10px 12px 14px; text-align: center; font-weight: 600; }
  .g-prose.g-reader-flow { font-family: Literata, var(--gala-font-body); height: 100%; max-width: none; margin: 0; padding: 0; column-fill: auto; column-gap: 40px; font-size: 1em; line-height: 1.5; }
  .g-reader-flow p, .g-reader-flow li, .g-reader-flow dd { text-align: justify; hyphens: auto; -webkit-hyphens: auto; orphans: 2; widows: 2; }
  .g-reader-flow p { margin: 0; text-indent: 1.3em; }
  .g-reader-flow h1, .g-reader-flow h2, .g-reader-flow h3, .g-reader-flow h4 { text-align: center; line-height: 1.25; text-wrap: balance; font-family: Literata, var(--gala-font-body); font-weight: var(--gala-weight-strong); color: var(--gala-color-text); }
  .g-reader-flow h1 { font-size: 1.55em; margin: 0 0 .4em; padding-top: 18%; }
  .g-reader-flow h2 { font-size: 1.3em; margin: 0 0 1.4em; padding-top: 18%; break-before: column; -webkit-column-break-before: always; }
  .g-reader-flow h3, .g-reader-flow h4 { font-size: 1.1em; margin: 1.2em 0 .6em; break-after: avoid; }
  .g-reader-flow > p.g-dek { font-family: Literata, var(--gala-font-body); text-align: center; text-indent: 0; font-style: italic; color: var(--gala-color-text-muted); margin: 0 0 2.2em; }
  .g-reader-flow > h1 + p.g-dek + p, .g-reader-flow h2 + p, .g-reader-flow h3 + p, .g-reader-flow figure + p, .g-reader-flow blockquote + p, .g-reader-flow ul + p, .g-reader-flow ol + p, .g-reader-flow pre + p, .g-reader-flow table + p, .g-reader-flow p:first-child { text-indent: 0; }
  .g-reader-flow blockquote { margin: .9em 1.3em; padding: 0; border: 0; font-family: Literata, var(--gala-font-body); font-size: 1em; font-weight: var(--gala-weight-normal); line-height: inherit; letter-spacing: normal; text-transform: none; text-wrap: wrap; font-style: italic; break-inside: avoid; background: none; }
  .g-reader-flow blockquote::before { content: none; }
  .g-reader-flow blockquote p { text-indent: 0; }
  .g-reader-flow ul, .g-reader-flow ol { margin: .7em 0 .7em 1.3em; margin-inline: 1.3em 0; padding: 0; }
  .g-reader-flow li { margin: .15em 0; }
  .g-reader-flow figure { margin: 1em 0; max-width: 100%; break-inside: avoid; text-align: center; }
  .g-reader-flow img, .g-reader-flow svg, .g-reader-flow video { display: block; max-width: 100%; height: auto; margin-inline: auto; }
  .g-reader-flow figcaption { font-family: Literata, var(--gala-font-body); font-size: .8em; font-style: italic; text-align: center; color: var(--gala-color-text-muted); margin-top: .5em; }
  .g-reader-flow figure.g-pagebreak { break-before: column; -webkit-column-break-before: always; height: 0; margin: 0; border: 0; overflow: hidden; }
  .g-reader-flow pre, .g-reader-flow pre code { white-space: pre-wrap; overflow-wrap: anywhere; word-break: break-word; }
  .g-reader-flow pre { margin: 1em 0; }
  .g-reader-flow table { display: block; max-width: 100%; overflow-x: auto; }
  .g-reader-flow .g-gallery { display: block; break-inside: avoid; }
  .g-reader-flow .g-gallery > p { margin: 0 0 .5em; text-indent: 0; }
  .g-reader-flow sup { font-size: .7em; line-height: 0; }
  .g-reader-flow a { color: inherit; text-decoration: none; border-bottom: var(--gala-border-width) solid var(--gala-color-border); }
  .g-reader-flow .g-footnotes { margin: 0; padding: 0; border: 0; font-size: .92em; color: inherit; }
  .g-reader-flow .g-footnotes li { margin: 0 0 .7em; text-align: start; }
  div.g-reader-end { break-before: column; -webkit-column-break-before: always; }
  nav.g-reader-links { display: flex; flex-direction: column; align-items: center; gap: .9em; margin-top: 2.2em; text-align: center; font-family: var(--gala-font-ui); font-size: .85em; }
  nav.g-reader-links a.g-reader-link { display: flex; flex-direction: column; gap: .15em; border: 0; }
  nav.g-reader-links a.g-reader-link small { font-size: .8em; letter-spacing: .08em; text-transform: uppercase; color: var(--gala-color-text-muted); }
  div.g-reader-foot { position: absolute; inset-inline: 7.5%; inset-block-end: 2.6%; display: flex; justify-content: space-between; font-family: var(--gala-font-ui); font-size: .68em; color: var(--gala-color-text-muted); font-variant-numeric: tabular-nums; }
  div.g-reader-menu { position: absolute; inset: 0 0 auto 0; z-index: 3; background: var(--gala-color-canvas); color: var(--gala-color-text); border-block-end: var(--gala-border-width) solid var(--gala-color-text); font-family: var(--gala-font-ui); font-size: .8em; max-height: 100%; overflow: auto; }
  div.g-reader-row { display: flex; align-items: center; gap: 4px; padding: 6px 8px; }
  div.g-reader-row > .g-reader-site { flex: 1; min-width: 0; font-weight: var(--gala-weight-strong); padding-inline: 6px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: inherit; text-decoration: none; }
  div.g-reader-menu button, div.g-reader-menu a.g-reader-more { font: inherit; color: inherit; background: transparent; border: var(--gala-border-width) solid transparent; padding: 8px 12px; min-height: 40px; min-width: 40px; cursor: pointer; text-decoration: none; display: inline-flex; align-items: center; justify-content: center; }
  div.g-reader-menu button[aria-expanded="true"], div.g-reader-menu button[aria-pressed="true"] { border-color: var(--gala-color-text); }
  div.g-reader-menu button:disabled { opacity: .4; cursor: default; }
  div.g-reader-panel { border-block-start: var(--gala-border-width) solid var(--gala-color-border); padding: 8px 10px 10px; }
  div.g-reader-line { display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 3px 0; }
  div.g-reader-line > span { color: var(--gala-color-text-muted); }
  div.g-reader-group { display: flex; gap: 4px; }
  div.g-reader-panel ol { list-style: none; margin: 0; padding: 0; }
  div.g-reader-panel ol button { width: 100%; text-align: start; display: flex; justify-content: space-between; gap: 12px; }
  div.g-reader-panel ol button span:last-child { color: var(--gala-color-text-muted); font-variant-numeric: tabular-nums; }
  @media print {
    html[data-gala-reader] { overflow: visible !important; }
    html[data-gala-reader="on"] body > :is(header, main, footer, nav, .g-skip) { display: none; }
    div.g-reader { position: static; overflow: visible; background: none; }
    div.g-reader-page { position: static; width: auto; }
    div.g-reader-viewport { position: static; overflow: visible; }
    .g-reader-flow { height: auto !important; transform: none !important; columns: auto !important; column-width: auto !important; }
    .g-reader-flow h1, .g-reader-flow h2 { padding-top: 0; break-before: auto; }
    .g-reader-flow figure.g-pagebreak { break-before: auto; height: 0; margin-block: 1.5em; border-block-start: var(--gala-border-width) solid var(--gala-color-border); }
    div.g-reader-end { break-before: auto; }
    div.g-reader-foot, div.g-reader-menu, div.g-reader-back, div.g-reader-head, div.g-reader-guide { display: none; }
  }
  /* ---------- the library (the Reader composition's home and listings) ---------- */
  section.g-library { max-width: 38rem; margin-inline: auto; padding: var(--gala-space-8) var(--gala-space-4); font-family: Literata, var(--gala-font-body); }
  .g-library-title { margin: 0; font-size: 1.5rem; line-height: 1.2; font-weight: var(--gala-weight-strong); }
  .g-library-about { margin: .3em 0 0; font-family: var(--gala-font-ui); font-size: .875rem; color: var(--gala-color-text-muted); }
  .g-library-head { display: flex; align-items: baseline; justify-content: space-between; gap: var(--gala-space-3); margin-top: var(--gala-space-6); padding-block: .6em .45em; border-block-end: var(--gala-border-width) solid var(--gala-color-text); font-family: var(--gala-font-ui); }
  .g-library-head > :is(h1, h2) { min-width: 0; overflow-wrap: anywhere; margin: 0; font-size: .8rem; letter-spacing: .1em; text-transform: uppercase; font-weight: var(--gala-weight-ui); }
  .g-library-head > span { font-size: .75rem; color: var(--gala-color-text-muted); font-variant-numeric: tabular-nums; }
  ol.g-shelf { list-style: none; margin: 0; padding: 0; }
  li.g-shelf-item { border-block-end: var(--gala-border-width) solid var(--gala-color-border); }
  a.g-shelf-link { display: flex; align-items: center; gap: var(--gala-space-4); padding-block: var(--gala-space-3); color: inherit; text-decoration: none; }
  .g-cover { flex: none; width: 3.2rem; aspect-ratio: 3 / 4; border: var(--gala-border-width) solid var(--gala-color-text); background: var(--gala-color-canvas); overflow: hidden; display: flex; flex-direction: column; align-items: center; justify-content: center; padding: .25em; }
  .g-cover.g-cover-picture { padding: 0; }
  .g-cover img { width: 100%; height: 100%; object-fit: cover; display: block; filter: grayscale(1) contrast(1.05); }
  .g-cover > span { font-size: 1.5rem; font-weight: var(--gala-weight-title); line-height: 1.2; text-align: center; }
  .g-shelf-text { display: block; flex: 1; min-width: 0; }
  .g-shelf-title { display: block; font-weight: var(--gala-weight-strong); line-height: 1.25; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .g-shelf-meta { display: block; margin-top: .25em; font-family: var(--gala-font-ui); font-size: .75rem; color: var(--gala-color-text-muted); }
  nav.g-library-links { margin-top: var(--gala-space-8); font-family: var(--gala-font-ui); font-size: .875rem; }
  nav.g-library-links ul { display: flex; flex-wrap: wrap; gap: var(--gala-space-2) var(--gala-space-4); list-style: none; margin: 0; padding: 0; }
  nav.g-library-links li span { color: var(--gala-color-text-muted); font-variant-numeric: tabular-nums; }
  body:has(.g-library) .g-main > section.g-library + .g-newsletter { margin-top: var(--gala-space-8); }
  @media (scripting: enabled) {
    html:not([data-gala-library="off"]) body:has(.g-library) .g-header { display: none; }
  }
  html[data-gala-library="on"] { overflow: hidden; }
  html[data-gala-library="on"] body > :is(header, main, footer, nav, .g-skip) { display: none; }
  div.g-lib { position: fixed; inset: 0; z-index: 30; display: grid; grid-template-columns: minmax(0, 44rem); grid-template-rows: minmax(0, 1fr); justify-content: center; overflow: hidden; background: var(--gala-color-canvas); color: var(--gala-color-text); font-family: Literata, var(--gala-font-body); font-size: 17px; line-height: 1.5; -webkit-tap-highlight-color: transparent; touch-action: pan-y; }
  div.g-lib-page { position: relative; display: flex; flex-direction: column; min-width: 0; min-height: 0; padding: 5.5% 7.5% 2.2%; }
  div.g-lib-top { display: flex; align-items: flex-start; gap: 8px; }
  div.g-lib-name { flex: 1; min-width: 0; }
  button.g-lib-btn { flex: none; }
  p.g-lib-site { margin: 0; font-size: 1.2em; line-height: 1.2; font-weight: var(--gala-weight-strong); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  p.g-lib-about { margin: .25em 0 0; font-family: var(--gala-font-ui); font-size: .7em; line-height: 1.35; color: var(--gala-color-text-muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  button.g-lib-btn { font: inherit; font-family: var(--gala-font-ui); font-size: .72em; font-weight: 500; color: inherit; background: transparent; border: var(--gala-border-width) solid transparent; padding: 8px 10px; min-height: 40px; cursor: pointer; white-space: nowrap; }
  button.g-lib-btn[aria-expanded="true"], div.g-lib-panel button[aria-pressed="true"] { border-color: var(--gala-color-text); }
  div.g-lib :is(button, a):focus-visible { outline-offset: 1px; }
  div.g-lib-head { display: flex; align-items: baseline; justify-content: space-between; gap: 10px; border-block-end: var(--gala-border-width) solid var(--gala-color-text); padding: .9em 0 .45em; margin-top: .4em; font-family: var(--gala-font-ui); }
  div.g-lib-head > b { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: .74em; letter-spacing: .1em; text-transform: uppercase; font-weight: var(--gala-weight-ui); }
  div.g-lib-head > span { flex: none; font-size: .68em; color: var(--gala-color-text-muted); font-variant-numeric: tabular-nums; }
  div.g-lib-panel { position: absolute; z-index: 4; inset-block-start: 15%; inset-inline: 7.5%; max-height: 80%; overflow: auto; border: var(--gala-border-width) solid var(--gala-color-text); background: var(--gala-color-canvas); padding: 6px; font-family: var(--gala-font-ui); font-size: .78em; }
  div.g-lib-panel :is(a.g-lib-line, button.g-lib-line, button) { display: flex; justify-content: space-between; gap: 12px; width: 100%; text-align: start; font: inherit; color: inherit; background: transparent; border: var(--gala-border-width) solid transparent; padding: 9px 10px; min-height: 40px; cursor: pointer; text-decoration: none; }
  div.g-lib-panel a.g-lib-line[aria-current] { border-color: var(--gala-color-text); }
  div.g-lib-panel a.g-lib-line > span:last-child { color: var(--gala-color-text-muted); font-variant-numeric: tabular-nums; }
  div.g-lib-rule { border-block-start: var(--gala-border-width) solid var(--gala-color-border); margin: 4px 0; }
  div.g-lib-panel :is(a.g-lib-line, button.g-lib-line) > span:first-child { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  div.g-lib-panel a.g-lib-line > span:last-child { flex: none; }
  div.g-lib-credit { padding: 6px 10px; font-size: .9em; color: var(--gala-color-text-muted); }
  div.g-lib-credit a { color: inherit; }
  div.g-lib-choice { display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 2px 0 2px 10px; }
  div.g-lib-choice > span { color: var(--gala-color-text-muted); }
  div.g-lib-group { display: flex; gap: 4px; }
  div.g-lib-group button { width: auto; }
  div.g-lib-shelf { flex: 1; min-height: 0; display: grid; }
  div.g-lib-shelf[data-view="list"] { grid-template-columns: minmax(0, 1fr); grid-template-rows: repeat(5, minmax(0, 1fr)); }
  div.g-lib-shelf[data-view="grid"] { grid-template-columns: repeat(3, minmax(0, 1fr)); grid-template-rows: repeat(2, minmax(0, 1fr)); gap: 4% 5%; padding-top: 4%; }
  a.g-lib-row { min-width: 0; display: flex; align-items: center; gap: 4.5%; border-block-end: var(--gala-border-width) solid var(--gala-color-border); color: inherit; text-decoration: none; min-height: 0; }
  a.g-lib-row .g-lib-cover { height: 78%; aspect-ratio: 3 / 4; flex: none; }
  .g-lib-text { flex: 1; min-width: 0; }
  .g-lib-title { display: block; font-weight: var(--gala-weight-strong); line-height: 1.25; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .g-lib-meta { display: block; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; margin-top: .25em; font-family: var(--gala-font-ui); font-size: .68em; line-height: 1.4; color: var(--gala-color-text-muted); }
  .g-lib-state { flex: none; min-width: 3.2em; text-align: end; font-family: var(--gala-font-ui); font-size: .66em; font-weight: 500; font-variant-numeric: tabular-nums; color: var(--gala-color-text-muted); }
  .g-lib-state.g-lib-new { min-width: 0; padding: 2px 6px; border: var(--gala-border-width) solid var(--gala-color-text); color: var(--gala-color-text); font-size: .58em; letter-spacing: .06em; text-transform: uppercase; }
  a.g-lib-tile { overflow: hidden; display: flex; flex-direction: column; gap: 5%; color: inherit; text-decoration: none; min-height: 0; min-width: 0; }
  a.g-lib-tile .g-lib-cover { flex: 0 1 auto; min-height: 0; width: 100%; aspect-ratio: 3 / 4; }
  a.g-lib-tile .g-lib-title { font-size: .74em; }
  a.g-lib-tile .g-lib-meta { margin-top: 0; }
  .g-lib-cover { border: var(--gala-border-width) solid var(--gala-color-text); background: var(--gala-color-canvas); overflow: hidden; display: flex; flex-direction: column; align-items: center; justify-content: center; padding: .25em; }
  .g-lib-cover.g-lib-picture { padding: 0; }
  .g-lib-cover img { width: 100%; height: 100%; object-fit: cover; display: block; filter: grayscale(1) contrast(1.05); }
  .g-lib-cover > span { font-size: .5em; font-weight: var(--gala-weight-title); line-height: 1.2; text-align: center; text-wrap: balance; overflow: hidden; }
  a.g-lib-tile .g-lib-cover > span { font-size: .8em; }
  a.g-lib-row .g-lib-cover > span { font-size: 1.5em; font-weight: var(--gala-weight-strong); }
  .g-lib-cover > i { display: block; width: 36%; border-block-start: var(--gala-border-width) solid var(--gala-color-text); margin: 10% 0 0; }
  div.g-lib-foot { display: flex; align-items: center; justify-content: center; gap: 10px; font-family: var(--gala-font-ui); font-size: .68em; color: var(--gala-color-text-muted); font-variant-numeric: tabular-nums; padding-top: 1.5%; }
  div.g-lib-foot button { font: inherit; font-size: 1.5em; line-height: 1; color: var(--gala-color-text); background: transparent; border: 0; min-width: 40px; min-height: 36px; cursor: pointer; }
  div.g-lib-foot button:disabled { color: var(--gala-color-border); cursor: default; }
  @media print {
    html[data-gala-library] { overflow: visible !important; }
    html[data-gala-library="on"] body > :is(header, main, footer, nav) { display: revert; }
    div.g-lib { display: none; }
  }
  /* ---------- recommendations (the About page) ---------- */
  .g-recommendations { display: grid; gap: var(--gala-space-4); padding-block: var(--gala-space-8); }
  .g-recommendations__title { font-family: var(--gala-font-display); font-weight: var(--gala-weight-title); font-size: clamp(1.25rem, 1.1rem + .6vw, 1.5rem); }
  .g-recommendations__list { display: grid; grid-template-columns: repeat(auto-fill, minmax(16rem, 1fr)); gap: var(--gala-space-4); list-style: none; margin: 0; padding: 0; }
  .g-recommendation { position: relative; display: flex; flex-direction: column; gap: var(--gala-space-2); padding: var(--gala-space-4); border-radius: var(--gala-radius-large); background: var(--gala-color-surface); border: var(--gala-border-card); box-shadow: var(--gala-shadow-card); min-width: 0; transition: box-shadow var(--gala-duration-base) var(--gala-ease-standard); }
  .g-recommendation:hover, .g-recommendation:focus-within { box-shadow: var(--gala-shadow-card-hover); }
  .g-recommendation__title { font-family: var(--gala-font-display); font-weight: var(--gala-weight-title); font-size: 1.05rem; line-height: 1.3; overflow-wrap: anywhere; }
  .g-recommendation__title a { color: var(--gala-color-text); text-decoration: none; }
  .g-recommendation__title a::after { content: ""; position: absolute; inset: 0; border-radius: var(--gala-radius-large); }
  .g-recommendation:hover .g-recommendation__title a { color: var(--gala-color-link); }
  .g-recommendation__desc { margin: 0; font-size: .9rem; line-height: 1.45; color: var(--gala-color-text-muted); }
  .g-recommendation__meta { display: flex; align-items: center; justify-content: space-between; gap: var(--gala-space-2); margin: auto 0 0; padding-top: var(--gala-space-2); font-family: var(--gala-font-ui); font-size: .8125rem; color: var(--gala-color-text-muted); overflow-wrap: anywhere; }
  .g-recommendation__visit { display: inline-flex; align-items: center; gap: .3em; flex: none; color: var(--gala-color-link); font-weight: var(--gala-weight-ui); }
  .g-recommendation__visit .g-icon { width: 1rem; height: 1rem; }
  /* ---------- comment extras: likes, the pinned badge, the Newest / Oldest control ---------- */
  .g-comment__like { display: inline-flex; align-items: center; gap: .4em; }
  .g-comment__like-count { font-variant-numeric: tabular-nums; }
  .g-comment__like-count:empty { display: none; }
  .g-comment__like--active { color: var(--gala-color-accent); }
  .g-comment__pinned { margin-inline-start: auto; }
  .g-comments__sort { display: inline-flex; gap: var(--gala-space-1); }
  .g-comments__sort[hidden] { display: none; }
  .g-comments__sort-option { min-height: 2.5rem; padding: 0 .85rem; border-radius: var(--gala-radius-pill); border: var(--gala-border-width) solid var(--gala-color-border); background: transparent; color: var(--gala-color-text-muted); font-family: var(--gala-font-ui); font-weight: var(--gala-weight-ui); font-size: .8125rem; cursor: pointer; }
  .g-comments__sort-option:hover { border-color: var(--gala-color-text); color: var(--gala-color-text); }
  .g-comments__sort-option[aria-pressed="true"] { border-color: var(--gala-color-accent); background: var(--gala-paint-chip); color: var(--gala-color-chip-text); }

  /* ---------- listen: audio versions of posts (only in a build where Listen is live) ---------- */
  /* Top-bar button: a button on an article with audio, a link to the home playlist elsewhere. The label shows from 600px; below that the icon stands alone and the label stays in the accessible name. */
  .g-listen-nav {
    display: inline-flex; align-items: center; justify-content: center; gap: .5rem; flex: none; height: 2.5rem; min-width: 2.5rem; padding: 0;
    border-radius: var(--gala-radius-pill); border: var(--gala-border-width) solid transparent; background: transparent; color: var(--gala-color-text-muted);
    font-family: var(--gala-font-ui); font-size: .875rem; font-weight: var(--gala-weight-ui); line-height: 1; white-space: nowrap; cursor: pointer;
    transition: color var(--gala-duration-fast) var(--gala-ease-standard), border-color var(--gala-duration-fast) var(--gala-ease-standard), background-color var(--gala-duration-fast) var(--gala-ease-standard), transform var(--gala-duration-fast) var(--gala-ease-standard);
  }
  .g-listen-nav .g-icon { width: 1.2rem; height: 1.2rem; color: var(--gala-color-icon-accent); }
  .g-listen-nav:hover { color: var(--gala-color-text); background: var(--gala-color-surface-raised); }
  .g-listen-nav:active { transform: scale(.96); }
  .g-listen-nav__label { position: absolute; width: 1px; height: 1px; margin: -1px; padding: 0; overflow: hidden; clip: rect(0 0 0 0); clip-path: inset(50%); white-space: nowrap; border: 0; }
  @media (min-width: 600px) {
    .g-listen-nav { padding: 0 .95rem 0 .8rem; border-color: var(--gala-color-border); background: var(--gala-color-surface); }
    .g-listen-nav:hover { border-color: var(--gala-color-text-muted); background: var(--gala-color-surface); }
    .g-listen-nav__label { position: static; width: auto; height: auto; margin: 0; overflow: visible; clip: auto; clip-path: none; }
  }

  /* The invitation and the mini player: one card, bottom right, below the consent banner and the toast (60). */
  .g-listen {
    position: fixed; z-index: 55;
    right: calc(16px + env(safe-area-inset-right, 0px)); bottom: calc(16px + env(safe-area-inset-bottom, 0px));
    width: min(22rem, calc(100vw - 32px - env(safe-area-inset-left, 0px) - env(safe-area-inset-right, 0px)));
    background: var(--gala-color-surface); color: var(--gala-color-text);
    border: var(--gala-border-width) solid var(--gala-color-border); border-radius: var(--gala-radius-large); box-shadow: var(--gala-shadow-dialog);
    font-family: var(--gala-font-ui); font-size: .9375rem; line-height: 1.45; transform-origin: 100% 100%;
    animation: g-listen-in 460ms var(--gala-ease-spring) both;
  }
  .g-listen[data-leaving] { animation: g-listen-out 200ms var(--gala-ease-standard) both; }
  @keyframes g-listen-in { from { opacity: 0; transform: translateY(18px) scale(.94); } to { opacity: 1; transform: none; } }
  @keyframes g-listen-out { to { opacity: 0; transform: translateY(12px) scale(.98); } }
  .g-listen :where(button) { font-family: var(--gala-font-ui); font-size: .9375rem; font-weight: var(--gala-weight-ui); line-height: 1; border-radius: var(--gala-radius-pill); cursor: pointer; }
  .g-listen__invite { position: relative; display: grid; grid-template-columns: auto 1fr; gap: .25rem .85rem; padding: 1rem; }
  .g-listen__icon { display: grid; place-items: center; grid-row: span 2; width: 2.75rem; height: 2.75rem; border-radius: var(--gala-radius-medium); background: var(--gala-paint-chip); color: var(--gala-color-chip-text); }
  .g-listen__icon .g-icon { width: 1.4rem; height: 1.4rem; }
  .g-listen__title { margin: .1rem 0 .15rem; padding-inline-end: 1.5rem; font-size: 1rem; font-weight: var(--gala-weight-title); }
  .g-listen__body { margin: 0; color: var(--gala-color-text-muted); }
  .g-listen__actions { grid-column: 2; display: flex; flex-wrap: wrap; gap: .5rem; margin-top: .75rem; }
  .g-listen__yes { display: inline-flex; align-items: center; gap: .45rem; padding: .65rem 1.05rem; border: var(--gala-border-button); background: var(--gala-paint-button); color: var(--gala-color-btn-text); box-shadow: var(--gala-shadow-button); transition: transform var(--gala-duration-fast) var(--gala-ease-standard), filter var(--gala-duration-base) var(--gala-ease-standard); }
  .g-listen__yes:hover { filter: brightness(1.07) saturate(1.05); }
  .g-listen__yes:active { transform: scale(.97); }
  .g-listen__yes .g-icon { width: .875rem; height: .875rem; }
  .g-listen__no { padding: .6rem 1rem; background: none; color: var(--gala-color-text); border: var(--gala-border-width) solid var(--gala-color-border); transition: border-color var(--gala-duration-fast) var(--gala-ease-standard); }
  .g-listen__no:hover { border-color: var(--gala-color-text); }
  .g-listen__note { grid-column: 2; margin: .65rem 0 0; font-size: .78rem; color: var(--gala-color-text-muted); }
  .g-listen__close { position: absolute; top: .55rem; inset-inline-end: .55rem; display: grid; place-items: center; width: 2rem; height: 2rem; padding: 0; background: none; border: 0; color: var(--gala-color-text-muted); transition: color var(--gala-duration-fast) var(--gala-ease-standard), background-color var(--gala-duration-fast) var(--gala-ease-standard); }
  .g-listen__close:hover { color: var(--gala-color-text); background: var(--gala-color-surface-raised); }
  .g-listen__close .g-icon { width: .875rem; height: .875rem; }
  /* Equalizer bars: bounce three times when the card arrives, and while audio plays. */
  .g-bars rect { transform-box: fill-box; transform-origin: 50% 100%; }
  .g-listen:not([data-leaving]) .g-listen__invite .g-bars rect { animation: g-bar 520ms var(--gala-ease-standard) 3; }
  .g-listen[data-playing] .g-listen__player .g-bars rect { animation: g-bar 900ms ease-in-out infinite; }
  .g-bars rect:nth-child(2) { animation-delay: 90ms !important; }
  .g-bars rect:nth-child(3) { animation-delay: 180ms !important; }
  @keyframes g-bar { 0%, 100% { transform: scaleY(1); } 50% { transform: scaleY(.35); } }
  .g-listen__player { position: relative; display: grid; gap: .6rem; padding: .85rem 1rem 1rem; }
  .g-listen__now { display: grid; grid-template-columns: auto 1fr; gap: .75rem; align-items: center; padding-inline-end: 1.75rem; }
  .g-listen__now .g-listen__icon { grid-row: auto; width: 2.25rem; height: 2.25rem; border-radius: var(--gala-radius-small); }
  .g-listen__now .g-listen__icon .g-icon { width: 1.15rem; height: 1.15rem; }
  .g-listen__meta { min-width: 0; }
  .g-listen__label { margin: 0; font-size: .75rem; letter-spacing: var(--gala-tracking-label); text-transform: var(--gala-label-transform); color: var(--gala-color-text-muted); }
  .g-listen__name { display: block; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-weight: var(--gala-weight-title); }
  .g-listen__name:hover { color: var(--gala-color-link); }
  .g-listen__seek { width: 100%; margin: 0; accent-color: var(--gala-color-accent); }
  .g-listen__row { display: flex; flex-wrap: wrap; align-items: center; gap: .5rem; }
  .g-listen__time { margin-inline-end: auto; font-size: .8125rem; color: var(--gala-color-text-muted); font-variant-numeric: tabular-nums; white-space: nowrap; }
  .g-listen__round { display: grid; place-items: center; width: 2.5rem; height: 2.5rem; padding: 0; background: none; color: var(--gala-color-text); border: var(--gala-border-width) solid var(--gala-color-border); transition: border-color var(--gala-duration-fast) var(--gala-ease-standard); }
  .g-listen__round:hover { border-color: var(--gala-color-text); }
  .g-listen__round .g-icon { width: 1.1rem; height: 1.1rem; }
  .g-listen__toggle { display: grid; place-items: center; width: 3rem; height: 3rem; padding: 0; border: var(--gala-border-button); background: var(--gala-paint-button); color: var(--gala-color-btn-text); box-shadow: var(--gala-shadow-button); transition: transform var(--gala-duration-fast) var(--gala-ease-standard), filter var(--gala-duration-base) var(--gala-ease-standard); }
  .g-listen__toggle:hover { filter: brightness(1.07) saturate(1.05); }
  .g-listen__toggle:active { transform: scale(.95); }
  .g-listen__toggle .g-icon { width: 1.1rem; height: 1.1rem; }
  .g-listen__speed { min-width: 3.25rem; height: 2.5rem; padding: 0 .6rem; background: none; color: var(--gala-color-text); border: var(--gala-border-width) solid var(--gala-color-border); font-size: .8125rem; font-variant-numeric: tabular-nums; transition: border-color var(--gala-duration-fast) var(--gala-ease-standard); }
  .g-listen__speed:hover { border-color: var(--gala-color-text); }
  /* A disabled control (the next button on the last episode) takes the muted look every disabled button in this layer has. */
  .g-listen :is(.g-listen__round, .g-listen__toggle, .g-listen__speed, .g-listen__yes):disabled {
    background: var(--gala-color-surface-raised); background-image: none; color: var(--gala-color-text-faint);
    border: var(--gala-border-width) dashed var(--gala-color-border); box-shadow: none; filter: none; transform: none;
    opacity: .6; cursor: not-allowed;
  }
  .g-listen__status { position: absolute; width: 1px; height: 1px; margin: -1px; padding: 0; overflow: hidden; clip: rect(0 0 0 0); clip-path: inset(50%); white-space: nowrap; border: 0; }
  @media (max-width: 480px) {
    .g-listen { left: calc(12px + env(safe-area-inset-left, 0px)); right: calc(12px + env(safe-area-inset-right, 0px)); bottom: calc(12px + env(safe-area-inset-bottom, 0px)); width: auto; transform-origin: 50% 100%; }
  }
  @media (max-width: 380px) {
    .g-listen__time { flex: 1 0 100%; margin-inline-end: 0; }
  }
  /* Reduced motion: the card fades (opacity only) and the bars stay still; this outranks the blanket rule at the end of the layer. */
  @media (prefers-reduced-motion: reduce) {
    [data-gala-publication-root] .g-listen { animation: g-listen-fade 160ms linear both !important; }
    [data-gala-publication-root] .g-listen[data-leaving] { animation: g-listen-fade 120ms linear reverse both !important; }
    .g-bars rect { animation: none !important; }
    @keyframes g-listen-fade { from { opacity: 0; } to { opacity: 1; } }
  }

  /* The home page playlist: a plain list of links without JavaScript; the script reveals the controls and the play buttons. */
  .g-listen-list {
    position: relative; display: grid; gap: var(--gala-space-4); overflow: hidden;
    width: min(calc(100% - 2 * clamp(16px, 4vw, 40px)), calc(76rem - 2 * clamp(16px, 4vw, 40px))); margin: clamp(1rem, 3vw, 2rem) auto; padding: clamp(1.25rem, 3vw, 1.75rem);
    border-radius: var(--gala-radius-large); background: var(--gala-color-surface); border: var(--gala-border-card); box-shadow: var(--gala-shadow-card);
    font-family: var(--gala-font-ui);
  }
  .g-listen-list::before { content: ""; position: absolute; inset: 0 0 auto 0; height: 4px; background: linear-gradient(90deg, var(--gala-color-accent), var(--gala-color-accent-2)); }
  .g-listen-list__head { display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between; gap: var(--gala-space-1) var(--gala-space-4); padding-top: var(--gala-space-1); }
  .g-listen-list__head h2 {
    font-family: var(--gala-font-display); font-weight: var(--gala-weight-title); font-size: clamp(1.3rem, 1.1rem + .8vw, 1.6rem);
    letter-spacing: var(--gala-tracking-title); text-transform: var(--gala-title-transform); line-height: 1.15;
  }
  .g-listen-list__summary { font-size: .875rem; color: var(--gala-color-text-muted); font-variant-numeric: tabular-nums; }
  .g-listen-list__controls { display: flex; flex-wrap: wrap; align-items: center; gap: var(--gala-space-2) var(--gala-space-3); }
  .g-listen-list__controls button {
    display: inline-flex; align-items: center; gap: .45rem; min-height: 2.5rem; padding: 0 1.05rem; border-radius: var(--gala-radius-pill); border: var(--gala-border-width) solid var(--gala-color-border); background: transparent; color: var(--gala-color-text);
    font-family: var(--gala-font-ui); font-size: .9rem; font-weight: var(--gala-weight-ui); cursor: pointer;
    transition: border-color var(--gala-duration-fast) var(--gala-ease-standard), transform var(--gala-duration-fast) var(--gala-ease-standard), filter var(--gala-duration-base) var(--gala-ease-standard);
  }
  .g-listen-list__controls button:hover { border-color: var(--gala-color-text); }
  .g-listen-list__controls button:active { transform: scale(.97); }
  .g-listen-list__controls [data-gala-listen-act="play-all"] { border: var(--gala-border-button); background: var(--gala-paint-button); color: var(--gala-color-btn-text); box-shadow: var(--gala-shadow-button); }
  .g-listen-list__controls [data-gala-listen-act="play-all"]:hover { filter: brightness(1.07) saturate(1.05); }
  .g-listen-list__controls .g-icon { width: .9rem; height: .9rem; }
  .g-listen-list__controls label { margin-inline-start: auto; font-size: .875rem; color: var(--gala-color-text-muted); }
  .g-listen-list__controls select { min-height: 2.5rem; padding: 0 .9rem; border-radius: var(--gala-radius-pill); border: var(--gala-border-width) solid var(--gala-color-border); background: var(--gala-color-canvas); color: var(--gala-color-text); font-family: var(--gala-font-ui); font-size: .875rem; cursor: pointer; }
  .g-listen-list__controls select:hover { border-color: var(--gala-color-text-muted); }
  .g-listen-list__tracks { display: grid; }
  .g-listen-list__tracks > li { display: flex; flex-wrap: wrap; align-items: center; gap: .25rem var(--gala-space-3); padding-block: .7rem; border-top: var(--gala-border-width) solid var(--gala-color-border); }
  .g-listen-list__tracks > li > a { flex: 1 1 14rem; min-width: 0; font-weight: var(--gala-weight-ui); line-height: 1.35; overflow-wrap: anywhere; transition: color var(--gala-duration-fast) var(--gala-ease-standard); }
  .g-listen-list__tracks > li > a:hover, .g-listen-list__tracks > li[aria-current="true"] > a { color: var(--gala-color-link); }
  .g-listen-list__len, .g-listen-list__tracks time { font-size: .8125rem; color: var(--gala-color-text-muted); font-variant-numeric: tabular-nums; white-space: nowrap; }
  .g-listen-list__tracks [data-gala-listen-act="play-track"] {
    display: grid; place-items: center; flex: none; width: 2.25rem; height: 2.25rem; padding: 0; border-radius: var(--gala-radius-pill); border: var(--gala-border-width) solid var(--gala-color-border); background: transparent; color: var(--gala-color-icon-accent); cursor: pointer;
    transition: background-color var(--gala-duration-fast) var(--gala-ease-standard), color var(--gala-duration-fast) var(--gala-ease-standard), border-color var(--gala-duration-fast) var(--gala-ease-standard);
  }
  .g-listen-list__tracks [data-gala-listen-act="play-track"]:hover { background: var(--gala-paint-chip); color: var(--gala-color-chip-text); border-color: transparent; }
  .g-listen-list__tracks .g-icon { width: .8rem; height: .8rem; }
  .g-listen-list [data-gala-listen-act="show-all"] { justify-self: start; min-height: 2.5rem; padding: 0 .25rem; border: 0; background: none; color: var(--gala-color-link); font-family: var(--gala-font-ui); font-size: .9rem; font-weight: var(--gala-weight-ui); cursor: pointer; }
  .g-listen-list [data-gala-listen-act="show-all"]:hover { color: var(--gala-color-text); }
  @media (max-width: 640px) {
    .g-listen-list__controls label { margin-inline-start: 0; }
  }
  @media print {
    .g-listen, .g-listen-nav, .g-listen-list { display: none; }
  }

  /* ---------- footer ---------- */
  .g-footer { border-top: var(--gala-border-width) solid var(--gala-color-border); background: var(--gala-color-footer); margin-top: var(--gala-space-8); }
  .g-footer-grid { display: grid; grid-auto-flow: column; grid-auto-columns: minmax(0, 1fr); gap: var(--gala-space-8); padding-block: clamp(2.5rem, 5vw, 4rem) var(--gala-space-8); }
  /* One track per rendered column (1 to 4); the first is wider only when it holds the brand text. An empty profile column takes no track. */
  .g-footer-grid > .g-footer-col:has(> [data-gala-slot]:empty) { display: none; }
  .g-footer-grid:has(> .g-footer-brand:first-child) { grid-auto-columns: minmax(0, 2fr) minmax(0, 1fr) minmax(0, 1fr) minmax(0, 1fr); }
  .g-footer-brand { min-width: 0; display: grid; gap: var(--gala-space-4); justify-items: start; align-content: start; }
  .g-footer-brand .g-brand { max-width: 100%; }
  .g-footer-about { color: var(--gala-color-text-muted); font-size: .9375rem; max-width: 26rem; }
  .g-social { display: flex; gap: var(--gala-space-1); margin-left: -.5rem; }
  .g-footer-col { display: grid; align-content: start; gap: .65rem; font-family: var(--gala-font-ui); font-size: .9rem; min-width: 0; }
  .g-footer-col ul { display: grid; gap: .65rem; }
  .g-footer-col a { color: var(--gala-color-text-muted); width: fit-content; transition: color var(--gala-duration-fast) var(--gala-ease-standard); }
  .g-footer-col a:hover { color: var(--gala-color-text); }
  .g-footer-col .g-label { margin-bottom: var(--gala-space-1); }
  .g-footer-legal ul { display: flex; flex-wrap: wrap; gap: var(--gala-space-1) var(--gala-space-4); }
  .g-footer-legal a { color: var(--gala-color-text-muted); transition: color var(--gala-duration-fast) var(--gala-ease-standard); }
  .g-footer-legal a:hover { color: var(--gala-color-text); }
  .g-footer-legal .g-consent-open { background: none; border: 0; padding: 0; cursor: pointer; font-family: inherit; font-size: inherit; color: var(--gala-color-text-muted); transition: color var(--gala-duration-fast) var(--gala-ease-standard); }
  .g-footer-legal .g-consent-open:hover { color: var(--gala-color-text); }
  .g-consent { position: fixed; inset-inline: var(--gala-space-4); inset-block-end: var(--gala-space-4); z-index: 60; margin-inline: auto; max-width: 40rem; display: grid; gap: var(--gala-space-3); padding: var(--gala-space-4) var(--gala-space-6); background: var(--gala-color-surface); color: var(--gala-color-text); border: var(--gala-border-width) solid var(--gala-color-border); border-radius: var(--gala-radius-large); box-shadow: var(--gala-shadow-button); font-family: var(--gala-font-ui); font-size: .9375rem; }
  .g-consent-text { margin: 0; }
  .g-consent-actions { display: flex; flex-wrap: wrap; align-items: center; gap: var(--gala-space-2) var(--gala-space-3); }
  .g-consent-actions a { color: var(--gala-color-text-muted); text-decoration: underline; }
  .g-consent-accept, .g-consent-decline { display: inline-flex; align-items: center; justify-content: center; min-height: 2.75rem; padding: .6rem 1.1rem; border-radius: var(--gala-radius-pill); font-family: var(--gala-font-ui); font-weight: var(--gala-weight-ui); font-size: .9375rem; cursor: pointer; transition: transform var(--gala-duration-fast) var(--gala-ease-standard), filter var(--gala-duration-base) var(--gala-ease-standard); }
  .g-consent-accept { background: var(--gala-paint-button); color: var(--gala-color-btn-text); border: var(--gala-border-button); box-shadow: var(--gala-shadow-button); }
  .g-consent-decline { background: transparent; color: var(--gala-color-text); border: var(--gala-border-width) solid var(--gala-color-border); }
  .g-consent-accept:hover, .g-consent-decline:hover { filter: brightness(1.07); }
  .g-consent-accept:active, .g-consent-decline:active { transform: scale(.97); }
  /* The divider spans the content box, not the padded wrap: it is inset by the wrap's own inline padding. */
  .g-footer-base::before { content: ""; position: absolute; top: 0; inset-inline: clamp(16px, 4vw, 40px); border-top: var(--gala-border-width) solid var(--gala-color-border); }
  .g-footer-base { position: relative; display: flex; justify-content: space-between; gap: var(--gala-space-4); flex-wrap: wrap; padding-block: 1.25rem var(--gala-space-8); font-family: var(--gala-font-ui); font-size: .8125rem; color: var(--gala-color-text-muted); }

  /* Touch targets: stand-alone links (footer, byline, author name, breadcrumbs, the Archive link, card titles) and the search button reach 44px on a touch screen; links in running prose are left alone. */
  @media (pointer: coarse) {
    .g-footer-col a, .g-footer-legal a, .g-footer-legal .g-consent-open, .g-footer-base a, .g-byline-text a, .g-author-name a { display: inline-flex; align-items: center; min-block-size: 2.75rem; }
    .g-crumbs a, .g-more, .g-card-link { display: inline-flex; align-items: center; min-block-size: 2.75rem; }
    .g-search-btn { min-block-size: 2.75rem; }
    .g-brand, .g-icon-btn, .g-menu summary { min-block-size: 2.75rem; }
    .g-icon-btn, .g-menu summary, .g-actions .g-search-btn { min-inline-size: 2.75rem; }
    .gala-anchor { display: inline-flex; align-items: center; justify-content: center; min-block-size: 2.75rem; min-inline-size: 2.75rem; opacity: 1; }
    .g-footer-col ul { gap: 0; }
    .g-footer-legal ul { gap: 0 var(--gala-space-4); }
  }

  /* ---------- responsive ---------- */
  @media (max-width: 1100px) {
    .g-search-btn { min-width: 0; padding: 0; width: 2.5rem; justify-content: center; border-color: transparent; background: transparent; }
    .g-search-btn > span { display: none; }
    .g-article-grid { grid-template-columns: minmax(0, 1fr); justify-items: center; }
    .g-article-grid > .g-prose { grid-column: 1; width: 100%; max-width: var(--gala-content-measure); }
    .g-article-grid > .g-article-head, .g-article-grid > .g-article-head ~ .g-prose { grid-column: 1; grid-row: auto; width: 100%; max-width: var(--gala-content-measure); }
    .g-toc { display: none; }
    .g-toc-mobile { display: block; }
  }
  @media (max-width: 960px) {
    .g-nav { display: none; }
    .g-menu { display: block; }
    .g-hero { grid-template-columns: minmax(0, 1fr); }
    .g-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    .g-panel { grid-template-columns: minmax(0, 1fr); }
    .g-panel .g-btn { justify-self: start; }
    .g-footer-grid, .g-footer-grid:has(> .g-footer-brand:first-child) { grid-auto-flow: row; grid-template-columns: repeat(2, minmax(0, 1fr)); }
    .g-footer-brand { grid-column: 1 / -1; }
  }
  @media (max-width: 640px) {
    .g-brand-tag { display: none; }
    .g-grid { grid-template-columns: minmax(0, 1fr); }
    .g-card-row { grid-template-columns: minmax(0, 1fr); }
    .g-card-row .g-card-media, .g-card-row .g-card-placeholder { border-right: 0; border-bottom: var(--gala-border-media-divider); height: auto; }
    .g-dated-row { grid-template-columns: minmax(0, 1fr); gap: var(--gala-space-2); }
    .g-date-stamp { padding-top: 0; }
    .g-pager { grid-template-columns: minmax(0, 1fr); }
    .g-pager-next { grid-column: 1; }
    .g-article-cover img { aspect-ratio: 16 / 10; }
    .g-footer-grid, .g-footer-grid:has(> .g-footer-brand:first-child) { grid-template-columns: minmax(0, 1fr); }
    .g-author-card { flex-direction: column; }
    .g-newsletter-form { grid-template-columns: minmax(0, 1fr); width: 100%; }
    .g-newsletter-form .g-btn { justify-self: start; }
    .g-interactions { padding: var(--gala-space-4); }
    .g-comment__replies { padding-left: var(--gala-space-3); }
    .g-composer__actions { flex-direction: column; align-items: stretch; }
    .g-composer__submit, .g-composer__signin { width: 100%; }
    .g-topic-head { align-items: flex-start; }
  }

  /* ---------- motion: scroll-driven and view transitions ---------- */
  @media (prefers-reduced-motion: no-preference) {
    [data-gala-publication-root] { scroll-behavior: smooth; }
    @supports (animation-timeline: scroll()) {
      .g-header { animation: g-header-settle linear both; animation-timeline: scroll(root); animation-range: 0 96px; }
      @keyframes g-header-settle { from { background: transparent; border-bottom-color: transparent; -webkit-backdrop-filter: none; backdrop-filter: none; } }
      .g-progress { animation: g-read linear both; animation-timeline: scroll(root); }
      @keyframes g-read { from { transform: scaleX(0); } to { transform: scaleX(1); } }
    }
    @supports (animation-timeline: view()) {
      .g-grid > .g-card, .g-list > .g-card, .g-dated-row, .g-panel, .g-series-card, .g-author-card, .g-series-box, .g-article-head > section[aria-labelledby="g-summary-title"], .g-prose > pre, .g-codeblock, .g-prose > figure, .g-prose > blockquote {
        animation: g-reveal linear both; animation-timeline: view(); animation-range: entry 0% entry 55%;
      }
      @keyframes g-reveal { from { transform: translateY(28px) scale(.985); } }
    }
    ::view-transition-old(root), ::view-transition-new(root) { animation-duration: 280ms; animation-timing-function: var(--gala-ease-standard); }
    ::view-transition-group(gala-cover) { animation-duration: 560ms; animation-timing-function: var(--gala-ease-standard); }
    ::view-transition-image-pair(gala-cover) { isolation: auto; }
    ::view-transition-old(gala-cover), ::view-transition-new(gala-cover) { height: 100%; object-fit: cover; overflow: clip; animation: none; mix-blend-mode: normal; }
  }
  html.g-vt-reveal::view-transition-old(root), html.g-vt-reveal::view-transition-new(root) { animation: none; mix-blend-mode: normal; }
  @media (prefers-reduced-motion: reduce) {
    [data-gala-publication-root] *, [data-gala-publication-root] *::before, [data-gala-publication-root] *::after { animation: none !important; transition-duration: 1ms !important; scroll-behavior: auto !important; }
  }
`
  .replace(/\/\*[\s\S]*?\*\//g, '')
  .replace(/^[ \t]+/gm, '')
  .replace(/\n{2,}/g, '\n');

/**
 * The exact `gala-base` stylesheet, byte-for-byte deterministic across
 * builds. Its first line is the fixed layer-order statement every published
 * page relies on.
 *
 * @type {string}
 */
export const GALA_BASE_STYLESHEET_SOURCE =
  `@layer ${ORDERED_LAYERS.join(', ')};\n` +
  `@layer gala-base {\n${GALA_BASE_DEFAULT_TOKEN_CSS}${GALA_BASE_COMPONENT_CSS}}\n` +
  `@media (prefers-reduced-motion: no-preference) {\n@view-transition { navigation: auto; }\n}\n`;
