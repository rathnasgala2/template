/**
 * The reader layouts in a preview (the App's sandboxed `srcdoc` frame and its
 * static thumbnails): the frame's policy allows `font-src data:` only, so the
 * page's base stylesheet carries Literata as `data:` URLs, with the same
 * `@font-face` rules as the built page, and links no font file. The generated
 * font data is the vendored files, byte for byte.
 */

import { strict as assert } from 'node:assert';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';

import { GALA_READER_STYLESHEET_SOURCE } from '../src/core/internal/appearance/reader-layer.js';
import { READER_FONTS } from '../src/core/internal/reader-assets.js';
import { READER_FONT_DATA } from '../src/core/internal/reader-fonts-data.js';
import { readerPreviewCss } from '../src/core/internal/reader-fonts-preview.js';
import { READER_COMPOSITION } from '../src/core/internal/template-composition.js';
import {
  BASE_LAYER_CSS,
  loadMessagesFor,
  previewLanguages,
  renderContentPreview,
  renderHomePreview,
} from '../src/core/preview.js';
import { buildValidThemeJson } from './helpers/theme-contract-fixtures.js';

const AUTHOR = '019c0000-0000-7000-8000-000000000001';
const SHEET = '@layer gala-tokens {\n}\n';

/**
 * @param {Record<string, unknown>} [composition] the theme's composition
 * @returns {any} a preview input with a theme
 */
function input(composition = { ...READER_COMPOSITION }) {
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

/**
 * @param {string} html a preview document
 * @returns {string} its base layer's text
 */
function baseStyle(html, role = 'reader') {
  const found = new RegExp(
    `<style data-gala-preview-style="${role}"[^>]*>([\\s\\S]*?)</style>`,
  ).exec(html);
  assert.ok(found, `the ${role} layer is inline`);
  return found[1];
}

const INTERACTIVE = { apiOrigin: 'https://api.galascribe.com' };

/**
 * @returns {Promise<{name: string, html: string, kind: string}[]>} the four previews
 */
async function previews() {
  const base = input();
  const getMessages = await loadMessagesFor(previewLanguages(base));
  const home = {
    ...base,
    posts: [{ frontmatter: base.post.frontmatter, markdown: 'x' }],
  };
  return [
    [
      'article',
      'static',
      renderContentPreview(base, {
        getMessages,
        preview: { inlineStyles: true },
      }),
    ],
    [
      'article',
      'interactive',
      renderContentPreview(base, {
        getMessages,
        preview: { interactive: INTERACTIVE },
      }),
    ],
    [
      'library home',
      'static',
      renderHomePreview(home, { getMessages, preview: { inlineStyles: true } }),
    ],
    [
      'library home',
      'interactive',
      renderHomePreview(home, {
        getMessages,
        preview: { interactive: INTERACTIVE },
      }),
    ],
  ].map(([name, kind, out]) => ({
    name: `${name} ${kind}`,
    kind: String(kind),
    html: /** @type {any} */ (out).html,
  }));
}

test('the generated font data is the vendored files, byte for byte', async () => {
  assert.deepEqual(
    Object.keys(READER_FONT_DATA),
    READER_FONTS.map((font) => font.output),
  );
  for (const font of READER_FONTS) {
    const bytes = await readFile(
      new URL(
        `../src/core/assets/fonts/literata/${font.source}`,
        import.meta.url,
      ),
    );
    assert.equal(
      /** @type {Record<string, string>} */ (READER_FONT_DATA)[font.output],
      bytes.toString('base64'),
      `${font.output}: run node scripts/generate-reader-fonts.mjs`,
    );
  }
});

test('a reader-layout preview, static or interactive, carries Literata as data: URLs and links no font file', async () => {
  for (const { name, html } of await previews()) {
    const css = baseStyle(html);
    assert.equal(css.match(/@font-face/g)?.length, 8, name);
    assert.equal(css.match(/url\(data:font\/woff2;base64,/g)?.length, 8, name);
    assert.ok(
      !/fonts\/literata|\.woff2/.test(
        html.replace(/data:font\/woff2;base64,[A-Za-z0-9+/=]+/g, ''),
      ),
      `${name}: no font file is named`,
    );
    assert.ok(
      !/<link\b[^>]*(stylesheet|font|preload)/.test(html),
      `${name}: nothing is linked`,
    );
    // The one difference from the built stylesheet is each src: put the file
    // names back and it is the built text, rule for rule.
    let restored = css;
    for (const font of READER_FONTS) {
      restored = restored.replace(
        /url\(data:font\/woff2;base64,[A-Za-z0-9+/=]+\)/,
        `url(fonts/${font.output})`,
      );
    }
    assert.equal(restored, GALA_READER_STYLESHEET_SOURCE, name);
    for (const font of READER_FONTS) {
      assert.ok(
        css.includes(
          `font-style: ${font.style}; font-weight: ${font.weight}; font-display: swap;`,
        ),
        name,
      );
      assert.ok(css.includes(`unicode-range: ${font.range}`), name);
    }
  }
});

test('no policy is widened: the interactive preview still allows font-src data: only', async () => {
  const policy = (await previews())
    .filter((p) => p.kind === 'interactive')
    .map(
      (p) =>
        /Content-Security-Policy" content="([^"]*)"/.exec(p.html)?.[1] ?? '',
    );
  assert.equal(policy.length, 2);
  for (const csp of policy) {
    assert.match(csp, /font-src data:;/);
    assert.ok(
      !/unsafe-eval|unsafe-hashes|font-src [^;]*(https?:|\*)/.test(csp),
    );
  }
});

test("the interactive reader preview inlines the reader and library scripts and the post's own path", async () => {
  const all = await previews();
  const article = all.find((p) => p.name === 'article interactive')?.html ?? '';
  assert.ok(article.includes('data-gala-reader-script'));
  assert.match(
    article,
    /<article class="g-article" data-gala-article-layout="book" data-path="\/[^"]*"/,
  );
  assert.ok(article.includes('data-gala-preview-data'));
  const home =
    all.find((p) => p.name === 'library home interactive')?.html ?? '';
  assert.ok(home.includes('data-gala-library-script'));
  assert.ok(home.includes('<section class="g-library" data-gala-library'));
});

test('a preview of another composition keeps the built base layer, byte for byte, with no font data', async () => {
  const other = input({
    schemaId: 'urn:gala:schema:template-composition:2.0.0',
    schemaVersion: '2.0.0',
    profile: 'personal',
    homeLayout: 'chronological',
    articleLayout: 'prose',
    authorLayout: 'biography',
    listingLayout: 'dated-rows',
    headerLayout: 'compact',
    footerLayout: 'compact',
    mediaRatio: 'landscape',
    density: 'spacious',
  });
  const getMessages = await loadMessagesFor(previewLanguages(other));
  const html = renderContentPreview(other, {
    getMessages,
    preview: { inlineStyles: true },
  }).html;
  assert.equal(baseStyle(html, 'base'), BASE_LAYER_CSS);
  assert.ok(!html.includes('data:font/woff2'));
  assert.ok(!/literata/i.test(html), 'no trace of the reader font');
  assert.ok(!html.includes('data-gala-preview-style="reader"'));
  assert.equal(readerPreviewCss('a{b:c}'), 'a{b:c}');
});

test('a static preview of a reader article or a library home opens with no site header, through CSS alone', async () => {
  const css = GALA_READER_STYLESHEET_SOURCE.replace(/\s+/g, ' ');
  assert.match(
    css,
    /html:has\(> head > style\[data-gala-preview-style\]\) body:has\(article\[data-gala-article-layout="book"\], \.g-library\) \.g-header ?\{ ?display: none/,
  );
  for (const { html } of (await previews()).filter(
    (p) => p.kind === 'static',
  )) {
    assert.match(
      html,
      /<style data-gala-preview-style="reader"/,
      'only a preview carries this marker',
    );
    assert.ok(
      html.includes('class="g-header"'),
      'the header is still in the markup',
    );
  }
  // A built page never carries the marker, so its no-script page is unchanged.
  assert.ok(!/data-gala-preview-style/.test(BASE_LAYER_CSS));
});
