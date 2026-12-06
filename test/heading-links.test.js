/**
 * Heading links: a `#` link at the end of each section heading of a page, named
 * after the section, in the page's language; never in a feed, the email
 * fragment, the search index text or the table of contents text.
 */

import { strict as assert } from 'node:assert';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { test } from 'node:test';

import { renderPublication } from '../src/core/index.js';
import { normalizeAuthoredMarkdown } from '../src/core/internal/content-security.js';
import { GALA_BASE_STYLESHEET_SOURCE } from '../src/core/internal/appearance/base-layer.js';
import { addHeadingLinks } from '../src/core/internal/heading-links.js';
import { getMessages } from '../src/core/internal/messages.js';
import { buildRichFixture } from './helpers/page-kind-fixtures.js';
import {
  createRenderDirectories,
  testProvenance,
} from './helpers/render-fixtures.js';
import { applyCurrentRenderPolicy } from './helpers/schema-fixtures.js';

test('addHeadingLinks: h2 to h6 with an id get a named link, other markup is untouched', () => {
  const body =
    '<h1>Title</h1><h2 id="a-b">A &amp; <em>B</em></h2><p>x</p><h4 id="c">C</h4><h3>No id</h3>';
  const linked = addHeadingLinks(body, 'Link to this section');
  assert.equal(
    linked,
    '<h1>Title</h1>' +
      '<h2 id="a-b">A &amp; <em>B</em> <a class="gala-anchor" href="#a-b" aria-label="Link to this section: A &amp; B">#</a></h2>' +
      '<p>x</p>' +
      '<h4 id="c">C <a class="gala-anchor" href="#c" aria-label="Link to this section: C">#</a></h4>' +
      '<h3>No id</h3>',
  );
  assert.equal(addHeadingLinks('<p>none</p>', 'L'), '<p>none</p>');
});

test('every catalog says the label, and a language that has its own text uses it', () => {
  assert.equal(getMessages('en').headingLinkLabel, 'Link to this section');
  assert.equal(getMessages('de').headingLinkLabel, 'Link zu diesem Abschnitt');
  assert.match(getMessages('ta').headingLinkLabel, /\S/);
});

test('a rendered article has the links; feeds, email fragment, search index and contents do not', async (t) => {
  const input = /** @type {any} */ (await buildRichFixture());
  const { html } = normalizeAuthoredMarkdown(
    '## Alpha heading\n\ntext\n\n## Beta heading\n\ntext\n',
  );
  input.content[0].body = html;
  input.publication.newsletter = {
    mode: 'galascribe',
    title: 'The Weekly',
    text: 'One email a week.',
    emailContent: 'full',
    replyToOwner: true,
  };
  await applyCurrentRenderPolicy(input);
  const { outputDirectory, workDirectory, sourceDirectory, cleanup } =
    await createRenderDirectories();
  t.after(cleanup);
  const { manifest } = await renderPublication(input, {
    outputDirectory,
    workDirectory,
    sourceDirectory,
    provenance: testProvenance(),
  });
  const read = (/** @type {string} */ route) =>
    readFile(path.join(outputDirectory, route), 'utf8');

  const article = await read('fixture-1/first-article/index.html');
  assert.match(
    article,
    /<h2 id="alpha-heading">Alpha heading <a class="gala-anchor" href="#alpha-heading" aria-label="Link to this section: Alpha heading">#<\/a><\/h2>/,
  );
  // The legal pages are the site's own text, as stored.
  const terms = await read('fixture-1/terms/index.html');
  assert.ok(!terms.includes('gala-anchor'));
  // The contents list keeps the plain heading text.
  assert.match(
    article,
    /<li><a href="#alpha-heading" data-toc="alpha-heading">Alpha heading<\/a><\/li>/,
  );

  const checked = [];
  for (const route of manifest.routes) {
    if (
      route.path.includes('/feed/') ||
      route.path.includes('/_gala/email/') ||
      route.path.endsWith('search-index.json')
    ) {
      checked.push(route.path);
      const text = await read(route.path);
      assert.ok(
        !text.includes('gala-anchor'),
        `${route.path} has no heading link`,
      );
      assert.ok(!text.includes('Link to this section'), route.path);
    }
  }
  assert.ok(checked.some((p) => p.includes('/feed/rss.xml')));
  assert.ok(checked.some((p) => p.includes('/feed/atom.xml')));
  assert.ok(checked.some((p) => p.includes('/_gala/email/')));
  assert.ok(checked.some((p) => p.endsWith('search-index.json')));
});

test('the stylesheet shows the link on hover and focus, always on a touch screen at 44px', () => {
  const css = GALA_BASE_STYLESHEET_SOURCE;
  assert.match(css, /\.gala-anchor\s*\{[^}]*opacity:\s*0/u);
  assert.match(
    css,
    /h6\):hover \.gala-anchor, \.gala-anchor:focus-visible\s*\{\s*opacity:\s*1/u,
  );
  const coarse = /@media \(pointer: coarse\) \{\n[\s\S]*?\n\s*\}\n/u.exec(css);
  assert.ok(coarse);
  assert.match(
    coarse[0],
    /\.gala-anchor\s*\{[^}]*min-block-size:\s*2\.75rem[^}]*min-inline-size:\s*2\.75rem[^}]*opacity:\s*1/u,
  );
  // A mouse layout never gets the size or the always-on state.
  assert.ok(
    !/\.gala-anchor\s*\{[^}]*min-block-size/u.test(css.replace(coarse[0], '')),
  );
});
