/** The Mermaid renderer, loaded on demand (`@rathnasgala2/template/diagram-renderer`). */

/**
 * Draws Mermaid source as one SVG string in a colour mode.
 *
 * @throws {Error} when the source is not a supported diagram or has a syntax
 *   error
 */
export function renderDiagram(
  source: string,
  options: { mode: 'light' | 'dark' },
): string;
