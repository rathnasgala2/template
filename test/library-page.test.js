/**
 * The library's page side (the Reader composition's `library` home and
 * listings): the server markup of the home page and of every post listing, the
 * typeset and picture covers, the no-script content, and, once the installed
 * schemas admit the composition, the whole site: the script linked once on
 * exactly those pages, written once with a manifest row, and every other page,
 * feed and sitemap unchanged.
 */

import { strict as assert } from 'node:assert';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { test } from 'node:test';

import { getMessages } from '../src/core/internal/messages.js';
import { CATALOGS } from '../src/core/internal/messages/registry.js';
import { buildGeneratedPages } from '../src/core/internal/page-kinds.js';
import { coverLetter } from '../src/core/internal/library.js';
import { loadSitePolicyDefaults } from '../src/core/internal/policy-defaults-node.js';
import {
  PERSONAL_COMPOSITION,
  READER_COMPOSITION,
} from '../src/core/internal/template-composition.js';
import { render } from './helpers/body-render.js';
import { buildRichFixture } from './helpers/page-kind-fixtures.js';
import {
  NEEDS_SCHEMAS_3_69,
  addLibraryPosts,
  renderReaderSite,
} from './helpers/reader-fixtures.js';

const HEX = 'ab'.repeat(32);
const SOURCE_FILE = path.resolve(
  import.meta.dirname,
  '../src/modules/interactions/browser/gala-library.js',
);

/**
 * @param {unknown} composition the composition
 * @param {boolean} [covers] whether the second article has a cover picture
 * @returns {Promise<any[]>} the generated pages of the rich fixture
 */
async function generated(composition, covers = false) {
  const input = /** @type {any} */ (await buildRichFixture());
  if (covers) {
    input.content.find(
      (/** @type {any} */ r) => r.frontmatter.slug === 'second-article',
    ).frontmatter.hero = {
      file: { path: 'assets/cover.png', sourceDigest: `sha256:${HEX}` },
      alt: 'A cover',
      role: 'informative',
    };
  }
  return buildGeneratedPages(input, {
    getMessages,
    loadPolicyDefaults: loadSitePolicyDefaults,
    pageBody: (/** @type {string} */ body) => body,
    composition,
    mediaAssets: covers
      ? [
          { path: `assets/media/${HEX}/original.png`, mediaType: 'image/png' },
          { path: `assets/media/${HEX}/320w.png`, mediaType: 'image/png' },
          { path: `assets/media/${HEX}/640w.png`, mediaType: 'image/png' },
        ]
      : [],
  });
}

const shelfRows = (/** @type {string} */ html) =>
  html.match(/<li class="g-shelf-item">/g)?.length ?? 0;

test("a typeset cover is the title's first letter, after a leading English The, A or An", () => {
  assert.equal(coverLetter('The Keeper’s Stairs', 'en-US'), 'K');
  assert.equal(coverLetter('A Quiet Harbour', 'en'), 'Q');
  assert.equal(coverLetter('An Old Map', 'en-GB'), 'O');
  assert.equal(coverLetter('Salt', 'en'), 'S');
  assert.equal(coverLetter('the end', 'en'), 'E');
  assert.equal(
    coverLetter('The Thing', 'de'),
    'T',
    'other languages use the first letter',
  );
  assert.equal(coverLetter('A la carte', 'fr'), 'A');
  assert.equal(coverLetter('Été', 'fr'), 'É');
  assert.equal(
    coverLetter('The', 'en'),
    'T',
    'a title that is only an article keeps it',
  );
});

test('the home page of a reader site is the library: the site, the shelf, a row for every post, the collections', async () => {
  const pages = await generated({ ...READER_COMPOSITION });
  const home = pages.find((p) => p.kind === 'index' && p.route === '/');
  const html = home.bodyHtml;
  assert.ok(html.startsWith('<section class="g-library" data-gala-library>'));
  assert.match(html, /<h1 class="g-library-title">fixture-1<\/h1>/);
  assert.match(
    html,
    /<div class="g-library-head"><h2>Library<\/h2><span>\d+ articles?<\/span>/,
  );
  const published = (await buildRichFixture()).content.filter(
    (/** @type {any} */ r) =>
      r.frontmatter.kind === 'article' && r.frontmatter.status === 'published',
  );
  assert.equal(shelfRows(html), published.length);
  for (const record of published) {
    assert.ok(
      html.includes(`>${record.frontmatter.title}</span>`),
      record.frontmatter.title,
    );
    assert.ok(
      html.includes(`/${record.frontmatter.slug}/`),
      record.frontmatter.slug,
    );
    assert.ok(
      html.includes(`data-published="${record.frontmatter.publishedAt}"`),
    );
  }
  assert.match(
    html,
    /<nav class="g-library-links" aria-label="Collections"><ul>/,
  );
  assert.match(
    html,
    /<a href="[^"]*\/tags\/alpha\/">alpha<\/a> <span>2<\/span>/,
  );
  assert.match(
    html,
    /<a href="[^"]*\/series\/story\/">story<\/a> <span>2<\/span>/,
  );
  assert.ok(!html.includes('g-card'), 'no cards');
  assert.ok(!html.includes('g-dated-row'), 'no dated rows');
  // The quiet line holds the first tag and the reading time.
  assert.match(html, /<span class="g-shelf-meta">alpha · \d+ min read<\/span>/);
});

test('every post listing is the library with its own heading and count: tag, series, archive year, author', async () => {
  const pages = await generated({ ...READER_COMPOSITION });
  const heading = (/** @type {string} */ html) =>
    /<div class="g-library-head"><h1>([^<]*)<\/h1><span>([^<]*)<\/span>/.exec(
      html,
    );
  const tag = pages.find((p) => p.kind === 'tag' && p.route === '/tags/alpha');
  assert.deepEqual(heading(tag.bodyHtml)?.slice(1), ['alpha', '2 articles']);
  assert.equal(shelfRows(tag.bodyHtml), 2);
  assert.match(
    tag.bodyHtml,
    /<p class="g-library-title">fixture-1<\/p>/,
    'the site name is not a second h1',
  );
  const series = pages.find(
    (p) => p.kind === 'series' && p.route === '/series/story',
  );
  assert.equal(heading(series.bodyHtml)?.[1], 'story');
  const year = pages.find(
    (p) => p.kind === 'archive' && /^\/archive\/\d{4}$/.test(p.route),
  );
  assert.ok(heading(year.bodyHtml));
  assert.ok(shelfRows(year.bodyHtml) > 0);
  const author = pages.find(
    (p) => p.kind === 'author' && p.title === 'fixture-author-2',
  );
  assert.equal(heading(author.bodyHtml)?.[1], 'fixture-author-2');
  assert.ok(shelfRows(author.bodyHtml) > 0);
  // The roots that list tags and series, not posts, keep their own markup.
  const tagsRoot = pages.find((p) => p.kind === 'tag' && p.route === '/tags');
  assert.ok(!tagsRoot.bodyHtml.includes('data-gala-library'));
});

test('a paged index keeps its pagination links and its later pages are library pages too', async () => {
  const input = /** @type {any} */ (await buildRichFixture());
  await addLibraryPosts(input, (await import('node:os')).tmpdir(), 12);
  input.publication.listing = { pageSize: 2 };
  const pages = buildGeneratedPages(input, {
    getMessages,
    loadPolicyDefaults: loadSitePolicyDefaults,
    pageBody: (/** @type {string} */ body) => body,
    composition: { ...READER_COMPOSITION },
  });
  const later = pages.find((p) => p.kind === 'index' && p.route === '/page/2');
  assert.ok(later, 'a second listing page exists');
  assert.ok(later.bodyHtml.includes('data-gala-library'));
  assert.match(later.bodyHtml, /<h1>Library<\/h1>/);
  assert.match(later.bodyHtml, /<nav class="g-pagination"[\s\S]*rel="prev"/);
  assert.match(
    later.bodyHtml,
    /<p class="g-library-title">/,
    'the site name is the h1 on the home page only',
  );
  const first = pages.find((p) => p.kind === 'index' && p.route === '/');
  assert.match(first.bodyHtml, /<h1 class="g-library-title">/);
  assert.match(first.bodyHtml, /rel="next"/);
});

test("a post with a picture gets the pipeline's smallest derivative; a post without one gets a typeset letter", async () => {
  const pages = await generated({ ...READER_COMPOSITION }, true);
  const html = pages.find(
    (p) => p.kind === 'index' && p.route === '/',
  ).bodyHtml;
  assert.ok(
    html.includes(
      `<img src="/fixture-1/assets/media/${HEX}/320w.png" alt="" loading="lazy" decoding="async">`,
    ),
    'the 320 wide file, not the original',
  );
  assert.ok(!html.includes('640w'));
  assert.equal(html.match(/g-cover-picture/g)?.length, 1);
  assert.match(
    html,
    /<span class="g-cover"><span>F<\/span><\/span>/,
    'First article: a typeset F',
  );
});

test('the no-script page holds every post, its links, the pagination and the collections', async () => {
  const input = /** @type {any} */ (await buildRichFixture());
  await addLibraryPosts(input, (await import('node:os')).tmpdir(), 6);
  const pages = buildGeneratedPages(input, {
    getMessages,
    loadPolicyDefaults: loadSitePolicyDefaults,
    pageBody: (/** @type {string} */ body) => body,
    composition: { ...READER_COMPOSITION },
  });
  const tag = pages.find(
    (p) => p.kind === 'tag' && p.route === '/tags/fiction',
  );
  const articles = input.content.filter(
    (/** @type {any} */ r) =>
      r.frontmatter.tags?.includes('fiction') &&
      r.frontmatter.status === 'published',
  );
  assert.equal(shelfRows(tag.bodyHtml), articles.length);
  for (const record of articles) {
    assert.ok(
      tag.bodyHtml.includes(`href="/fixture-1/${record.frontmatter.slug}/"`),
    );
    assert.ok(
      tag.bodyHtml.includes(record.frontmatter.title.replace('’', '’')),
    );
  }
});

test('other compositions render their own home and listings, untouched', async () => {
  const personal = await generated({ ...PERSONAL_COMPOSITION });
  for (const page of personal) {
    assert.ok(!page.bodyHtml.includes('data-gala-library'), page.route);
  }
  assert.ok(
    personal
      .find((p) => p.kind === 'index')
      .bodyHtml.includes('data-gala-home-layout="chronological"'),
  );
});

test("the catalogs hold the library's sentences", () => {
  for (const [tag, catalog] of Object.entries(CATALOGS)) {
    for (const key of [
      'libraryHeading',
      'libraryCollectionsLabel',
      'libraryViewLabel',
      'libraryShowAsLabel',
      'libraryListLabel',
      'libraryCoversLabel',
      'libraryNewLabel',
      'libraryReadLabel',
    ]) {
      assert.match(String(catalog[key]), /\S/, `${tag}.${key}`);
    }
  }
});

test(
  'the library script is linked once on the home page and every listing, with its sentences, and nowhere else',
  { skip: NEEDS_SCHEMAS_3_69 },
  async () => {
    const site = await renderReaderSite('Body.\n', async (input, dir) => {
      await addLibraryPosts(input, dir, 6);
    });
    try {
      const tag = /data-gala-library-script data-library-previous="Previous"/;
      for (const file of [
        'fixture-1/index.html',
        'fixture-1/tags/alpha/index.html',
        'fixture-1/series/story/index.html',
        'fixture-1/archive/2025/index.html',
        'fixture-1/authors/fixture-author-2/index.html',
      ]) {
        const html = await site.read(file);
        assert.match(html, tag, file);
        assert.equal(html.match(/data-gala-library-script/g)?.length, 1, file);
        // The page's first frame waits for the script: the library, not the listing.
        assert.match(
          html,
          /<script src="[^"]*gala-library-v1\.js" defer data-gala-library-script [^>]* blocking="render"><\/script>/,
          file,
        );
        assert.ok(html.includes('data-gala-library'), file);
        assert.ok(!html.includes('gala-reader-v1.js'), file);
        assert.match(html, /script-src 'self'; /);
        assert.ok(!/unsafe-inline|unsafe-eval/.test(html));
      }
      for (const file of [
        'fixture-1/first-article/index.html',
        'fixture-1/tags/index.html',
        'fixture-1/terms/index.html',
      ]) {
        assert.ok(!(await site.read(file)).includes('gala-library'), file);
      }
      const rows = site.manifest.assets.filter((/** @type {any} */ a) =>
        a.path.includes('gala-library'),
      );
      assert.equal(rows.length, 1);
      assert.equal(rows[0].mediaType, 'application/javascript; charset=utf-8');
      assert.equal(
        await site.read('fixture-1/assets/gala-library-v1.js'),
        await readFile(SOURCE_FILE, 'utf8'),
      );
      assert.ok(
        site.manifest.assets.some((/** @type {any} */ a) =>
          a.path.endsWith('literata-latin-400-normal-v1.woff2'),
        ),
        'Literata is written for these pages too',
      );
    } finally {
      await site.cleanup();
    }
  },
);

test(
  'feeds, the sitemap, the search index and the llms documents hold the same posts as a site of another composition',
  { skip: NEEDS_SCHEMAS_3_69 },
  async () => {
    const prepare = async (
      /** @type {any} */ input,
      /** @type {string} */ dir,
    ) => {
      await addLibraryPosts(input, dir, 6);
    };
    const reader = await renderReaderSite('Body.\n', prepare);
    const plain = await render(prepare);
    try {
      const readerRoutes = reader.manifest.routes
        .map((/** @type {any} */ r) => r.path)
        .sort();
      const plainRoutes = plain.manifest.routes
        .map((/** @type {any} */ r) => r.path)
        .sort();
      assert.deepEqual(readerRoutes, plainRoutes, 'the same routes');
      for (const file of [
        'fixture-1/sitemap.xml',
        'fixture-1/search-index.json',
        'fixture-1/llms.txt',
        'fixture-1/posts.json',
      ]) {
        const a = await reader.read(file);
        const b = await plain.read(file);
        assert.equal(a.length > 0, true);
        assert.ok(
          !a.includes('g-shelf') && !a.includes('data-gala-library'),
          file,
        );
        assert.equal(a.split('<loc>').length, b.split('<loc>').length, file);
      }
    } finally {
      await reader.cleanup();
      await plain.cleanup();
    }
  },
);

test('a long title cannot widen the shelf: the list track is minmax(0, 1fr), the row may shrink, and long text truncates', async () => {
  const { GALA_READER_STYLESHEET_SOURCE } =
    await import('../src/core/internal/appearance/reader-layer.js');
  const css = GALA_READER_STYLESHEET_SOURCE.replace(/\s+/g, ' ');
  assert.match(
    css,
    /g-lib-shelf\[data-view="list"\] ?\{ ?grid-template-columns: ?minmax\(0, 1fr\)/,
  );
  assert.match(css, /a\.g-lib-row ?\{ ?min-width: 0/);
  // A title takes two lines and then ends in an ellipsis; it never widens the row.
  for (const selector of ['.g-lib-title', '.g-shelf-title']) {
    const at = css.indexOf(`${selector} {`);
    assert.ok(at >= 0, selector);
    const rule = css.slice(at, css.indexOf('}', at));
    assert.match(rule, /-webkit-line-clamp: 2/, selector);
    assert.match(rule, /overflow: hidden/, selector);
    assert.match(rule, /overflow-wrap: anywhere/, selector);
  }
  for (const selector of [
    '.g-lib-meta',
    'div.g-lib-head > b',
    'p.g-lib-site',
    'p.g-lib-about',
  ]) {
    const at = css.indexOf(`${selector} {`);
    assert.ok(at >= 0, selector);
    const rule = css.slice(at, css.indexOf('}', at));
    assert.match(rule, /text-overflow: ellipsis/, selector);
    assert.match(rule, /white-space: nowrap/, selector);
  }
  assert.match(css, /button\.g-lib-btn ?\{ ?flex: none/);
  assert.match(css, /\.g-lib-state ?\{ ?flex: none/);
});
