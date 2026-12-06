/** The `compare` fence: two options side by side. */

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
const compare = (body) => {
  const out = normalizeAuthoredMarkdown(
    `\`\`\`compare\n${body}\n\`\`\`\n`,
  ).html;
  // The editor's checker and the renderer decide the same way.
  assert.equal(
    canvasBlockProblem('compare', body) !== undefined,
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
const BASE =
  'left: Rented\nright: Owned\nleft1: They own the list\nright1: You own the list';

test('well formed: headings, rows, optional title', () => {
  assert.equal(
    compare(
      `title: Renting or owning\n${BASE}\nleft2: Rules change\nright2: Your rules`,
    ),
    '<figure class="g-compare" data-gala-block="compare"><figcaption>Renting or owning</figcaption><ul>' +
      '<li><strong>Rented</strong><ul><li>They own the list</li><li>Rules change</li></ul></li>' +
      '<li><strong>Owned</strong><ul><li>You own the list</li><li>Your rules</li></ul></li></ul></figure>\n',
  );
  const eight = Array.from(
    { length: 8 },
    (_, i) => `left${i + 1}: l\nright${i + 1}: r`,
  ).join('\n');
  assert.ok(!isCode(compare(`left: A\nright: B\n${eight}`)));
});

test('malformed stays a code block', () => {
  const x = (/** @type {number} */ n) => 'x'.repeat(n);
  const nine = Array.from(
    { length: 9 },
    (_, i) => `left${i + 1}: l\nright${i + 1}: r`,
  ).join('\n');
  const cases = [
    'left: A\nright: B',
    'right: B\nleft1: a\nright1: b',
    'left: A\nleft1: a\nright1: b',
    'left: A\nright: B\nleft1: a',
    'left: A\nright: B\nright1: b',
    'left: A\nright: B\nleft1: a\nright1: b\nleft3: c\nright3: d',
    `left: A\nright: B\n${nine}`,
    `left: ${x(41)}\nright: B\nleft1: a\nright1: b`,
    `left: A\nright: ${x(41)}\nleft1: a\nright1: b`,
    `left: A\nright: B\nleft1: ${x(161)}\nright1: b`,
    `title: ${x(121)}\n${BASE}`,
    `${BASE}\nleft1: again`,
    `${BASE}\nloose line`,
    `${BASE}\u0007`,
  ];
  for (const body of cases) assert.ok(isCode(compare(body)), body);
  assert.ok(
    !isCode(
      compare(
        `left: ${x(40)}\nright: ${x(40)}\nleft1: ${x(160)}\nright1: ${x(160)}`,
      ),
    ),
  );
});

test('escaped, sanitizer stable, same page/feed form, llms table', () => {
  const out = compare('left: <b>A</b>\nright: B\nleft1: a | b\nright1: c');
  assert.ok(!out.includes('<b>'));
  assertPolicyConformantHtml(out, computeBodyDigest(out), 'test');
  const stored = compare(`title: T\n${BASE}`);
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
    'T\n\n| Rented | Owned |\n| --- | --- |\n| They own the list | You own the list |',
  );
  assert.match(
    htmlToText(compare('left: A\nright: B\nleft1: a | b\nright1: c')),
    /\| a \\\| b \| c \|/,
  );
});
