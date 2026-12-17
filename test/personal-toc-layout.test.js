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
 * @returns {Promise<string>} the article page markup of a post with contents
 */
async function articleWithContents(composition) {
  const input = /** @type {any} */ (await buildRichFixture());
  const record = input.content.find(
    (/** @type {any} */ r) => r.frontmatter.title === 'Second article',
  );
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
    mediaAssets: [],
  });
  const page = pages.find(
    (p) => p.kind === 'article' && p.title === 'Second article',
  );
  assert.ok(page);
  return page.bodyHtml;
}

test('personal theme: the contents rail shares the article grid, before the post, so it sits in the left column beside the top of the post', async () => {
  const html = await articleWithContents(PERSONAL_COMPOSITION);
  const grids = html.match(/class="g-wrap g-article-grid"/g) ?? [];
  assert.equal(grids.length, 1, 'one article grid, not a second one below');
  const grid = html.slice(html.indexOf('g-wrap g-article-grid'));
  assert.ok(
    grid.indexOf('class="g-toc"') < grid.indexOf('class="g-prose"'),
    'the rail comes first in the grid, so it takes the left column',
  );
  assert.ok(
    grid.indexOf('class="g-toc"') < grid.indexOf('g-article-foot'),
    'the rail is inside the grid, before the article foot',
  );
});

test('developer theme keeps the rail before the post in the same grid', async () => {
  const html = await articleWithContents(DEVELOPER_COMPOSITION);
  assert.ok(html.indexOf('class="g-toc"') < html.indexOf('class="g-prose"'));
});
