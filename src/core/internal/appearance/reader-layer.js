/**
 * The reader stylesheet: everything the Reader composition adds to a page, in
 * its own file (`assets/gala-reader-v1.css`), linked and written only by a build
 * (and inline in a preview) whose pages use the book layout or the library.
 * A site of any other composition has none of it: the base stylesheet
 * (`base-layer.js`) is exactly what it was before the reader layouts.
 *
 * It is one `@layer gala-base { ... }` block (the layer order is stated by the
 * base stylesheet's first line, which is linked first), so a theme's layers
 * still win over it, and it reads tokens only, like the base layer. Before it,
 * the `@font-face` rules for Literata, whose files sit beside it under
 * `assets/fonts/`.
 */

import { readerFontFaceCss } from '../reader-assets.js';

/** @type {string} the layer block: the book layout, then the library */
export const GALA_READER_COMPONENT_CSS = `
  article[data-gala-article-layout="book"] .g-article-head { max-width: 38rem; margin-inline: auto; padding-block: var(--gala-space-8) var(--gala-space-4); text-align: center; }
  article[data-gala-article-layout="book"] .g-article-head h1 { font-family: Literata, var(--gala-font-body); font-weight: var(--gala-weight-strong); line-height: 1.25; text-wrap: balance; }
  article[data-gala-article-layout="book"] .g-article-head .g-subtitle { margin: var(--gala-space-3) 0 0; font-style: italic; color: var(--gala-color-text-muted); }
  article[data-gala-article-layout="book"] .g-article-head .g-subtitle + .g-dek { margin-top: var(--gala-space-2); font-size: .9em; }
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
  /* The reader is on, so scripts run: the "needs JavaScript" notice is not shown while the interactions script has not yet cleared it. */
  html[data-gala-reader="more"] [data-gala-static-notice] { display: none; }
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
  .g-reader-flow > p.g-subtitle { font-family: Literata, var(--gala-font-body); text-align: center; text-indent: 0; font-style: italic; color: var(--gala-color-text-muted); margin: 0 0 .5em; }
  .g-reader-flow > p.g-subtitle + p.g-dek { font-size: .9em; margin-bottom: 1.6em; }
  .g-reader-flow > p.g-dek + p, .g-reader-flow h2 + p, .g-reader-flow h3 + p, .g-reader-flow figure + p, .g-reader-flow blockquote + p, .g-reader-flow ul + p, .g-reader-flow ol + p, .g-reader-flow pre + p, .g-reader-flow table + p, .g-reader-flow p:first-child { text-indent: 0; }
  .g-reader-flow blockquote { margin: .9em 1.3em; padding: 0; border: 0; font-family: Literata, var(--gala-font-body); font-size: 1em; font-weight: var(--gala-weight-normal); line-height: inherit; letter-spacing: normal; text-transform: none; text-wrap: wrap; font-style: italic; break-inside: avoid; background: none; }
  .g-reader-flow blockquote::before { content: none; }
  .g-reader-flow blockquote p { text-indent: 0; }
  .g-reader-flow ul, .g-reader-flow ol { margin: .7em 0 .7em 1.3em; margin-inline: 1.3em 0; padding: 0; }
  .g-reader-flow li { margin: .15em 0; }
  .g-reader-flow figure { margin: 1em 0; max-width: 100%; break-inside: avoid; text-align: center; }
  .g-reader-flow img, .g-reader-flow svg, .g-reader-flow video { display: block; max-width: 100%; height: auto; margin-inline: auto; }
  .g-reader-flow figcaption { font-family: Literata, var(--gala-font-body); font-size: .8em; font-style: italic; text-align: center; color: var(--gala-color-text-muted); margin-top: .5em; }
  .g-reader-flow figure.g-pagebreak + :is(figure.g-pagebreak, h2) { break-before: auto; -webkit-column-break-before: auto; }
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
  nav.g-reader-links { break-inside: avoid; display: flex; flex-direction: column; align-items: center; gap: .9em; margin-top: 2.2em; text-align: center; font-family: var(--gala-font-ui); font-size: .85em; }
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
    .g-reader-flow figure.g-pagebreak { break-before: auto; height: 0 !important; margin-block: 1.5em; border-block-start: var(--gala-border-width) solid var(--gala-color-border); }
    [data-gala-reader-spacer] { display: none; }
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
`;

/** @type {string} the stylesheet's whole text */
export const GALA_READER_STYLESHEET_SOURCE =
  `${readerFontFaceCss()}\n` +
  `@layer gala-base {\n${GALA_READER_COMPONENT_CSS}}\n`;
