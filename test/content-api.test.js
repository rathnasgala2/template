/**
 * The JSON content API (`/api/v1/`): what it exposes and what it never does,
 * that every file matches its published JSON Schema, that bodies work on
 * another website, and that it never breaks a build.
 */

import { strict as assert } from 'node:assert';
import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import { test } from 'node:test';

import Ajv2020 from 'ajv/dist/2020.js';

import { renderPublication } from '../src/core/index.js';
import {
  CONTENT_API_BYTE_CEILING,
  CONTENT_API_FILE_CEILING,
  contentApiPathConflict,
  contentApiTooLarge,
} from '../src/core/internal/content-api.js';
import { setBody } from './helpers/body-render.js';
import { buildTestPng } from './helpers/media-fixtures.js';
import { buildRichFixture, stableId } from './helpers/page-kind-fixtures.js';
import {
  createRenderDirectories,
  testProvenance,
} from './helpers/render-fixtures.js';
import { applyCurrentRenderPolicy } from './helpers/schema-fixtures.js';

const SCHEMAS = path.resolve(import.meta.dirname, '../docs/content-api');
const SITE = 'https://example.com/blog';

const PDF = Buffer.from(`%PDF-1.4\n${' '.repeat(2048)}%%EOF\n`);
const PNG = buildTestPng(1200, 600);
const FILES = [
  { path: 'assets/wide.png', bytes: PNG },
  { path: 'docs/report.pdf', bytes: PDF, mediaType: 'application/pdf' },
];
const MARKDOWN = [
  '## A heading & more',
  'A [relative link](../second-article/), a note[^1] and `<a href="x">` as code.',
  '![Wide](assets/wide.png)',
  '```video\nprovider: youtube\nid: dQw4w9WgXcQ\ntitle: A talk\n```',
  '```bookmark\nurl: https://www.example.org/read\ntitle: Worth reading\ndescription: A good page\n```',
  '```file\npath: docs/report.pdf\ntitle: The report\n```',
  '```poll\nid: best-day\nquestion: Which day?\noption1: Monday\noption2: Friday\n```',
  '```quote\ntext: Keep it.\nname: A Writer\nphoto: assets/wide.png\n```',
  '```steps\nstep1: Write\ndetail1: Every day\nstep2: Publish\n```',
  '```stats\nvalue1: 10\nlabel1: posts\nvalue2: 2\nlabel2: years\n```',
  '```compare\nleft: Rent\nright: Own\nleft1: Theirs\nright1: Yours\n```',
  '```cta\nlabel: Read more\ntitle: Next\nurl: /about\n```',
  '```mermaid\nflowchart LR\n  A --> B\n```',
  '```pagebreak\n```',
  '> [!TIP]\n> Save often.',
  '```js\nconst a = 1;\n```',
  '[^1]: The note.',
].join('\n\n');

const INTERACTIONS = {
  config: {
    schemaId: 'urn:gala:schema:interactions-config:2.0.0',
    schemaVersion: '2.0.0',
    reactions: { enabled: false, definitions: [] },
    comments: { enabled: true, allowReplies: true, maxDepth: 3 },
    publicCounts: { reactions: false, comments: true },
  },
  apiOrigin: 'https://api.galascribe.com',
  appOrigin: 'https://app.galascribe.com',
};

/**
 * @param {any} original
 * @param {number} n
 * @param {Record<string, unknown>} frontmatter
 * @returns {any} a clone of an article with its own id, slug and source
 */
function clone(original, n, frontmatter) {
  const record = JSON.parse(JSON.stringify(original));
  record.frontmatter = {
    ...record.frontmatter,
    id: stableId(n),
    series: undefined,
    seriesOrder: undefined,
    route: undefined,
    hero: undefined,
    socialImage: undefined,
    redirects: [],
    ...frontmatter,
  };
  record.frontmatter = JSON.parse(JSON.stringify(record.frontmatter));
  record.sourcePath = `content/${frontmatter.slug}.md`;
  delete record.media;
  return record;
}

/**
 * @param {(input: any, source: string) => void | Promise<void>} [prepare]
 * @param {object} [options] extra render options
 * @returns {any}
 */
async function render(prepare, options = {}) {
  const input = /** @type {any} */ (await buildRichFixture());
  const dirs = await createRenderDirectories();
  await prepare?.(input, dirs.sourceDirectory);
  await applyCurrentRenderPolicy(input);
  const { manifest } = await renderPublication(input, {
    outputDirectory: dirs.outputDirectory,
    workDirectory: dirs.workDirectory,
    sourceDirectory: dirs.sourceDirectory,
    provenance: testProvenance(),
    ...options,
  });
  const entries = /** @type {any} */ (manifest);
  const paths = [...entries.routes, ...entries.assets].map(
    (/** @type {any} */ entry) => entry.path,
  );
  const read = (/** @type {string} */ file) =>
    readFile(path.join(dirs.outputDirectory, file), 'utf8');
  return {
    manifest: entries,
    paths,
    apiPaths: paths.filter((p) => /(^|\/)api\/v1\//.test(p)),
    read,
    json: async (/** @type {string} */ file) => JSON.parse(await read(file)),
    cleanup: dirs.cleanup,
  };
}

/**
 * The published schemas, closed so that a new or lost member fails here.
 * @returns {*}
 */
async function strictValidators() {
  const ajv = new Ajv2020({ allErrors: true, strict: false });
  /**
   * @param {any} node
   * @returns {Promise<any>}
   */
  const close = (node) => {
    if (node === null || typeof node !== 'object') return node;
    if (node.properties) node.additionalProperties = false;
    Object.values(node).forEach(close);
    return node;
  };
  for (const name of await readdir(SCHEMAS)) {
    ajv.addSchema(
      close(JSON.parse(await readFile(path.join(SCHEMAS, name), 'utf8'))),
    );
  }
  return (/** @type {string} */ name) => {
    const found = ajv.getSchema(
      `https://github.com/rathnasgala2/template/blob/main/docs/content-api/${name}.schema.json`,
    );
    assert.ok(found, name);
    return found;
  };
}

/**
 * @param {string} file an output path under `api/v1/`
 * @returns {*}
 */
function schemaOf(file) {
  const rest = file.slice(file.indexOf('api/v1/') + 'api/v1/'.length);
  if (/\/page\/\d+\.json$/.test(rest)) return 'posts-page';
  if (rest.startsWith('posts/')) return 'post';
  if (rest.startsWith('pages/')) return 'page';
  return rest.replace('.json', '');
}

/**
 * The fixture as a site under a path, with every state and block.
 * @param {any} input the build input
 * @param {string} source the source directory
 */
async function fullSite(input, /** @type {string} */ source) {
  input.baseUrl = SITE;
  input.basePath = '/';
  input.modules.interactions = INTERACTIONS;
  const first = input.content.findIndex(
    (/** @type {any} */ r) => r.frontmatter.slug === 'first-article',
  );
  await setBody(input, source, first, MARKDOWN, FILES);
  const base = input.content.find(
    (/** @type {any} */ r) => r.frontmatter.slug === 'second-article',
  );
  input.content.push(
    ...Array.from({ length: 22 }, (_, i) =>
      clone(base, 100 + i, {
        slug: `more-${i}`,
        title: `More ${i}`,
        tags: ['many'],
        publishedAt: `2024-02-${String(i + 1).padStart(2, '0')}T00:00:00.000Z`,
      }),
    ),
    clone(base, 200, {
      slug: 'second-in-tamil',
      title: 'Tamil one',
      language: 'ta-IN',
      translationOf: 'second-article',
    }),
    // Nothing of these may appear in any API file.
    clone(base, 201, {
      slug: 'hidden-unlisted',
      title: 'Hidden unlisted',
      status: 'unlisted',
      tags: ['hidden-tag-unlisted'],
    }),
    clone(base, 202, {
      slug: 'hidden-noindex',
      title: 'Hidden noindex',
      seo: { noindex: true },
      tags: ['hidden-tag-noindex'],
    }),
    clone(base, 203, {
      slug: 'hidden-removed',
      title: 'Hidden removed',
      deleteDate: '2020-01-01',
      tags: ['hidden-tag-removed'],
    }),
    clone(base, 204, {
      slug: 'hidden-page',
      title: 'Hidden page',
      kind: 'page',
      seo: { noindex: true },
      tags: [],
    }),
    clone(base, 205, {
      slug: 'hidden-unlisted-page',
      title: 'Hidden unlisted page',
      kind: 'page',
      status: 'unlisted',
      tags: [],
    }),
    clone(base, 206, {
      slug: 'colophon',
      title: 'Colophon',
      kind: 'page',
      tags: [],
    }),
  );
}

test('the content API of a site under a path', async (t) => {
  const site = await render(fullSite);
  t.after(site.cleanup);
  const index = await site.json('api/v1/index.json');
  const posts = await site.json('api/v1/posts/page/1.json');
  const post = await site.json('api/v1/posts/first-article.json');

  await t.test('every file matches its schema and is listed', async () => {
    const validator = await strictValidators();
    for (const file of site.apiPaths) {
      const check = validator(schemaOf(file));
      check(await site.json(file));
      assert.equal(
        check.errors,
        null,
        `${file} ${JSON.stringify(check.errors)}`,
      );
      const route = site.manifest.routes.find(
        (/** @type {any} */ r) => r.path === file,
      );
      assert.equal(route.routeClass, 'asset');
      assert.equal(route.mediaType, 'application/json; charset=utf-8');
    }
    for (const name of [
      'index',
      'tags',
      'authors',
      'pages',
      'pages/about',
      'pages/colophon',
      'posts/second-article.ta-in',
      'languages/ta-in/posts/page/1',
      'languages/en-us/posts/page/2',
      'tags/many/page/2',
    ]) {
      assert.ok(site.apiPaths.includes(`api/v1/${name}.json`), name);
    }
  });

  await t.test('paging follows posts.json', async () => {
    const all = (await site.json('posts.json')).posts;
    const second = await site.json('api/v1/posts/page/2.json');
    assert.deepEqual(
      [...posts.items, ...second.items].map((item) => item.url),
      all.map((/** @type {any} */ p) => p.url),
    );
    assert.equal(posts.items.length, 20);
    assert.equal(posts.previous, null);
    assert.equal(posts.next, `${SITE}/api/v1/posts/page/2.json`);
    assert.equal(second.next, null);
    assert.equal(second.previous, `${SITE}/api/v1/posts/page/1.json`);
    assert.equal(index.totalPosts, all.length);
    assert.deepEqual(index.interactions, {
      enabled: true,
      apiUrl: 'https://api.galascribe.com',
    });
    assert.deepEqual(index.site.languages, ['en-US', 'ta-IN']);
  });

  await t.test('a summary is plain text, not HTML', () => {
    assert.ok(post.summary.startsWith('A heading & more'), post.summary);
  });

  await t.test('nothing hidden is in any file', async () => {
    for (const file of site.apiPaths) {
      assert.ok(!/hidden/i.test(file), file);
      assert.ok(!/hidden/i.test(await site.read(file)), file);
    }
  });

  await t.test('sitemap, search index and feeds do not name it', async () => {
    for (const file of [
      'sitemap.xml',
      'search-index.json',
      'feed/atom.xml',
      'feed/rss.xml',
    ]) {
      assert.ok(!(await site.read(file)).includes('/api/v1/'), file);
    }
    assert.ok(
      (await site.read('llms.txt')).includes(`${SITE}/api/v1/index.json`),
    );
  });

  await t.test('every address in a body works from another site', () => {
    const html = post.contentHtml;
    assert.ok(!/<script|\son[a-z]+=/i.test(html));
    const addresses = [
      ...html.matchAll(/<[^<>]*?\s(?:href|src|data-gala-dark-src)="([^"]*)"/g),
    ].map((m) => m[1]);
    for (const match of html.matchAll(/\ssrcset="([^"]*)"/g)) {
      addresses.push(...match[1].split(', ').map((c) => c.split(' ')[0]));
    }
    for (const address of addresses) {
      if (address.startsWith('#')) {
        assert.ok(html.includes(`id="${address.slice(1)}"`), address);
        continue;
      }
      assert.match(address, /^https:\/\//, address);
      if (address.startsWith(`${SITE}/assets/`)) {
        assert.ok(site.paths.includes(address.slice(SITE.length + 1)), address);
      }
    }
    assert.ok(addresses.includes(`${SITE}/second-article/`));
    assert.ok(addresses.includes(`${SITE}/about/`));
    assert.ok(addresses.some((a) => a.endsWith('.pdf')));
    assert.ok(addresses.some((a) => a.endsWith('diagram-dark.svg')));
    assert.ok(html.includes('href=&quot;x&quot;') || html.includes('href="x"'));
  });

  await t.test('blocks read without the stylesheet', () => {
    const html = post.contentHtml;
    for (const block of [
      'video',
      'bookmark',
      'file',
      'poll',
      'quote',
      'steps',
      'stats',
      'compare',
      'cta',
      'mermaid',
      'pagebreak',
      'callout',
    ]) {
      assert.ok(html.includes(`data-gala-block="${block}"`), block);
    }
    assert.ok(html.includes('<strong>A talk</strong>'));
    assert.ok(html.includes('<strong>Worth reading</strong><br><small>'));
    assert.ok(html.includes('<strong>10</strong><br><small>posts</small>'));
    assert.ok(html.includes('<p><strong>Tip</strong></p>'));
    assert.ok(html.includes('<hr class="g-pagebreak"'));
    assert.deepEqual(post.headings[0].text, 'A heading & more');
    assert.equal(post.headings[0].level, 2);
  });

  await t.test('two builds give the same bytes', async () => {
    const again = await render(fullSite);
    t.after(again.cleanup);
    assert.deepEqual(again.apiPaths, site.apiPaths);
    for (const file of site.apiPaths) {
      assert.equal(await again.read(file), await site.read(file), file);
    }
  });
});

test('a post removed at the next publish leaves every file', async (t) => {
  const site = await render((input) => {
    input.content.find(
      (/** @type {any} */ r) => r.frontmatter.slug === 'second-article',
    ).frontmatter.deleteDate = '2020-01-01';
  });
  t.after(site.cleanup);
  for (const file of site.apiPaths) {
    assert.ok(!(await site.read(file)).includes('second-article'), file);
  }
});

test('a site with no posts still has page 1', async (t) => {
  const site = await render((input) => {
    input.content = input.content.filter(
      (/** @type {any} */ r) => r.frontmatter.kind !== 'article',
    );
  });
  t.after(site.cleanup);
  const page = await site.json('fixture-1/api/v1/posts/page/1.json');
  assert.deepEqual([page.totalPosts, page.totalPages, page.items], [0, 1, []]);
});

/**
 * @param {string} slug
 * @param {string} [route]
 * @returns {any}
 */
const addPost = (slug, route) => (/** @type {any} */ input) => {
  const base = input.content.find(
    (/** @type {any} */ r) => r.frontmatter.slug === 'second-article',
  );
  input.content.push(
    clone(base, 300, { slug, title: 'Takes it', ...(route && { route }) }),
  );
};

test('a post with slug api keeps its page and the API stays', async (t) => {
  const site = await render(addPost('api'));
  t.after(site.cleanup);
  assert.ok(site.paths.includes('fixture-1/api/index.html'));
  assert.ok(site.paths.includes('fixture-1/api/v1/index.json'));
  assert.ok(site.paths.includes('fixture-1/api/v1/posts/api.json'));
  assert.deepEqual(site.manifest.findings, []);
});

test('a document that needs an API path keeps it and the API is left out', async (t) => {
  const site = await render(addPost('takes-it', '/api/v1/index.json'));
  t.after(site.cleanup);
  assert.deepEqual(
    site.manifest.findings.map((/** @type {any} */ f) => f.code),
    ['CONTENT_API_ROUTE_CONFLICT'],
  );
  assert.deepEqual(site.apiPaths, ['fixture-1/api/v1/index.json/index.html']);
  assert.ok(!(await site.read('fixture-1/llms.txt')).includes('Content API'));
});

test('the path conflict and size ceiling rules', () => {
  const api = ['api/v1/index.json', 'api/v1/posts/page/1.json'];
  assert.equal(contentApiPathConflict(['api/index.html'], api), false);
  assert.equal(contentApiPathConflict(['api/v1/tags/index.html'], api), false);
  assert.equal(contentApiPathConflict(['API/v1'], api), true);
  assert.equal(
    contentApiPathConflict(['api/v1/index.json/index.html'], api),
    true,
  );
  const files = [{ content: 'ab' }];
  const rest = { files: 0, bytes: 0 };
  assert.equal(contentApiTooLarge(rest, files), false);
  assert.equal(
    contentApiTooLarge({ ...rest, files: CONTENT_API_FILE_CEILING }, files),
    true,
  );
  assert.equal(
    contentApiTooLarge({ ...rest, bytes: CONTENT_API_BYTE_CEILING - 1 }, files),
    true,
  );
});
