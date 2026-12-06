/**
 * The real Mermaid renderer: `renderPublication` hands it to `diagrams.js`,
 * and the package's `./diagram-renderer` entry point lets the App load it on
 * demand in a browser (`beautiful-mermaid` is pure JavaScript, synchronous,
 * with no network and no Node import). The `./preview` import graph never
 * reaches this module, so a page that draws no diagram never loads the
 * renderer. `renderMermaidASCII` is never used (its memory grows without
 * bound).
 */

import { renderMermaidSVG } from 'beautiful-mermaid';

/** The two palettes, both on a transparent background. */
const PALETTES = Object.freeze({
  light: { bg: '#FFFFFF', fg: '#27272A', transparent: true },
  dark: { bg: '#18181B', fg: '#E4E4E7', transparent: true },
});

/**
 * @param {string} source Mermaid source
 * @param {{mode: 'light' | 'dark'}} options the colour mode
 * @returns {string} the SVG
 * @throws {Error} when the source is not a supported diagram
 */
export function renderDiagram(source, { mode }) {
  return renderMermaidSVG(source, PALETTES[mode]);
}
