/**
 * Footnotes: `[^1]` renders a numbered reference and a closing list with a
 * back-link per note; the policy admits exactly that markup (sup, a with a
 * fragment href and its own id, section.g-footnotes, ol, li with its own id)
 * and nothing wider; the feed, email and llms forms degrade to plain links
 * and text.
 */

import { strict as assert } from 'node:assert';
import { test } from 'node:test';

import { GALA_BASE_COMPONENT_CSS } from '../src/core/internal/appearance/base-layer.js';
import { COMPONENT_CLASS_GROUPS } from '../src/core/internal/appearance/styling-contract.js';
import {
  assertPolicyConformantHtml,
  computeBodyDigest,
  normalizeAuthoredMarkdown,
} from '../src/core/internal/content-security.js';
import { toEmailSafeHtml } from '../src/core/internal/email-fragment.js';
import { absolutizeBodyLinks } from '../src/core/internal/feeds.js';
import { htmlToText } from '../src/core/internal/llms.js';
import {
  ALLOWED_ATTRIBUTES_BY_TAG,
  ALLOWED_TAGS,
  renderPolicyDocument,
} from '../src/core/internal/render-policy-content.js';

const SOURCE =
  'First claim.[^1] Second claim.[^note] Again the first.[^1]\n\n' +
  '[^1]: The first note.\n[^note]: The second note, with *emphasis*.\n';

/**
 * @param {string} markdown the authored source
 * @returns {string} the rendered HTML
 */
const render = (markdown) => normalizeAuthoredMarkdown(markdown).html;

test('two footnotes render numbered references and a list with back-links', () => {
  const html = render(SOURCE);
  assert.match(
    html,
    /<p>First claim\.<sup><a href="#fn-1" id="fnref-1">\[1\]<\/a><\/sup> Second claim\.<sup><a href="#fn-2" id="fnref-2">\[2\]<\/a><\/sup> Again the first\.<sup><a href="#fn-1" id="fnref-1-1">\[1:1\]<\/a><\/sup><\/p>/,
  );
  assert.match(html, /<section class="g-footnotes">\s*<ol>/);
  assert.match(
    html,
    /<li id="fn-1"><p>The first note\. <a href="#fnref-1">↩︎<\/a> <a href="#fnref-1-1">↩︎<\/a><\/p>\s*<\/li>/,
  );
  assert.match(
    html,
    /<li id="fn-2"><p>The second note, with <em>emphasis<\/em>\. <a href="#fnref-2">↩︎<\/a><\/p>\s*<\/li>/,
  );
  assert.ok(!html.includes('footnote-'), 'no plugin class survives');
  assert.ok(!html.includes('<hr'), 'no separator rule');
});

test('the rendered footnotes are stable under the sanitizer and conformant', () => {
  const html = render(SOURCE);
  assertPolicyConformantHtml(html, computeBodyDigest(html), 'test');
});

test('ids are numbered per post: two posts both start at fn-1 and neither leaks the label', () => {
  const a = render('x[^a]\n\n[^a]: A.\n');
  const b = render('y[^zz]\n\n[^zz]: B.\n');
  assert.match(a, /id="fn-1"/);
  assert.match(b, /id="fn-1"/);
  assert.ok(!a.includes('id="fn-a"') && !b.includes('zz'));
});

test('a footnote reference with no definition stays literal text', () => {
  assert.equal(render('Lonely[^1] note.\n'), '<p>Lonely[^1] note.</p>\n');
});

test('a received body cannot carry other ids, classes or sections through the footnote allowance', () => {
  const bad =
    '<section class="evil"><ol><li id="x"><p><a href="#y" id="z">k</a></p></li></ol></section>\n';
  assert.throws(() =>
    assertPolicyConformantHtml(bad, computeBodyDigest(bad), 'test'),
  );
  const good =
    '<section class="g-footnotes"><ol><li id="fn-1"><p><a href="#fnref-1">k</a></p></li></ol></section>\n';
  assertPolicyConformantHtml(good, computeBodyDigest(good), 'test');
});

test('the policy publishes the plugin, the section and exactly the ids', () => {
  const document = /** @type {any} */ (renderPolicyDocument());
  assert.deepEqual(document.markdownIt.plugins, [
    { package: 'markdown-it-footnote', version: '4.0.0' },
  ]);
  assert.ok(ALLOWED_TAGS.includes('section'));
  assert.deepEqual(ALLOWED_ATTRIBUTES_BY_TAG.section, ['class']);
  assert.deepEqual(ALLOWED_ATTRIBUTES_BY_TAG.a, ['href', 'rel', 'id']);
  assert.deepEqual(ALLOWED_ATTRIBUTES_BY_TAG.li, ['data-gala-option', 'id']);
  assert.ok(!ALLOWED_ATTRIBUTES_BY_TAG.sup);
});

test('feed, email and llms forms keep working links and plain text', () => {
  const html = render(SOURCE);
  const feed = absolutizeBodyLinks(html, 'https://blog.example/notes/a/');
  assert.match(feed, /href="https:\/\/blog\.example\/notes\/a\/#fn-1"/);
  const email = toEmailSafeHtml(html, 'https://blog.example/notes/a/');
  assert.match(email, /href="https:\/\/blog\.example\/notes\/a\/#fn-1"/);
  assert.ok(!/ id="fn/.test(email), 'ids are stripped from the email');
  assert.ok(!email.includes('class='), 'classes are stripped from the email');
  assert.match(htmlToText(html), /The first note\./);
});

test('the footnote list is styled from existing tokens with no new public class', () => {
  assert.match(GALA_BASE_COMPONENT_CSS, /\.g-prose \.g-footnotes/);
  assert.ok(
    !Object.values(COMPONENT_CLASS_GROUPS).flat().includes('g-footnotes'),
  );
});
