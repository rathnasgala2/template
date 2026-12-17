import { strict as assert } from 'node:assert';
import { test } from 'node:test';

import { loadSitePolicyDefaults } from '../src/core/internal/policy-defaults-node.js';
import { getMessages } from '../src/core/internal/messages.js';
import { buildGeneratedPages } from '../src/core/internal/page-kinds.js';
import {
  DEVELOPER_COMPOSITION,
  PERSONAL_COMPOSITION,
} from '../src/core/internal/template-composition.js';
import { buildRichFixture } from './helpers/page-kind-fixtures.js';

/**
 * @param {unknown} composition the composition to render with
 * @param {Record<string, unknown>} [frontmatter] fields to set on the post
 * @returns {Promise<string>} the article page markup of a post with contents
 */
async function articleWithContents(composition, frontmatter = {}) {
  const input = /** @type {any} */ (await buildRichFixture());
  const record = input.content.find(
    (/** @type {any} */ r) => r.frontmatter.title === 'Second article',
  );
  Object.assign(record.frontmatter, frontmatter);
  record.body = [
    '<p>Opening.</p>',
    '<h2 id="one">One</h2><p>A.</p>',
    '<h2 id="two">Two</h2><p>B.</p>',
    '<h2 id="three">Three</h2><p>C.</p>',
  ].join('');
  const pages = buildGeneratedPages(input, {
    getMessages,
    loadPolicyDefaults: loadSitePolicyDefaults,
    pageBody: (/** @type {string} */ body) => body,
    composition,
    mediaAssets: [
      {
        path: `assets/media/${'ab'.repeat(32)}/original.png`,
        mediaType: 'image/png',
      },
    ],
  });
  const page = pages.find(
    (p) => p.kind === 'article' && p.title === 'Second article',
  );
  assert.ok(page);
  return page.bodyHtml;
}

test('personal theme: without a cover the head, the rail and the post share one grid, so the rail starts beside the title', async () => {
  const html = await articleWithContents(PERSONAL_COMPOSITION);
  const grids = html.match(/class="g-wrap g-article-grid"/g) ?? [];
  assert.equal(grids.length, 1, 'one article grid, not a second one below');
  const grid = html.slice(html.indexOf('g-wrap g-article-grid'));
  const at = (/** @type {string} */ needle) => grid.indexOf(needle);
  assert.ok(at('g-article-head') >= 0, 'the head is inside the grid');
  assert.ok(
    at('g-article-head') < at('class="g-toc"') &&
      at('class="g-toc"') < at('class="g-prose"'),
    'head, then rail, then post: the title stays first for a screen reader',
  );
  assert.ok(
    at('class="g-toc"') < at('g-article-foot'),
    'the rail is inside the grid, before the article foot',
  );
  assert.ok(
    html.indexOf('g-wrap g-article-grid') < html.indexOf('g-article-head'),
    'the head comes after the grid opens',
  );
});

test('personal theme with a cover: the head and the cover stay above the grid and the rail starts beside the post, never across the full-width cover', async () => {
  const html = await articleWithContents(PERSONAL_COMPOSITION, {
    hero: {
      file: { path: 'img/dot.png', sourceDigest: `sha256:${'ab'.repeat(32)}` },
      alt: 'A dot',
      role: 'informative',
    },
  });
  assert.ok(html.includes('g-article-cover'), 'the fixture has a cover');
  const grid = html.indexOf('g-wrap g-article-grid');
  assert.ok(html.indexOf('g-article-head') < grid);
  assert.ok(html.indexOf('g-article-cover') < grid);
  assert.ok(
    html.indexOf('class="g-toc"') < html.indexOf('class="g-prose"'),
    'the rail comes first in the grid, so it takes the left column',
  );
});

test('developer theme keeps the rail before the post in the same grid', async () => {
  const html = await articleWithContents(DEVELOPER_COMPOSITION);
  assert.ok(html.indexOf('class="g-toc"') < html.indexOf('class="g-prose"'));
});
