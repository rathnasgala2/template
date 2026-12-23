/**
 * Shared by the tests of the book layout (the Reader composition): the one
 * skip reason while the installed schemas package does not admit it, and a
 * builder for a whole site whose theme owns the `reader` composition.
 */

import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { validateGalaDocument } from '@rathnasgala2/schemas';

import { renderPublication } from '../../src/core/index.js';
import { normalizeAuthoredMarkdown } from '../../src/core/internal/content-security.js';
import {
  READER_COMPOSITION,
  TEMPLATE_COMPOSITION_SCHEMA_ID,
} from '../../src/core/internal/template-composition.js';
import { buildRichFixture } from './page-kind-fixtures.js';
import { createRenderDirectories, testProvenance } from './render-fixtures.js';
import { applyCurrentRenderPolicy } from './schema-fixtures.js';
import { buildValidThemeJson } from './theme-contract-fixtures.js';

/**
 * The reason every test that needs the installed schemas package to admit the
 * `reader` composition is skipped, or `false` once it does.
 *
 * @type {string | false}
 */
export const NEEDS_SCHEMAS_3_69 = validateGalaDocument(
  TEMPLATE_COMPOSITION_SCHEMA_ID,
  { ...READER_COMPOSITION },
).valid
  ? false
  : 'needs @rathnasgala2/schemas 3.69.0';

const STYLESHEETS = [
  { path: 'tokens.css', layer: 'gala-tokens' },
  { path: 'components.css', layer: 'gala-components' },
  { path: 'print.css', layer: 'gala-print' },
];

/**
 * @returns {Promise<string>} a theme directory whose composition is Reader
 */
async function buildReaderTheme() {
  const dir = await mkdtemp(path.join(tmpdir(), 'gala-reader-theme-'));
  const files = [];
  for (const sheet of STYLESHEETS) {
    const text = `@layer ${sheet.layer} {\n}\n`;
    await writeFile(path.join(dir, sheet.path), text);
    files.push({
      path: sheet.path,
      mediaType: 'text/css',
      bytes: Buffer.from(text, 'utf8'),
    });
  }
  const themeJson = buildValidThemeJson({
    stylesheets: STYLESHEETS.map((sheet) => sheet.path),
    cssLayers: STYLESHEETS.map((sheet) => sheet.layer),
    files,
    overrides: {
      themeId: 'storybook',
      package: '@rathnasgala2/theme-storybook@4.0.0',
      composition: { ...READER_COMPOSITION },
    },
  });
  await writeFile(path.join(dir, 'theme.json'), JSON.stringify(themeJson));
  return dir;
}

/**
 * Render the rich fixture with a Reader theme; `markdown` becomes the first
 * post's body.
 *
 * @param {string} markdown the first post's authored Markdown body
 * @param {(buildInput: any) => void} [adjust] a change to the build input
 * @returns {Promise<{manifest: any, outputDirectory: string, read: (file: string) => Promise<string>, readBytes: (file: string) => Promise<Buffer>, cleanup: () => Promise<void>}>}
 *   the finished site
 */
export async function renderReaderSite(markdown, adjust) {
  const buildInput = /** @type {any} */ (await buildRichFixture());
  const dirs = await createRenderDirectories();
  const themeDirectory = await buildReaderTheme();
  buildInput.content[0].body = normalizeAuthoredMarkdown(markdown).html;
  buildInput.content[0].media = [];
  if (adjust) adjust(buildInput);
  await applyCurrentRenderPolicy(buildInput);
  const { manifest } = await renderPublication(buildInput, {
    outputDirectory: dirs.outputDirectory,
    workDirectory: dirs.workDirectory,
    sourceDirectory: dirs.sourceDirectory,
    provenance: testProvenance(),
    themeDirectory,
  });
  return {
    manifest,
    outputDirectory: dirs.outputDirectory,
    read: (file) =>
      readFile(path.join(dirs.outputDirectory, file), 'utf8'),
    readBytes: (file) => readFile(path.join(dirs.outputDirectory, file)),
    cleanup: async () => {
      await dirs.cleanup();
      await rm(themeDirectory, { recursive: true, force: true });
    },
  };
}
