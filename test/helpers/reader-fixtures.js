/**
 * Shared by the tests of the book layout (the Reader composition): the one
 * skip reason while the installed schemas package does not admit it, and a
 * builder for a whole site whose theme owns the `reader` composition.
 */

import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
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
import { buildTestPng, sha256Of } from './media-fixtures.js';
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
  : 'needs @rathnasgala2/schemas 3.72.0';

/**
 * The reason a test that sets `appearance.mediaColor` is skipped, or `false`
 * once the installed schemas package's build-input admits the key.
 *
 * @type {string | false}
 */
export const NEEDS_SCHEMAS_MEDIA_COLOR = await (async () => {
  const probe = /** @type {any} */ (await buildRichFixture());
  probe.appearance.mediaColor = 'original';
  return validateGalaDocument(
    'urn:gala:schema:build-input:2.0.0',
    probe,
  ).diagnostics.some((diagnostic) =>
    JSON.stringify(diagnostic).includes('/appearance/mediaColor'),
  )
    ? 'needs a @rathnasgala2/schemas whose build-input admits appearance.mediaColor'
    : false;
})();

const STYLESHEETS = [
  { path: 'tokens.css', layer: 'gala-tokens' },
  { path: 'components.css', layer: 'gala-components' },
  { path: 'print.css', layer: 'gala-print' },
];

/**
 * @param {Record<string, unknown>} [composition] the theme's composition
 * @param {string} [themeId] the theme's identity
 * @returns {Promise<string>} a theme directory owning that composition
 */
async function buildReaderTheme(
  composition = { ...READER_COMPOSITION },
  themeId = 'storybook',
) {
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
      themeId,
      package: `@rathnasgala2/theme-${themeId}@4.0.0`,
      composition: { ...composition },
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
 * @param {(buildInput: any, sourceDirectory: string) => Promise<void> | void} [adjust]
 *   a change to the build input (and the files it names)
 * @param {Record<string, unknown>} [composition] the theme's composition (Reader by default)
 * @param {string} [themeId] the theme's identity
 * @param {string} [themePackage] a real theme package directory to build with
 *   (read only, not removed); the built-in empty theme is used when absent
 * @returns {Promise<{manifest: any, outputDirectory: string, read: (file: string) => Promise<string>, readBytes: (file: string) => Promise<Buffer>, cleanup: () => Promise<void>}>}
 *   the finished site
 */
export async function renderReaderSite(
  markdown,
  adjust,
  composition = { ...READER_COMPOSITION },
  themeId = 'storybook',
  themePackage = undefined,
) {
  const buildInput = /** @type {any} */ (await buildRichFixture());
  const dirs = await createRenderDirectories();
  const themeDirectory =
    themePackage ?? (await buildReaderTheme(composition, themeId));
  buildInput.content[0].body = normalizeAuthoredMarkdown(markdown).html;
  buildInput.content[0].media = [];
  if (adjust) await adjust(buildInput, dirs.sourceDirectory);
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
    read: (file) => readFile(path.join(dirs.outputDirectory, file), 'utf8'),
    readBytes: (file) => readFile(path.join(dirs.outputDirectory, file)),
    cleanup: async () => {
      await dirs.cleanup();
      if (!themePackage) {
        await rm(themeDirectory, { recursive: true, force: true });
      }
    },
  };
}

/** A 60 character title, a 40 character single word and a long tag. */
export const LONG_TITLE =
  'A Coat You Do Not Mind Ruining, And Other Long Titles Here..';
export const LONG_WORD = 'Abcdefghijklmnopqrstuvwxyzabcdefghijklmn';
export const LONG_TAG = 'a-very-long-collection-name-for-a-tag';

const TITLES = [
  'The Keeper\u2019s Stairs',
  'A Quiet Harbour',
  'An Old Map',
  'Salt',
  'Notes on Tides',
  'Lamp Oil',
  'The Blue Tin',
  'Fog Signals',
  'Gulls',
  'A Letter Unsent',
  'Low Water',
  'Skerries',
  'The Last Ferry',
];

/**
 * Add `count` published articles (tags `fiction` and `notes`, some in the
 * series `Lighthouse`, two with a cover picture, two published in the last
 * days) to a build input, so a library has several screens.
 *
 * @param {any} buildInput the build input, changed in place
 * @param {string} sourceDirectory the render's source directory
 * @param {number} [count] how many posts to add
 * @param {boolean} [longText] whether the first two posts have a 60 character
 *   title (with a long tag) and a single 40 character word as a title
 * @returns {Promise<void>}
 */
export async function addLibraryPosts(
  buildInput,
  sourceDirectory,
  count = 13,
  longText = false,
) {
  const template = buildInput.content[0];
  const png = buildTestPng(640, 360);
  await mkdir(path.join(sourceDirectory, 'assets'), { recursive: true });
  await writeFile(path.join(sourceDirectory, 'assets/cover.png'), png);
  const cover = { path: 'assets/cover.png', sourceDigest: sha256Of(png) };
  const now = Date.now();
  for (let i = 0; i < count; i += 1) {
    const record = JSON.parse(JSON.stringify(template));
    const frontmatter = record.frontmatter;
    frontmatter.id = `019c0000-0000-7000-8000-0000000002${String(i).padStart(2, '0')}`;
    frontmatter.slug = `library-post-${i}`;
    frontmatter.route = undefined;
    frontmatter.title = TITLES[i % TITLES.length];
    frontmatter.tags = [i % 2 === 0 ? 'fiction' : 'notes'];
    if (longText && i === 0) {
      frontmatter.title = LONG_TITLE;
      frontmatter.tags = [LONG_TAG];
    }
    if (longText && i === 1) frontmatter.title = LONG_WORD;
    frontmatter.series = i % 4 === 0 ? 'Lighthouse' : undefined;
    frontmatter.seriesOrder = i % 4 === 0 ? i + 1 : undefined;
    const day = 86400000;
    const published = new Date(
      i < 2 ? now - (3 + i) * day : now - (60 + i * 7) * day,
    ).toISOString();
    frontmatter.createdAt = published;
    frontmatter.publishedAt = published;
    if (i === 3 || i === 4) {
      frontmatter.hero = { file: cover, alt: 'A cover', role: 'informative' };
      record.media = [
        { ...cover, mediaType: 'image/png', byteLength: png.byteLength },
      ];
    }
    buildInput.content.push(record);
  }
}
