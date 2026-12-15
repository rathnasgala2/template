/**
 * The reader extras (schemas 3.64.0): a post's `social` members (a title, a
 * description and a share URL for social cards and share buttons only), its
 * `embed` (one frame under the text) and the publication's `embeds` allowlist
 * (the https origins a frame may come from).
 *
 * The renderer is released before the schema is pinned, and a closed schema
 * rejects what it does not know, so the members are checked here and left out
 * of the schema validation (`internal/forward-compat.js`). When the pin reaches
 * 3.64.0 this step changes nothing a valid input can see.
 *
 * The frame is emitted by the page shell, never from post Markdown: the body
 * sanitizer and `html: false` stay as they are. It adds no class: its styling
 * hangs on the `data-gala-embed` attribute, as the end-of-post action does.
 */

import { BuildInputValidationError } from '../errors.js';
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
 * @param {unknown} value any value
 * @returns {value is Record<string, any>} whether it is a plain object
 */
function isRecord(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * @param {unknown} value a candidate text member
 * @param {number} max the longest allowed
 * @returns {boolean} whether it is plain text of 1 to `max` characters
 */
function isText(value, max) {
  return (
    typeof value === 'string' &&
    value.length >= 1 &&
    value.length <= max &&
    // eslint-disable-next-line no-control-regex
    !/[\u0000-\u001f\u007f]/.test(value)
  );
}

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
 * @param {unknown} social a post's `social` member
 * @returns {string | undefined} what is wrong with it, or `undefined`
 */
function socialProblem(social) {
  if (!isRecord(social)) return 'it must be an object';
  for (const key of Object.keys(social)) {
    if (!['title', 'description', 'shareUrl'].includes(key)) {
      return `${key} is not a member of social`;
    }
  }
  if ('title' in social && !isText(social.title, 200)) {
    return 'title must be plain text of 1 to 200 characters';
  }
  if ('description' in social && !isText(social.description, 500)) {
    return 'description must be plain text of 1 to 500 characters';
  }
  if ('shareUrl' in social && parseHttps(social.shareUrl) === undefined) {
    return 'shareUrl must be an https URL';
  }
  return undefined;
}

/**
 * @param {unknown} value a size member
 * @param {number} min the least allowed
 * @param {number} max the most allowed
 * @returns {boolean} whether it is an integer in range
 */
function isSize(value, min, max) {
  return (
    Number.isInteger(value) &&
    /** @type {number} */ (value) >= min &&
    /** @type {number} */ (value) <= max
  );
}

/**
 * @param {unknown} embed a post's `embed` member
 * @returns {string | undefined} what is wrong with it, or `undefined`
 */
function embedProblem(embed) {
  if (!isRecord(embed)) return 'it must be an object';
  for (const key of Object.keys(embed)) {
    if (!['url', 'title', 'width', 'height'].includes(key)) {
      return `${key} is not a member of embed`;
    }
  }
  if (parseHttps(embed.url) === undefined) return 'url must be an https URL';
  if (!isText(embed.title, 120)) {
    return 'title must be plain text of 1 to 120 characters';
  }
  if ('width' in embed && !isSize(embed.width, 120, 1600)) {
    return 'width must be a whole number from 120 to 1600';
  }
  if ('height' in embed && !isSize(embed.height, 80, 1600)) {
    return 'height must be a whole number from 80 to 1600';
  }
  return undefined;
}

/**
 * @param {unknown} embeds the publication's `embeds` member
 * @returns {string | undefined} what is wrong with it, or `undefined`
 */
function embedsProblem(embeds) {
  if (!isRecord(embeds)) return 'it must be an object';
  for (const key of Object.keys(embeds)) {
    if (key !== 'allowedOrigins') return `${key} is not a member of embeds`;
  }
  const origins = embeds.allowedOrigins;
  if (!Array.isArray(origins) || origins.length < 1 || origins.length > 16) {
    return 'allowedOrigins must list 1 to 16 https origins';
  }
  for (const origin of origins) {
    const url = parseHttps(origin);
    // An origin is a scheme and a host (and a port): no path, no credentials.
    if (url === undefined || url.origin !== origin) {
      return `${JSON.stringify(origin)} is not an https origin (scheme and host, no path)`;
    }
  }
  return undefined;
}

/**
 * @param {string} instancePointer where the member sits
 * @param {string} rule the rule's name
 * @param {string} problem what is wrong
 * @returns {Record<string, string>} the diagnostic
 */
function diagnostic(instancePointer, rule, problem) {
  return {
    code: 'READER_EXTRA_INVALID',
    severity: 'ERROR',
    instancePointer,
    actualValueClass: 'object',
    rule,
    remediation: `${instancePointer.split('/').at(-1)} is invalid: ${problem}.`,
  };
}

/**
 * Check the reader extras of a candidate build input and remove them for the
 * schema validation. The input itself is never changed.
 *
 * @param {Record<string, any>} buildInput the candidate build input
 * @returns {Record<string, any>} the value to validate against the schema (the
 *   same object when there is nothing to remove)
 * @throws {BuildInputValidationError} for an invalid member
 */
export function withoutReaderExtras(buildInput) {
  let result = buildInput;
  /** @type {Record<string, string>[]} */
  const diagnostics = [];

  if (Array.isArray(buildInput.content)) {
    let changed = false;
    const content = buildInput.content.map((record, index) => {
      const frontmatter = record?.frontmatter;
      if (!isRecord(frontmatter)) return record;
      if (!('social' in frontmatter) && !('embed' in frontmatter)) {
        return record;
      }
      const base = `/content/${index}/frontmatter`;
      if ('social' in frontmatter) {
        const problem = socialProblem(frontmatter.social);
        if (problem !== undefined) {
          diagnostics.push(
            diagnostic(`${base}/social`, 'template:post-social', problem),
          );
        }
      }
      if ('embed' in frontmatter) {
        const problem = embedProblem(frontmatter.embed);
        if (problem !== undefined) {
          diagnostics.push(
            diagnostic(`${base}/embed`, 'template:post-embed', problem),
          );
        }
      }
      const rest = { ...frontmatter };
      delete rest.social;
      delete rest.embed;
      changed = true;
      return { ...record, frontmatter: rest };
    });
    if (changed) result = { ...result, content };
  }

  const publication = buildInput.publication;
  if (isRecord(publication) && 'embeds' in publication) {
    const problem = embedsProblem(publication.embeds);
    if (problem !== undefined) {
      diagnostics.push(
        diagnostic(
          '/publication/embeds',
          'template:publication-embeds',
          problem,
        ),
      );
    }
    const rest = { ...publication };
    delete rest.embeds;
    result = { ...result, publication: rest };
  }
  if (diagnostics.length > 0) throw new BuildInputValidationError(diagnostics);
  return result;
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
