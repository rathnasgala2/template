/**
 * The book layout's own assets: the reading view's script and the Literata
 * font files it sets its text in. Names and paths only; the bytes are read by
 * `reader-assets-node.js`. Browser-safe: the base stylesheet's `@font-face`
 * rules are built from this table.
 */

/** The exact opening of a book-layout article: its page marker. */
export const READER_MARKER =
  '<article class="g-article" data-gala-article-layout="book"';

/** The reader stylesheet (every rule of the book layout and the library, and
 * Literata's `@font-face` rules), output-relative. */
export const READER_STYLESHEET_PATH = 'assets/gala-reader-v1.css';

/** The reading view's script, output-relative. */
export const READER_SCRIPT_PATH = 'assets/gala-reader-v1.js';

/** The directory the font files are written to, output-relative. */
export const READER_FONT_DIRECTORY = 'assets/fonts';

/** The Latin and Latin Extended subsets' ranges (as the font's publisher cut them). */
const SUBSET_RANGES = Object.freeze({
  latin:
    'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD',
  'latin-ext':
    'U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF',
});

/**
 * One row per font file: the vendored source (a directory and a name under
 * `src/core/assets/fonts/`), the output file name, and the face it serves.
 * Literata (the story's text) has two weights and two styles, Figtree (the
 * interface) is one variable file per subset (weights 400 to 700) and Bagel
 * Fat One (display headings) has one weight.
 *
 * @type {readonly {family: string, source: string, output: string, weight: string, style: 'normal' | 'italic', range: string}[]}
 */
export const READER_FONTS = Object.freeze([
  .../** @type {const} */ (['latin', 'latin-ext']).flatMap((subset) => [
    ...[400, 700].flatMap((weight) =>
      /** @type {const} */ (['normal', 'italic']).map((style) =>
        Object.freeze({
          family: 'Literata',
          source: `literata/literata-${subset}-${weight}-${style}.woff2`,
          output: `literata-${subset}-${weight}-${style}-v1.woff2`,
          weight: String(weight),
          style,
          range: SUBSET_RANGES[subset],
        }),
      ),
    ),
    Object.freeze({
      family: 'Figtree',
      source: `figtree/figtree-${subset}-variable-normal.woff2`,
      output: `figtree-${subset}-variable-normal-v1.woff2`,
      weight: '400 700',
      style: /** @type {const} */ ('normal'),
      range: SUBSET_RANGES[subset],
    }),
    Object.freeze({
      family: 'Bagel Fat One',
      source: `bagel-fat-one/bagel-fat-one-${subset}-400-normal.woff2`,
      output: `bagel-fat-one-${subset}-400-normal-v1.woff2`,
      weight: '400',
      style: /** @type {const} */ ('normal'),
      range: SUBSET_RANGES[subset],
    }),
  ]),
]);

/**
 * The cover's own fonts: the display face and the interface face, Latin
 * subset (the files a cover needs first), preloaded by the book page.
 */
export const READER_PRELOAD_FONTS = Object.freeze([
  'bagel-fat-one-latin-400-normal-v1.woff2',
  'figtree-latin-variable-normal-v1.woff2',
]);

/** The `font/woff2` media type of a font file. */
export const READER_FONT_MEDIA_TYPE = 'font/woff2';

/**
 * The `@font-face` rules, with `font-display: swap`. The urls are relative to
 * the base stylesheet (`assets/gala-base-v1.css`).
 *
 * @returns {string} the rules
 */
export function readerFontFaceCss() {
  return READER_FONTS.map(
    (font) =>
      `  @font-face { font-family: ${JSON.stringify(font.family)}; font-style: ${font.style}; font-weight: ${font.weight}; font-display: swap; src: url(fonts/${font.output}) format("woff2"); unicode-range: ${font.range}; }`,
  ).join('\n');
}
