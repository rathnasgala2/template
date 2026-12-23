/**
 * The reader extras (schemas 3.64.0): a post's `social` members (a title, a
 * description and a share URL for social cards and share buttons only), its
 * `embed` (one frame under the text) and the publication's `embeds` allowlist
 * (the https origins a frame may come from).
 *
 * The schema (3.64.0 on) validates the members' shape; this module reads them
 * and checks what the schema leaves to its consumers (a frame's origin against
 * the allowlist, at render time).
 *
 * The frame is emitted by the page shell, never from post Markdown: the body
 * sanitizer and `html: false` stay as they are. It adds no class: its styling
 * hangs on the `data-gala-embed` attribute, as the end-of-post action does.
 */

import { escapeHtml } from './skeleton.js';

/** @type {number} the longest an origin or a URL may be */
const MAX_URL_LENGTH = 2048;
/** @type {number} the frame size used when the post names none */
export const EMBED_DEFAULT_WIDTH = 640;
/** @type {number} the frame height used when the post names none */
export const EMBED_DEFAULT_HEIGHT = 400;

/** @type {import('../manifest.js').ManifestFinding} the warning for a frame that is not shown */
export const EMBED_NOT_ALLOWED_FINDING = Object.freeze({
  code: 'EMBED_ORIGIN_NOT_ALLOWED',
  severity: /** @type {const} */ ('warning'),
  pointer: '/publication/embeds',
  messageKey: 'embed-origin-not-allowed',
});

/**
 * @param {unknown} value a candidate URL
 * @returns {URL | undefined} the parsed `https:` URL, else `undefined`
 */
function parseHttps(value) {
  if (typeof value !== 'string' || value.length > MAX_URL_LENGTH) {
    return undefined;
  }
  if (!/^https:\/\/[^\s]+$/.test(value)) return undefined;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && url.hostname !== '' ? url : undefined;
  } catch {
    return undefined;
  }
}

/**
 * @param {{social?: {title?: string, description?: string, shareUrl?: string}}} frontmatter
 *   a post's front matter
 * @returns {{title?: string, description?: string, shareUrl?: string}} its
 *   social members (empty when it has none)
 */
export function socialOf(frontmatter) {
  return frontmatter.social ?? {};
}

/**
 * @param {unknown} value a URL
 * @returns {string | undefined} the exact origin (scheme, host and port) of an
 *   `https:` URL that carries no credentials, else `undefined`
 */
export function embedOriginOf(value) {
  const url = parseHttps(value);
  if (url === undefined || url.username !== '' || url.password !== '') {
    return undefined;
  }
  return url.origin;
}

/**
 * Whether a post's frame may be shown: its URL's origin is one of the
 * publication's allowed origins, compared whole (never by prefix or substring).
 *
 * @param {{url: string} | undefined} embed the post's `embed`
 * @param {{allowedOrigins: readonly string[]} | undefined} embeds the
 *   publication's `embeds`
 * @returns {boolean} whether the frame renders
 */
export function embedAllowed(embed, embeds) {
  if (embed === undefined || embeds === undefined) return false;
  const origin = embedOriginOf(embed.url);
  return origin !== undefined && embeds.allowedOrigins.includes(origin);
}

/**
 * The manifest warnings for the posts whose frame is not shown: one finding,
 * `EMBED_ORIGIN_NOT_ALLOWED`, per post, at `/content/<index>/frontmatter/embed`.
 *
 * @param {import('../../../types/index.d.ts').NormalizedBuildInput} input a
 *   validated build input
 * @param {readonly import('../../../types/index.d.ts').ContentBuildRecord[]} articles
 *   the published articles
 * @returns {import('../manifest.js').ManifestFinding[]} the warnings
 */
export function embedFindings(input, articles) {
  const embeds = /** @type {any} */ (input.publication).embeds;
  /** @type {import('../manifest.js').ManifestFinding[]} */
  const found = [];
  for (const record of articles) {
    const embed = /** @type {any} */ (record.frontmatter).embed;
    if (embed === undefined || embedAllowed(embed, embeds)) continue;
    found.push({
      ...EMBED_NOT_ALLOWED_FINDING,
      pointer: `/content/${input.content.indexOf(record)}/frontmatter/embed`,
    });
  }
  return found;
}

/**
 * The frame, for the page shell to place after the article body.
 *
 * @param {object} options
 * @param {{url: string, title: string, width?: number, height?: number}} options.embed
 *   the post's `embed`
 * @returns {string} the `figure` holding one `iframe`
 */
export function renderEmbedFrame({ embed }) {
  const width = embed.width ?? EMBED_DEFAULT_WIDTH;
  const height = embed.height ?? EMBED_DEFAULT_HEIGHT;
  return (
    `<figure data-gala-embed>` +
    `<iframe src="${escapeHtml(embed.url)}" title="${escapeHtml(embed.title)}" width="${width}" height="${height}" loading="lazy" referrerpolicy="strict-origin-when-cross-origin" sandbox="allow-scripts allow-same-origin allow-popups"></iframe>` +
    `</figure>`
  );
}
