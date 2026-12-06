/**
 * Diagrams: the pure half of the `mermaid` fence (`fenced-blocks.js` stores
 * the source; this module turns it into two cleaned SVG images).
 *
 * Browser-safe: no Node import and no renderer import. The renderer is
 * injected as `renderDiagram(source, {mode}) => string`, which returns an SVG
 * string or throws (`renderPublication` passes the real one from
 * `diagram-renderer.js`; the browser preview takes an optional one).
 *
 * Every SVG the renderer returns is untrusted text. It is cleaned (every
 * `@import` rule removed, the font family replaced by a system stack) and then
 * checked; a source whose renderer throws, or whose cleaned SVG fails a check,
 * has no result and stays an ordinary code block. A diagram never fails the
 * build.
 */

import { DIAGRAM_LIMITS } from './render-policy-content.js';
import { sha256HexOfText } from './sha256.js';
import { unescapeHtml } from './skeleton.js';

/** The most distinct diagrams one publication draws; later ones stay code. */
export const MAX_DIAGRAMS = 100;

/** The most bytes one cleaned SVG may have. */
export const MAX_SVG_BYTES = 512 * 1024;

/** The longest `accTitle` text used as an image's alt, in characters. */
const ALT_MAX = 300;

/** The two colour modes each diagram is drawn in. */
export const DIAGRAM_MODES = Object.freeze(['light', 'dark']);

const SANS = "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";
const MONO = 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';

/** The stored form of a `mermaid` block (`fenced-blocks.js`), source escaped. */
export const DIAGRAM_FIGURE =
  /<figure class="g-diagram" data-gala-block="mermaid"><pre><code>([\s\S]*?)<\/code><\/pre><\/figure>/g;

export const DIAGRAM_CONTROL =
  // eslint-disable-next-line no-control-regex
  /[\u0000-\u0008\u000b-\u001f\u007f]/;

const ACC_TITLE = /^[ \t]*accTitle[ \t]*:[ \t]*(.*)$/m;
const ACC_LINES = /^[ \t]*acc(?:Title|Descr)[ \t]*:.*(?:\n|$)/gm;
const ACC_BLOCK = /^[ \t]*accDescr[ \t]*\{[\s\S]*?\}[ \t]*(?:\n|$)/gm;

/**
 * @typedef {object} PreparedDiagram
 * @property {string} [alt] the `accTitle` text, when the source has one
 * @property {number} width the image's width in pixels
 * @property {number} height the image's height in pixels
 * @property {string} hash 64 hex characters naming the pair (content hash)
 * @property {string} light the cleaned SVG for the light colour mode
 * @property {string} dark the cleaned SVG for the dark colour mode
 */

/** @typedef {(source: string, options: {mode: 'light' | 'dark'}) => string} DiagramRenderer */

/**
 * @param {string} source Mermaid source
 * @returns {string | undefined} the `accTitle` text (Mermaid's own
 *   accessibility syntax), trimmed, when there is one
 */
export function diagramAltOf(source) {
  const text = ACC_TITLE.exec(source)?.[1].trim();
  return text === undefined || text === '' ? undefined : text.slice(0, ALT_MAX);
}

/**
 * @param {string} source Mermaid source
 * @returns {string} the source without its `accTitle` and `accDescr` lines
 *   (the renderer is not known to accept them)
 */
export function withoutAccessibilityLines(source) {
  return source.replace(ACC_BLOCK, '').replace(ACC_LINES, '');
}

/**
 * @param {string} body a stored, policy-conformant body
 * @returns {string[]} each `mermaid` block's source, entity-decoded
 */
export function diagramSourcesOf(body) {
  return [...body.matchAll(DIAGRAM_FIGURE)].map((m) => unescapeHtml(m[1]));
}

/**
 * @param {string} svg SVG text
 * @returns {string} the text with numeric character references decoded
 */
function decodeNumeric(svg) {
  return svg.replace(/&#(?:x([0-9a-f]+)|(\d+));/gi, (_all, hex, dec) => {
    const code = hex === undefined ? Number(dec) : Number.parseInt(hex, 16);
    return Number.isInteger(code) && code > 0 && code <= 0x10ffff
      ? String.fromCodePoint(code)
      : '';
  });
}

/**
 * @typedef {'too-large' | 'web-address' | 'unsafe-content'} SvgRejection
 */

/**
 * Clean one SVG and check it, naming the check that failed.
 *
 * @param {string} svg the renderer's SVG
 * @returns {{svg: string} | {reason: SvgRejection}} the cleaned SVG, or the
 *   reason it fails a check
 */
function checkDiagramSvg(svg) {
  const cleaned = svg
    .replace(/@import\s+url\([^)]*\)\s*;?/gi, '')
    .replace(/@import\s+(["'])[^"']*\1\s*;?/gi, '')
    .replace(/font-family\s*:\s*[^;}"]+/gi, (match) =>
      /mono|courier/i.test(match)
        ? `font-family: ${MONO}`
        : `font-family: ${SANS}`,
    )
    .replace(/font-family="([^"]*)"/gi, (_all, value) =>
      /mono|courier/i.test(value)
        ? `font-family="${MONO}"`
        : `font-family="${SANS}"`,
    );
  if (new TextEncoder().encode(cleaned).byteLength > MAX_SVG_BYTES) {
    return { reason: 'too-large' };
  }
  // Tag-level checks run on the text as written: a `<` in a label is
  // `&lt;` there, so label text can never look like a tag.
  if (
    /<script/i.test(cleaned) ||
    /<foreignObject/i.test(cleaned) ||
    /<image\b/i.test(cleaned) ||
    /<[a-z][^>]*\son[a-z]+\s*=/i.test(cleaned) ||
    // A named entity beyond the five predefined ones could hide a character.
    /&(?!(?:amp|lt|gt|quot|apos);|#)[a-z][a-z0-9]*;/i.test(cleaned)
  ) {
    return { reason: 'unsafe-content' };
  }
  // Value-level checks run on the text as written and with numeric character
  // references decoded. A web address (typically in a label or a style) is
  // named apart from every other rejection.
  const texts = [cleaned, decodeNumeric(cleaned)];
  for (const text of texts) {
    if (
      /\burl\(\s*(?!['"]?#)/i.test(text) ||
      /https?:\/\/(?!www\.w3\.org\/)/i.test(text)
    ) {
      return { reason: 'web-address' };
    }
  }
  for (const text of texts) {
    if (
      /javascript\s*:/i.test(text) ||
      /@import/i.test(text) ||
      /\bimage(?:-set)?\(/i.test(text) ||
      /\bhref\s*=\s*["']?\s*(?!#)/i.test(text)
    ) {
      return { reason: 'unsafe-content' };
    }
  }
  return { svg: cleaned };
}

/**
 * Clean one SVG and check it.
 *
 * @param {string} svg the renderer's SVG
 * @returns {string | undefined} the cleaned SVG, or `undefined` when it fails
 *   a check
 */
export function cleanDiagramSvg(svg) {
  const checked = checkDiagramSvg(svg);
  return 'svg' in checked ? checked.svg : undefined;
}

/**
 * @param {string} svg a cleaned SVG
 * @returns {{width: number, height: number} | undefined} the root element's
 *   own `width` and `height`, rounded to whole pixels
 */
function sizeOf(svg) {
  const root = /^\s*<svg\b[^>]*>/i.exec(svg)?.[0] ?? '';
  const width = Number(/\swidth="([0-9.]+)"/.exec(root)?.[1]);
  const height = Number(/\sheight="([0-9.]+)"/.exec(root)?.[1]);
  return width > 0 && height > 0
    ? { width: Math.round(width), height: Math.round(height) }
    : undefined;
}

/**
 * Draw one source in both colour modes.
 *
 * @param {string} source the Mermaid source
 * @param {DiagramRenderer} renderDiagram the injected renderer
 * @returns {PreparedDiagram | undefined} the pair, or `undefined` when the
 *   renderer throws or an SVG fails the cleaning checks
 */
export function prepareDiagram(source, renderDiagram) {
  const alt = diagramAltOf(source);
  const drawable = withoutAccessibilityLines(source);
  /** @type {Record<string, string>} */
  const drawn = {};
  for (const mode of DIAGRAM_MODES) {
    let raw;
    try {
      raw = renderDiagram(drawable, {
        mode: /** @type {'light' | 'dark'} */ (mode),
      });
    } catch {
      return undefined;
    }
    if (typeof raw !== 'string') return undefined;
    const cleaned = cleanDiagramSvg(raw);
    if (cleaned === undefined) return undefined;
    drawn[mode] = cleaned;
  }
  const size = sizeOf(drawn.light);
  if (size === undefined) return undefined;
  return {
    ...(alt === undefined ? {} : { alt }),
    ...size,
    hash: sha256HexOfText(`${drawn.light}\u0000${drawn.dark}`),
    light: drawn.light,
    dark: drawn.dark,
  };
}

/**
 * Draw every distinct source, in sorted order, up to {@link MAX_DIAGRAMS}.
 *
 * @param {Iterable<string>} sources the Mermaid sources (repeats allowed)
 * @param {DiagramRenderer} renderDiagram the injected renderer
 * @returns {Map<string, PreparedDiagram>} each drawn source with its pair; a
 *   source with no entry stays a code block
 */
export function prepareDiagrams(sources, renderDiagram) {
  /** @type {Map<string, PreparedDiagram>} */
  const prepared = new Map();
  for (const source of [...new Set(sources)].sort()) {
    if (prepared.size >= MAX_DIAGRAMS) break;
    const diagram = prepareDiagram(source, renderDiagram);
    if (diagram !== undefined) prepared.set(source, diagram);
  }
  return prepared;
}

/**
 * @param {string} hash a prepared diagram's hash
 * @param {'light' | 'dark'} mode the colour mode
 * @returns {string} its output-relative path, before the base path
 */
export function diagramOutputPath(hash, mode) {
  return `assets/media/${hash}/diagram-${mode}.svg`;
}

/**
 * @typedef {'unsupported-type' | 'syntax' | 'web-address' | 'unsafe-content' | 'too-large'} DiagramReason
 */

/**
 * Say why a source would stay a code block (or that it would be drawn): the
 * same steps as {@link prepareDiagram}, with the reason kept.
 *
 * @param {string} source the Mermaid source
 * @param {DiagramRenderer} renderDiagram the injected renderer
 * @returns {{ok: true} | {ok: false, reason: DiagramReason}} the verdict
 */
export function diagnoseDiagram(source, renderDiagram) {
  const drawable = withoutAccessibilityLines(source);
  for (const mode of DIAGRAM_MODES) {
    let raw;
    try {
      raw = renderDiagram(drawable, {
        mode: /** @type {'light' | 'dark'} */ (mode),
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : '';
      return {
        ok: false,
        reason: /invalid mermaid header/i.test(message)
          ? 'unsupported-type'
          : 'syntax',
      };
    }
    if (typeof raw !== 'string') return { ok: false, reason: 'syntax' };
    const checked = checkDiagramSvg(raw);
    if ('reason' in checked) return { ok: false, reason: checked.reason };
    // A source the renderer cannot follow does not always throw: it can
    // return an empty drawing (0 by 0), which is a writing mistake.
    if (mode === 'light' && sizeOf(checked.svg) === undefined) {
      return { ok: false, reason: 'syntax' };
    }
  }
  return { ok: true };
}

/**
 * The limits `fenced-blocks.js` enforces when it stores a `mermaid` block.
 *
 * @param {string} source the Mermaid source
 * @returns {'too-long' | 'control-character' | 'empty' | undefined} what is
 *   wrong with it, or `undefined`
 */
export function diagramSourceProblem(source) {
  const text = source.replace(/\s+$/, '');
  if (text.trim() === '') return 'empty';
  if (DIAGRAM_CONTROL.test(text)) return 'control-character';
  if ([...text].length > DIAGRAM_LIMITS.sourceMax) return 'too-long';
  return undefined;
}
