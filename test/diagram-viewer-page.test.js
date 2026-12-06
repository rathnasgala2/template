/**
 * The diagram viewer's page side: a drawn diagram is two links to its own SVG
 * files (so a tap works with no script); the viewer script
 * (`assets/gala-diagram-v1.js`) is linked, written and listed in the manifest
 * on exactly the pages and builds that hold a drawn diagram, with its
 * sentences on its own tag; the CSP is unchanged; every catalog carries the
 * five sentences; the script-created classes are published.
 */

import { strict as assert } from 'node:assert';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { test } from 'node:test';

import { GALA_BASE_COMPONENT_CSS } from '../src/core/internal/appearance/base-layer.js';
import { COMPONENT_CLASS_GROUPS } from '../src/core/internal/appearance/styling-contract.js';
import { CATALOGS } from '../src/core/internal/messages/registry.js';
import { render, setBody } from './helpers/body-render.js';

const FLOW = 'graph TD\n  A[Start] --> B{Ok?}';
const FIRST = 'fixture-1/first-article/index.html';
const SCRIPT_PATH = 'fixture-1/assets/gala-diagram-v1.js';
const SOURCE_FILE = path.resolve(
  import.meta.dirname,
  '../src/modules/interactions/browser/gala-diagram.js',
);

/**
 * @param {string} source Mermaid source
 * @returns {Promise<Awaited<ReturnType<typeof render>>>} a build of a post
 */
const build = (source) =>
  render((input, dir) =>
    setBody(input, dir, 0, `Intro.\n\n\`\`\`mermaid\n${source}\n\`\`\`\n`, []),
  );

test('a drawn diagram is two links to its own files, and the script rides on that page only', async () => {
  const site = await build(FLOW);
  try {
    const page = await site.read(FIRST);
    const links = [
      ...page.matchAll(
        /<a href="(\/fixture-1\/assets\/media\/[0-9a-f]{64}\/diagram-(light|dark)\.svg)"><img src="\1"/g,
      ),
    ];
    assert.deepEqual(
      links.map((m) => m[2]),
      ['light', 'dark'],
    );
    const tag =
      /<script src="\/fixture-1\/assets\/gala-diagram-v1\.js" defer data-gala-diagram-script data-diagram-open="Open diagram" data-diagram-close="Close" data-diagram-zoom-in="Zoom in" data-diagram-zoom-out="Zoom out" data-diagram-fit="Fit to screen"><\/script>/;
    assert.match(page, tag);
    assert.equal(page.match(/data-gala-diagram-script/g)?.length, 1);
    // The page's CSP is the one every page has: same-origin scripts only.
    assert.match(page, /script-src 'self'; /);
    assert.ok(!/unsafe-inline|unsafe-eval/.test(page));
    for (const other of ['fixture-1/index.html']) {
      assert.ok(
        !(await site.read(other)).includes('gala-diagram'),
        `${other} has no diagram script`,
      );
    }
    const row = site.manifest.assets.find(
      (/** @type {any} */ a) => a.path === SCRIPT_PATH,
    );
    assert.equal(row.mediaType, 'application/javascript; charset=utf-8');
    assert.equal(row.immutable, false);
    const written = await readFile(
      path.join(site.outputDirectory, SCRIPT_PATH),
      'utf8',
    );
    assert.equal(written, await readFile(SOURCE_FILE, 'utf8'));
    assert.equal(row.byteLength, String(Buffer.byteLength(written)));
    // The script reaches the network for nothing and builds no markup from text.
    assert.ok(
      !/fetch\(|XMLHttpRequest|sendBeacon|eval\(|document\.write/.test(written),
    );
  } finally {
    await site.cleanup();
  }
});

test('no drawn diagram (none, or one that stays code) means no script and no manifest row', async () => {
  for (const source of [
    'gantt\n  title T\n  section S\n  A :a1, 2024-01-01, 3d',
  ]) {
    const site = await build(source);
    try {
      assert.ok(!(await site.read(FIRST)).includes('gala-diagram'));
      assert.ok(
        !site.manifest.assets.some((/** @type {any} */ a) =>
          a.path.includes('gala-diagram'),
        ),
      );
    } finally {
      await site.cleanup();
    }
  }
  const plain = await render((input, dir) =>
    setBody(input, dir, 0, 'Just text.\n', []),
  );
  try {
    assert.ok(!(await plain.read(FIRST)).includes('gala-diagram'));
  } finally {
    await plain.cleanup();
  }
});

test('every catalog has the five viewer sentences, and the script creates no class', async () => {
  for (const [tag, catalog] of Object.entries(CATALOGS)) {
    for (const key of [
      'diagramOpenLabel',
      'diagramCloseLabel',
      'diagramZoomInLabel',
      'diagramZoomOutLabel',
      'diagramFitLabel',
    ]) {
      assert.match(String(catalog[key]), /\S/, `${tag} ${key}`);
    }
  }
  // The script creates no class of its own: the block's own class, outside
  // the styling contract, and structural CSS scoped by element name.
  const script = await readFile(SOURCE_FILE, 'utf8');
  assert.ok(!/g-diagram-/.test(script));
  assert.deepEqual(
    [...script.matchAll(/className = '([^']*)'/g)].map((m) => m[1]),
    ['g-diagram'],
  );
  assert.ok(
    !Object.values(COMPONENT_CLASS_GROUPS).flat().includes('g-diagram'),
  );
  assert.ok(!/(?<![\w-])\.g-diagram[ ,{:[>]/.test(GALA_BASE_COMPONENT_CSS));
  assert.ok(!/g-diagram-/.test(GALA_BASE_COMPONENT_CSS));
  // Touch targets, and the motion and scroll rules the viewer relies on.
  assert.match(
    GALA_BASE_COMPONENT_CSS,
    /min-width: 2\.75rem; height: 2\.75rem/,
  );
  assert.match(
    GALA_BASE_COMPONENT_CSS,
    /touch-action: none; user-select: none/,
  );
  assert.match(
    GALA_BASE_COMPONENT_CSS,
    /:root:has\(dialog\.g-diagram\[open\]\) \{ overflow: hidden; \}/,
  );
  assert.match(
    GALA_BASE_COMPONENT_CSS,
    /@media \(prefers-reduced-motion: reduce\) \{ dialog\.g-diagram/,
  );
});
