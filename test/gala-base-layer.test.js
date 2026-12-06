/**
 * TPL-H2/TPL-H3/TPL-M7 acceptance tests: contract 3.0.0 publishes a closed
 * pseudo-class catalog, and every rendered page carries a template-owned
 * `gala-base` stylesheet, linked before any theme stylesheet, whose own
 * first line declares the fixed cascade-layer order.
 */

import { strict as assert } from 'node:assert';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { test } from 'node:test';

import { renderPublication } from '../src/core/index.js';
import {
  FUNCTIONAL_PSEUDO_KEYWORD_ARGUMENTS,
  ORDERED_LAYERS,
  PSEUDO_CLASSES,
  buildTemplateStylingContract,
} from '../src/core/internal/appearance/styling-contract.js';
import {
  GALA_BASE_STYLESHEET_PATH,
  GALA_BASE_STYLESHEET_SOURCE,
} from '../src/core/internal/appearance/base-layer.js';
import {
  createRenderDirectories,
  testProvenance,
} from './helpers/render-fixtures.js';
import { loadCanonicalBuildInput } from './helpers/schema-fixtures.js';

test('contract 4.1.0 publishes the closed five-member pseudo-class catalog', () => {
  const contract = buildTemplateStylingContract();
  assert.deepEqual(contract.pseudoClasses, [...PSEUDO_CLASSES]);
  assert.deepEqual(
    [...PSEUDO_CLASSES].sort(),
    ['active', 'disabled', 'focus-visible', 'hover', 'visited'].sort(),
  );
  assert.deepEqual(contract.composition.functionalPseudoKeywordArguments, [
    ...FUNCTIONAL_PSEUDO_KEYWORD_ARGUMENTS,
  ]);
  assert.equal(contract.contractVersion, '4.1.0');
});

test('the gala-base stylesheet source declares the fixed layer order as its own first line', () => {
  assert.equal(
    GALA_BASE_STYLESHEET_SOURCE.startsWith(
      `@layer ${ORDERED_LAYERS.join(', ')};`,
    ),
    true,
  );
  assert.equal(ORDERED_LAYERS[0], 'gala-base');
});

test('every rendered page links the gala-base stylesheet before any theme stylesheet, and the file exists', async () => {
  const buildInput = await loadCanonicalBuildInput();
  const { outputDirectory, workDirectory, sourceDirectory, cleanup } =
    await createRenderDirectories();
  try {
    const { manifest } = await renderPublication(buildInput, {
      outputDirectory,
      workDirectory,
      sourceDirectory,
      themeDirectory: path.resolve(
        import.meta.dirname,
        'fixtures/theme-fixture-full',
      ),
      provenance: testProvenance(),
    });
    const route = manifest.routes.find((r) => r.routeClass === 'html');
    const html = await readFile(path.join(outputDirectory, route.path), 'utf8');

    const baseIndex = html.indexOf('gala-base-v1.css');
    const themeIndex = html.indexOf('assets/theme/tokens.css');
    assert.ok(baseIndex !== -1, 'gala-base stylesheet link must be present');
    assert.ok(themeIndex !== -1, 'theme stylesheet link must be present');
    assert.ok(
      baseIndex < themeIndex,
      'gala-base <link> must precede every theme <link>',
    );

    const baseAsset = manifest.assets.find((a) =>
      a.path.endsWith(GALA_BASE_STYLESHEET_PATH),
    );
    assert.ok(baseAsset, 'gala-base manifest asset row must exist');
    const bytes = await readFile(path.join(outputDirectory, baseAsset.path));
    assert.equal(bytes.toString('utf8'), GALA_BASE_STYLESHEET_SOURCE);
  } finally {
    await cleanup();
  }
});

test('the gala-base stylesheet sets a real, paintable focus ring (outline-style, not just color/width)', () => {
  assert.match(
    GALA_BASE_STYLESHEET_SOURCE,
    /:focus-visible\s*\{[^}]*outline-style:\s*solid/,
  );
});

test('the anchor reset does not outrank link component colors', () => {
  assert.match(
    GALA_BASE_STYLESHEET_SOURCE,
    /\[data-gala-publication-root\] :where\(a\)\s*\{[^}]*color:\s*inherit/u,
  );
  assert.doesNotMatch(
    GALA_BASE_STYLESHEET_SOURCE,
    /\[data-gala-publication-root\] a\s*\{/u,
  );
});

test('base stylesheet: the language switcher and chips override theme chip tokens on the element', () => {
  const css = GALA_BASE_STYLESHEET_SOURCE;
  assert.match(css, /\.g-lang-chip\s*\{[^}]*--gala-label-transform:\s*none/u);
  assert.match(css, /\.g-lang-chip\s*\{[^}]*--gala-chip-pad:/u);
  assert.match(css, /\.g-lang-switch\s*\{[^}]*display:\s*inline-flex/u);
  assert.match(css, /\.g-lang-switch \.g-lang-chip\[aria-current\]/u);
  assert.match(css, /a\.g-lang-chip:hover/u);
  assert.doesNotMatch(
    css,
    /\.g-lang-chip\s*\{[^}]*text-transform:\s*(?!\s|none)/u,
  );
});

test('base stylesheet: stand-alone links reach 44px on a touch screen, prose links do not', () => {
  const css = GALA_BASE_STYLESHEET_SOURCE;
  const block =
    /@media \(pointer: coarse\) \{\n\.g-footer-col a[\s\S]*?\n\}/u.exec(css);
  assert.ok(block, 'a coarse-pointer rule names the footer links');
  for (const selector of [
    '.g-footer-col a',
    '.g-footer-legal a',
    '.g-footer-legal .g-consent-open',
    '.g-footer-base a',
    '.g-byline-text a',
    '.g-author-name a',
  ]) {
    assert.ok(block[0].includes(selector), selector);
  }
  assert.match(block[0], /min-block-size:\s*2\.75rem/u);
  // The breadcrumb links, the Archive link, card titles and the search button.
  for (const selector of [
    '.g-crumbs a',
    '.g-more',
    '.g-card-link',
    '.g-search-btn',
  ]) {
    assert.ok(block[0].includes(selector), selector);
  }
  // A mouse sees no change: the sizes live only inside the coarse-pointer block.
  assert.ok(
    !/\.g-(crumbs a|more|card-link)\b[^{]*\{[^}]*min-block-size/u.test(
      css.replace(block[0], ''),
    ),
  );
  assert.doesNotMatch(block[0], /\.g-prose/u);
});

test('base stylesheet: the brand link and the header buttons (menu, search, appearance) reach 44px on a touch screen, a mouse layout keeps its sizes', () => {
  const css = GALA_BASE_STYLESHEET_SOURCE;
  const block =
    /@media \(pointer: coarse\) \{\n\.g-footer-col a[\s\S]*?\n\}/u.exec(css);
  assert.ok(block, 'the coarse-pointer rule exists');
  const heights = /([^{}]+)\{\s*min-block-size:\s*2\.75rem;\s*\}/gu;
  const sized = [...block[0].matchAll(heights)].map((m) => m[1]);
  for (const selector of ['.g-brand', '.g-icon-btn', '.g-menu summary']) {
    assert.ok(
      sized.some((list) => list.split(',').some((s) => s.trim() === selector)),
      `${selector} gets a 44px height on a touch screen`,
    );
  }
  assert.match(
    block[0],
    /\.g-icon-btn,\s*\.g-menu summary,\s*\.g-actions \.g-search-btn\s*\{\s*min-inline-size:\s*2\.75rem/u,
  );
  // A mouse sees no change: the sizes live only inside the coarse-pointer block.
  const mouse = css.replace(block[0], '');
  assert.match(
    mouse,
    /\.g-icon-btn \{\s*display: inline-grid;[^}]*width: 2\.5rem; height: 2\.5rem/u,
  );
  assert.match(
    mouse,
    /\.g-menu summary \{[^}]*width: 2\.5rem; height: 2\.5rem/u,
  );
  assert.match(mouse, /\.g-search-btn \{[^}]*height: 2\.5rem/u);
  assert.ok(!/\.g-(brand|icon-btn)\b[^{]*\{[^}]*min-block-size/u.test(mouse));
  assert.ok(!/\.g-menu summary[^{]*\{[^}]*min-block-size/u.test(mouse));
});
