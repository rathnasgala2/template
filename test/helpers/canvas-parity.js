/**
 * The editor's checker and the renderer decide the same way: for one fence,
 * `canvasBlockProblem` is defined exactly when the render left a code block.
 */

import { strict as assert } from 'node:assert';

import { canvasBlockProblem } from '../../src/core/internal/fenced-blocks.js';

const CHECKED = new Set([
  'video',
  'bookmark',
  'file',
  'poll',
  'quote',
  'steps',
  'stats',
  'compare',
  'cta',
  'pagebreak',
]);

/**
 * @param {string} name the fence's info word
 * @param {string} body the fence's text
 * @param {string} html the rendered fence
 * @returns {string} the same HTML, after the assertion
 */
export function assertCheckerAgrees(name, body, html) {
  if (CHECKED.has(name)) {
    assert.equal(
      canvasBlockProblem(name, body) !== undefined,
      html.startsWith('<pre><code>'),
      `${name}: ${body}`,
    );
  }
  return html;
}
