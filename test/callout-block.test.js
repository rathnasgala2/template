/**
 * The callout: the GitHub alert block quote (`> [!TIP]`) becomes
 * `figure.g-callout`; anything that does not match stays an ordinary quote.
 */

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
import { CATALOGS } from '../src/core/internal/messages/registry.js';
import {
  CALLOUT_KINDS,
  renderPolicyDocument,
} from '../src/core/internal/render-policy-content.js';

/**
 * @param {string} markdown the input
 * @returns {string} the result
 */
const html = (markdown) => normalizeAuthoredMarkdown(markdown).html;
const NO_FILE = () => undefined;

test('a tip: the marker line is removed and the figure holds the quote', () => {
  assert.equal(
    html('> [!TIP]\n> Send the newsletter on the same day.\n'),
    '<figure class="g-callout" data-gala-block="callout" data-gala-callout="tip">\n<blockquote>\n<p>Send the newsletter on the same day.</p>\n</blockquote>\n</figure>\n',
  );
});

test('each of the five kinds, in any case', () => {
  for (const kind of CALLOUT_KINDS) {
    for (const word of [
      kind.toUpperCase(),
      kind,
      `${kind[0].toUpperCase()}${kind.slice(1)}`,
    ]) {
      assert.match(
        html(`> [!${word}]\n> Body.`),
        new RegExp(`data-gala-callout="${kind}"`),
        word,
      );
    }
  }
});

test('the body keeps bold, a link, two paragraphs and a list', () => {
  const out = html(
    '> [!NOTE]\n> A **bold** word and a [link](https://example.com).\n>\n> Second paragraph.\n>\n> - one\n> - two\n',
  );
  assert.match(out, /<strong>bold<\/strong>/);
  assert.match(
    out,
    /<a href="https:\/\/example\.com" rel="noopener noreferrer">link<\/a>/,
  );
  assert.match(out, /<p>Second paragraph\.<\/p>/);
  assert.match(out, /<ul>\n<li>one<\/li>\n<li>two<\/li>\n<\/ul>/);
});

test('a marker alone in its first paragraph with more blocks after it is a callout', () => {
  const out = html('> [!NOTE]\n>\n> Body.');
  assert.match(out, /data-gala-callout="note"/);
  assert.ok(!out.includes('[!NOTE]'));
});

test('what is not a callout stays an ordinary quote, text unchanged', () => {
  const cases = [
    '> [!FOO]\n> x',
    '> [!TIP]',
    '> [!TIP]   \n',
    '> text\n> [!TIP]\n> more',
    '> [!TIP] same line\n> more',
    '> [! TIP]\n> x',
    '> [!TIP]x\n> y',
    '> > [!TIP]\n> > nested',
    '> [!NOTE]\n> > [!TIP]\n> > inner',
  ];
  for (const markdown of cases) {
    const out = html(markdown);
    assert.ok(
      !out.includes(
        'g-callout" data-gala-block="callout" data-gala-callout="tip"',
      ) || markdown.startsWith('> [!NOTE]'),
      markdown,
    );
    assert.ok(out.includes('<blockquote>'), markdown);
  }
  assert.equal(
    html('> [!FOO]\n> x'),
    '<blockquote>\n<p>[!FOO]\nx</p>\n</blockquote>\n',
  );
  assert.equal(
    html('> [!TIP]'),
    '<blockquote>\n<p>[!TIP]</p>\n</blockquote>\n',
  );
  // A ```callout fence is not a block.
  assert.ok(html('```callout\ntext: x\n```').startsWith('<pre><code>'));
});

test('HTML in the body is escaped', () => {
  const out = html('> [!WARNING]\n> <script>x</script> & <b>y</b>');
  assert.ok(!/<script|<b>/.test(out));
  assert.match(out, /&lt;script&gt;x&lt;\/script&gt; &amp;/);
});

test('the stored form is stable under the sanitizer', () => {
  for (const markdown of [
    '> [!TIP]\n> a',
    '> [!CAUTION]\n> a\n>\n> - b\n> - c',
  ]) {
    const out = html(markdown);
    assertPolicyConformantHtml(out, computeBodyDigest(out), 'test');
  }
});

test('a received figure with an unknown kind or a foreign class loses its attributes', () => {
  for (const bad of [
    '<figure class="g-callout" data-gala-block="callout" data-gala-callout="shout"><blockquote><p>x</p></blockquote></figure>\n',
    '<figure class="g-callout" data-gala-block="callout"><blockquote><p>x</p></blockquote></figure>\n',
    '<figure class="g-quote" data-gala-block="quote" data-gala-callout="tip"><blockquote><p>x</p></blockquote></figure>\n',
  ]) {
    assert.throws(() =>
      assertPolicyConformantHtml(bad, computeBodyDigest(bad), 'test'),
    );
  }
});

test('the page form: icon and label first, role note, named by the label, in the page language', () => {
  const stored = html('> [!TIP]\n> Body **here**.');
  const en = decorateBlocks(stored, {
    messages: CATALOGS.en,
    resolveFile: NO_FILE,
  });
  assert.match(
    en,
    /^<figure class="g-callout" data-gala-block="callout" data-gala-callout="tip" role="note" aria-label="Tip"><figcaption><svg class="g-icon"[^>]*>.*<\/svg>Tip<\/figcaption><blockquote>\n<p>Body <strong>here<\/strong>\.<\/p>\n<\/blockquote><\/figure>\n$/s,
  );
  const de = decorateBlocks(stored, {
    messages: CATALOGS.de,
    resolveFile: NO_FILE,
  });
  assert.match(de, /aria-label="Tipp"/);
  for (const kind of CALLOUT_KINDS) {
    const page = decorateBlocks(html(`> [!${kind}]\n> x`), {
      messages: CATALOGS.en,
      resolveFile: NO_FILE,
    });
    assert.match(page, /<svg class="g-icon"/, kind);
  }
});

test('a callout holding another block keeps both', () => {
  const stored = html(
    '> [!NOTE]\n> Look:\n>\n> ```stats\n> value1: 1\n> label1: a\n> value2: 2\n> label2: b\n> ```\n',
  );
  const page = decorateBlocks(stored, {
    messages: CATALOGS.en,
    resolveFile: NO_FILE,
  });
  assert.match(page, /g-callout[^>]*role="note"/);
  assert.match(page, /<figure class="g-stats"/);
  assert.equal(page.match(/<\/figure>/g)?.length, 2);
});

test('the feed and email form: the label as a bold first line', () => {
  const stored = html('> [!IMPORTANT]\n> Read this.');
  const lean = leanBlocks(stored, NO_FILE, CATALOGS.en);
  assert.match(
    lean,
    /<blockquote><p><strong>Important<\/strong><\/p>\n<p>Read this\.<\/p>\n<\/blockquote>/,
  );
  const email = toEmailSafeHtml(lean, 'https://blog.example/a/');
  assert.match(email, /<blockquote [^>]*><p><strong>Important<\/strong><\/p>/);
  assert.equal(leanBlocks('<p>x</p>', NO_FILE, CATALOGS.en), '<p>x</p>');
});

test('llms documents carry the alert form', () => {
  assert.equal(
    htmlToText(
      html('Before.\n\n> [!TIP]\n> One **bold** & more.\n>\n> Two.\n\nAfter.'),
    ),
    'Before.\n\n> [!TIP]\n> One bold & more.\n>\n> Two.\n\nAfter.',
  );
});

test('the policy publishes the five kinds and the attribute', () => {
  const document = /** @type {any} */ (renderPolicyDocument());
  assert.deepEqual(document.fencedBlocks.calloutKinds, [...CALLOUT_KINDS]);
  assert.ok(document.fencedBlocks.figureClasses.includes('g-callout'));
});
