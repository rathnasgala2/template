/**
 * The reading view's page side (the Reader composition's book article
 * layout): the markup of a book article, the script and Literata written once
 * with manifest rows, the sentences on the script's own tag, no new
 * styling-contract hook, and every other page, feed and email unchanged. The
 * tests that render a whole site with a reader theme are skipped until the
 * installed schemas package admits the composition.
 */

import { strict as assert } from 'node:assert';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { test } from 'node:test';

import {
  GALA_READER_COMPONENT_CSS,
  GALA_READER_STYLESHEET_SOURCE,
} from '../src/core/internal/appearance/reader-layer.js';
import {
  COMPONENT_CLASS_GROUPS,
  buildTemplateStylingContract,
} from '../src/core/internal/appearance/styling-contract.js';
import { getMessages } from '../src/core/internal/messages.js';
import { CATALOGS } from '../src/core/internal/messages/registry.js';
import { buildGeneratedPages } from '../src/core/internal/page-kinds.js';
import { loadSitePolicyDefaults } from '../src/core/internal/policy-defaults-node.js';
import {
  READER_FONTS,
  READER_SCRIPT_PATH,
} from '../src/core/internal/reader-assets.js';
import {
  PERSONAL_COMPOSITION,
  READER_COMPOSITION,
  assertSupportedComposition,
} from '../src/core/internal/template-composition.js';
import { render, setBody } from './helpers/body-render.js';
import { buildRichFixture } from './helpers/page-kind-fixtures.js';
import {
  NEEDS_SCHEMAS_3_69,
  NEEDS_SCHEMAS_MEDIA_COLOR,
  renderReaderSite,
} from './helpers/reader-fixtures.js';

const FIRST = 'fixture-1/first-article/index.html';
const SCRIPT_PATH = `fixture-1/${READER_SCRIPT_PATH}`;
const SOURCE_FILE = path.resolve(
  import.meta.dirname,
  '../src/modules/interactions/browser/gala-reader.js',
);
const BODY =
  'Opening words.[^1]\n\n## First chapter\n\nChapter text.\n\n```pagebreak\n```\n\nAfter the marker.\n\n[^1]: The footnote.\n';

/**
 * @param {unknown} composition the composition to render with
 * @returns {Promise<any[]>} the generated pages of the rich fixture
 */
async function generated(composition) {
  const input = /** @type {any} */ (await buildRichFixture());
  return buildGeneratedPages(input, {
    getMessages,
    loadPolicyDefaults: loadSitePolicyDefaults,
    pageBody: (/** @type {string} */ body) => body,
    composition,
  });
}

test('the reader composition is admitted and leaves the published styling contract alone', () => {
  assert.equal(
    assertSupportedComposition({ ...READER_COMPOSITION }),
    READER_COMPOSITION,
  );
  assert.equal(READER_COMPOSITION.articleLayout, 'book');
  assert.equal(READER_COMPOSITION.homeLayout, 'library');
  assert.equal(READER_COMPOSITION.listingLayout, 'library');
  const hooks = JSON.stringify(buildTemplateStylingContract());
  assert.ok(!hooks.includes('reader'), 'no reader hook is published');
  assert.ok(!hooks.includes('"book"'), 'no book hook is published');
  assert.ok(
    !Object.values(COMPONENT_CLASS_GROUPS)
      .flat()
      .some((name) => name.startsWith('g-reader')),
  );
});

test('a book article is the title, a quiet byline and the post, with every other region after it', async () => {
  const pages = await generated({ ...READER_COMPOSITION });
  const article = pages.find(
    (page) => page.kind === 'article' && page.title === 'First article',
  );
  assert.ok(article);
  const html = article.bodyHtml;
  assert.ok(
    html.startsWith(
      '<article class="g-article" data-gala-article-layout="book" data-path="/fixture-1/first-article/"><section><div class="g-wrap g-article-head"><h1>First article</h1><p class="g-dek">',
    ),
  );
  assert.ok(!html.includes('g-breadcrumb'), 'no breadcrumbs');
  assert.ok(!html.includes('g-progress'), 'no progress bar');
  assert.ok(!html.includes('g-toc'), 'no contents rail');
  assert.ok(!html.includes('g-article-meta'), 'no byline card or share');
  // The tags are after the post, in the foot the reading view keeps for its end.
  assert.ok(
    html.indexOf('g-tags') >
      html.indexOf('</div></div><div class="g-wrap g-article-foot">'),
  );
  // Other layouts keep their own structure.
  const other = (await generated({ ...PERSONAL_COMPOSITION })).find(
    (page) => page.kind === 'article' && page.title === 'First article',
  );
  assert.ok(!other.bodyHtml.includes('data-gala-article-layout="book"'));
  assert.ok(other.bodyHtml.includes('g-article-meta'));
});

test('the catalogs hold every sentence the reading view puts on its tag', () => {
  const keys = [
    'readerTextSizeLabel',
    'readerTextScreenLabel',
    'readerScreenLabel',
    'readerPaperLabel',
    'readerCommentsLabel',
    'readerContentsLabel',
    'bookOpenLabel',
    'bookReadAgainLabel',
    'bookBackToLabel',
    'bookNextStoryLabel',
    'bookTheEndLabel',
    'bookByLabel',
    'bookMinutesLeftLabel',
    'bookNightLabel',
    'bookWhiteLabel',
    'bookGoToPageLabel',
    'bookPickPageLabel',
    'bookCloseLabel',
    'bookCoverLabel',
    'bookConversationLabel',
  ];
  for (const [tag, catalog] of Object.entries(CATALOGS)) {
    for (const key of keys) {
      assert.match(
        String(
          typeof catalog[key] === 'function'
            ? /** @type {(a: string) => string} */ (catalog[key])('{x}')
            : catalog[key],
        ),
        /\S/,
        `${tag}.${key}`,
      );
    }
  }
});

test('the base stylesheet sets Literata with swap and one unicode-range per subset, in the base layer', () => {
  assert.equal(READER_FONTS.length, 12);
  const css = GALA_READER_STYLESHEET_SOURCE;
  assert.equal(css.match(/@font-face/g)?.length, 12);
  assert.equal(css.match(/font-display: swap/g)?.length, 12);
  assert.equal(css.match(/unicode-range: U\+/g)?.length, 12);
  for (const font of READER_FONTS) assert.ok(css.includes(font.output));
  assert.ok(!/url\(\s*["']?https?:/.test(css));
  assert.match(css, /article\[data-gala-article-layout="book"\]/);
  assert.match(css, /@media \(scripting: enabled\)/);
  assert.match(css, /@media print\s*\{\s*html\[data-gala-reader\]/);
});

test(
  'a book article links the reading script once, not the pages script, with its sentences on the tag',
  { skip: NEEDS_SCHEMAS_3_69 },
  async () => {
    const site = await renderReaderSite(BODY);
    try {
      const page = await site.read(FIRST);
      assert.match(
        page,
        /<script src="\/fixture-1\/assets\/gala-reader-v1\.js" defer data-gala-reader-script data-reader-previous="Previous" data-reader-next="Next" data-reader-status="Page \{current\} of \{total\}"/,
      );
      assert.equal(page.match(/data-gala-reader-script/g)?.length, 1);
      // The page's first frame waits for the script: the book, not the article.
      assert.match(
        page,
        /<script src="[^"]*gala-reader-v1\.js" defer data-gala-reader-script [^>]* blocking="render"><\/script>/,
      );
      assert.ok(!page.includes('gala-pages'), 'the reader owns page breaks');
      assert.match(page, /data-reader-open="Open the story"/);
      assert.match(page, /data-reader-back-to="Back to \{site\}"/);
      assert.match(page, /data-reader-minutes="About \{minutes\} min left"/);
      assert.ok(!/data-reader-turn-hint/.test(page), 'no turn hint line');
      assert.match(page, /script-src 'self'; /);
      assert.ok(!/unsafe-inline|unsafe-eval/.test(page));
      // The whole post is in the document.
      for (const text of [
        'First article',
        'Opening words.',
        'First chapter',
        'Chapter text.',
        'After the marker.',
        'The footnote.',
      ]) {
        assert.ok(page.includes(text), text);
      }
      assert.ok(
        page.includes(
          '<figure class="g-pagebreak" data-gala-block="pagebreak"></figure>',
        ),
      );
    } finally {
      await site.cleanup();
    }
  },
);

test(
  'the script and the fonts are written once, each with a manifest row, under 400 KB of fonts',
  { skip: NEEDS_SCHEMAS_3_69 },
  async () => {
    const site = await renderReaderSite(BODY);
    try {
      const rows = site.manifest.assets.filter((/** @type {any} */ a) =>
        /gala-reader|\/fonts\//.test(a.path),
      );
      assert.equal(rows.length, 2 + READER_FONTS.length);
      const sheet = rows.find(
        (/** @type {any} */ r) =>
          r.path === 'fixture-1/assets/gala-reader-v1.css',
      );
      assert.equal(sheet.mediaType, 'text/css; charset=utf-8');
      assert.equal(
        await site.read('fixture-1/assets/gala-reader-v1.css'),
        GALA_READER_STYLESHEET_SOURCE,
      );
      const script = rows.find(
        (/** @type {any} */ r) => r.path === SCRIPT_PATH,
      );
      assert.equal(script.mediaType, 'application/javascript; charset=utf-8');
      assert.equal(
        await site.read(SCRIPT_PATH),
        await readFile(SOURCE_FILE, 'utf8'),
      );
      let total = 0;
      for (const font of READER_FONTS) {
        const row = rows.find((/** @type {any} */ r) =>
          r.path.endsWith(font.output),
        );
        assert.ok(row, font.output);
        assert.equal(row.mediaType, 'font/woff2');
        const bytes = await site.readBytes(row.path);
        assert.equal(row.byteLength, String(bytes.byteLength));
        assert.equal(bytes.subarray(0, 4).toString(), 'wOF2');
        total += bytes.byteLength;
      }
      assert.ok(total < 400 * 1024, `fonts are ${total} bytes`);
    } finally {
      await site.cleanup();
    }
  },
);

test(
  'a reader site adds no styling-contract class, and the home page, a tag page and the feeds carry none of the reading view',
  { skip: NEEDS_SCHEMAS_3_69 },
  async () => {
    const site = await renderReaderSite(BODY);
    try {
      const published = new Set(Object.values(COMPONENT_CLASS_GROUPS).flat());
      const page = await site.read(FIRST);
      const classes = new Set(
        [...page.matchAll(/class="([^"]+)"/g)].flatMap((m) =>
          m[1].split(/\s+/),
        ),
      );
      for (const name of classes) {
        if (!name.startsWith('g-')) continue;
        assert.ok(
          published.has(name) ||
            new RegExp(`\\.${name}(?![a-z0-9-])`).test(
              GALA_READER_STYLESHEET_SOURCE,
            ),
          `${name} is published or styled`,
        );
      }
      assert.ok(![...classes].some((name) => name.startsWith('g-reader')));
      for (const other of ['fixture-1/index.html']) {
        const html = await site.read(other);
        assert.ok(!html.includes('gala-reader-v1.js'), other);
        assert.ok(
          !html.includes(
            '<article class="g-article" data-gala-article-layout="book"',
          ),
          other,
        );
      }
      for (const route of site.manifest.routes.filter((/** @type {any} */ r) =>
        /\.(xml|json)$/.test(r.path),
      )) {
        const text = await site.read(route.path);
        assert.ok(!text.includes('g-reader'), route.path);
        assert.ok(!text.includes('data-gala-article-layout'), route.path);
      }
    } finally {
      await site.cleanup();
    }
  },
);

test('a page of another layout links none of the reading view and writes none of its files', async () => {
  const site = await render((input, dir) => setBody(input, dir, 0, BODY, []));
  try {
    const page = await site.read(FIRST);
    assert.ok(!page.includes('gala-reader'));
    assert.ok(!page.includes('data-gala-article-layout="book"'));
    assert.ok(
      !site.manifest.assets.some((/** @type {any} */ a) =>
        /gala-reader|\/fonts\//.test(a.path),
      ),
    );
    // A paged post of another layout still links the pages script.
    assert.ok(page.includes('gala-pages-v1.js'));
  } finally {
    await site.cleanup();
  }
});

test('the reading text is set in Literata, headings in Bagel Fat One and labels in Figtree', () => {
  const css = GALA_READER_STYLESHEET_SOURCE;
  const rule = (/** @type {string} */ selector) => {
    const start = css.indexOf(`${selector} {`);
    assert.ok(start >= 0, selector);
    return css.slice(start, css.indexOf('}', start));
  };
  assert.match(rule('.g-reader-txt'), /font: [^;]*var\(--text\)/);
  assert.match(css, /--text: Literata, Georgia, "Times New Roman", serif/);
  assert.match(
    css,
    /--display: "Bagel Fat One", Figtree, system-ui, sans-serif/,
  );
  assert.match(css, /--ui: Figtree, system-ui, sans-serif/);
  assert.match(rule('.g-reader-scene h1'), /var\(--display\)/);
  assert.match(rule('div.g-lib'), /font-family:\s*Literata/);
  assert.match(rule('div.g-lib-head'), /font-family:\s*var\(--gala-font-ui\)/);
  assert.match(rule('.g-lib-meta'), /font-family:\s*var\(--gala-font-ui\)/);
  assert.match(rule('.g-lib-state'), /font-family:\s*var\(--gala-font-ui\)/);
});

test('the reader stylesheet names only known tokens or its own; no address, and the library part holds no colour literal', async () => {
  const { GALA_BASE_DEFAULT_TOKEN_KEYS } =
    await import('../src/core/internal/appearance/base-layer.js');
  const known = new Set(
    GALA_BASE_DEFAULT_TOKEN_KEYS.map((key) => `--gala-${key}`),
  );
  const css = GALA_READER_STYLESHEET_SOURCE;
  const own =
    /^--(gala-reader-[a-z]+|paper|ink|mid|soft|text|ui|display|gx|z|t|f|fs|cl|cw|ct|ch|l|b|gw)$/;
  const names = [...css.matchAll(/var\(\s*(--[a-z0-9-]+)/g)].map((m) => m[1]);
  assert.ok(names.length > 50);
  assert.deepEqual(
    [...new Set(names)].filter((name) => !known.has(name) && !own.test(name)),
    [],
  );
  // The picture book keeps the approved design's own greys; the library keeps tokens.
  const library = GALA_READER_COMPONENT_CSS.slice(
    GALA_READER_COMPONENT_CSS.indexOf('the library (the Reader'),
  );
  assert.ok(
    !/#[0-9a-fA-F]{3,8}\b/.test(
      library
        .replace(/html\[data-gala-screen[^}]*\}/g, '')
        .replace(/p\.g-lib-site[^}]*\}/g, ''),
    ),
    'no hex colour in the library part',
  );
  assert.ok(
    css.trimStart().startsWith('@font-face'),
    'the font rules come first',
  );
  assert.match(css, /@layer gala-base \{/);
  assert.ok(!/url\(\s*["']?https?:/.test(css), 'nothing from another origin');
});

test('the book head prints the description as a subtitle between the title and the byline, and no empty element without one', async () => {
  const build = async (/** @type {string | undefined} */ description) => {
    const input = /** @type {any} */ (await buildRichFixture());
    const first = input.content.find(
      (/** @type {any} */ r) => r.frontmatter.slug === 'first-article',
    );
    first.frontmatter.description = description;
    const pages = await buildGeneratedPages(input, {
      getMessages,
      loadPolicyDefaults: loadSitePolicyDefaults,
      pageBody: (/** @type {string} */ body) => body,
      composition: { ...READER_COMPOSITION },
    });
    return pages.find(
      (page) => page.kind === 'article' && page.title === 'First article',
    ).bodyHtml;
  };
  const withIt = await build('A <b>quiet</b> tale');
  assert.ok(
    withIt.includes(
      '<h1>First article</h1><p class="g-subtitle">A &lt;b&gt;quiet&lt;/b&gt; tale</p><p class="g-dek">',
    ),
  );
  const without = await build(undefined);
  assert.ok(!without.includes('g-subtitle'));
  const blank = await build('');
  assert.ok(!blank.includes('g-subtitle'));
});

test('the reader stylesheet hides the static notice while the book is on, mirrors for right to left and has no column reader left', () => {
  const css = GALA_READER_STYLESHEET_SOURCE.replace(/\s+/g, ' ');
  assert.match(css, /\.g-article-head \.g-subtitle ?\{/);
  assert.match(
    css,
    /html\[data-gala-reader="on"\] \[data-gala-static-notice\] ?\{ ?display: none/,
  );
  assert.match(
    css,
    /\.g-reader-rtl \.g-reader-keys > button svg \{ transform: scaleX\(-1\)/,
  );
  assert.match(css, /@media \(prefers-reduced-motion: reduce\)/);
  assert.ok(!/turn-hint|g-reader-hint|g-reader-flow/.test(css));
});

test('the reader stylesheet leaves it to the script which scene shows, gates every hover, and keeps taps from selecting', () => {
  const css = GALA_READER_STYLESHEET_SOURCE.replace(/\s+/g, ' ');
  const scene = /\.g-reader-scene, \.g-reader-ghost \{([^}]*)\}/.exec(css);
  assert.ok(scene, 'the scene rule');
  assert.match(scene[1], /visibility: hidden/);
  assert.ok(
    !/transition|animation|opacity/.test(scene[1]),
    'a scene has no fade of its own',
  );
  assert.ok(
    css.includes(
      '.g-reader-scene.on, .g-reader-leaving { visibility: visible; }',
    ),
  );
  assert.ok(
    css.includes(
      '.g-reader-scene:not(.on), .g-reader-scene:not(.on) *, .g-reader-ghost, .g-reader-ghost * { pointer-events: none !important; }',
    ),
  );
  // Every :hover rule sits inside the hover query: a tap leaves none stuck.
  const outside = css.replace(
    /@media \(hover: hover\) and \(pointer: fine\) \{ [^{}]*\{[^{}]*\} \}/g,
    '',
  );
  assert.ok(!/:hover/.test(outside), 'a hover rule outside the hover query');
  assert.match(
    css,
    /\.g-reader \{[^}]*user-select: none;[^}]*-webkit-touch-callout: none;/,
  );
  assert.match(css, /\.g-reader-txt \{[^}]*user-select: text;/);
  assert.ok(
    css.includes(
      '.g-reader-rapid .g-reader-txt, .g-reader-ghost .g-reader-txt { -webkit-user-select: none; user-select: none; }',
    ),
  );
  assert.match(css, /div\.g-lib \{[^}]*user-select: none;/);
  assert.ok(
    css.includes(
      '@media (prefers-reduced-motion: no-preference) { @view-transition { navigation: auto; } }',
    ),
  );
  // A page of the reader shows nothing of the plain page before its script ran.
  assert.match(
    css,
    /@media \(scripting: enabled\) \{ html:not\(\[data-gala-reader\]\)[^{]*\{ background-color/,
  );
  assert.match(
    css,
    /body:has\(\.g-library\) > \* \{ visibility: hidden; animation: g-library-late 0s linear 3s forwards; \}/,
  );
});

test('the reader layer greys covers and pictures only through the media-filter token (the base layer defaults it to none, so no fallback applies)', () => {
  const css = GALA_READER_STYLESHEET_SOURCE.replace(/\s+/g, ' ');
  assert.ok(!/filter: grayscale/.test(css), 'no bare grayscale left');
  for (const selector of ['.g-cover img', '.g-lib-cover img']) {
    assert.ok(
      css.includes(
        `${selector} { width: 100%; height: 100%; object-fit: cover; display: block; filter: var(--gala-media-filter); }`,
      ),
      selector,
    );
  }
  assert.ok(css.includes('.g-reader img { filter: var(--gala-media-filter);'));
  assert.ok(css.includes('.g-reader-pic.g-video img { filter: none; }'));
});

test(
  'a site with mediaColor original links a palette sheet with the two tokens as none; without the key it does not',
  { skip: NEEDS_SCHEMAS_3_69 || NEEDS_SCHEMAS_MEDIA_COLOR },
  async () => {
    /**
     * @param {unknown} mediaColor the appearance key
     * @returns {Promise<string>} the linked palette sheet
     */
    const palette = async (mediaColor) => {
      const site = await renderReaderSite(BODY, (input) => {
        if (mediaColor) input.appearance.mediaColor = mediaColor;
      });
      try {
        const href =
          /href="[^"]*(assets\/gala-palette-[0-9a-f]{12}\.css)"/.exec(
            await site.read(FIRST),
          );
        assert.ok(href, 'the palette sheet is linked');
        return await site.read(`fixture-1/${href[1]}`);
      } finally {
        await site.cleanup();
      }
    };
    assert.ok(!(await palette(undefined)).includes('media-filter'));
    assert.ok(!(await palette('theme')).includes('media-filter'));
    assert.ok(
      (await palette('original')).includes('--gala-media-filter: none;'),
    );
  },
);
