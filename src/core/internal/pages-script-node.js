import { readFile } from 'node:fs/promises';

const PAGES_SCRIPT_SOURCE_URL = new URL(
  '../../modules/interactions/browser/gala-pages.js',
  import.meta.url,
);

/**
 * The pages script's bytes, read from the template package.
 *
 * @returns {Promise<Buffer>} the shipped script
 */
export function loadPagesScript() {
  return readFile(PAGES_SCRIPT_SOURCE_URL);
}
