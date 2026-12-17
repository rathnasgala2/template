/**
 * A site under a path of its owner's domain (`baseUrl` with a path, `basePath`
 * `/`) must work at its public address and at the hosting origin: every
 * same-site URL a browser resolves is relative to its page, and the public
 * URLs (canonical, og, JSON-LD, sitemap, feeds) stay absolute on the public
 * base.
 */

import { strict as assert } from 'node:assert';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { test } from 'node:test';

import { renderPublication } from '../src/core/index.js';
import { listFilesSortedByUtf8Bytes } from '../src/core/internal/fs-walk.js';
import {
  relativizeHtml,
  siteRelativeUrl,
  usesSiteRelativeUrls,
} from '../src/core/internal/site-relative-urls.js';
import {
  createRenderDirectories,
  testProvenance,
} from './helpers/render-fixtures.js';
import { buildRichFixture } from './helpers/page-kind-fixtures.js';
import { applyCurrentRenderPolicy } from './helpers/schema-fixtures.js';

const PUBLIC = 'https://example.com/blog/';
const ORIGIN_MOUNT = 'https://example.github.io/repo/';

/**
 * @param {string} baseUrl the build input's `baseUrl`
 * @returns {Promise<Record<string, string>>} every output file's text
 */
async function render(baseUrl) {
  const buildInput = /** @type {any} */ (await buildRichFixture());
  buildInput.basePath = '/';
  for (const record of buildInput.content) {
    record.frontmatter.route = `/${record.frontmatter.slug ?? 'fixture-1'}`;
  }
  buildInput.baseUrl = baseUrl;
  await applyCurrentRenderPolicy(buildInput);
  const dirs = await createRenderDirectories();
  try {
    await renderPublication(buildInput, {
      outputDirectory: dirs.outputDirectory,
      workDirectory: dirs.workDirectory,
      sourceDirectory: dirs.sourceDirectory,
      provenance: testProvenance(),
    });
    /** @type {Record<string, string>} */
    const files = {};
    for (const file of await listFilesSortedByUtf8Bytes(dirs.outputDirectory)) {
      files[file] = /\.(png|jpe?g|webp|avif|pdf|woff2?|gif)$/i.test(file)
        ? ''
        : await readFile(path.join(dirs.outputDirectory, file), 'utf8');
    }
    return files;
  } finally {
    await dirs.cleanup();
  }
}

/**
 * @param {string} html a page
 * @returns {string[]} every URL its tags carry
 */
function sameSiteRefs(html) {
  /** @type {string[]} */
  const refs = [];
  for (const tag of html.match(/<[a-zA-Z][^>]*>/g) ?? []) {
    for (const m of tag.matchAll(
      /\s(?:href|src|poster|data-search-index|data-privacy-href)="([^"]*)"/g,
    )) {
      refs.push(m[1]);
    }
    for (const m of tag.matchAll(/\ssrcset="([^"]*)"/g)) {
      for (const candidate of m[1].split(',')) {
        refs.push(candidate.trim().split(/\s+/)[0]);
      }
    }
  }
  return refs.filter((ref) => ref !== '' && !ref.startsWith('#'));
}

/**
 * @param {string} file output path of the page
 * @param {string} mount where the output is mounted
 * @returns {string} the page's URL at that mount
 */
function pageUrlAt(file, mount) {
  const route = file === 'index.html' ? '' : file.replace(/index\.html$/, '');
  return new URL(route, mount).toString();
}

/**
 * @param {Record<string, string>} files
 * @param {string} ref
 * @param {string} pageUrl
 * @param {string} mount
 * @returns {boolean | null} null when the URL leaves the mount
 */
function resolvesInTree(files, ref, pageUrl, mount) {
  const url = new URL(ref, pageUrl);
  if (!url.href.startsWith(mount)) return null;
  const rel = decodeURIComponent(
    url.pathname.slice(new URL(mount).pathname.length),
  );
  if (rel === '' || rel.endsWith('/')) return `${rel}index.html` in files;
  return rel in files || `${rel}/index.html` in files;
}

test('a path in baseUrl: every same-site URL is document-relative and resolves at both mount points', async () => {
  const files = await render(PUBLIC);
  const pages = Object.keys(files).filter(
    (f) => f.endsWith('.html') && !f.startsWith('email/'),
  );
  // The pages the brief names: home, a post, a tag, the archive, an author,
  // the error page; pagination exists only when the fixture needs it.
  for (const wanted of [
    'index.html',
    'first-article/index.html',
    'tags/alpha/index.html',
    'archive/index.html',
    'authors/fixture-1/index.html',
    '404.html',
  ]) {
    assert.ok(pages.includes(wanted), `fixture renders ${wanted}`);
  }
  for (const file of pages) {
    const html = files[file];
    const refs = sameSiteRefs(html);
    for (const ref of refs) {
      assert.ok(!ref.startsWith('/'), `${file}: root-relative ${ref}`);
    }
    // Lint: no root-relative URL is written in any attribute or CSS url().
    assert.ok(!/\burl\(\s*["']?\//.test(html), `${file}: root-relative url()`);
    // The fixture's navigation names a route it has no page for and it has
    // no theme directory; those two stay dangling at every mount alike.
    const knownDangling = /(^|\/)fixture-1\/$|assets\/theme\//;
    const mounts = file === '404.html' ? [PUBLIC] : [PUBLIC, ORIGIN_MOUNT];
    for (const mount of mounts) {
      const pageUrl = pageUrlAt(file, mount);
      for (const ref of refs) {
        const found = resolvesInTree(files, ref, pageUrl, mount);
        if (found === null) continue; // an external or public-absolute URL
        if (!found && knownDangling.test(ref)) continue;
        assert.ok(found, `${file} @ ${mount}: ${ref} has no output file`);
      }
    }
  }
  // The home page loads its stylesheet and script from the page's own place.
  assert.ok(files['index.html'].includes('href="./assets/gala-base-v1.css"'));
  assert.ok(
    files['first-article/index.html'].includes(
      'href="../assets/gala-base-v1.css"',
    ),
  );
  assert.match(
    files['index.html'],
    /data-search-index="\.\/search-index\.json"/,
  );
  assert.match(files['index.html'], /data-search-base="\/blog\/"/);
  // The feed link is relative on the page.
  assert.match(files['index.html'], /href="\.\/feed\/rss\.xml"/);
});

test('a path in baseUrl: public URLs stay absolute on the public base', async () => {
  const files = await render(PUBLIC);
  const article = files['first-article/index.html'];
  assert.match(
    article,
    /<link rel="canonical" href="https:\/\/example\.com\/blog\/first-article\/">/,
  );
  assert.match(
    article,
    /<meta property="og:url" content="https:\/\/example\.com\/blog\/first-article\/">/,
  );
  assert.ok(/"url":"https:\/\/example\.com\/blog\//.test(article));
  for (const [file, text] of Object.entries(files)) {
    if (/\.(xml|json|txt)$/.test(file)) {
      for (const url of text.match(/https:\/\/example\.com\/[^"<\s]*/g) ?? []) {
        assert.ok(url.startsWith(PUBLIC), `${file}: ${url}`);
      }
      assert.ok(!/(?:href|url|loc)[=>"]+\/blog\//.test(text), file);
    }
  }
  assert.ok(files['sitemap.xml'].includes(`<loc>${PUBLIC}`));
  assert.ok(files['robots.txt'].includes(`Sitemap: ${PUBLIC}sitemap.xml`));
  // The error page is served at any depth: absolute on the public base.
  assert.ok(
    files['404.html'].includes(`href="${PUBLIC}assets/gala-base-v1.css"`),
  );
});

test('a site without a path in baseUrl keeps root-relative URLs, byte for byte', async () => {
  const files = await render('https://example.com/');
  const home = files['index.html'];
  assert.ok(home.includes('href="/assets/gala-base-v1.css"'));
  assert.ok(home.includes('data-search-index="/search-index.json"'));
  assert.ok(!home.includes('data-search-base'));
  assert.ok(!home.includes('"./assets'));
});

test('usesSiteRelativeUrls: only a path in baseUrl with basePath /', () => {
  assert.equal(usesSiteRelativeUrls('https://a.example/blog/', '/'), true);
  assert.equal(usesSiteRelativeUrls('https://a.example/', '/'), false);
  assert.equal(usesSiteRelativeUrls('https://a.example/', '/blog'), false);
  assert.equal(usesSiteRelativeUrls('https://a.example/x/', '/blog'), false);
});

test('siteRelativeUrl and relativizeHtml: depth, queries, srcset, text left alone', () => {
  assert.equal(siteRelativeUrl('index.html', '/blog/', '/blog/'), './');
  assert.equal(siteRelativeUrl('a/b/index.html', '/blog/', '/blog/'), '../../');
  assert.equal(
    siteRelativeUrl('a/index.html', '/blog/', '/blog/x/?p=1#h'),
    '../x/?p=1#h',
  );
  assert.equal(siteRelativeUrl('a/index.html', '/blog/', '/other/'), null);
  assert.equal(siteRelativeUrl('a/index.html', '/blog/', '/blogger/'), null);
  const options = {
    fromFilePath: 'a/index.html',
    publicBasePath: '/blog/',
    origin: 'https://example.com',
    absolute: false,
  };
  const html =
    '<p>code: <code>&lt;a href="/blog/x/"&gt;</code></p>' +
    '<img src="/blog/m/1.png" srcset="/blog/m/1.png 1x, /blog/m/2.png 2x">' +
    '<div style="background:url(/blog/m/1.png)"></div>' +
    '<meta http-equiv="refresh" content="0;url=/blog/x/">' +
    '<link rel="canonical" href="/blog/a/">' +
    '<script>var u = "/blog/x/";</script>';
  const out = relativizeHtml(html, options);
  assert.ok(out.includes('<code>&lt;a href="/blog/x/"&gt;</code>'));
  assert.ok(
    out.includes('src="../m/1.png" srcset="../m/1.png 1x, ../m/2.png 2x"'),
  );
  assert.ok(out.includes('url(../m/1.png)'));
  assert.ok(out.includes('content="0;url=../x/"'));
  assert.ok(
    out.includes('<link rel="canonical" href="https://example.com/blog/a/">'),
  );
  assert.ok(out.includes('<script>var u = "/blog/x/";</script>'));
});
