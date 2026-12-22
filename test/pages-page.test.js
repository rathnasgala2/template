/**
 * The pages script's page side: a post with a page break keeps its marker in
 * the page and links `assets/gala-pages-v1.js` (written once, listed in the
 * manifest, sentences on its own tag); a page without a marker, and a marker
 * that stays code, link nothing; the CSP is unchanged; every catalog holds the
 * three sentences the tag carries.
 */

import { strict as assert } from 'node:assert';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { test } from 'node:test';

import { CATALOGS } from '../src/core/internal/messages/registry.js';
import { render, setBody } from './helpers/body-render.js';

const FIRST = 'fixture-1/first-article/index.html';
const SECOND = 'fixture-1/second-article/index.html';
const SCRIPT_PATH = 'fixture-1/assets/gala-pages-v1.js';
const SOURCE_FILE = path.resolve(
  import.meta.dirname,
  '../src/modules/interactions/browser/gala-pages.js',
);
const PAGED = 'One.\n\n```pagebreak\n```\n\nTwo.\n';

/**
 * @param {string} markdown the first post's body
 * @returns {Promise<Awaited<ReturnType<typeof render>>>} a build
 */
const build = (markdown) =>
  render((input, dir) => setBody(input, dir, 0, markdown, []));

test('a paged post keeps its marker and links the script once, with its sentences, and only that page', async () => {
  const site = await build(PAGED);
  try {
    const page = await site.read(FIRST);
    assert.ok(
      page.includes(
        '<figure class="g-pagebreak" data-gala-block="pagebreak"></figure>',
      ),
    );
    assert.match(
      page,
      /<script src="\/fixture-1\/assets\/gala-pages-v1\.js" defer data-gala-pages-script data-pages-previous="Previous" data-pages-next="Next" data-pages-status="Page \{current\} of \{total\}"><\/script>/,
    );
    assert.equal(page.match(/data-gala-pages-script/g)?.length, 1);
    assert.match(page, /script-src 'self'; /);
    assert.ok(!/unsafe-inline|unsafe-eval/.test(page));
    for (const other of ['fixture-1/index.html', SECOND]) {
      assert.ok(!(await site.read(other)).includes('gala-pages'), other);
    }
    const rows = site.manifest.assets.filter((/** @type {any} */ a) =>
      a.path.includes('gala-pages'),
    );
    assert.equal(rows.length, 1);
    assert.equal(rows[0].path, SCRIPT_PATH);
    assert.equal(rows[0].mediaType, 'application/javascript; charset=utf-8');
    assert.equal(rows[0].immutable, false);
    const written = await readFile(
      path.join(site.outputDirectory, SCRIPT_PATH),
      'utf8',
    );
    assert.equal(written, await readFile(SOURCE_FILE, 'utf8'));
    assert.equal(rows[0].byteLength, String(Buffer.byteLength(written)));
  } finally {
    await site.cleanup();
  }
});

test('no marker, or a marker that stays code, means no script and no manifest row', async () => {
  for (const markdown of [
    'Just text.\n',
    'One.\n\n```pagebreak\nnot empty\n```\n',
  ]) {
    const site = await build(markdown);
    try {
      assert.ok(!(await site.read(FIRST)).includes('gala-pages'));
      assert.ok(
        !site.manifest.assets.some((/** @type {any} */ a) =>
          a.path.includes('gala-pages'),
        ),
      );
      await assert.rejects(
        readFile(path.join(site.outputDirectory, SCRIPT_PATH)),
      );
    } finally {
      await site.cleanup();
    }
  }
});

test('every catalog holds the three sentences the tag carries', () => {
  for (const [tag, catalog] of Object.entries(CATALOGS)) {
    assert.match(String(catalog.previousPageLabel), /\S/, tag);
    assert.match(String(catalog.nextPageLabel), /\S/, tag);
    const status = /** @type {(a: string, b: string) => string} */ (
      catalog.pageStatusLabel
    )('{current}', '{total}');
    assert.ok(status.includes('{current}') && status.includes('{total}'), tag);
  }
});
