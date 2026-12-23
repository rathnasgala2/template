import { readFile } from 'node:fs/promises';

import { READER_FONTS } from './reader-assets.js';

const READER_SCRIPT_SOURCE_URL = new URL(
  '../../modules/interactions/browser/gala-reader.js',
  import.meta.url,
);

const FONT_DIRECTORY_URL = new URL(
  '../assets/fonts/literata/',
  import.meta.url,
);

const LIBRARY_SCRIPT_SOURCE_URL = new URL(
  '../../modules/interactions/browser/gala-library.js',
  import.meta.url,
);

/**
 * The library script's bytes, read from the template package.
 *
 * @returns {Promise<Buffer>} the shipped script
 */
export function loadLibraryScript() {
  return readFile(LIBRARY_SCRIPT_SOURCE_URL);
}

/**
 * The reading view script's bytes, read from the template package.
 *
 * @returns {Promise<Buffer>} the shipped script
 */
export function loadReaderScript() {
  return readFile(READER_SCRIPT_SOURCE_URL);
}

/**
 * The vendored font files' bytes, in the table's order.
 *
 * @returns {Promise<{output: string, bytes: Buffer}[]>} each file's output name and bytes
 */
export function loadReaderFonts() {
  return Promise.all(
    READER_FONTS.map(async (font) => ({
      output: font.output,
      bytes: await readFile(new URL(font.source, FONT_DIRECTORY_URL)),
    })),
  );
}
