/**
 * Document-relative same-site URLs for a site served under a path of its
 * owner's domain ("layout 1b": `baseUrl` carries a path such as
 * `https://example.com/blog/`, `basePath` is `/`, the files sit at the
 * artifact root and a proxy maps the public path onto them).
 *
 * The renderer builds every same-site URL root-relative with the public path
 * (`/blog/assets/gala-base-v1.css`). That resolves at the public address and
 * 404s at the hosting origin (`https://owner.github.io/repo/`), where the
 * same files live under a different mount point. This module rewrites each
 * URL a browser resolves into a URL relative to the page that carries it
 * (`./assets/…`, `../assets/…`), so the same files work at any mount point.
 *
 * URLs that must be public stay absolute on `baseUrl`: they are already
 * absolute (og:image, JSON-LD, sitemap, feeds, share URL) and this pass does
 * not touch them. Two root-relative cases are made absolute on purpose: the
 * `rel="canonical"` link and `hreflang` alternates (search engines need a full
 * URL), and every URL on the generated error page (a host serves `404.html`
 * for a missing path at any depth, so no relative prefix is right there). The
 * error page's own CSP admits the public origin for the resource directives it
 * uses (`admitPublicOrigin`), so those absolute URLs also load at the hosting
 * origin, where `'self'` is another origin.
 *
 * `siteRelativeUrl` is the one helper that computes a relative URL; the HTML
 * pass below routes every browser-resolved attribute through it. Sites without
 * a path in `baseUrl`, or with a non-root `basePath`, are left untouched
 * (`usesSiteRelativeUrls`).
 */

import { SCRIPT_LIST_ATTRIBUTE } from './ads/script-loader.js';
import { serializeJsonLd } from './structured-data.js';

/**
 * Whether a build uses document-relative same-site URLs: `baseUrl` carries a
 * path and `basePath` is `/`.
 *
 * @param {string} baseUrl the build input's `baseUrl`
 * @param {string} basePath the build input's `basePath`
 * @returns {boolean}
 */
export function usesSiteRelativeUrls(baseUrl, basePath) {
  return (
    basePath.replace(/^\/+|\/+$/g, '') === '' &&
    new URL(baseUrl).pathname !== '/'
  );
}

/**
 * The path prefix that gets from a page file to the site root: `./` for a
 * file at the root, `../` per directory otherwise.
 *
 * @param {string} fromFilePath output-relative path of the page file
 * @returns {string}
 */
function rootPrefix(fromFilePath) {
  const depth = fromFilePath.split('/').length - 1;
  return depth === 0 ? './' : '../'.repeat(depth);
}

/**
 * The document-relative form of one same-site URL.
 *
 * @param {string} fromFilePath output-relative path of the page file that
 *   carries the URL (`index.html`, `about/index.html`)
 * @param {string} publicBasePath the public base path (`/blog/`)
 * @param {string} url the URL as the renderer wrote it
 * @returns {string | null} the relative URL, or `null` when `url` is not a
 *   root-relative URL under `publicBasePath` (it is then left as written)
 */
export function siteRelativeUrl(fromFilePath, publicBasePath, url) {
  const rest = restUnderBase(publicBasePath, url);
  return rest === null ? null : `${rootPrefix(fromFilePath)}${rest}`;
}

/**
 * @param {string} publicBasePath the public base path (`/blog/`)
 * @param {string} url a URL as written
 * @returns {string | null} what follows the base path, or `null`
 */
function restUnderBase(publicBasePath, url) {
  const base = publicBasePath.endsWith('/')
    ? publicBasePath
    : `${publicBasePath}/`;
  if (url.startsWith(base)) return url.slice(base.length);
  if (url === base.slice(0, -1)) return '';
  if (
    url.startsWith(base.slice(0, -1)) &&
    /^[?#]/.test(url.slice(base.length - 1))
  ) {
    return url.slice(base.length - 1);
  }
  return null;
}

/** @type {readonly string[]} */
const URL_ATTRIBUTES = [
  'href',
  'src',
  'poster',
  'action',
  'data-search-index',
  'data-privacy-href',
];

/**
 * @typedef {object} RelativizeOptions
 * @property {string} fromFilePath output-relative path of the page file
 * @property {string} publicBasePath the public base path (`/blog/`)
 * @property {string} origin the public origin (`https://example.com`)
 * @property {boolean} absolute write every URL absolute on the public base
 *   (the generated error page)
 */

/**
 * @param {RelativizeOptions} options
 * @param {string} value a URL as written
 * @param {boolean} forceAbsolute make this one URL absolute
 * @returns {string | null} the replacement, or `null` to leave it
 */
function convertUrl(options, value, forceAbsolute) {
  if (restUnderBase(options.publicBasePath, value) === null) return null;
  if (options.absolute || forceAbsolute) return `${options.origin}${value}`;
  return siteRelativeUrl(options.fromFilePath, options.publicBasePath, value);
}

/**
 * @param {RelativizeOptions} options
 * @param {string} css CSS text (a `style` attribute or a `<style>` body)
 * @returns {string}
 */
function convertCssUrls(options, css) {
  return css.replace(
    /url\(\s*(["']?)(\/[^)"']*)\1\s*\)/g,
    (whole, quote, value) => {
      const converted = convertUrl(options, value, false);
      return converted === null ? whole : `url(${quote}${converted}${quote})`;
    },
  );
}

/**
 * @param {RelativizeOptions} options
 * @param {string} srcset a `srcset` value
 * @returns {string}
 */
function convertSrcset(options, srcset) {
  return srcset
    .split(',')
    .map((candidate) => {
      const match = /^(\s*)(\S+)(.*)$/s.exec(candidate);
      if (!match) return candidate;
      const converted = convertUrl(options, match[2], false);
      return `${match[1]}${converted ?? match[2]}${match[3]}`;
    })
    .join(',');
}

const ATTRIBUTE = /([^\s"'=<>/]+)(\s*=\s*)(?:"([^"]*)"|'([^']*)'|([^\s"'>]+))/g;

/**
 * Rewrite one opening tag.
 *
 * @param {RelativizeOptions} options
 * @param {string} tag the tag text, `<a href="…">`
 * @returns {string}
 */
function convertTag(options, tag) {
  const name = /^<([a-zA-Z][^\s/>]*)/.exec(tag)?.[1].toLowerCase() ?? '';
  /** @type {Map<string, string>} */
  const attributes = new Map();
  for (const match of tag.matchAll(ATTRIBUTE)) {
    attributes.set(match[1].toLowerCase(), match[3] ?? match[4] ?? match[5]);
  }
  const rel = (attributes.get('rel') ?? '').toLowerCase().split(/\s+/);
  const hrefIsPublic =
    name === 'link' &&
    (rel.includes('canonical') ||
      (rel.includes('alternate') && attributes.has('hreflang')));
  const isRefresh =
    name === 'meta' &&
    (attributes.get('http-equiv') ?? '').toLowerCase() === 'refresh';
  let addSearchBase = false;

  const rewritten = tag.replace(
    ATTRIBUTE,
    (whole, attrName, equals, double, single, bare) => {
      const lower = attrName.toLowerCase();
      const value = double ?? single ?? bare;
      const quote =
        double !== undefined ? '"' : single !== undefined ? "'" : '';
      /** @type {string | null} */
      let next = null;
      if (URL_ATTRIBUTES.includes(lower)) {
        next = convertUrl(options, value, lower === 'href' && hrefIsPublic);
        if (next !== null && lower === 'data-search-index') {
          addSearchBase = true;
        }
      } else if (lower === 'srcset' || lower === 'imagesrcset') {
        next = convertSrcset(options, value);
      } else if (lower === 'style') {
        next = convertCssUrls(options, value);
      } else if (lower === 'content' && isRefresh) {
        const refresh = /^(\s*\d+\s*;\s*url=)(.*)$/is.exec(value);
        const target = refresh ? convertUrl(options, refresh[2], false) : null;
        next = refresh && target !== null ? `${refresh[1]}${target}` : null;
      }
      if (next === null || next === value) return whole;
      return `${attrName}${equals}${quote}${next}${quote}`;
    },
  );
  if (!addSearchBase) return rewritten;
  // The search script turns each hit's absolute URL into a path under the
  // mount it runs at; it needs the public base path to know what to strip.
  return rewritten.replace(
    /\s*(\/?)>$/,
    ` data-search-base="${options.publicBasePath}"$1>`,
  );
}

/**
 * Rewrite the script list a site with ads carries: a JSON data block whose
 * entries name the scripts the inline loader creates. The loader reads the
 * list at run time, so the entries need the same conversion as a `src`
 * attribute. A body that does not parse, or an entry that is not under the
 * public base path, is left as written.
 *
 * @param {RelativizeOptions} options
 * @param {string} body the text of the data block
 * @returns {string}
 */
function convertScriptList(options, body) {
  /** @type {unknown} */
  let list;
  try {
    list = JSON.parse(body);
  } catch {
    return body;
  }
  if (!Array.isArray(list)) return body;
  let changed = false;
  const next = list.map((entry) => {
    if (entry === null || typeof entry !== 'object') return entry;
    const source = /** @type {{s?: unknown}} */ (entry).s;
    if (typeof source !== 'string') return entry;
    const converted = convertUrl(options, source, false);
    if (converted === null) return entry;
    changed = true;
    return { ...entry, s: converted };
  });
  return changed ? serializeJsonLd(next) : body;
}

const TOKEN =
  /<!--[\s\S]*?-->|<(script|style)\b(?:"[^"]*"|'[^']*'|[^>"'])*>[\s\S]*?<\/\1\s*>|<[a-zA-Z](?:"[^"]*"|'[^']*'|[^>"'])*>/g;

/**
 * Make every browser-resolved same-site URL in one HTML page
 * document-relative (or absolute on the public base for the error page). Only
 * real tags are read; text, comments and script bodies are never changed, except the loader's script list.
 *
 * @param {string} html the page
 * @param {RelativizeOptions} options
 * @returns {string}
 */
export function relativizeHtml(html, options) {
  return html.replace(TOKEN, (token, rawTag) => {
    if (token.startsWith('<!--')) return token;
    if (rawTag === undefined) return convertTag(options, token);
    const open = /^<[^>]*(?:(?:"[^"]*"|'[^']*')[^>]*)*>/.exec(token)?.[0];
    if (open === undefined) return token;
    const openEnd = open.length;
    const closeStart = token.lastIndexOf('</');
    const body = token.slice(openEnd, closeStart);
    const kind = rawTag.toLowerCase();
    const newBody =
      kind === 'style'
        ? convertCssUrls(options, body)
        : kind === 'script' && open.includes(SCRIPT_LIST_ATTRIBUTE)
          ? convertScriptList(options, body)
          : body;
    return `${convertTag(options, open)}${newBody}${token.slice(closeStart)}`;
  });
}

/**
 * The directives of the error page's CSP that gain the public origin: one per
 * kind of resource the page loads by absolute URL.
 */
const ERROR_PAGE_ORIGIN_DIRECTIVES = [
  'style-src',
  'script-src',
  'img-src',
  'font-src',
];

const CSP_META =
  /(<meta\s+http-equiv="Content-Security-Policy"\s+content=")([^"]*)(")/;

/**
 * Admit the public origin in the CSP of the generated error page. The page
 * names every resource by its absolute public URL (one `404.html` is served
 * for a missing path at any depth, at the public address and at the hosting
 * origin, and no relative prefix is right at both). At the hosting origin
 * `'self'` is not the public origin, so without this the browser blocks every
 * stylesheet, script and image. Only the directives the page needs change
 * (`connect-src` only when the page reads the search index), and only on this
 * page: every other page keeps the baseline policy. A directive that carries
 * `'strict-dynamic'` (a site with ads) is left as it is, because the browser
 * ignores host sources there.
 *
 * @param {string} html the error page
 * @param {string} origin the public origin (`https://example.com`)
 * @returns {string}
 */
export function admitPublicOrigin(html, origin) {
  const match = CSP_META.exec(html);
  if (match === null) return html;
  const names = [...ERROR_PAGE_ORIGIN_DIRECTIVES];
  if (html.includes('data-search-index=')) names.push('connect-src');
  const policy = match[2]
    .split(';')
    .map((directive) => {
      const parts = directive.trim().split(/\s+/);
      if (!names.includes(parts[0]) || parts.includes("'strict-dynamic'")) {
        return directive;
      }
      const sources = [...new Set([...parts.slice(1), origin])].sort();
      return ` ${parts[0]} ${sources.join(' ')}`;
    })
    .join(';')
    .replace(/^ /, '');
  return html.replace(
    CSP_META,
    (_, open, __, close) => `${open}${policy}${close}`,
  );
}
