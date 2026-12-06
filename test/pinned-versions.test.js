import { strict as assert } from 'node:assert';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { test } from 'node:test';

import { TEMPLATE_PACKAGE_VERSION } from '../src/core/index.js';
import { satisfiesTemplateRange } from '../src/core/internal/semver-range.js';
import {
  TEMPLATE_STYLING_CONTRACT_TEMPLATE_VERSION,
  TEMPLATE_STYLING_CONTRACT_VERSION,
} from '../src/core/internal/appearance/styling-contract.js';

const REPO_ROOT = path.resolve(import.meta.dirname, '..');

const EXACT_PINS = {
  '@11ty/eleventy': '3.1.6',
  '@11ty/eleventy-plugin-syntaxhighlight': '5.0.2',
  'markdown-it': '14.3.3',
  'markdown-it-footnote': '4.0.0',
  // The grammar library the owned highlighter imports directly
  // (`internal/prism-grammars.js`); the version the syntax-highlight plugin
  // above resolved before the direct import.
  prismjs: '1.30.0',
  'sanitize-html': '2.18.1',
  // S2-T05's media pipeline decoder/encoder, pinned per its own module
  // documentation (src/core/internal/media/jpeg-codec.js): a
  // dependency-free, pure-JavaScript baseline JPEG codec, no native addon
  // or WebAssembly.
  'jpeg-js': '0.4.4',
  // The `mermaid` fence's build-time renderer (`internal/diagram-renderer.js`):
  // pure JavaScript and synchronous (depends on `elkjs` and `entities`).
  'beautiful-mermaid': '1.1.3',
};

test('package.json pins the exact S2 dependency versions', async () => {
  const packageJson = JSON.parse(
    await readFile(path.join(REPO_ROOT, 'package.json'), 'utf8'),
  );
  for (const [name, version] of Object.entries(EXACT_PINS)) {
    assert.equal(
      packageJson.dependencies[name],
      version,
      `${name} must be pinned to exactly ${version}`,
    );
  }
});

test("package.json declares a supported engines range (TPL-H5 fix), while devEngines stays exact for this repository's own toolchain", async () => {
  const packageJson = JSON.parse(
    await readFile(path.join(REPO_ROOT, 'package.json'), 'utf8'),
  );
  // A range, not an exact pin: an exact `engines` value published in the
  // tarball rejects every consumer not on that precise patch version,
  // including under a consumer's own `engine-strict` setting.
  assert.equal(packageJson.engines.node, '>=24.0.0');
  assert.equal(packageJson.engines.npm, '>=11.0.0');
  assert.equal(packageJson.devEngines.runtime.version, '24.18.0');
  assert.equal(packageJson.devEngines.packageManager.version, '11.16.0');
});

test('package-lock.json is lockfile v3 and resolves the exact pinned versions', async () => {
  const lock = JSON.parse(
    await readFile(path.join(REPO_ROOT, 'package-lock.json'), 'utf8'),
  );
  assert.equal(lock.lockfileVersion, 3);
  const rootDependencies = lock.packages[''].dependencies;
  for (const [name, version] of Object.entries(EXACT_PINS)) {
    assert.equal(rootDependencies[name], version);
  }
  const installedEleventy = lock.packages['node_modules/@11ty/eleventy'];
  assert.ok(installedEleventy, 'Eleventy must be present in the lockfile');
  assert.equal(installedEleventy.version, EXACT_PINS['@11ty/eleventy']);
});

test('package.json declares no bin named gala', async () => {
  const packageJson = JSON.parse(
    await readFile(path.join(REPO_ROOT, 'package.json'), 'utf8'),
  );
  assert.equal(packageJson.bin, undefined);
});

test('package.json declares only the three documented entry points', async () => {
  const packageJson = JSON.parse(
    await readFile(path.join(REPO_ROOT, 'package.json'), 'utf8'),
  );
  assert.deepEqual(Object.keys(packageJson.exports), [
    '.',
    './preview',
    './diagram-renderer',
    './package.json',
  ]);
  assert.equal(packageJson.exports['.'].import, './src/core/index.js');
  assert.equal(
    packageJson.exports['./preview'].import,
    './src/core/preview.js',
  );
  assert.equal(
    packageJson.exports['./diagram-renderer'].import,
    './src/core/diagram-renderer.js',
  );
  assert.equal(
    packageJson.exports['./diagram-renderer'].types,
    './types/diagram-renderer.d.ts',
  );
  assert.equal(packageJson.type, 'module');
});

test('the renderer version equals package.json, and package.json satisfies the contract-introducing range', async () => {
  const packageJson = JSON.parse(
    await readFile(path.join(REPO_ROOT, 'package.json'), 'utf8'),
  );
  assert.equal(TEMPLATE_PACKAGE_VERSION, packageJson.version);
  // `TEMPLATE_STYLING_CONTRACT_TEMPLATE_VERSION` is the version that
  // introduced the current contract; it does not move on a patch release, so
  // the package version only has to satisfy `^` it (same major, greater than
  // or equal), never equal it.
  const range = `^${TEMPLATE_STYLING_CONTRACT_TEMPLATE_VERSION}`;
  assert.ok(
    satisfiesTemplateRange(packageJson.version, range),
    `package.json version ${packageJson.version} must satisfy ${range}`,
  );
  // The check is not vacuous: a later patch or minor release passes, an
  // unrelated old version and the next major do not.
  const [major, minor, patch] =
    TEMPLATE_STYLING_CONTRACT_TEMPLATE_VERSION.split('.').map(Number);
  assert.ok(satisfiesTemplateRange(`${major}.${minor}.${patch + 1}`, range));
  assert.ok(satisfiesTemplateRange(`${major}.${minor + 1}.0`, range));
  assert.ok(!satisfiesTemplateRange(`${major + 1}.0.0`, range));
  assert.ok(!satisfiesTemplateRange('0.0.1', range));
  assert.equal(TEMPLATE_STYLING_CONTRACT_VERSION, '4.1.0');
});
