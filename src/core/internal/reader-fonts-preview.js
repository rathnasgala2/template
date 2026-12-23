/**
 * The reader layouts' fonts for a preview. The built page links
 * `fonts/literata-*.woff2` from its base stylesheet; a preview frame cannot
 * load files (its policy allows `font-src data:` only), so the preview writes
 * the same `@font-face` rules with each file's bytes as a `data:` URL. Same
 * families, weights, styles and unicode ranges; no link to a font file.
 *
 * Browser-safe: no `node:` import. Its data module is generated.
 */

import { READER_FONTS } from './reader-assets.js';
import { READER_FONT_DATA } from './reader-fonts-data.js';

/**
 * @param {string} css the base stylesheet's text
 * @returns {string} it with every font file's address replaced by its bytes
 */
export function readerPreviewCss(css) {
  let out = css;
  for (const font of READER_FONTS) {
    const bytes = /** @type {Record<string, string>} */ (READER_FONT_DATA)[
      font.output
    ];
    out = out.replace(
      `url(fonts/${font.output})`,
      () => `url(data:font/woff2;base64,${bytes})`,
    );
  }
  return out;
}
