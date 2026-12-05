/**
 * The tab icon of a site with no brand mark: a generated SVG of the header's
 * initials, a fixed-path asset in the manifest, linked with `rel="icon"`. A
 * brand mark wins exactly as before; no `apple-touch-icon` for the SVG.
 */

import { strict as assert } from 'node:assert';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { test } from 'node:test';

import { renderPublication } from '../src/core/index.js';
import {
  SITE_ICON_PATH,
  renderSiteIconSvg,
} from '../src/core/internal/appearance/site-icon.js';
import { buildTestPng, sha256Of } from './helpers/media-fixtures.js';
import { buildRichFixture } from './helpers/page-kind-fixtures.js';
import {
  createRenderDirectories,
  testProvenance,
} from './helpers/render-fixtures.js';
import { applyCurrentRenderPolicy } from './helpers/schema-fixtures.js';

test('the icon of "Pia\'s Taco Truck" is its initials on a rounded square', () => {
  assert.equal(
    renderSiteIconSvg("Pia's Taco Truck"),
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64"><rect width="64" height="64" rx="14" fill="#1f2933"/><text x="32" y="33" text-anchor="middle" dominant-baseline="central" font-family="system-ui, -apple-system, \'Segoe UI\', Helvetica, Arial, sans-serif" font-size="28" font-weight="700" fill="#ffffff">PT</text></svg>\n',
  );
});

test('one word gives one larger letter; a name with no letter gives a plain square; the letters are escaped', () => {
  assert.match(
    renderSiteIconSvg('quiet'),
    /font-size="34"[^>]*>Q<\/text><\/svg>\n$/,
  );
  for (const name of ['', '   ', '!!', '<&>', '😀 😀']) {
    assert.equal(
      renderSiteIconSvg(name),
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64"><rect width="64" height="64" rx="14" fill="#1f2933"/></svg>\n',
      JSON.stringify(name),
    );
  }
  for (const name of ['Ünal', '日本 語']) {
    const svg = renderSiteIconSvg(name);
    assert.ok(svg.includes('</text>'), name);
    assert.ok(!/<text[^>]*>[^<]*[<&"][^<]*<\/text>/.test(svg), name);
  }
});

/**
 * @param {(buildInput: any) => void} mutate edits the build input
 * @param {Buffer} [png] a source image written as `assets/mark.png`
 * @returns {Promise<{manifest: any, dirs: any, buildInput: any}>} the render
 */
async function render(mutate, png) {
  const buildInput = /** @type {any} */ (await buildRichFixture());
  mutate(buildInput);
  await applyCurrentRenderPolicy(buildInput);
  const dirs = await createRenderDirectories();
  if (png) {
    await mkdir(path.join(dirs.sourceDirectory, 'assets'), { recursive: true });
    await writeFile(path.join(dirs.sourceDirectory, 'assets/mark.png'), png);
  }
  const { manifest } = await renderPublication(buildInput, {
    outputDirectory: dirs.outputDirectory,
    workDirectory: dirs.workDirectory,
    sourceDirectory: dirs.sourceDirectory,
    provenance: testProvenance(),
  });
  return { manifest, dirs, buildInput };
}

test('no brand mark: the file is written, listed in the manifest and linked on every page', async (t) => {
  const { manifest, dirs, buildInput } = await render((input) => {
    input.publication.title = "Pia's Taco Truck";
  });
  t.after(dirs.cleanup);
  const filePath = `fixture-1/${SITE_ICON_PATH}`;
  const bytes = await readFile(path.join(dirs.outputDirectory, filePath));
  assert.equal(bytes.toString('utf8'), renderSiteIconSvg("Pia's Taco Truck"));
  const entry = manifest.assets.find((asset) => asset.path === filePath);
  assert.ok(entry, 'listed in the manifest');
  assert.equal(entry.mediaType, 'image/svg+xml');
  assert.equal(entry.byteLength, String(bytes.byteLength));
  assert.equal(entry.immutable, false);
  assert.equal(buildInput.basePath, '/fixture-1');
  let pages = 0;
  for (const route of manifest.routes) {
    if (!route.path.endsWith('.html')) continue;
    const html = await readFile(
      path.join(dirs.outputDirectory, route.path),
      'utf8',
    );
    pages += 1;
    assert.ok(
      html.includes(
        `<link rel="icon" href="/${filePath}" type="image/svg+xml">`,
      ),
      route.path,
    );
    assert.ok(!html.includes('apple-touch-icon'), route.path);
    assert.ok(!html.includes('data:image'), route.path);
  }
  assert.ok(pages > 3);
});

test('a brand mark wins exactly as before: no generated file, no generated link', async (t) => {
  const png = buildTestPng(64, 64);
  const { manifest, dirs } = await render((input) => {
    input.appearance.brandMark = {
      path: 'assets/mark.png',
      sourceDigest: sha256Of(png),
    };
  }, png);
  t.after(dirs.cleanup);
  assert.ok(
    !manifest.assets.some((asset) =>
      asset.path.endsWith('gala-site-icon-v1.svg'),
    ),
  );
  const home = await readFile(
    path.join(dirs.outputDirectory, 'fixture-1/index.html'),
    'utf8',
  );
  assert.ok(!home.includes('gala-site-icon'));
  assert.match(home, /<link rel="icon" href="[^"]+" type="image\/png">/);
});
