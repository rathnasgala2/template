/** The `stats` fence: two to four headline numbers. */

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

/**
 * @param {string} body the input
 * @returns {string} the result
 */
const stats = (body) => {
  const out = normalizeAuthoredMarkdown(`\`\`\`stats\n${body}\n\`\`\`\n`).html;
  // The editor's checker and the renderer decide the same way.
  assert.equal(
    canvasBlockProblem('stats', body) !== undefined,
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
const TWO =
  'value1: 42%\nlabel1: of readers reply\nvalue2: 3 min\nlabel2: to publish';

test('well formed: two, three and four pairs, optional title', () => {
  assert.equal(
    stats(`title: By the numbers\n${TWO}`),
    '<figure class="g-stats" data-gala-block="stats"><figcaption>By the numbers</figcaption><ul>' +
      '<li><strong>42%</strong><small>of readers reply</small></li><li><strong>3 min</strong><small>to publish</small></li></ul></figure>\n',
  );
  assert.match(
    stats(`${TWO}\nvalue3: 7\nlabel3: c`),
    /<li><strong>7<\/strong><small>c<\/small><\/li><\/ul>/,
  );
  assert.equal(
    stats(`${TWO}\nvalue3: 7\nlabel3: c\nvalue4: 8\nlabel4: d`).match(/<li>/g)
      ?.length,
    4,
  );
});

test('malformed stays a code block', () => {
  const x = (/** @type {number} */ n) => 'x'.repeat(n);
  const cases = [
    'value1: 1\nlabel1: a',
    `${TWO}\nvalue3: 7`,
    `${TWO}\nlabel3: c`,
    'value1: 1\nlabel1: a\nvalue3: 3\nlabel3: c',
    `${TWO}\nvalue3: 3\nlabel3: c\nvalue4: 4\nlabel4: d\nvalue5: 5\nlabel5: e`,
    `value1: ${x(13)}\nlabel1: a\nvalue2: 2\nlabel2: b`,
    `value1: 1\nlabel1: ${x(81)}\nvalue2: 2\nlabel2: b`,
    `title: ${x(121)}\n${TWO}`,
    `${TWO}\nvalue1: again`,
    `${TWO}\nnot a pair`,
    'value1: 1\nlabel1: a\u0001\nvalue2: 2\nlabel2: b',
  ];
  for (const body of cases) assert.ok(isCode(stats(body)), body);
  assert.ok(
    !isCode(stats(`value1: ${x(12)}\nlabel1: ${x(80)}\nvalue2: 2\nlabel2: b`)),
  );
});

test('escaped, sanitizer stable, same page/feed form, llms bullet lines', () => {
  const out = stats('value1: <i>1</i>\nlabel1: a & b\nvalue2: 2\nlabel2: c');
  assert.ok(!out.includes('<i>'));
  assertPolicyConformantHtml(out, computeBodyDigest(out), 'test');
  const stored = stats(TWO);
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
    '- **42%**: of readers reply\n- **3 min**: to publish',
  );
});
