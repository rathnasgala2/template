/**
 * Standalone mode (`options.standalone`): every Galascribe-dependent feature is
 * off whatever the build input says, and the default path is untouched.
 */

import { strict as assert } from 'node:assert';
import { createHash } from 'node:crypto';
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { test } from 'node:test';

import { renderPublication } from '../src/core/index.js';
import { RenderOptionsError } from '../src/core/errors.js';
import { contentSecurityPolicyMeta } from '../src/core/internal/render-policy-content.js';
import {
  createRenderDirectories,
  testProvenance,
} from './helpers/render-fixtures.js';
import { buildRichFixture } from './helpers/page-kind-fixtures.js';

const POLL =
  '```poll\nid: best-day\nquestion: Which day?\noption1: Monday\noption2: Friday\n```\n';

/**
 * @param {{analytics?: boolean}} [flags] switches
 * @returns {Promise<any>} a rich build input with every Galascribe feature on
 */
async function galascribeInput({ analytics = true } = {}) {
  const input = /** @type {any} */ (await buildRichFixture());
  input.content = input.content.filter(
    (/** @type {any} */ record) => record.frontmatter.slug !== 'contact',
  );
  const body = `first article body\n\n${POLL}`;
  input.content[0].body = body;
  input.content[0].bodyDigest = `sha256:${createHash('sha256').update(body).digest('hex')}`;
  input.publication.contactForm = {
    enabled: true,
    fields: { website: false, phone: false },
  };
  input.publication.newsletter = {
    mode: 'galascribe',
    title: 'The Weekly',
    text: 'One email a week.',
    emailContent: 'full',
    replyToOwner: true,
  };
  input.modules = {
    interactions: {
      config: {
        schemaId: 'urn:gala:schema:interactions-config:2.0.0',
        schemaVersion: '2.0.0',
        reactions: {
          enabled: true,
          definitions: [
            {
              key: 'applause',
              label: 'Applause',
              visual: { kind: 'emoji', token: '\u{1F44F}' },
              order: 1,
              enabled: true,
            },
          ],
        },
        comments: { enabled: true, allowReplies: true, maxDepth: 3 },
        publicCounts: { reactions: true, comments: true },
        follows: { enabled: true, publicCount: true },
      },
      apiOrigin: 'https://api.galascribe.com',
      appOrigin: 'https://app.galascribe.com',
    },
    ...(analytics
      ? {
          analytics: {
            config: {
              schemaId: 'urn:gala:schema:analytics-config:2.0.0',
              schemaVersion: '2.0.0',
              provider: {
                kind: 'google-analytics-4',
                measurementId: 'G-ABC123XYZ',
              },
              consent: { policy: 'opt-in' },
            },
          },
        }
      : {}),
  };
  return input;
}

/**
 * @param {string} directory a directory
 * @returns {Promise<string[]>} every file below it, relative, sorted
 */
async function walk(directory) {
  const entries = await readdir(directory, {
    recursive: true,
    withFileTypes: true,
  });
  return entries
    .filter((entry) => entry.isFile())
    .map((entry) =>
      path.relative(directory, path.join(entry.parentPath, entry.name)),
    )
    .sort();
}

/**
 * @param {any} input the build input
 * @param {unknown} [standalone] the option, omitted when `undefined`
 * @returns {Promise<Map<string, Buffer>>} every emitted file
 */
async function render(input, standalone) {
  const dirs = await createRenderDirectories();
  try {
    await renderPublication(input, {
      outputDirectory: dirs.outputDirectory,
      workDirectory: dirs.workDirectory,
      sourceDirectory: dirs.sourceDirectory,
      provenance: testProvenance(),
      ...(standalone === undefined ? {} : { standalone }),
    });
    const files = new Map();
    for (const file of await walk(dirs.outputDirectory)) {
      files.set(file, await readFile(path.join(dirs.outputDirectory, file)));
    }
    return files;
  } finally {
    await dirs.cleanup();
  }
}

const TEXT = /\.(html|js|json|xml|txt|css|svg|webmanifest|md)$/;

/**
 * @param {Map<string, Buffer>} files the emitted files
 * @returns {string} every text file, joined with its name
 */
function allText(files) {
  return [...files]
    .filter(([name]) => TEXT.test(name))
    .map(([name, bytes]) => `\n=== ${name}\n${bytes.toString('utf8')}`)
    .join('');
}

/**
 * @param {Map<string, Buffer>} files the emitted files
 * @param {string} name a file
 * @returns {string} its text
 */
function text(files, name) {
  const bytes = files.get(name);
  assert.ok(bytes, `${name} is emitted`);
  return bytes.toString('utf8');
}

test('standalone: no Galascribe script, origin, email output, contact page or link survives', async () => {
  const files = await render(await galascribeInput(), true);
  const names = [...files.keys()];
  for (const script of [
    'gala-interactions',
    'gala-counts',
    'gala-signals',
    'gala-audience',
  ]) {
    assert.ok(
      !names.some((name) => name.includes(script)),
      `${script} is not emitted`,
    );
  }
  assert.ok(!names.some((name) => name.includes('_gala/email/')));
  assert.ok(!names.some((name) => /\/contact\//.test(name)));
  const all = allText(files);
  for (const needle of [
    'api.galascribe.com',
    'app.galascribe.com',
    'galascribe.com',
    'gala-interactions',
    'gala-counts',
    'gala-signals',
    'gala-audience',
    'data-api-origin',
    'data-app-origin',
  ]) {
    assert.equal(all.split(needle).length - 1, 0, `${needle} is absent`);
  }
  assert.ok(all.includes('Which day?'), 'the poll still renders as a list');
  assert.ok(all.includes('Content-Security-Policy'), 'a CSP is still emitted');
  assert.ok(all.includes('G-ABC123XYZ'), 'analytics is unchanged');
});

test('standalone: the policy pages keep the true sentences only', async () => {
  for (const analytics of [true, false]) {
    const files = await render(await galascribeInput({ analytics }), true);
    for (const page of [
      'fixture-1/terms/index.html',
      'fixture-1/privacy/index.html',
    ]) {
      const html = text(files, page);
      for (const phrase of [
        'with Galascribe',
        "Galascribe's Terms of Service",
        "Galascribe's Privacy Policy",
        'support@galascribe.com',
        'app.galascribe.com',
        'Rathnas',
      ]) {
        assert.ok(!html.includes(phrase), `${page} lacks "${phrase}"`);
      }
      assert.ok(html.includes('Questions about this site go to its author.'));
      assert.ok(
        analytics
          ? html.includes('Google Analytics') || html.includes('analytics')
          : html.includes(
              'This site loads no analytics or advertising trackers.',
            ),
        `${page} carries the analytics statement`,
      );
    }
  }
});

test('standalone: connect-src names no Galascribe origin, analytics on and off', async () => {
  for (const analytics of [true, false]) {
    const files = await render(await galascribeInput({ analytics }), true);
    const html = text(files, 'fixture-1/first-article/index.html');
    const csp = /http-equiv="Content-Security-Policy" content="([^"]*)"/.exec(
      html,
    )?.[1];
    assert.ok(csp, 'a CSP meta tag');
    const connect = /connect-src ([^;]*);/.exec(csp)?.[1] ?? '';
    assert.ok(!connect.includes('galascribe'), connect);
    assert.ok(connect.startsWith("'self'"));
    if (analytics) assert.ok(connect.includes('google'), connect);
  }
  assert.ok(
    !contentSecurityPolicyMeta(undefined, undefined, true).includes(
      'galascribe',
    ),
  );
  assert.ok(
    contentSecurityPolicyMeta(undefined, undefined).includes('galascribe'),
  );
});

test('absent and false standalone render identically, and keep the Galascribe features', async () => {
  const absent = await render(await galascribeInput());
  const off = await render(await galascribeInput(), false);
  assert.deepEqual([...off.keys()], [...absent.keys()]);
  for (const [name, bytes] of absent) {
    assert.ok(bytes.equals(/** @type {Buffer} */ (off.get(name))), name);
  }
  const names = [...absent.keys()];
  for (const script of ['gala-interactions', 'gala-counts', 'gala-audience']) {
    assert.ok(
      names.some((name) => name.includes(script)),
      `${script} is emitted by default`,
    );
  }
  assert.ok(allText(absent).includes('api.galascribe.com'));
});

test('a non-boolean standalone throws RenderOptionsError', async () => {
  for (const value of ['true', 1, null, {}]) {
    await assert.rejects(
      render(await galascribeInput(), value),
      RenderOptionsError,
    );
  }
});

test('the package marks standalone support', async () => {
  const entry = await import('../src/core/index.js');
  assert.equal(entry.STANDALONE_RENDER_SUPPORTED, true);
});
