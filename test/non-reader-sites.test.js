/**
 * A site that does not use the Reader composition carries no trace of the
 * reader layouts: no Literata (no `@font-face`, no file, no manifest row, no
 * `data:` font in a preview), neither reader script, no reader stylesheet and
 * no `data-path` attribute; and its base stylesheet is, byte for byte, the one
 * the released 4.31.0 wrote. The reader layouts live in their own stylesheet,
 * `assets/gala-reader-v1.css`, written and linked only for pages that use them.
 */

import { strict as assert } from 'node:assert';
import { createHash } from 'node:crypto';
import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import { test } from 'node:test';

import { GALA_BASE_STYLESHEET_SOURCE } from '../src/core/internal/appearance/base-layer.js';
import { CONTRACT_COMPOSITIONS } from '../src/core/internal/template-composition.js';
import {
  loadMessagesFor,
  previewLanguages,
  renderContentPreview,
  renderHomePreview,
} from '../src/core/preview.js';
import { renderReaderSite } from './helpers/reader-fixtures.js';
import { previewInput } from './helpers/reader-preview-fixtures.js';

/**
 * The base stylesheet's SHA-256 as pinned now. It was the released 4.31.0's
 * (d7627321...) until the unreleased changes that touch every theme on purpose:
 * the site name (`.g-brand`, `.g-brand-text`, `.g-brand-name`, the header row
 * and the footer grid make room for the longest word), the video card
 * (`.g-block__media img` never filtered, `.g-block__play` round and at least
 * 56 px, the no-poster card, the player frame, the card's text alignment and
 * link). The reader layouts add nothing here (their rules live in the reader
 * stylesheet). Advance this value only with a base-layer change that is meant,
 * and say what changed in the comment and the changelog.
 */
const BASE_SHA256 =
  'cab8ba47d666a3f46dea199c5bdd816a2fe9e35dc6b6eb2f0317b5c06dac2a14';

const THEME_IDS = /** @type {Record<string, string>} */ ({
  editorial: 'editorial',
  newsletter: 'default',
  visual: 'flashy',
  personal: 'minimal',
  developer: 'zebra',
});

/**
 * @param {string} dir a directory
 * @returns {Promise<string[]>} every file under it, relative
 */
async function walk(dir) {
  const out = [];
  for (const entry of await readdir(dir, {
    withFileTypes: true,
    recursive: true,
  })) {
    if (entry.isFile())
      out.push(path.join(path.relative(dir, entry.parentPath), entry.name));
  }
  return out;
}

/**
 * @param {string} where what the text is
 * @param {string} text the text
 */
function assertNoReader(where, text) {
  assert.ok(!/literata/i.test(text), `${where}: no trace of the reader font`);
  assert.ok(
    !/gala-reader|gala-library/.test(text),
    `${where}: no reader script or sheet`,
  );
  assert.ok(!/data-path=/.test(text), `${where}: no data-path`);
  assert.ok(
    !/data-gala-(?:reader|library)/.test(text),
    `${where}: no reader attribute`,
  );
}

test('the base stylesheet is, byte for byte, the pinned one: 4.31.0 plus the site-name and video-card rules of this branch', () => {
  assert.equal(
    createHash('sha256').update(GALA_BASE_STYLESHEET_SOURCE).digest('hex'),
    BASE_SHA256,
  );
  assert.ok(!/literata/i.test(GALA_BASE_STYLESHEET_SOURCE));
});

for (const composition of CONTRACT_COMPOSITIONS) {
  test(`a ${composition.profile} site's build holds no trace of the reader font, scripts or sheet`, async () => {
    const site = await renderReaderSite(
      'Text.\n\n```pagebreak\n```\n\nMore.\n',
      undefined,
      { ...composition },
      THEME_IDS[composition.profile],
    );
    try {
      for (const asset of site.manifest.assets) {
        assert.ok(
          !/font|literata|gala-reader|gala-library/i.test(asset.path),
          asset.path,
        );
      }
      for (const route of site.manifest.routes) {
        assert.ok(!/literata/i.test(route.path), route.path);
      }
      const files = await walk(site.outputDirectory);
      assert.ok(files.length > 10);
      for (const file of files) {
        if (/\.(?:html|css|js|json|xml|txt|md)$/.test(file)) {
          assertNoReader(file, await site.read(file));
        }
        assert.ok(!/\.woff2$/.test(file), file);
      }
    } finally {
      await site.cleanup();
    }
  });

  test(`a ${composition.profile} site's previews, interactive and static, home and article, hold no trace either`, async () => {
    const base = previewInput({ ...composition });
    const getMessages = await loadMessagesFor(previewLanguages(base));
    const home = {
      ...base,
      posts: [{ frontmatter: base.post.frontmatter, markdown: 'x' }],
    };
    const kinds = [
      { inlineStyles: true },
      { inlineStyles: true, omitScripts: true },
      { interactive: { apiOrigin: 'https://api.galascribe.com' } },
    ];
    for (const preview of kinds) {
      for (const html of [
        renderContentPreview(base, { getMessages, preview }).html,
        renderHomePreview(home, { getMessages, preview }).html,
      ]) {
        assertNoReader(
          `${composition.profile} ${JSON.stringify(Object.keys(preview))}`,
          html,
        );
        assert.ok(!html.includes('data:font/'));
        assert.ok(!html.includes('data-gala-preview-style="reader"'));
      }
    }
  });
}

test('the reader stylesheet is read from the sheet, never from the base layer or a theme', async () => {
  const source = await readFile(
    new URL('../src/core/internal/appearance/base-layer.js', import.meta.url),
    'utf8',
  );
  assert.ok(!/g-reader|g-lib\b|Literata|reader-assets/.test(source));
});
