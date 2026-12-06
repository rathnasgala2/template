/**
 * The editor's checker: `canvasBlockProblem` and the exports of the
 * browser-safe `./preview` entry. (Parity with the renderer is asserted by
 * every fixture of the four fence tests.)
 */

import { strict as assert } from 'node:assert';
import { test } from 'node:test';

import * as preview from '../src/core/preview.js';

const { canvasBlockProblem } = preview;
const OK = {
  steps: 'step1: a\nstep2: b',
  stats: 'value1: 1\nlabel1: a\nvalue2: 2\nlabel2: b',
  compare: 'left: A\nright: B\nleft1: a\nright1: b',
  cta: 'label: Go\nurl: /a',
};
const x = (/** @type {number} */ n) => 'x'.repeat(n);
const twelve = Array.from({ length: 12 }, (_, i) => `step${i + 1}: s`).join(
  '\n',
);

/** @type {[string, string, {code: string, key?: string}][]} */
const CASES = [
  ['steps', 'step1: a\nnot a pair', { code: 'not-key-value' }],
  ['steps', 'step1: a\nstep1: b', { code: 'repeated-key', key: 'step1' }],
  ['steps', 'title: t', { code: 'missing', key: 'step1' }],
  ['steps', 'step1: a\nstep2:', { code: 'missing', key: 'step2' }],
  ['steps', `step1: a\nstep2: ${x(121)}`, { code: 'too-long', key: 'step2' }],
  ['steps', 'step1: a\nstep3: c', { code: 'gap', key: 'step2' }],
  ['steps', 'step1: a', { code: 'too-few', key: 'step2' }],
  ['steps', `${twelve}\nstep13: s`, { code: 'too-many', key: 'step13' }],
  [
    'steps',
    'step1: a\nstep2: b\ndetail3: d',
    { code: 'unpaired', key: 'step3' },
  ],
  [
    'steps',
    'step1: a\nstep2: b\u0007',
    { code: 'control-character', key: 'step2' },
  ],
  [
    'stats',
    'value1: 1\nlabel1: a\nvalue2: 2\nlabel2: b\nvalue3: 3',
    { code: 'unpaired', key: 'label3' },
  ],
  [
    'stats',
    'value1: 1\nlabel1: a\nvalue2: 2\nlabel2: b\nlabel3: c',
    { code: 'unpaired', key: 'value3' },
  ],
  ['stats', 'value1: 1\nlabel1: a', { code: 'too-few', key: 'value2' }],
  [
    'stats',
    'value1: 1\nlabel1: a\nvalue3: 3\nlabel3: c',
    { code: 'gap', key: 'value2' },
  ],
  [
    'stats',
    `${OK.stats}\nvalue3: 3\nlabel3: c\nvalue4: 4\nlabel4: d\nvalue5: 5\nlabel5: e`,
    { code: 'too-many', key: 'value5' },
  ],
  [
    'stats',
    `value1: ${x(13)}\nlabel1: a\nvalue2: 2\nlabel2: b`,
    { code: 'too-long', key: 'value1' },
  ],
  ['compare', 'left: A\nright: B', { code: 'missing', key: 'left1' }],
  [
    'compare',
    'right: B\nleft1: a\nright1: b',
    { code: 'missing', key: 'left' },
  ],
  [
    'compare',
    'left: A\nright: B\nleft1: a',
    { code: 'unpaired', key: 'right1' },
  ],
  [
    'compare',
    'left: A\nright: B\nright1: a',
    { code: 'unpaired', key: 'left1' },
  ],
  ['cta', 'url: /a', { code: 'missing', key: 'label' }],
  ['cta', 'label: Go', { code: 'missing', key: 'url' }],
  ['cta', 'label: Go\nurl: //evil.example', { code: 'bad-url', key: 'url' }],
  [
    'cta',
    'label: Go\nurl: javascript:alert(1)',
    { code: 'bad-url', key: 'url' },
  ],
  ['cta', 'label: Go\nurl: http://a.example', { code: 'bad-url', key: 'url' }],
  [
    'cta',
    'label: Go\nurl: /a\u0007',
    { code: 'control-character', key: 'url' },
  ],
  ['cta', `label: ${x(41)}\nurl: /a`, { code: 'too-long', key: 'label' }],
];

/** @type {[string, string, {code: string, key?: string}][]} */
const OLDER = [
  [
    'video',
    'provider: youtube\nid: dQw4w9WgXcQ',
    { code: 'missing', key: 'title' },
  ],
  [
    'video',
    'provider: tiktok\nid: dQw4w9WgXcQ\ntitle: t',
    { code: 'bad-value', key: 'provider' },
  ],
  [
    'video',
    'provider: youtube\nid: short\ntitle: t',
    { code: 'bad-value', key: 'id' },
  ],
  [
    'video',
    'provider: youtube\nid: dQw4w9WgXcQ\ntitle: t\nposter: https://a.example/a.jpg',
    { code: 'bad-path', key: 'poster' },
  ],
  [
    'video',
    'provider: youtube\nid: dQw4w9WgXcQ\ntitle: t\nposter: a.pdf',
    { code: 'bad-path', key: 'poster' },
  ],
  [
    'bookmark',
    'url: ftp://a.example\ntitle: t',
    { code: 'bad-url', key: 'url' },
  ],
  ['bookmark', 'url: https://a.example', { code: 'missing', key: 'title' }],
  [
    'bookmark',
    `url: https://a.example\ntitle: t\nsite: ${x(101)}`,
    { code: 'too-long', key: 'site' },
  ],
  ['file', 'path: files/a.txt\ntitle: t', { code: 'bad-path', key: 'path' }],
  ['file', 'path: ../a.pdf\ntitle: t', { code: 'bad-path', key: 'path' }],
  [
    'poll',
    'id: Bad Id\nquestion: q\noption1: a\noption2: b',
    { code: 'bad-value', key: 'id' },
  ],
  [
    'poll',
    'id: p\nquestion: q\noption1: a',
    { code: 'missing', key: 'option2' },
  ],
  [
    'poll',
    'id: p\nquestion: q\noption1: a\noption2: b\noption4: d',
    { code: 'gap', key: 'option3' },
  ],
  [
    'poll',
    'id: p\nquestion: q\noption1: a\noption2: b\noption3: c\noption4: d\noption5: e\noption6: f\noption7: g',
    { code: 'too-many', key: 'option7' },
  ],
  [
    'quote',
    'text: t\nname: n\nurl: http://a.example',
    { code: 'bad-url', key: 'url' },
  ],
  [
    'quote',
    'text: t\nname: n\nphoto: https://a.example/a.jpg',
    { code: 'bad-path', key: 'photo' },
  ],
  ['quote', `text: ${x(601)}\nname: n`, { code: 'too-long', key: 'text' }],
];

test('the older blocks say why too', () => {
  for (const [name, body, expected] of OLDER) {
    assert.deepEqual(
      canvasBlockProblem(name, body),
      expected,
      `${name}: ${body}`,
    );
  }
  for (const [name, body] of [
    [
      'video',
      'provider: youtube\nid: dQw4w9WgXcQ\ntitle: t\nposter: images/a.jpg',
    ],
    ['bookmark', 'url: https://www.a.example/x\ntitle: t'],
    ['file', 'path: files/a.pdf\ntitle: t'],
    ['poll', 'id: p\nquestion: q\noption1: a\noption2: b'],
    ['quote', 'text: t\nname: n\nurl: https://a.example\nphoto: a.png'],
    ['quote', 'name: n\nTEXT: t'],
  ]) {
    assert.equal(canvasBlockProblem(name, body), undefined, name);
  }
});

test('a well formed block has no problem; other names are not checked', () => {
  for (const [name, body] of Object.entries(OK)) {
    assert.equal(canvasBlockProblem(name, body), undefined, name);
  }
  assert.equal(canvasBlockProblem('mermaid', 'nonsense'), undefined);
  assert.equal(canvasBlockProblem('constructor', 'x'), undefined);
});

test('each malformed block says why', () => {
  for (const [name, body, expected] of CASES) {
    assert.deepEqual(
      canvasBlockProblem(name, body),
      expected,
      `${name}: ${body}`,
    );
  }
});

test('the preview entry exports the limits, the URL rule and the callout marker', () => {
  assert.deepEqual(
    [...preview.CALLOUT_KINDS],
    ['note', 'tip', 'important', 'warning', 'caution'],
  );
  assert.equal(preview.STEPS_LIMITS.stepsMax, 12);
  assert.equal(preview.STATS_LIMITS.pairsMax, 4);
  assert.equal(preview.COMPARE_LIMITS.rowsMax, 8);
  assert.equal(preview.CTA_LIMITS.labelMax, 40);
  assert.equal(preview.POLL_LIMITS.optionsMax, 6);
  assert.equal(preview.QUOTE_LIMITS.textMax, 600);
  assert.equal(preview.DIAGRAM_LIMITS.sourceMax, 20000);
  assert.equal(preview.isPostActionUrl('https://a.example/x'), true);
  assert.equal(preview.isPostActionUrl('//a.example'), false);
  assert.equal(preview.calloutMarker('[!tip]'), 'tip');
  assert.equal(preview.calloutMarker('[!NOTE]  '), 'note');
  for (const bad of ['[!FOO]', '[!TIP] x', 'x [!TIP]', '[! TIP]', '']) {
    assert.equal(preview.calloutMarker(bad), undefined, bad);
  }
});
