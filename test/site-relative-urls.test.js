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
  SCRIPT_LIST_ATTRIBUTE,
  SCRIPT_LOADER_HASH_SOURCE,
  expandScriptLoader,
} from '../src/core/internal/ads/script-loader.js';
import {
  admitPublicOrigin,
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
 * @param {{ads?: boolean}} [options] `ads` adds the ads module
 * @returns {Promise<Record<string, string>>} every output file's text
 */
async function render(baseUrl, { ads = false } = {}) {
  const buildInput = /** @type {any} */ (await buildRichFixture());
  if (ads) {
    buildInput.modules.ads = {
      config: {
        schemaId: 'urn:gala:schema:ads-config:2.0.0',
        schemaVersion: '2.0.0',
        provider: 'google-adsense',
        publisherId: 'ca-pub-1234567890123456',
      },
    };
  }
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

/**
 * @param {string} html a page
 * @returns {{s: string, d: number, a: Record<string, string>}[] | null} the
 *   loader's script list, or null when the page has none
 */
function scriptList(html) {
  const match = new RegExp(
    `<script type="application/json" ${SCRIPT_LIST_ATTRIBUTE}>([^<]*)</script>`,
  ).exec(html);
  return match ? JSON.parse(match[1]) : null;
}

test('a path in baseUrl with ads: the loader script list is document-relative, and absolute on the error page', async () => {
  const files = await render(PUBLIC, { ads: true });
  for (const file of [
    'index.html',
    'first-article/index.html',
    'tags/alpha/index.html',
    'archive/index.html',
  ]) {
    const list = scriptList(files[file]);
    assert.ok(list && list.length > 0, `${file}: has a script list`);
    const local = list.filter((item) => item.s.includes('assets/gala-'));
    assert.ok(local.length > 0, `${file}: lists the site's own scripts`);
    for (const item of local) {
      // The expectation is the helper's own result for the same file.
      const original = `/blog/${item.s.replace(/^(\.\.?\/)+/, '')}`;
      assert.equal(
        item.s,
        siteRelativeUrl(file, '/blog/', original),
        `${file}: ${item.s}`,
      );
    }
    assert.ok(
      !list.some((item) => item.s.startsWith('/') && !item.s.startsWith('//')),
      `${file}: no root-relative entry`,
    );
  }
  assert.ok(
    scriptList(files['index.html'])?.some((i) =>
      i.s.startsWith('./assets/gala-'),
    ),
  );
  assert.ok(
    scriptList(files['archive/index.html'])?.some((i) =>
      i.s.startsWith('../assets/gala-'),
    ),
  );
  const error = scriptList(files['404.html']);
  assert.ok(error && error.length > 0, '404.html: has a script list');
  {
    for (const item of error) {
      assert.ok(
        item.s.startsWith(PUBLIC) || /^https?:\/\//.test(item.s),
        `404.html: ${item.s}`,
      );
    }
    assert.ok(error.some((i) => i.s.startsWith(`${PUBLIC}assets/gala-`)));
  }
  // The preview turns the relative list back into script tags.
  const expanded = expandScriptLoader(files['first-article/index.html']);
  assert.ok(expanded.includes('<script src="../assets/gala-'));
  assert.ok(!expanded.includes(SCRIPT_LIST_ATTRIBUTE));
});

test('the script list: an outside host and a body that does not parse stay as written; the loader hash does not move', () => {
  const options = {
    fromFilePath: 'a/index.html',
    publicBasePath: '/blog/',
    origin: 'https://example.com',
    absolute: false,
  };
  const list = `<script type="application/json" ${SCRIPT_LIST_ATTRIBUTE}>`;
  const out = relativizeHtml(
    `${list}[{"s":"/blog/assets/x.js","d":1,"a":{"data-k":"<v>"}},{"s":"https://ads.example/y.js","d":0,"a":{}}]</script>`,
    options,
  );
  assert.equal(
    out,
    `${list}[{"s":"../assets/x.js","d":1,"a":{"data-k":"\\u003cv\\u003e"}},{"s":"https://ads.example/y.js","d":0,"a":{}}]</script>`,
  );
  const broken = `${list}[{"s":"/blog/assets/x.js"</script>`;
  assert.equal(relativizeHtml(broken, options), broken);
  assert.equal(
    SCRIPT_LOADER_HASH_SOURCE,
    "'sha256-VQcdBGsW0Qc2vZTzw82rqvzbuDT+U1uLNZKJ/AvuBk0='",
    'the loader hash is pinned',
  );
});

test('a site without a path in baseUrl with ads: the script list is untouched', async () => {
  const files = await render('https://example.com/', { ads: true });
  const list = scriptList(files['index.html']);
  assert.ok(list?.some((i) => i.s.startsWith('/assets/gala-')));
  assert.ok(!list?.some((i) => i.s.startsWith('./')));
});

/**
 * @param {string} html a page
 * @returns {Map<string, string[]>} its CSP directives by name
 */
function cspOf(html) {
  const meta =
    /<meta http-equiv="Content-Security-Policy" content="([^"]*)">/.exec(html);
  assert.ok(meta, 'the page carries a CSP');
  return new Map(
    meta[1].split(';').map((directive) => {
      const [name, ...sources] = directive.trim().split(/\s+/);
      return [name, sources];
    }),
  );
}

/**
 * Which CSP directive governs each tag's URL.
 *
 * @param {string} tag one opening tag
 * @param {string} attribute `href` or `src`
 * @returns {string | null} the directive, or `null` for a link that loads nothing
 */
function directiveFor(tag, attribute) {
  const name = /^<([a-z0-9]+)/i.exec(tag)?.[1].toLowerCase();
  if (name === 'script') return 'script-src';
  if (name === 'img') return 'img-src';
  if (name === 'link') {
    const rel = /\srel="([^"]*)"/.exec(tag)?.[1] ?? '';
    if (/\bstylesheet\b/.test(rel)) return 'style-src';
    if (/\b(icon|apple-touch-icon)\b/.test(rel)) return 'img-src';
    return null;
  }
  return attribute === 'data-search-index' ? 'connect-src' : null;
}

test('the error page works at the public address and at the hosting origin: every resource is under the mount or admitted by its own CSP directive', async () => {
  const files = await render(PUBLIC);
  const error = files['404.html'];
  const csp = cspOf(error);
  const origin = new URL(PUBLIC).origin;
  let checked = 0;
  for (const tag of error.match(
    /<(?:link|script|img|[a-z]+ data-search-index)[^>]*>/gi,
  ) ?? []) {
    for (const m of tag.matchAll(/\s(href|src|data-search-index)="([^"]*)"/g)) {
      const directive = directiveFor(tag, m[1]);
      if (directive === null) continue;
      if (/^<link[^>]*rel="(?:canonical|alternate)/.test(tag)) continue;
      const url = new URL(m[2], new URL('no-such-post/deeper/', PUBLIC));
      assert.ok(url.href.startsWith(PUBLIC), `${m[2]} is a public URL`);
      // At the hosting origin the page is on another origin, so the URL is
      // cross-origin there: the page's own CSP must name its origin.
      const sources = csp.get(directive) ?? [];
      assert.ok(
        sources.includes(origin),
        `${directive} admits ${origin} for ${m[2]}`,
      );
      // And at the public address it is same-origin: it resolves in the tree.
      assert.ok(
        resolvesInTree(files, m[2], PUBLIC, PUBLIC) !== false ||
          /assets\/theme\//.test(m[2]),
        `${m[2]} has an output file`,
      );
      checked += 1;
    }
  }
  assert.ok(checked >= 3, 'the page loads a stylesheet, a script and an image');
  // Only the directives the page loads from are widened.
  for (const name of ['default-src', 'media-src', 'frame-src', 'worker-src']) {
    assert.ok(!(csp.get(name) ?? []).includes(origin), `${name} stays closed`);
  }
});

test('the error page CSP is the only one that changes: every other page keeps the baseline policy', async () => {
  const withPath = await render(PUBLIC);
  const without = await render('https://example.com/');
  const baseline = [...cspOf(without['index.html'])];
  for (const [file, html] of Object.entries(withPath)) {
    if (!file.endsWith('.html') || file.startsWith('email/')) continue;
    const policy = [...cspOf(html)];
    if (file === '404.html') {
      assert.notDeepEqual(policy, baseline, 'the error page is widened');
      continue;
    }
    assert.deepEqual(policy, baseline, `${file} keeps the baseline CSP`);
  }
  // A site without a path: the error page carries the baseline, byte for byte.
  assert.deepEqual([...cspOf(without['404.html'])], baseline);
});

test('admitPublicOrigin: adds the origin to the resource directives only, once, in sorted order, and leaves a strict-dynamic script-src alone', () => {
  const page = (/** @type {string} */ policy) =>
    `<meta http-equiv="Content-Security-Policy" content="${policy}">`;
  const out = admitPublicOrigin(
    page(
      "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data:; font-src 'self'; connect-src 'self'",
    ),
    'https://example.com',
  );
  assert.equal(
    out,
    page(
      "default-src 'none'; script-src 'self' https://example.com; style-src 'self' https://example.com; img-src 'self' data: https://example.com; font-src 'self' https://example.com; connect-src 'self'",
    ),
  );
  assert.equal(admitPublicOrigin(out, 'https://example.com'), out);
  const ads = page(
    "script-src 'sha256-x' 'strict-dynamic' https:; style-src 'self'",
  );
  assert.ok(
    admitPublicOrigin(ads, 'https://example.com').includes(
      "script-src 'sha256-x' 'strict-dynamic' https:;",
    ),
  );
  assert.equal(
    admitPublicOrigin('<p>no policy</p>', 'https://example.com'),
    '<p>no policy</p>',
  );
});
