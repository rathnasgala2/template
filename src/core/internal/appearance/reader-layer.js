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
  .g-cover img { width: 100%; height: 100%; object-fit: cover; display: block; filter: var(--gala-media-filter); }
  .g-cover > span { font-size: 1.5rem; font-weight: var(--gala-weight-title); line-height: 1.2; text-align: center; }
  .g-shelf-text { display: block; flex: 1; min-width: 0; }
  .g-shelf-title { font-weight: var(--gala-weight-strong); line-height: 1.25; display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; line-clamp: 2; overflow: hidden; overflow-wrap: anywhere; }
  .g-shelf-meta { display: block; margin-top: .25em; font-family: var(--gala-font-ui); font-size: .75rem; color: var(--gala-color-text-muted); }
  nav.g-library-links { margin-top: var(--gala-space-8); font-family: var(--gala-font-ui); font-size: .875rem; }
  nav.g-library-links ul { display: flex; flex-wrap: wrap; gap: var(--gala-space-2) var(--gala-space-4); list-style: none; margin: 0; padding: 0; }
  nav.g-library-links li span { color: var(--gala-color-text-muted); font-variant-numeric: tabular-nums; }
  body:has(.g-library) .g-main > section.g-library + .g-newsletter { margin-top: var(--gala-space-8); }
  @media (scripting: enabled) {
    html:not([data-gala-library="off"]) body:has(.g-library) .g-header { display: none; }
  }
  /* Before the script has run a library page shows nothing of the plain listing: only the page's colour. If the script never runs the listing comes after three seconds. A preview page, which may run no script, is left alone. */
  @media (scripting: enabled) {
    html:not([data-gala-library]):not(:has(> head > style[data-gala-preview-style])) body:has(.g-library) > * { visibility: hidden; animation: g-library-late 0s linear 3s forwards; }
  }
  @keyframes g-library-late { to { visibility: visible; } }
  /* The page behind the library (what shows under a browser's bars) has the library's colour. */
  html[data-gala-library="on"] { overflow: hidden; background-color: var(--gala-color-canvas); }
  html[data-gala-screen="white"][data-gala-library="on"] { background-color: #fbfbfa; }
  html[data-gala-screen="paper"][data-gala-library="on"] { background-color: #e9e9e6; }
  html[data-gala-screen="night"][data-gala-library="on"] { background-color: #101010; }
  html[data-gala-library="on"] body { background-color: transparent; }
  html[data-gala-library="on"] body > :is(header, main, footer, nav, .g-skip) { display: none; }
  div.g-lib { position: fixed; inset: 0; z-index: 30; display: grid; grid-template-columns: minmax(0, 44rem); grid-template-rows: minmax(0, 1fr); justify-content: center; overflow: hidden; background: var(--gala-color-canvas); color: var(--gala-color-text); font-family: Literata, var(--gala-font-body); font-size: 17px; line-height: 1.5; -webkit-tap-highlight-color: transparent; touch-action: pan-y; -webkit-user-select: none; user-select: none; -webkit-touch-callout: none; }
  html[data-gala-screen="white"] div.g-lib { background: #fbfbfa; color: #101010; }
  html[data-gala-screen="paper"] div.g-lib { background: #e9e9e6; color: #101010; }
  html[data-gala-screen="night"] div.g-lib { background: #101010; color: #ecece9; }
  div.g-lib :is(img, a) { -webkit-user-drag: none; }
  /* The shelf comes in (a browser that brings the page in with a view transition does that itself: the script then marks the screen still); a pressed row, cover or button answers at once. */
  div.g-lib-page { position: relative; display: flex; flex-direction: column; min-width: 0; min-height: 0; padding: 5.5% 7.5% 2.2%; animation: g-library-in .3s both; }
  div.g-lib-still div.g-lib-page { animation: none; }
  @keyframes g-library-in { from { opacity: 0; } to { opacity: 1; } }
  .g-lib-cover { transition: transform .14s cubic-bezier(.23,1,.32,1); }
  :is(a.g-lib-row, a.g-lib-tile):is(:active, .g-lib-going) .g-lib-cover { transform: scale(.95); }
  :is(a.g-lib-row, a.g-lib-tile):is(:active, .g-lib-going) :is(.g-lib-text, .g-lib-title, .g-lib-meta, .g-lib-state) { opacity: .55; }
  div.g-lib button:active { opacity: .55; }
  @media (prefers-reduced-motion: reduce) { div.g-lib-page { animation: none; } .g-lib-cover { transition: none; } }
  div.g-lib-top { display: flex; align-items: flex-start; gap: 8px; }
  div.g-lib-name { flex: 1; min-width: 0; }
  button.g-lib-btn { flex: none; }
  p.g-lib-site { display: inline-block; max-width: 100%; margin: 0; font-family: "Bagel Fat One", Figtree, system-ui, sans-serif; font-weight: 400; font-size: 25px; line-height: 52px; padding: 0 20px; border-radius: 26px; background: #101010; color: #f6f6f3; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  html[data-gala-screen="night"] p.g-lib-site { background: #ecece9; color: #101010; }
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
  .g-lib-title { font-weight: var(--gala-weight-strong); line-height: 1.25; display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; line-clamp: 2; overflow: hidden; overflow-wrap: anywhere; }
  .g-lib-meta { display: block; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; margin-top: .25em; font-family: var(--gala-font-ui); font-size: .68em; line-height: 1.4; color: var(--gala-color-text-muted); }
  .g-lib-state { flex: none; min-width: 3.2em; text-align: end; font-family: var(--gala-font-ui); font-size: .66em; font-weight: 500; font-variant-numeric: tabular-nums; color: var(--gala-color-text-muted); }
  .g-lib-state.g-lib-new { min-width: 0; padding: 2px 6px; border: var(--gala-border-width) solid var(--gala-color-text); color: var(--gala-color-text); font-size: .58em; letter-spacing: .06em; text-transform: uppercase; }
  a.g-lib-tile { overflow: hidden; display: flex; flex-direction: column; gap: 5%; color: inherit; text-decoration: none; min-height: 0; min-width: 0; }
  a.g-lib-tile .g-lib-cover { flex: 0 1 auto; min-height: 0; width: 100%; aspect-ratio: 3 / 4; }
  a.g-lib-tile .g-lib-title { font-size: .74em; }
  a.g-lib-tile .g-lib-meta { margin-top: 0; }
  .g-lib-cover { border: var(--gala-border-width) solid var(--gala-color-text); background: var(--gala-color-canvas); overflow: hidden; display: flex; flex-direction: column; align-items: center; justify-content: center; padding: .25em; }
  .g-lib-cover.g-lib-picture { padding: 0; }
  .g-lib-cover img { width: 100%; height: 100%; object-fit: cover; display: block; filter: var(--gala-media-filter); }
  .g-lib-cover > span { font-size: .5em; font-weight: var(--gala-weight-title); line-height: 1.2; text-align: center; text-wrap: balance; overflow: hidden; }
  a.g-lib-tile .g-lib-cover > span { font-size: .8em; display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 3; line-clamp: 3; }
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

/**
 * @type {string} the picture book's rules. They are not in the `gala-base`
 *   layer: the book is one finished design (its own greys, fonts and
 *   motion), and a theme's layers must not restyle it by accident. Unlayered
 *   rules beat every layer.
 */
export const GALA_READER_BOOK_CSS = `
  /* Before the script has run a book page shows nothing of the plain article: only the page's colour. If the script never runs the article comes after three seconds. A preview page, which may run no script, is left alone. */
  @media (scripting: enabled) {
    html:not([data-gala-reader]):not(:has(> head > style[data-gala-preview-style])):has(article[data-gala-article-layout="book"]) { background-color: #e9e9e6; }
    html:not([data-gala-reader]):not(:has(> head > style[data-gala-preview-style]))[data-gala-resolved-color-mode="dark"]:has(article[data-gala-article-layout="book"]) { background-color: #101010; }
    html:not([data-gala-reader]):not(:has(> head > style[data-gala-preview-style])) body:has(article[data-gala-article-layout="book"]) > * { visibility: hidden; animation: g-reader-late 0s linear 3s forwards; }
  }
  @keyframes g-reader-late { to { visibility: visible; } }
  /* Going from one page of the site to another (the library to a book and back) the old page gives way to the new one in a quarter of a second. A book then arrives on its own ground; the library is there whole. */
  @media (prefers-reduced-motion: no-preference) { @view-transition { navigation: auto; } }
  ::view-transition { pointer-events: none; }
  ::view-transition-old(root), ::view-transition-new(root) { animation-duration: .25s; }
  /* The page behind the book (what shows under a browser's bars) has the scene's colour. */
  html[data-gala-reader="on"] { overflow: hidden; background-color: #e9e9e6; transition: background-color .3s; }
  html[data-gala-reader="on"][data-gala-screen="white"] { background-color: #fbfbfa; }
  html[data-gala-reader="on"][data-gala-screen="night"] { background-color: #101010; }
  html[data-gala-reader="on"][data-gala-scene="dark"] { background-color: #0b0b0b; }
  html[data-gala-reader="on"] body { background-color: transparent; }
  html[data-gala-reader="on"] body > :is(header, main, footer, nav, .g-skip) { display: none; }
  html[data-gala-reader="on"] [data-gala-static-notice] { display: none; }
  /* ---------- the picture book: the approved reading view ---------- */
  .g-reader { --paper: #e9e9e6; --ink: #101010; --mid: #50504e; --soft: #cfcfcb; --gx: var(--gala-reader-gx, 24px); --z: var(--gala-reader-z, 1); --display: "Bagel Fat One", Figtree, system-ui, sans-serif; --ui: Figtree, system-ui, sans-serif; --text: Literata, Georgia, "Times New Roman", serif; position: fixed; inset: 0; z-index: 30; overflow: hidden; background: var(--paper); color: var(--ink); font: 500 15px/1.45 var(--ui); -webkit-text-size-adjust: 100%; touch-action: pan-y; color-scheme: light; -webkit-user-select: none; user-select: none; -webkit-touch-callout: none; -webkit-tap-highlight-color: transparent; transition: background-color .3s, color 0s .15s; }
  html[data-gala-screen="white"] .g-reader { --paper: #fbfbfa; --soft: #dededc; }
  html[data-gala-screen="night"] .g-reader { --paper: #101010; --ink: #ecece9; --mid: #a9a9a6; --soft: #3a3a39; color-scheme: dark; }
  html[data-gala-scene="dark"] .g-reader { background-color: #0b0b0b; }
  .g-reader :is(img, a) { -webkit-user-drag: none; }
  .g-reader, .g-reader *, .g-reader *::before, .g-reader *::after { box-sizing: border-box; min-width: 0; }
  .g-reader [hidden] { display: none !important; }
  .g-reader button { font: inherit; color: inherit; background: none; border: 0; padding: 0; margin: 0; cursor: pointer; -webkit-tap-highlight-color: transparent; }
  .g-reader a { color: inherit; }
  :where(.g-reader) :is(p, h1, h2) { margin: 0; }
  .g-reader :focus-visible { outline: 3px solid currentColor; outline-offset: 3px; }
  .g-reader svg { display: block; fill: none; stroke: currentColor; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }
  .g-reader img { filter: var(--gala-media-filter); max-width: none; }
  .g-reader-gl { position: fixed; inset: 0; width: 100%; height: 100%; }
  .g-reader-book { position: fixed; inset: 0; outline: none; }
  /* Which scene shows: the script marks one scene "on" and, while a page turns, one as leaving (a scene, or the ghost a re-layout keeps of the old one). Every other scene is hidden and cannot be hit. The script draws the turn itself, frame by frame (a mask on each of the two scenes, or their words' opacity and place): no rule here fades a scene, so none can show a scene the script has let go. */
  .g-reader-scene, .g-reader-ghost { position: fixed; inset: 0; visibility: hidden; -webkit-mask-repeat: no-repeat; mask-repeat: no-repeat; -webkit-mask-size: 100% 100%; mask-size: 100% 100%; }
  .g-reader-scene.on, .g-reader-leaving { visibility: visible; }
  .g-reader-scene.on { z-index: 1; }
  .g-reader-scene:not(.on), .g-reader-scene:not(.on) *, .g-reader-ghost, .g-reader-ghost * { pointer-events: none !important; }
  .g-reader-turning :is(.g-reader-scene.on, .g-reader-leaving) { will-change: opacity; }
  /* Without the canvas each scene carries its own paper. */
  .g-reader-plain :is(.g-reader-scene, .g-reader-ghost)::before { content: ""; position: absolute; inset: 0; background: var(--paper); opacity: var(--gala-reader-bg, 1); }
  .g-reader-dark { --ink: #f6f6f3; --paper: #0b0b0b; --mid: #c4c4c1; --soft: #4b4b4a; color: var(--ink); }
  .g-reader-pic { position: absolute; display: block; margin: 0; padding: 0; border: 0; border-radius: 0; box-shadow: none; background: none; transform-origin: 0 0; transition: filter .3s; }
  /* A picture comes in once it is there. Through the ink the canvas draws it; when one picture stays for two scenes the arriving scene carries it. */
  .g-reader-pic img { display: block; width: 100%; height: 100%; max-width: 100%; border: 0; border-radius: 0; pointer-events: none; opacity: 0; transition: opacity .28s; }
  .g-reader-pic.g-reader-got img { opacity: 1; }
  .g-reader-inked .g-reader-pic.g-reader-got img { opacity: 0; transition-duration: .09s; }
  .g-reader-moved .g-reader-pic { visibility: hidden; }
  .g-reader-turning .g-reader-pic { transition: none; }
  html[data-gala-screen="night"] .g-reader-page .g-reader-pic { filter: brightness(.88); }
  /* The book waits unseen for its fonts and first picture, then arrives: the picture, the words a step at a time, the bars. */
  .g-reader-wait > :is(.g-reader-gl, .g-reader-book, .g-reader-top, .g-reader-dock) { opacity: 0; }
  .g-reader-arrive .g-reader-gl, .g-reader-arrive .g-reader-scene.on .g-reader-pic { animation: g-reader-in .45s both; }
  .g-reader-arrive .g-reader-scene.on .g-reader-words > div > * { animation: g-reader-rise .5s cubic-bezier(.23,1,.32,1) both; }
  .g-reader-arrive .g-reader-scene.on .g-reader-words > div > :nth-child(2) { animation-delay: .05s; }
  .g-reader-arrive .g-reader-scene.on .g-reader-words > div > :nth-child(3) { animation-delay: .1s; }
  .g-reader-arrive .g-reader-scene.on .g-reader-words > div > :nth-child(n+4) { animation-delay: .15s; }
  .g-reader-arrive .g-reader-top > *, .g-reader-arrive .g-reader-dock > * { animation: g-reader-in .4s .1s both; }
  /* Both ends of each are written out: a browser that works out a missing end from the element's own style may take the style the element had while it waited. */
  @keyframes g-reader-in { from { opacity: 0; } to { opacity: 1; } }
  @keyframes g-reader-rise { from { opacity: 0; transform: translateY(14px); } to { opacity: 1; transform: none; } }
  .g-reader-pic.g-video, .g-reader-pic.g-video a, .g-reader-pic.g-video .g-block, .g-reader-pic .g-block__media, .g-reader-pic .g-video__frame { position: absolute; inset: 0; width: 100%; height: 100%; display: block; margin: 0; padding: 0; border: 0; border-radius: 0; background: none; box-shadow: none; aspect-ratio: auto; }
  .g-reader-pic.g-video img { filter: none; }
  .g-reader-pic .g-block__text, .g-reader-pic .g-block__meta { display: none; }
  .g-reader-pic iframe { position: absolute; inset: 0; width: 100%; height: 100%; border: 0; }
  .g-reader-pic .g-block__play { position: absolute; inset: 0; margin: auto; width: clamp(68px, 8vw, 108px); height: auto; min-width: 0; min-height: 0; border: 0; aspect-ratio: 1; border-radius: 50%; background: #f6f6f3; color: #101010; display: grid; place-items: center; box-shadow: 0 14px 40px rgba(0,0,0,.55); transition: transform .16s cubic-bezier(.23,1,.32,1); }
  .g-reader-pic .g-block__play svg { width: 40%; margin-inline-start: 7%; fill: currentColor; stroke: none; }
  @media (hover: hover) and (pointer: fine) { .g-reader-pic:hover .g-block__play { transform: scale(1.06); } }
  .g-reader-pic:active .g-block__play { transform: scale(.96); }
  .g-reader-words { position: absolute; left: var(--cl); width: var(--cw); top: var(--ct); height: var(--ch); overflow-y: auto; overflow-x: clip; display: flex; flex-direction: column; scrollbar-width: thin; }
  .g-reader-words > div { margin: auto 0; }
  .g-reader-words.more { -webkit-mask: linear-gradient(#000 calc(100% - 56px), transparent); mask: linear-gradient(#000 calc(100% - 56px), transparent); }
  .g-reader-words.more > div { padding-bottom: 40px; }
  .g-reader-scene h1 { font: 400 var(--t, 60px)/.93 var(--display); text-wrap: balance; letter-spacing: normal; text-transform: none; color: inherit; }
  .g-reader-sub { font: 500 21px/1.4 var(--text); margin-top: 28px; }
  .g-reader-by { color: var(--mid); margin-top: 6px; }
  .g-reader-acts { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 26px; }
  .g-reader .g-reader-cta { display: inline-flex; align-items: center; gap: 11px; height: 58px; padding: 0 26px; border-radius: 29px; font-size: 17px; font-weight: 700; text-decoration: none; background: var(--ink); color: var(--paper); transition: transform .16s cubic-bezier(.23,1,.32,1); }
  .g-reader .g-reader-cta.line { background: rgba(12,12,12,.5); color: var(--ink); box-shadow: inset 0 0 0 2px var(--ink); }
  @media (hover: hover) and (pointer: fine) { .g-reader-cta:hover { transform: translateY(-2px); } }
  .g-reader .g-reader-cta:active { transform: scale(.97); }
  .g-reader-links { display: flex; flex-wrap: wrap; gap: 0 22px; margin-top: 14px; line-height: 44px; }
  .g-reader-links a, .g-reader-linkbutton { text-underline-offset: .28em; text-decoration: underline; min-height: 44px; }
  /* The story's words can be selected by a slow press or a drag; presses that follow each other fast turn pages and select nothing. */
  .g-reader-txt { font: 450 calc(var(--fs) * var(--z) * var(--f, 1))/1.52 var(--text); max-width: none; color: var(--ink); -webkit-user-select: text; user-select: text; transition: color 0s .15s; }
  .g-reader-rapid .g-reader-txt, .g-reader-ghost .g-reader-txt { -webkit-user-select: none; user-select: none; }
  .g-reader-txt a { -webkit-touch-callout: default; }
  .g-reader-txt > * { max-width: none; }
  .g-reader-txt p { text-wrap: pretty; text-indent: 0; }
  .g-reader-txt p + p { margin-top: .6em; }
  .g-reader-txt h2, .g-reader-txt h3, .g-reader-txt h4 { font: 400 1.35em/1.1 var(--display); margin: .2em 0 .5em; text-align: start; letter-spacing: normal; text-transform: none; }
  .g-reader-txt ul, .g-reader-txt ol { margin: .6em 0; padding-inline-start: 1.4em; }
  .g-reader-txt blockquote { margin: .8em 0; padding: 0 0 0 1em; border: 0; border-inline-start: 3px solid var(--ink); font-family: inherit; font-size: 1em; font-style: italic; }
  .g-reader-txt pre { margin: .8em 0; padding: .8em 1em; border-radius: 10px; background: var(--soft); color: var(--ink); overflow-x: auto; font-size: .82em; line-height: 1.5; }
  .g-reader-txt table { display: block; max-width: 100%; overflow-x: auto; border-collapse: collapse; font-size: .9em; margin: .8em 0; }
  .g-reader-txt th, .g-reader-txt td { padding: .35em .7em; border: 1px solid var(--soft); }
  .g-reader-txt figure { margin: .8em 0; }
  .g-reader-txt figcaption { font-size: .8em; font-style: italic; color: var(--mid); margin-top: .4em; }
  .g-reader-txt figure.g-pagebreak { display: none; }
  .g-reader-txt .g-footnotes { margin: 1.4em 0 0; padding: 0; border: 0; font-size: .92em; color: inherit; }
  .g-reader-txt img { max-width: 100%; height: auto; }
  .g-reader-txt a { text-underline-offset: .2em; }
  .g-reader-drop::first-letter { font: 400 3.15em/.74 var(--display); float: left; padding: .07em .08em 0 0; }
  .g-reader-txt strong { font-weight: 700; padding-bottom: .12em; -webkit-box-decoration-break: clone; box-decoration-break: clone; background: linear-gradient(#858583, #858583) 0 100%/100% 3px no-repeat; }
  .g-reader-gauge { position: fixed; left: -9999px; top: 0; width: 1000px; height: 100px; overflow: hidden; visibility: hidden; pointer-events: none; }
  .g-reader-gauge .g-reader-words { position: absolute; left: 0; top: 0; height: auto; overflow: visible; }
  /* A change of colours (the screen, or the bars over a dark scene) is one move: the ground goes over in .3s and the ink on it changes at the middle, so the words can be read all the way through. */
  .g-reader-top { position: fixed; z-index: 5; top: 0; right: 0; left: 0; height: 80px; padding: 0 var(--gx); display: flex; align-items: center; justify-content: space-between; pointer-events: none; color: var(--ink); transition: color 0s .15s; }
  .g-reader-top > * { pointer-events: auto; background: var(--paper); box-shadow: 0 8px 22px -8px rgba(0,0,0,.55); transition: background-color .3s; }
  .g-reader-top.g-reader-dark { --ink: #f6f6f3; --paper: #0b0b0b; }
  .g-reader-brand { display: flex; align-items: center; min-height: 52px; min-width: 0; font: 400 25px/26px var(--display); text-decoration: none; padding: 0 20px; border-radius: 26px; margin-inline-end: 10px; overflow-wrap: break-word; }
  .g-reader-brand span { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; line-clamp: 2; overflow: hidden; }
  .g-reader-set { flex: none; display: flex; border-radius: 26px; padding: 3px; }
  .g-reader-set button { width: 46px; height: 46px; border-radius: 50%; display: grid; place-items: center; font: 700 18px/1 var(--text); transition: transform .12s cubic-bezier(.23,1,.32,1); }
  .g-reader-set [aria-expanded="true"], .g-reader-set [aria-pressed="true"] { background: var(--ink); color: var(--paper); }
  @media (hover: hover) and (pointer: fine) { .g-reader-set button:hover { background: var(--ink); color: var(--paper); } }
  .g-reader-set button:active, .g-reader-keys > button:active, .g-reader-x:active { transform: scale(.92); }
  .g-reader-set svg { width: 22px; }
  /* The dock comes up from below a story page and goes down for the cover and the end. */
  .g-reader-dock { position: fixed; z-index: 5; left: var(--gala-reader-dl); width: var(--gala-reader-dw); bottom: 16px; transition: opacity .3s, transform .4s cubic-bezier(.32,.72,0,1), visibility 0s; }
  .g-reader-dock.off { opacity: 0; transform: translateY(120%); visibility: hidden; transition: opacity .2s, transform .3s cubic-bezier(.32,.72,0,1), visibility 0s .3s; }
  .g-reader-info { display: flex; justify-content: space-between; font-size: 14px; color: var(--mid); padding: 0 12px 8px; font-variant-numeric: tabular-nums; transition: color 0s .15s; }
  .g-reader-info b { font-weight: 650; color: var(--ink); transition: color 0s .15s; }
  .g-reader-keys { display: flex; align-items: center; gap: 4px; height: 72px; padding: 0 9px; border-radius: 36px; background: #101010; color: #f4f4f1; box-shadow: 0 18px 38px -14px rgba(0,0,0,.8), inset 0 1px rgba(255,255,255,.2); transition: background-color .3s; }
  html[data-gala-screen="night"] .g-reader-keys { background: #2b2b2b; }
  .g-reader-keys > button { flex: none; height: 54px; min-width: 46px; border-radius: 27px; display: grid; place-items: center; transition: transform .12s cubic-bezier(.23,1,.32,1); }
  @media (hover: hover) and (pointer: fine) { .g-reader-keys > button:hover { background: rgba(255,255,255,.16); } }
  .g-reader-keys svg { width: 24px; stroke-width: 2.6; }
  .g-reader-rtl .g-reader-keys > button svg { transform: scaleX(-1); }
  .g-reader-strip { flex: 1; position: relative; height: 54px; margin: 0 4px; }
  .g-reader-film { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; gap: clamp(1px, .4vw, 4px); }
  .g-reader-film span { flex: 1 1 0; max-width: 30px; height: 36px; border-radius: 6px; background: #777 center/cover; filter: var(--gala-media-filter); opacity: .55; transition: flex-basis .32s cubic-bezier(.23,1,.32,1), max-width .32s cubic-bezier(.23,1,.32,1), height .32s cubic-bezier(.23,1,.32,1), opacity .2s; }
  .g-reader-film span.is { flex: 0 0 76px; max-width: none; height: 50px; opacity: 1; border-radius: 9px; box-shadow: 0 0 0 2.5px #f4f4f1; }
  @media (hover: hover) and (pointer: fine) { .g-reader-strip:hover span { opacity: .8; } }
  .g-reader-strip input { position: absolute; inset: 0; width: 100%; height: 100%; margin: 0; opacity: 0; cursor: grab; touch-action: none; }
  .g-reader-strip:focus-within { outline: 3px solid #f4f4f1; border-radius: 12px; }
  /* The panel grows out of its button and goes back into it. Closed, it stays laid out so that it can (the script marks it closed with a class: the hidden attribute would take it away at once). */
  .g-reader-panel { position: fixed; z-index: 8; top: 84px; right: var(--gx); width: min(340px, calc(100% - 2 * var(--gx))); padding: 22px; border-radius: 28px 10px 28px 28px; background: var(--paper); color: var(--ink); box-shadow: 0 26px 60px -16px rgba(0,0,0,.7), 0 0 0 1px var(--soft); display: grid; gap: 22px; transform-origin: 100% 0; transition: opacity .2s cubic-bezier(.23,1,.32,1), transform .2s cubic-bezier(.23,1,.32,1), background-color .3s, color 0s .15s, visibility 0s; }
  .g-reader-panel.g-reader-closed { visibility: hidden; opacity: 0; transform: scale(.96); pointer-events: none; transition: opacity .14s, transform .14s, visibility 0s .14s; }
  .g-reader-rtl .g-reader-panel { right: auto; left: var(--gx); transform-origin: 0 0; }
  .g-reader-panel label, .g-reader-panel h2 { font: 600 15px/1.3 var(--ui); }
  .g-reader-size { display: flex; align-items: center; gap: 14px; font-family: var(--text); margin-top: 6px; }
  .g-reader-size b:first-child { font-size: 16px; }
  .g-reader-size b:last-child { font-size: 30px; line-height: 1; }
  .g-reader-size input { flex: 1; appearance: none; -webkit-appearance: none; height: 44px; background: linear-gradient(var(--ink), var(--ink)) center/100% 3px no-repeat; margin: 0; cursor: pointer; }
  .g-reader-size input::-webkit-slider-thumb { -webkit-appearance: none; width: 28px; height: 28px; border-radius: 50%; background: var(--paper); border: 8px solid var(--ink); }
  .g-reader-size input::-moz-range-thumb { width: 12px; height: 12px; border-radius: 50%; background: var(--paper); border: 8px solid var(--ink); }
  .g-reader-sw { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; margin-top: 12px; }
  .g-reader-sw button { font-size: 14px; font-weight: 600; min-height: 44px; }
  .g-reader-sw i { display: block; height: 74px; margin-bottom: 8px; border-radius: 12px; box-shadow: inset 0 0 0 1px #8b8b89; background: repeating-linear-gradient(var(--l) 0 3px, transparent 3px 11px) 14px 18px/calc(100% - 28px) 40px no-repeat, var(--b); }
  .g-reader-sw [aria-pressed="true"] i { box-shadow: 0 0 0 3px var(--paper), 0 0 0 6px var(--ink); }
  /* Contents and the comments sheet come over the scene and go again; closed, they stay laid out so that they can. */
  .g-reader-contents, .g-reader-sheet { position: fixed; inset: 0; z-index: 9; overflow: auto; overscroll-behavior: contain; background: rgba(9,9,9,.96); color: #f6f6f3; padding: 24px var(--gx) 48px; transition: opacity .22s, visibility 0s; }
  :is(.g-reader-contents, .g-reader-sheet).g-reader-closed { visibility: hidden; opacity: 0; pointer-events: none; transition: opacity .16s, visibility 0s .16s; }
  .g-reader-contents > *, .g-reader-sheet > * { transition: transform .3s cubic-bezier(.23,1,.32,1); }
  :is(.g-reader-contents, .g-reader-sheet).g-reader-closed > * { transform: translateY(12px); transition: none; }
  .g-reader-sheetbody { -webkit-user-select: text; user-select: text; }
  .g-reader-thead { display: flex; justify-content: space-between; align-items: center; max-width: 1320px; margin: 0 auto 24px; }
  .g-reader-thead h2 { font: 400 clamp(32px, 5vw, 54px)/1 var(--display); }
  .g-reader-x { width: 52px; height: 52px; border-radius: 50%; background: #f6f6f3 !important; color: #101010 !important; display: grid; place-items: center; }
  .g-reader-x svg { width: 24px; stroke-width: 2.6; }
  .g-reader-cards { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, max(150px, 23%)), 1fr)); gap: 26px 18px; max-width: 1320px; margin: auto; }
  .g-reader-cards button { text-align: start; align-self: start; font: 500 17px/1.35 var(--text); min-height: 44px; }
  .g-reader-cards span { display: grid; place-items: center; aspect-ratio: 16/10; border-radius: 14px; overflow: hidden; margin-bottom: 10px; background: #1f1f1f; }
  .g-reader-cards img { width: 100%; height: 100%; object-fit: contain; transition: transform .3s cubic-bezier(.23,1,.32,1); }
  @media (hover: hover) and (pointer: fine) { .g-reader-cards button:hover img { transform: scale(1.04); } }
  .g-reader-cards button:active span { opacity: .8; }
  .g-reader-cards [aria-current] span { box-shadow: 0 0 0 4px #0a0a0a, 0 0 0 8px #f6f6f3; }
  .g-reader-sheetbody { max-width: 720px; margin: 0 auto; display: grid; gap: 14px; font-family: var(--text); }
  .g-reader-sheettitle { font: 400 clamp(26px, 4vw, 40px)/1.05 var(--display); }
  .g-reader-sheet .g-reader-by, .g-reader-tags, .g-reader-fine { color: #c4c4c1; font-family: var(--ui); }
  .g-reader-sheet a { color: inherit; }
  .g-reader-sheet .g-interactions { margin: 8px 0 0; padding: 0; border: 0; background: none; color: inherit; }
  .g-reader-sheet .g-interactions__title { display: none; }
  .g-reader-sheet :is(button, .g-btn):not(.g-reader-x) { min-height: 44px; padding: 0 22px; border-radius: 22px; background: transparent; color: #f6f6f3; border: 2px solid #f6f6f3; font: 700 16px/1 var(--ui); cursor: pointer; }
  .g-reader-sheet :is(button, .g-btn)[aria-pressed="true"] { background: #f6f6f3; color: #101010; }
  .g-reader-sheet .g-comments__title { font: 400 28px/1.1 var(--display); }
  .g-reader-sheet .g-reader-conversation { font-size: 0; }
  .g-reader-sheet .g-reader-conversation::before { content: attr(data-label); font: 400 28px/1.1 var(--display); }
  .g-reader-sheet :is(input, textarea) { background: #1f1f1f; color: #f6f6f3; border: 2px solid #4b4b4a; border-radius: 12px; }
  .g-reader-fine { font-size: 14px; padding-top: 18px; }
  @media (prefers-reduced-motion: reduce) { html[data-gala-reader] { transition: none !important; } .g-reader, .g-reader *, .g-reader *::before, .g-reader *::after { animation: none !important; transition: none !important; } }
  @media print {
    html[data-gala-reader] { overflow: visible !important; }
    html[data-gala-reader="on"] body > :is(header, main, footer, nav, .g-skip) { display: revert; }
    .g-reader { display: none; }
  }
`;

/** @type {string} the stylesheet's whole text */
export const GALA_READER_STYLESHEET_SOURCE =
  `${readerFontFaceCss()}\n` +
  `@layer gala-base {\n${GALA_READER_COMPONENT_CSS}}\n` +
  `${GALA_READER_BOOK_CSS}`;
