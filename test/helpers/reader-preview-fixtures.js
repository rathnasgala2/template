/**
 * A preview input with a theme of the given composition (the Reader's by
 * default), shared by the tests of the reader layouts' previews.
 */

import { READER_COMPOSITION } from '../../src/core/internal/template-composition.js';
import { buildValidThemeJson } from './theme-contract-fixtures.js';

export const AUTHOR = '019c0000-0000-7000-8000-000000000001';
const SHEET = '@layer gala-tokens {\n}\n';

/**
 * @param {Record<string, unknown>} [composition] the theme's composition
 * @returns {any} a preview input with a theme
 */
export function previewInput(composition = { ...READER_COMPOSITION }) {
  const themeJson = buildValidThemeJson({
    stylesheets: ['tokens.css'],
    cssLayers: ['gala-tokens'],
    files: [
      {
        path: 'tokens.css',
        mediaType: 'text/css',
        bytes: Buffer.from(SHEET),
      },
    ],
    overrides: { composition },
  });
  return {
    publication: {
      id: AUTHOR,
      title: 'Demo',
      description: 'About it',
      defaultLanguage: 'en',
    },
    authors: [{ id: AUTHOR, displayName: 'Ann' }],
    navigation: { items: [] },
    appearance: {
      colorMode: { default: 'system', allowed: ['system', 'light', 'dark'] },
    },
    post: {
      frontmatter: {
        id: AUTHOR,
        title: 'Hello there',
        language: 'en',
        slug: 'hello',
        publishedAt: '2025-01-01T00:00:00.000Z',
        authorIds: [AUTHOR],
        tags: ['x'],
      },
      markdown: 'One.\n\n## Two\n\nThree.\n',
    },
    baseUrl: 'https://example.com/',
    basePath: '/',
    theme: { themeJson, stylesheets: [{ filename: 'tokens.css', css: SHEET }] },
  };
}
