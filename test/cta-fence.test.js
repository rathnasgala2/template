/** The `cta` fence: one call to action inside a post. */

import { strict as assert } from 'node:assert';
import { test } from 'node:test';

import {
  assertPolicyConformantHtml,
  computeBodyDigest,
  normalizeAuthoredMarkdown,
} from '../src/core/internal/content-security.js';
import {
  decorateBlocks,
  leanBlocks,
} from '../src/core/internal/content-blocks.js';
import { toEmailSafeHtml } from '../src/core/internal/email-fragment.js';
import { htmlToText } from '../src/core/internal/llms.js';
import { canvasBlockProblem } from '../src/core/internal/fenced-blocks.js';
import { CATALOGS } from '../src/core/internal/messages/registry.js';

/**
 * @param {string} body the input
 * @returns {string} the result
 */
const cta = (body) => {
  const out = normalizeAuthoredMarkdown(`\`\`\`cta\n${body}\n\`\`\`\n`).html;
  // The editor's checker and the renderer decide the same way.
  assert.equal(
    canvasBlockProblem('cta', body) !== undefined,
    out.startsWith('<pre><code>'),
    body,
  );
  return out;
};
/**
 * @param {string} out the input
 * @returns {boolean} the result
 */
const isCode = (out) => out.startsWith('<pre><code>');
const FULL =
  'title: Own your audience\ntext: Start a site.\nlabel: Start free\nurl: https://galascribe.com';
const page = (/** @type {string} */ stored) =>
  decorateBlocks(stored, {
    messages: CATALOGS.en,
    resolveFile: () => undefined,
    resolveSitePath: (path) => `/base${path}`,
  });

test('stored form: title, text, the link', () => {
  assert.equal(
    cta(FULL),
    '<figure class="g-cta" data-gala-block="cta"><strong>Own your audience</strong><small>Start a site.</small><a href="https://galascribe.com" rel="noopener noreferrer">Start free</a></figure>\n',
  );
  assert.equal(
    cta('label: Go\nurl: /pricing'),
    '<figure class="g-cta" data-gala-block="cta"><a href="/pricing">Go</a></figure>\n',
  );
});

test('malformed stays a code block, including every unsafe address', () => {
  const x = (/** @type {number} */ n) => 'x'.repeat(n);
  const cases = [
    'label: Go',
    'url: https://a.example',
    'label: Go\nurl: javascript:alert(1)',
    'label: Go\nurl: http://a.example',
    'label: Go\nurl: //evil.example',
    'label: Go\nurl: pricing',
    'label: Go\nurl: https://u:p@a.example',
    'label: Go\nurl: mailto:a@b.c',
    `label: Go\nurl: https://a.example/${x(2048)}`,
    `label: ${x(41)}\nurl: /a`,
    `label: Go\nurl: /a\ntitle: ${x(121)}`,
    `label: Go\nurl: /a\ntext: ${x(241)}`,
    'label: Go\nurl: /a\nlabel: Again',
    'label: Go\nurl: /a\nloose line',
    'label: Go\nurl: /a\u0007',
  ];
  for (const body of cases) assert.ok(isCode(cta(body)), body);
  assert.ok(
    !isCode(cta(`label: ${x(40)}\nurl: /a\ntitle: ${x(120)}\ntext: ${x(240)}`)),
  );
});

test('escaped and sanitizer stable', () => {
  const out = cta(
    'title: <b>t</b>\ntext: a & b\nlabel: <i>l</i>\nurl: /a?x=1&y=2',
  );
  assert.ok(!/<b>|<i>/.test(out));
  assertPolicyConformantHtml(out, computeBodyDigest(out), 'test');
});

test('page form: g-btn link with an arrow; https gets rel noopener, a site path the base path', () => {
  assert.match(
    page(cta(FULL)),
    /<a class="g-btn" href="https:\/\/galascribe\.com" rel="noopener">Start free<svg class="g-icon"/,
  );
  assert.match(
    page(cta('label: Go\nurl: /pricing?a=1&b=2')),
    /<a class="g-btn" href="\/base\/pricing\?a=1&amp;b=2">Go<svg/,
  );
  assert.ok(!page(cta('label: Go\nurl: /pricing')).includes('rel='));
});

test('feed and email: a button-style link; llms: bold title, text and link', () => {
  const lean = leanBlocks(cta(FULL), () => undefined);
  assert.match(
    lean,
    /<a style="display:inline-block;[^"]*" href="https:\/\/galascribe\.com"/,
  );
  const email = toEmailSafeHtml(
    leanBlocks(cta('label: Go\nurl: /pricing'), () => undefined),
    'https://blog.example/a/',
  );
  assert.match(
    email,
    /<a style="display:inline-block[^"]*" href="https:\/\/blog\.example\/pricing">Go<\/a>/,
  );
  assert.equal(
    htmlToText(cta(FULL)),
    '**Own your audience** Start a site. [Start free](https://galascribe.com)',
  );
  assert.equal(htmlToText(cta('label: Go\nurl: /pricing')), '[Go](/pricing)');
});
