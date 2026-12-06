/** The `steps` fence: a how-to as a numbered timeline. */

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
import { htmlToText } from '../src/core/internal/llms.js';
import { canvasBlockProblem } from '../src/core/internal/fenced-blocks.js';
import { CATALOGS } from '../src/core/internal/messages/registry.js';
import { STEPS_LIMITS } from '../src/core/internal/render-policy-content.js';

/**
 * @param {string} body the input
 * @returns {string} the result
 */
const steps = (body) => {
  const out = normalizeAuthoredMarkdown(`\`\`\`steps\n${body}\n\`\`\`\n`).html;
  // The editor's checker and the renderer decide the same way.
  assert.equal(
    canvasBlockProblem('steps', body) !== undefined,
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
  'title: Move your newsletter\nstep1: Export your subscribers\ndetail1: Download the CSV file.\nstep2: Import them\nstep3: Send a test issue';

test('well formed: title, ordered list, optional details', () => {
  assert.equal(
    steps(FULL),
    '<figure class="g-steps" data-gala-block="steps"><figcaption>Move your newsletter</figcaption><ol>' +
      '<li><strong>Export your subscribers</strong><small>Download the CSV file.</small></li>' +
      '<li><strong>Import them</strong></li><li><strong>Send a test issue</strong></li></ol></figure>\n',
  );
  assert.equal(
    steps('step1: a\nstep2: b\ndetail2: only the second'),
    '<figure class="g-steps" data-gala-block="steps"><ol><li><strong>a</strong></li><li><strong>b</strong><small>only the second</small></li></ol></figure>\n',
  );
});

test('malformed stays a code block', () => {
  const x = (/** @type {number} */ n) => 'x'.repeat(n);
  const twelve = Array.from({ length: 12 }, (_, i) => `step${i + 1}: s`).join(
    '\n',
  );
  const cases = [
    'step1: only one',
    'step1: a\nstep3: c',
    'step2: a\nstep3: b',
    'step1: a\nstep2: b\nstep2: again',
    'step1: a\nstep2: b\nnot a pair',
    `step1: ${x(121)}\nstep2: b`,
    `step1: a\nstep2: b\ndetail1: ${x(401)}`,
    'step1: a\nstep2: b\ndetail3: orphan',
    `title: ${x(121)}\nstep1: a\nstep2: b`,
    'step1: a\nstep2: b\u0007',
    'step1: a\nstep2:',
    `${twelve}\nstep13: s`,
  ];
  for (const body of cases) assert.ok(isCode(steps(body)), body);
  assert.ok(!isCode(steps(twelve)));
  assert.ok(
    !isCode(
      steps(
        `title: ${x(STEPS_LIMITS.titleMax)}\nstep1: ${x(120)}\nstep2: b\ndetail1: ${x(400)}`,
      ),
    ),
  );
});

test('HTML in values is escaped and the form is sanitizer stable', () => {
  const out = steps('step1: <script>x</script> & "y"\nstep2: <b>b</b>');
  assert.ok(!/<script|<b>/.test(out));
  assert.match(out, /&lt;script&gt;x&lt;\/script&gt; &amp;/);
  for (const stored of [out, steps(FULL)]) {
    assertPolicyConformantHtml(stored, computeBodyDigest(stored), 'test');
  }
});

test('page, feed and email keep the stored figure; llms writes a numbered list', () => {
  const stored = steps(FULL);
  assert.equal(
    decorateBlocks(stored, {
      messages: CATALOGS.en,
      resolveFile: () => undefined,
    }),
    stored,
  );
  assert.equal(
    leanBlocks(stored, () => undefined),
    stored,
  );
  assert.equal(
    htmlToText(stored),
    'Move your newsletter\n\n1. **Export your subscribers**: Download the CSV file.\n2. **Import them**\n3. **Send a test issue**',
  );
});
