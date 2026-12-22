/**
 * The `pagebreak` fence: an empty body is stored as one empty marker figure;
 * any other body leaves the fence a code block (and the editor's checker says
 * why); the stored form is stable under the sanitizer; feeds and email show a
 * rule; llms, the search index and the other reader files are the same as for
 * the post without the marker; the marker adds no class to the styling
 * contract.
 */

import { strict as assert } from 'node:assert';
import { test } from 'node:test';

import { GALA_BASE_COMPONENT_CSS } from '../src/core/internal/appearance/base-layer.js';
import { COMPONENT_CLASS_GROUPS } from '../src/core/internal/appearance/styling-contract.js';
import { leanBlocks } from '../src/core/internal/content-blocks.js';
import {
  assertPolicyConformantHtml,
  computeBodyDigest,
  normalizeAuthoredMarkdown,
} from '../src/core/internal/content-security.js';
import { toEmailSafeHtml } from '../src/core/internal/email-fragment.js';
import { canvasBlockProblem } from '../src/core/internal/fenced-blocks.js';
import { htmlToText } from '../src/core/internal/llms.js';
import { FENCED_BLOCKS } from '../src/core/internal/render-policy-content.js';
import { assertCheckerAgrees } from './helpers/canvas-parity.js';
import { render, setBody } from './helpers/body-render.js';

const MARKER =
  '<figure class="g-pagebreak" data-gala-block="pagebreak"></figure>';

/**
 * @param {string} body the fence's text
 * @returns {string} the stored HTML of a post holding the fence
 */
const stored = (body) =>
  normalizeAuthoredMarkdown(
    `Intro.\n\n\`\`\`pagebreak\n${body}\`\`\`\n\nEnd.\n`,
  ).html;

test('an empty pagebreak fence is stored as exactly one empty marker figure', () => {
  for (const body of ['', '\n', '  \n\t\n']) {
    const html = stored(body);
    assert.equal(html, `<p>Intro.</p>\n${MARKER}\n<p>End.</p>\n`, body);
    assertCheckerAgrees('pagebreak', body, html);
    assert.equal(canvasBlockProblem('pagebreak', body), undefined);
  }
  assert.deepEqual(FENCED_BLOCKS.pagebreak, {
    className: 'g-pagebreak',
    required: [],
    optional: [],
  });
});

test('a pagebreak fence with any body stays a code block and has a reason', () => {
  for (const body of ['x\n', 'title: Next\n', '-\n']) {
    const html = stored(body);
    assert.ok(!html.includes('g-pagebreak'), body);
    assert.match(html, /<pre><code/);
    assert.deepEqual(canvasBlockProblem('pagebreak', body), {
      code: 'not-empty',
    });
    assertCheckerAgrees('pagebreak', body, html.split('\n')[1] ?? '');
  }
});

test('the stored marker is stable under the sanitizer and a stray one is not conformant', () => {
  const html = stored('');
  assertPolicyConformantHtml(html, computeBodyDigest(html), 'test');
  const bad = '<figure class="g-pagebreak" data-gala-block="video"></figure>\n';
  assert.throws(() =>
    assertPolicyConformantHtml(bad, computeBodyDigest(bad), 'test'),
  );
});

test('a marker inside a list or a quote is kept as the same marker', () => {
  const html = normalizeAuthoredMarkdown(
    '- item\n\n  ```pagebreak\n  ```\n\n> quote\n>\n> ```pagebreak\n> ```\n',
  ).html;
  assert.equal(html.split(MARKER).length - 1, 2);
});

test('the feed and the email show a rule, and llms text gains nothing', () => {
  const html = stored('');
  const lean = leanBlocks(html, () => undefined);
  assert.equal(lean, '<p>Intro.</p>\n<hr>\n<p>End.</p>\n');
  const email = toEmailSafeHtml(lean, 'https://blog.example/notes/a/');
  assert.match(email, /<hr/);
  assert.ok(!email.includes('g-pagebreak'));
  assert.equal(htmlToText(html), htmlToText(stored('').replace(MARKER, '')));
});

test('the search index, llms files, feeds and posts list are the same with and without a marker', async () => {
  const withMarker = await render((input, dir) =>
    setBody(
      input,
      dir,
      0,
      'Intro words.\n\n```pagebreak\n```\n\nSecond words here.\n',
      [],
    ),
  );
  const without = await render((input, dir) =>
    setBody(input, dir, 0, 'Intro words.\n\nSecond words here.\n', []),
  );
  try {
    for (const file of [
      'fixture-1/search-index.json',
      'fixture-1/llms.txt',
      'fixture-1/llms-full.txt',
      'fixture-1/posts.json',
    ]) {
      assert.equal(await withMarker.read(file), await without.read(file), file);
    }
    const page = await withMarker.read('fixture-1/first-article/index.html');
    assert.ok(page.includes(MARKER));
    const rss = await withMarker.read('fixture-1/feed/rss.xml');
    assert.ok(!rss.includes('g-pagebreak'));
    assert.match(rss, /&lt;hr&gt;|<hr>|<!\[CDATA\[[\s\S]*<hr>/);
  } finally {
    await withMarker.cleanup();
    await without.cleanup();
  }
});

test('the marker class is outside the styling contract', () => {
  for (const name of ['g-pagebreak', 'g-page', 'g-pagenav']) {
    assert.ok(!Object.values(COMPONENT_CLASS_GROUPS).flat().includes(name));
  }
  assert.match(GALA_BASE_COMPONENT_CSS, /figure\.g-pagebreak \{/);
  // The site-wide `[hidden] { display: none !important }` would keep the
  // browser's find-in-page out of a hidden page; this rule keeps the page
  // findable (measured in Chromium, Firefox and WebKit).
  assert.ok(
    GALA_BASE_COMPONENT_CSS.includes(
      '[data-gala-publication-root] div.g-page[hidden="until-found"] { display: block !important; content-visibility: hidden; }',
    ),
  );
  assert.ok(
    !/(?<![\w-])\.g-page(?:break|nav)?[ ,{:[>]/.test(GALA_BASE_COMPONENT_CSS),
  );
});
