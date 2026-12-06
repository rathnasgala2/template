import { readFile } from 'node:fs/promises';

const DIAGRAM_SCRIPT_SOURCE_URL = new URL(
  '../../modules/interactions/browser/gala-diagram.js',
  import.meta.url,
);

/**
 * The diagram viewer script's bytes, read from the template package.
 *
 * @returns {Promise<Buffer>} the shipped script
 */
export function loadDiagramScript() {
  return readFile(DIAGRAM_SCRIPT_SOURCE_URL);
}
