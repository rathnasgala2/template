/**
 * The `mermaid` fence: a diagram source becomes two content-hashed SVG files
 * and an image pair on the page; anything the renderer cannot draw, or whose
 * SVG fails a check, stays a code block and never fails the build; hostile
 * sources add no script, no external address and no font import; a build is
 * byte-identical when repeated; the preview draws only with an injected
 * renderer.
 */

import { strict as assert } from 'node:assert';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { test } from 'node:test';

import { GALA_BASE_COMPONENT_CSS } from '../src/core/internal/appearance/base-layer.js';
import { COMPONENT_CLASS_GROUPS } from '../src/core/internal/appearance/styling-contract.js';
import { leanBlocks } from '../src/core/internal/content-blocks.js';
import {
  assertPolicyConformantHtml,
  computeBodyDigest,
  normalizeAuthoredMarkdown,
} from '../src/core/internal/content-security.js';
import { renderDiagram } from '../src/core/internal/diagram-renderer.js';
import {
  MAX_DIAGRAMS,
  cleanDiagramSvg,
  diagnoseDiagram,
  diagramSourceProblem,
  prepareDiagram,
  prepareDiagrams,
} from '../src/core/internal/diagrams.js';
import { toEmailSafeHtml } from '../src/core/internal/email-fragment.js';
import { htmlToText } from '../src/core/internal/llms.js';
import {
  DIAGRAM_LIMITS,
  FENCED_BLOCKS,
} from '../src/core/internal/render-policy-content.js';
import {
  loadMessagesFor,
  previewLanguages,
  renderContentPreview,
} from '../src/core/preview.js';
import { CATALOGS } from '../src/core/internal/messages/registry.js';
import { render, setBody } from './helpers/body-render.js';

const FLOW = 'graph TD\n  A[Start] --> B{Ok?}\n  B -->|yes| C[Done]';
const TYPES = {
  flowchart: FLOW,
  sequence: 'sequenceDiagram\n  A->>B: hi\n  B-->>A: yo',
  state: 'stateDiagram-v2\n  [*] --> S1\n  S1 --> [*]',
  class: 'classDiagram\n  class A {\n    +x\n  }\n  A <|-- B',
  er: 'erDiagram\n  CUSTOMER ||--o{ ORDER : places',
  xychart:
    'xychart-beta\n  title "T"\n  x-axis [a, b, c]\n  y-axis "v" 0 --> 10\n  bar [1,5,3]',
};
const FIRST = 'fixture-1/first-article/index.html';

/**
 * @param {string} source Mermaid source
 * @returns {string} the markdown of a post holding it
 */
const fence = (source) => `Intro.\n\n\`\`\`mermaid\n${source}\n\`\`\`\n`;

/**
 * @param {string[]} sources the diagrams of one post
 * @returns {Promise<Awaited<ReturnType<typeof render>>>} the build
 */
function build(sources) {
  return render((input, dir) =>
    setBody(input, dir, 0, sources.map(fence).join('\n'), []),
  );
}

/**
 * @param {any} manifest an artifact manifest
 * @returns {any[]} the diagram asset rows
 */
const diagramRows = (manifest) =>
  manifest.assets.filter((/** @type {any} */ a) =>
    /\/diagram-(light|dark)\.svg$/.test(a.path),
  );

/**
 * @param {string} outputDirectory the build output
 * @param {any[]} rows diagram manifest rows
 * @returns {Promise<string[]>} each emitted file's text
 */
const filesOf = (outputDirectory, rows) =>
  Promise.all(
    rows.map((row) => readFile(path.join(outputDirectory, row.path), 'utf8')),
  );

/**
 * @param {string} source a fence body
 * @returns {string} the stored HTML
 */
const stored = (source) => normalizeAuthoredMarkdown(fence(source)).html;

test('each supported type renders to a light and a dark file and the image pair', async () => {
  const site = await build(Object.values(TYPES));
  try {
    const rows = diagramRows(site.manifest);
    assert.equal(rows.length, 2 * Object.keys(TYPES).length);
    for (const row of rows) {
      assert.equal(row.mediaType, 'image/svg+xml');
      assert.equal(row.immutable, true);
      assert.match(
        row.path,
        /^fixture-1\/assets\/media\/[0-9a-f]{64}\/diagram-/,
      );
    }
    const page = await site.read(FIRST);
    const figures = [
      ...page.matchAll(
        /<figure class="g-diagram" data-gala-block="mermaid"><a href="([^"]*\/diagram-light\.svg)"><img src="\1" alt="Diagram" width="(\d+)" height="(\d+)" loading="lazy" decoding="async"><\/a><a href="([^"]*\/diagram-dark\.svg)"><img src="\4" alt="Diagram" width="\2" height="\3" loading="lazy" decoding="async"><\/a><\/figure>/g,
      ),
    ];
    assert.equal(figures.length, Object.keys(TYPES).length);
    for (const [, light, , , dark] of figures) {
      assert.ok(rows.some((r) => `/${r.path}` === light));
      assert.ok(rows.some((r) => `/${r.path}` === dark));
    }
    assert.ok(!page.includes('mermaid</code>'), 'no leftover code block');
    for (const text of await filesOf(site.outputDirectory, rows)) {
      assert.ok(text.startsWith('<svg'));
    }
  } finally {
    await site.cleanup();
  }
});

test('an accTitle line is the first image alt; it is removed before drawing', async () => {
  const source = `accTitle: How a post ships\naccDescr: a longer text\n${FLOW}`;
  assert.ok(prepareDiagram(source, renderDiagram));
  assert.equal(prepareDiagram(source, renderDiagram)?.alt, 'How a post ships');
  const site = await build([source]);
  try {
    const page = await site.read(FIRST);
    assert.match(
      page,
      /<figure class="g-diagram" data-gala-block="mermaid"><a href="[^"]*diagram-light\.svg"><img src="[^"]*diagram-light\.svg" alt="How a post ships" /,
    );
    assert.match(
      page,
      /<a href="[^"]*diagram-dark\.svg"><img src="[^"]*diagram-dark\.svg" alt="How a post ships"/,
    );
  } finally {
    await site.cleanup();
  }
});

test('gantt, an empty fence, an over-long fence and a control character stay code blocks', async () => {
  const unsupported = 'gantt\n  title T\n  section S\n  A :a1, 2024-01-01, 3d';
  const long = `graph TD\n${'A'.repeat(DIAGRAM_LIMITS.sourceMax + 1 - 9)}`;
  assert.equal([...long].length, DIAGRAM_LIMITS.sourceMax + 1);
  assert.ok(stored(long).startsWith('Intro') === false);
  assert.ok(!stored(long).includes('g-diagram'));
  assert.ok(!stored('').includes('g-diagram'));
  assert.ok(!stored('graph TD\n A[x\u0007y] --> B').includes('g-diagram'));
  assert.ok(stored('graph TD\n\tA --> B').includes('g-diagram'));
  const site = await build([unsupported]);
  try {
    assert.equal(diagramRows(site.manifest).length, 0);
    const page = await site.read(FIRST);
    assert.ok(!page.includes('diagram-light'));
    assert.match(page, /<pre><code>gantt\n {2}title T/);
    assert.ok(!page.includes('data-gala-block="mermaid"'));
  } finally {
    await site.cleanup();
  }
});

test('hostile sources produce no script element, evil address, url(http or font import', async () => {
  const hostile = [
    'graph TD\n  A[<script>alert(1)</script>] --> B["<img src=x onerror=alert(1)>"]',
    'graph TD\n  A --> B\n  style A fill:url(https://evil.example/x.png)',
    'graph TD\n  A --> B\n  classDef c fill:url(https://evil.example/y.png)\n  class A c',
  ];
  const site = await build([...hostile, ...Object.values(TYPES)]);
  try {
    const rows = diagramRows(site.manifest);
    assert.ok(rows.length > 0);
    for (const text of await filesOf(site.outputDirectory, rows)) {
      assert.ok(!/<script/i.test(text));
      assert.ok(!text.includes('evil.example'));
      assert.ok(!/url\(\s*['"]?http/i.test(text));
      assert.ok(!text.includes('fonts.googleapis'));
      assert.ok(!text.includes('@import'));
      assert.ok(!/<[a-z][^>]*\son[a-z]+=/i.test(text));
      assert.ok(!/https?:\/\/(?!www\.w3\.org\/)/.test(text));
    }
    const page = await site.read(FIRST);
    // A source that was not drawn stays readable text (code block, excerpt);
    // it is never an address the page loads.
    assert.ok(!/(?:src|href)="[^"]*evil\.example/.test(page));
    assert.ok(!/<script>alert/.test(page));
  } finally {
    await site.cleanup();
  }
});

test('the cleaner removes imports, swaps the font and rejects every unsafe construct', () => {
  const ok = `<svg xmlns="http://www.w3.org/2000/svg" width="10" height="20"><style>@import url('https://fonts.googleapis.com/x');text { font-family: 'Inter', sans-serif; } .mono { font-family: 'JetBrains Mono', monospace; }</style><path fill="url(#a)"/></svg>`;
  const cleaned = cleanDiagramSvg(ok) ?? '';
  assert.ok(!cleaned.includes('@import') && !cleaned.includes('Inter'));
  assert.match(cleaned, /font-family: system-ui, -apple-system/);
  assert.match(cleaned, /font-family: ui-monospace/);
  for (const bad of [
    '<script>x</script>',
    '<foreignObject></foreignObject>',
    '<image href="#a"/>',
    '<g onclick="x"/>',
    '<a href="javascript:x"/>',
    '<use href="https://x.example/a.svg#b"/>',
    '<use href="other.svg#b"/>',
    '<path fill="url(https://x.example/a)"/>',
    '<path fill="&#117;rl(https://x.example/a)"/>',
    '<path fill="url(x.png)"/>',
    '<text>&colon;</text><a href="&Tab;x"/>',
    `<g>${'a'.repeat(512 * 1024)}</g>`,
  ]) {
    assert.equal(
      cleanDiagramSvg(ok.replace('</svg>', `${bad}</svg>`)),
      undefined,
      bad.slice(0, 40),
    );
  }
  // Label text that merely mentions markup is inert.
  assert.ok(
    cleanDiagramSvg(
      ok.replace('</svg>', '<text>&lt;script&gt; on=1</text></svg>'),
    ),
  );
});

test('the same build twice gives byte-identical files and manifest rows', async () => {
  const sources = [TYPES.flowchart, TYPES.sequence, TYPES.er];
  const a = await build(sources);
  const b = await build(sources);
  try {
    const rowsA = diagramRows(a.manifest);
    const rowsB = diagramRows(b.manifest);
    assert.equal(rowsA.length, 6);
    assert.deepEqual(rowsA, rowsB);
    assert.deepEqual(
      await filesOf(a.outputDirectory, rowsA),
      await filesOf(b.outputDirectory, rowsB),
    );
    assert.deepEqual(
      rowsA.map((r) => r.path),
      [...rowsA.map((r) => r.path)].sort(),
    );
  } finally {
    await a.cleanup();
    await b.cleanup();
  }
});

test('the 101st distinct diagram stays a code block', () => {
  const sources = Array.from(
    { length: MAX_DIAGRAMS + 1 },
    (_v, n) => `graph TD\n  A${String(n).padStart(3, '0')} --> B`,
  );
  const prepared = prepareDiagrams([...sources, sources[0]], renderDiagram);
  assert.equal(prepared.size, MAX_DIAGRAMS);
  assert.ok(prepared.has(sources[0]));
  assert.ok(!prepared.has(sources[MAX_DIAGRAMS]));
});

test('the stored form is a figure with the escaped source and is stable under the sanitizer', () => {
  const html = stored('graph TD\n  A["a & b"] --> B\n  B --> C');
  assert.match(
    html,
    /<figure class="g-diagram" data-gala-block="mermaid"><pre><code>graph TD\n {2}A\["a &amp; b"\] --&gt; B\n {2}B --&gt; C<\/code><\/pre><\/figure>\n/,
  );
  assertPolicyConformantHtml(html, computeBodyDigest(html), 'test');
  const bad =
    '<figure class="g-diagram" data-gala-block="video"><pre><code>x</code></pre></figure>\n';
  assert.throws(() =>
    assertPolicyConformantHtml(bad, computeBodyDigest(bad), 'test'),
  );
  assert.deepEqual(FENCED_BLOCKS.mermaid, {
    className: 'g-diagram',
    required: [],
    optional: [],
  });
});

test('the feed, email and llms forms carry the source as code', () => {
  const html = stored('graph TD\n  A --> B');
  const lean = leanBlocks(html, () => undefined);
  assert.equal(
    lean,
    'Intro.\n'.replace('Intro.\n', '<p>Intro.</p>\n') +
      '<pre><code>graph TD\n  A --&gt; B</code></pre>\n',
  );
  assert.ok(!lean.includes('<img'));
  const email = toEmailSafeHtml(lean, 'https://blog.example/notes/a/');
  assert.match(email, /<pre[^>]*><code[^>]*>graph TD/);
  assert.equal(
    htmlToText(html),
    'Intro.\n\n```mermaid\ngraph TD\n  A --> B\n```',
  );
});

test('diagramAlt is in every catalog and the base layer shows one image per mode with no new hook', () => {
  for (const [tag, catalog] of Object.entries(CATALOGS)) {
    assert.match(String(catalog.diagramAlt), /\S/, tag);
  }
  const css = GALA_BASE_COMPONENT_CSS;
  assert.match(css, /figure\.g-diagram a:nth-child\(2\) \{ display: none; \}/);
  assert.match(
    css,
    /\[data-gala-resolved-color-mode="dark"\] figure\.g-diagram a:first-child \{ display: none; \}/,
  );
  assert.match(
    css,
    /figure\.g-diagram img \{[^}]*max-width: 100%; height: auto/,
  );
  assert.ok(
    !Object.values(COMPONENT_CLASS_GROUPS).flat().includes('g-diagram'),
  );
});

test('the preview draws a diagram only when given a renderer', async () => {
  const input = {
    publication: { id: 'p', title: 'Demo', defaultLanguage: 'en' },
    authors: [
      { id: '019c0000-0000-7000-8000-000000000001', displayName: 'Ann' },
    ],
    navigation: { items: [] },
    appearance: {
      colorMode: { default: 'system', allowed: ['system', 'light', 'dark'] },
    },
    post: {
      frontmatter: {
        id: '019c0000-0000-7000-8000-000000000001',
        title: 'Hello',
        language: 'en',
        slug: 'hello',
        publishedAt: '2025-01-01T00:00:00.000Z',
        authorIds: ['019c0000-0000-7000-8000-000000000001'],
      },
      markdown: fence(`accTitle: Flow\n${FLOW}`),
    },
    baseUrl: 'https://example.com/',
    basePath: '/',
  };
  const getMessages = await loadMessagesFor(previewLanguages(input));
  const without = renderContentPreview(input, { getMessages });
  assert.match(without.html, /<pre><code>accTitle: Flow\n/);
  assert.ok(!without.html.includes('data-gala-block="mermaid"'));
  const withRenderer = renderContentPreview(input, {
    getMessages,
    renderDiagram,
  });
  assert.match(
    withRenderer.html,
    /<figure class="g-diagram" data-gala-block="mermaid"><a href="data:image\/svg\+xml;charset=utf-8,%3Csvg[^"]*"><img src="data:image\/svg\+xml;charset=utf-8,%3Csvg[^"]*" alt="Flow" width="\d+" height="\d+"/,
  );
  assert.ok(!withRenderer.html.includes('fonts.googleapis'));
  // A renderer that throws leaves the code block.
  const failing = renderContentPreview(input, {
    getMessages,
    renderDiagram: () => {
      throw new Error('no');
    },
  });
  assert.match(failing.html, /<pre><code>accTitle: Flow/);
  assert.throws(() =>
    renderContentPreview(input, { getMessages, renderDiagram: 'x' }),
  );
});

test('diagnoseDiagram names why a source would stay a code block', () => {
  const draw = (/** @type {string} */ svg) => () => svg;
  const wrap = (/** @type {string} */ inner) =>
    `<svg xmlns="http://www.w3.org/2000/svg" width="10" height="20">${inner}</svg>`;
  assert.deepEqual(diagnoseDiagram('graph TD\n A --> B', renderDiagram), {
    ok: true,
  });
  for (const source of ['gantt\n title x', 'pie\n "a": 1', 'mindmap\n root']) {
    assert.deepEqual(diagnoseDiagram(source, renderDiagram), {
      ok: false,
      reason: 'unsupported-type',
    });
  }
  assert.deepEqual(diagnoseDiagram('', renderDiagram), {
    ok: false,
    reason: 'syntax',
  });
  assert.deepEqual(
    diagnoseDiagram('x', () => {
      throw new Error('bad edge');
    }),
    { ok: false, reason: 'syntax' },
  );
  // The real renderer draws nothing (0 by 0) for these instead of throwing.
  for (const source of [
    'sequenceDiagram\n  A->>B Hello no colon',
    'stateDiagram-v2\n  [*] -> Draft ->',
    'erDiagram\n  SITE ||--o{',
    'graph TD\n  )))((( ',
  ]) {
    assert.deepEqual(diagnoseDiagram(source, renderDiagram), {
      ok: false,
      reason: 'syntax',
    });
  }
  assert.deepEqual(
    diagnoseDiagram(
      'graph TD\n A["see https://example.com/x"] --> B',
      renderDiagram,
    ),
    { ok: false, reason: 'web-address' },
  );
  assert.deepEqual(
    diagnoseDiagram('x', draw(wrap('<path fill="url(x.png)"/>'))),
    {
      ok: false,
      reason: 'web-address',
    },
  );
  for (const inner of [
    '<script>x</script>',
    '<g onclick="x"/>',
    '<a href="other.svg"/>',
  ]) {
    assert.deepEqual(diagnoseDiagram('x', draw(wrap(inner))), {
      ok: false,
      reason: 'unsafe-content',
    });
  }
  assert.deepEqual(
    diagnoseDiagram('x', draw(wrap(`<g>${'a'.repeat(512 * 1024)}</g>`))),
    { ok: false, reason: 'too-large' },
  );
  // The verdict agrees with `prepareDiagram`.
  for (const source of ['graph TD\n A --> B', 'gantt\n title x']) {
    assert.equal(
      diagnoseDiagram(source, renderDiagram).ok,
      prepareDiagram(source, renderDiagram) !== undefined,
    );
  }
});

test('diagramSourceProblem applies the limits the fence enforces', () => {
  assert.equal(diagramSourceProblem('graph TD\n A --> B\n'), undefined);
  assert.equal(diagramSourceProblem('  \n'), 'empty');
  assert.equal(diagramSourceProblem('graph TD\u0000'), 'control-character');
  assert.equal(diagramSourceProblem('a'.repeat(20000)), undefined);
  assert.equal(diagramSourceProblem('a'.repeat(20001)), 'too-long');
});
