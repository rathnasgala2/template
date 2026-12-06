/**
 * Former author addresses: a renamed author's old `/authors/<slug>/` leads to
 * the current author page through the same redirect document a post's
 * `redirects` use, and never shows up in the sitemap, feeds or search index.
 */

import { strict as assert } from 'node:assert';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { test } from 'node:test';

import { renderPublication } from '../src/core/index.js';
import {
  formerAuthorRedirects,
  MAX_FORMER_NAMES,
} from '../src/core/internal/author-redirects.js';
import { buildRichFixture } from './helpers/page-kind-fixtures.js';
import {
  createRenderDirectories,
  testProvenance,
} from './helpers/render-fixtures.js';

const pageOf = (/** @type {string} */ slug) => ({
  kind: 'author',
  route: `/authors/${slug}`,
});

/**
 * @param {Record<string, unknown>[]} authors
 * @param {string[]} pages current author slugs that have a page
 * @param {string[]} [taken] other taken routes
 * @returns {{sourceRoute: string, targetRoute: string}[]} the redirects
 */
function redirects(authors, pages, taken = []) {
  return formerAuthorRedirects({
    authors: /** @type {any} */ (authors),
    generatedPages: pages.map(pageOf),
    takenRoutes: taken,
  });
}

test('one rename: the old slug leads to the current author page', () => {
  assert.deepEqual(
    redirects(
      [
        {
          id: 'a',
          displayName: 'Priya Raman-Iyer',
          formerNames: ['Priya Raman'],
        },
      ],
      ['priya-raman-iyer'],
    ),
    [
      {
        sourceRoute: '/authors/priya-raman',
        targetRoute: '/authors/priya-raman-iyer',
      },
    ],
  );
});

test('two renames: every former address leads to the current page', () => {
  assert.deepEqual(
    redirects(
      [{ id: 'a', displayName: 'Cy', formerNames: ['Ann', 'Bea'] }],
      ['cy'],
    ).map((r) => r.sourceRoute),
    ['/authors/bea', '/authors/ann'],
  );
});

test("a former name that is another author's current slug gets no redirect: the real page wins", () => {
  assert.deepEqual(
    redirects(
      [
        { id: 'a', displayName: 'Cy', formerNames: ['Dee'] },
        { id: 'b', displayName: 'Dee' },
      ],
      ['cy', 'dee'],
    ),
    [],
  );
});

test('a rename back: the current slug is never redirected to itself', () => {
  assert.deepEqual(
    redirects(
      [{ id: 'a', displayName: 'Ann', formerNames: ['Ann', ' ann '] }],
      ['ann'],
    ),
    [],
  );
});

test('a slug an earlier redirect or another document already has is not taken twice', () => {
  const found = redirects(
    [
      { id: 'a', displayName: 'Cy', formerNames: ['Old Name'] },
      { id: 'b', displayName: 'Di', formerNames: ['Old  name', 'Taken'] },
    ],
    ['cy', 'di'],
    ['/authors/taken'],
  );
  assert.deepEqual(found, [
    { sourceRoute: '/authors/old-name', targetRoute: '/authors/cy' },
  ]);
});

test('no formerNames member: no redirect', () => {
  assert.deepEqual(redirects([{ id: 'a', displayName: 'Cy' }], ['cy']), []);
});

test('only the newest twenty former names are used', () => {
  const names = Array.from({ length: 25 }, (_, i) => `Name ${i}`);
  const found = redirects(
    [{ id: 'a', displayName: 'Cy', formerNames: names }],
    ['cy'],
  );
  assert.equal(MAX_FORMER_NAMES, 20);
  assert.equal(found.length, 20);
  assert.ok(!found.some((r) => r.sourceRoute === '/authors/name-0'));
  assert.ok(found.some((r) => r.sourceRoute === '/authors/name-24'));
});

test('a language section keeps its own prefix', () => {
  assert.deepEqual(
    formerAuthorRedirects({
      authors: /** @type {any} */ ([
        { id: 'a', displayName: 'Cy', formerNames: ['Ann'] },
      ]),
      generatedPages: [
        pageOf('cy'),
        { kind: 'author', route: '/ta/authors/cy' },
      ],
      takenRoutes: [],
    }).map((r) => r.sourceRoute),
    ['/authors/ann', '/ta/authors/ann'],
  );
});

test('a rendered build: the old address is a manifest redirect document, not a page', async (t) => {
  const input = /** @type {any} */ (await buildRichFixture());
  input.authors[1].displayName = 'Fixture Author Two';
  input.authors[1].formerNames = ['fixture-author-2', 'Older Name'];
  const { outputDirectory, workDirectory, sourceDirectory, cleanup } =
    await createRenderDirectories();
  t.after(cleanup);
  const { manifest } = await renderPublication(input, {
    outputDirectory,
    workDirectory,
    sourceDirectory,
    provenance: testProvenance(),
  });
  const redirect = manifest.redirects.find((entry) =>
    entry.sourceRoute.endsWith('/authors/fixture-author-2'),
  );
  assert.ok(redirect, 'the former address is a manifest redirect');
  assert.ok(redirect.targetRoute.endsWith('/authors/fixture-author-two'));
  assert.ok(
    manifest.redirects.some((entry) =>
      entry.sourceRoute.endsWith('/authors/older-name'),
    ),
  );
  const document = await readFile(
    path.join(outputDirectory, redirect.backingPath),
    'utf8',
  );
  assert.match(document, /fixture-author-two/);
  for (const route of manifest.routes) {
    if (
      route.path.endsWith('sitemap.xml') ||
      route.path.includes('/feed/') ||
      route.path.includes('search')
    ) {
      const text = await readFile(
        path.join(outputDirectory, route.path),
        'utf8',
      );
      assert.ok(
        !text.includes('authors/fixture-author-2') &&
          !text.includes('authors/older-name'),
        `${route.path} does not list a former author address`,
      );
    }
  }
  assert.ok(
    manifest.routes.some((r) =>
      r.path.endsWith('authors/fixture-author-two/index.html'),
    ),
  );
});

test('a malformed formerNames is rejected by schema validation', async (t) => {
  const input = /** @type {any} */ (await buildRichFixture());
  input.authors[1].formerNames = ['Older Name', 42];
  const { outputDirectory, workDirectory, sourceDirectory, cleanup } =
    await createRenderDirectories();
  t.after(cleanup);
  await assert.rejects(
    () =>
      renderPublication(input, {
        outputDirectory,
        workDirectory,
        sourceDirectory,
        provenance: testProvenance(),
      }),
    (error) =>
      error instanceof Error &&
      error.name === 'BuildInputValidationError' &&
      JSON.stringify(/** @type {any} */ (error).diagnostics).includes(
        '/authors/1/formerNames/1',
      ),
  );
});
