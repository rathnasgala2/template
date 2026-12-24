/**
 * The outer HTML document every page is wrapped in: `<head>` metadata, the
 * appearance wiring and the `<body>` attributes around a page's complete body
 * markup (`skeleton.js#renderPageBody`). Pure string assembly, byte-for-byte
 * what the Nunjucks layout this replaced produced: interpolated values are
 * escaped as Nunjucks' autoescape did (`& " ' < > \` become entities), an
 * absent value renders as nothing, and only the values the layout marked
 * `| safe` go in as markup.
 */

import {
  APPEARANCE_ALLOWED_ATTRIBUTE,
  APPEARANCE_DEFAULT_ATTRIBUTE,
  APPEARANCE_RESOLVED_MODE_ATTRIBUTE,
  APPEARANCE_ROOT_ATTRIBUTE,
} from './appearance/contract.js';
import { renderScriptLoader } from './ads/script-loader.js';
import { PAGE_KIND_ATTRIBUTE } from './page-kinds.js';

/**
 * The `<meta name="generator">` value every page carries. Eleventy's community
 * list of sites (11ty/11ty-community) and its leaderboards admit a site only
 * when the word `Eleventy` appears in this attribute; the renderer is built on
 * Eleventy, so the tag states it, and names the renderer after it.
 */
export const GENERATOR_META_CONTENT = 'Eleventy (Galascribe)';

/** @type {Readonly<Record<string, string>>} */
const ESCAPES = Object.freeze({
  '&': '&amp;',
  '"': '&quot;',
  "'": '&#39;',
  '<': '&lt;',
  '>': '&gt;',
  '\\': '&#92;',
});

/**
 * Escape a value for an HTML text or attribute position; null and undefined
 * render as nothing.
 *
 * @param {unknown} value the value
 * @returns {string} the escaped text
 */
function esc(value) {
  if (value === undefined || value === null) return '';
  return String(value).replace(/[&"'<>\\]/g, (ch) => ESCAPES[ch]);
}

/**
 * A value inserted as markup, unescaped; null and undefined render as nothing.
 *
 * @param {unknown} value the value
 * @returns {string} the text
 */
function raw(value) {
  return value === undefined || value === null ? '' : String(value);
}

/**
 * @typedef {object} DocumentShellData
 * @property {string} lang the page language
 * @property {string} [dir] `ltr` or `rtl`
 * @property {string} resolvedColorMode the server-rendered colour mode
 * @property {string} colorModeDefault the author's default mode
 * @property {string} colorModeAllowed the allowed modes, space separated
 * @property {string} colorScheme the `color-scheme` meta value
 * @property {string} cspMetaTag the CSP `<meta>` element
 * @property {boolean} [scriptLoader] load the page's scripts through the one hashed inline loader (a site with ads)
 * @property {string} [iconHref] the site icon
 * @property {string} [iconType] the site icon's media type
 * @property {boolean} [appleTouchIcon] whether to add the touch icon
 * @property {readonly {color: string, media?: string}[]} [themeColors] browser chrome colours
 * @property {string} appearanceScriptHref the appearance bootstrap script
 * @property {string} [interactionsScriptHref] the interactions script
 * @property {string} [countsScriptHref] the counts script
 * @property {string} [signalsScriptHref] the reading-signals script (Today), only on article pages with the interactions root
 * @property {string} [countsApiOrigin] the counts API origin
 * @property {string} [countsPublicationId] the publication id for counts
 * @property {string} [audienceScriptHref] the audience script
 * @property {string} [audienceMessages] the audience sentences, as JSON
 * @property {string} [audienceApiOrigin] the audience API origin
 * @property {string} [audienceAppOrigin] the audience App origin
 * @property {string} [audiencePublicationId] the publication id for the audience script
 * @property {string} [audienceReturnUrl] the return address
 * @property {string} [diagramScriptHref] the diagram viewer script, only on a page with a drawn diagram
 * @property {Readonly<Record<string, string>>} [diagramMessages] the viewer's sentences, `data-*` name to text
 * @property {string} [pagesScriptHref] the pages script, only on a page whose post holds a page break
 * @property {Readonly<Record<string, string>>} [pagesMessages] the script's sentences, `data-*` name to text
 * @property {string} [readerStylesheetHref] the reader stylesheet, only on a book or library page
 * @property {string} [libraryScriptHref] the library script, only on a library home or listing page
 * @property {Readonly<Record<string, string>>} [libraryMessages] its sentences, `data-*` name to text
 * @property {string} [readerScriptHref] the reading view's script, only on a book-layout page
 * @property {Readonly<Record<string, string>>} [readerMessages] its sentences, `data-*` name to text
 * @property {string} [videoScriptHref] the click-to-play video script, only on a page with a video card
 * @property {string} [listenScriptHref] the Listen script
 * @property {string} [consentScriptHref] the consent script
 * @property {string} [languageScriptHref] the remembered-language script
 * @property {string} title the document title
 * @property {string} [description] the plain-text description
 * @property {string} [robotsContent] the robots directive
 * @property {string} [canonicalUrl] the canonical URL
 * @property {string} siteName the publication title
 * @property {string} ogType the Open Graph type
 * @property {string} ogTitle the Open Graph and Twitter title
 * @property {string} [socialDescription] the Open Graph and Twitter
 *   description when it differs from `description` (`social.description`)
 * @property {string} [ogImage] the social image URL
 * @property {number | string} [ogImageWidth] its width
 * @property {number | string} [ogImageHeight] its height
 * @property {string} [ogImageAlt] its alt text
 * @property {string} [articlePublished] the article's published time
 * @property {string} [articleModified] the article's modified time
 * @property {readonly string[]} [articleAuthors] the article's author URLs
 * @property {readonly string[]} [articleTags] the article's tags
 * @property {string} twitterCard the Twitter card type
 * @property {string} [jsonLd] the page's JSON-LD, already escaped for embedding
 * @property {string} atomFeedUrl the Atom feed URL
 * @property {string} rssFeedUrl the RSS feed URL
 * @property {string} languageFeedLinksHtml the per-language feed links
 * @property {string} hreflangLinksHtml the hreflang alternates
 * @property {string} baseStylesheetHref the template base stylesheet
 * @property {string} themeStylesheetLinksHtml the theme `<link>` elements
 * @property {string} pageKind the `data-gala-page-kind` value
 * @property {Record<string, string>} composition the structural composition
 */

/**
 * Wrap a page's body markup in the document shell.
 *
 * @param {DocumentShellData} data the per-page values
 * @param {string} content the page's complete body markup
 * @returns {string} the complete document, ending in a newline
 */
export function renderDocumentShell(data, content) {
  const d = data;
  const composition = d.composition;
  let colour = `<meta name="color-scheme" content="${esc(d.colorScheme)}">`;
  if (d.iconHref) {
    colour += `<link rel="icon" href="${esc(d.iconHref)}"${d.iconType ? ` type="${esc(d.iconType)}"` : ''}>`;
    if (d.appleTouchIcon) {
      colour += `<link rel="apple-touch-icon" href="${esc(d.iconHref)}">`;
    }
  }
  for (const themeColor of d.themeColors ?? []) {
    colour += `<meta name="theme-color" content="${esc(themeColor.color)}"${themeColor.media ? ` media="${esc(themeColor.media)}"` : ''}>`;
  }

  /** @type {import('./ads/script-loader.js').ScriptEntry[]} */
  const entries = [{ src: d.appearanceScriptHref, defer: false, attrs: [] }];
  let audienceData = '';
  if (d.interactionsScriptHref) {
    entries.push({ src: d.interactionsScriptHref, defer: true, attrs: [] });
  }
  if (d.countsScriptHref) {
    entries.push({
      src: d.countsScriptHref,
      defer: true,
      attrs: [
        ['data-api-origin', d.countsApiOrigin ?? ''],
        ['data-publication-id', d.countsPublicationId ?? ''],
      ],
    });
  }
  if (d.signalsScriptHref) {
    entries.push({
      src: d.signalsScriptHref,
      defer: true,
      attrs: [['data-gala-signals-script', null]],
    });
  }
  if (d.audienceScriptHref) {
    audienceData = `<script type="application/json" data-gala-audience-messages>${raw(d.audienceMessages)}</script>`;
    entries.push({
      src: d.audienceScriptHref,
      defer: true,
      attrs: [
        ['data-gala-audience-script', null],
        ['data-api-origin', d.audienceApiOrigin ?? ''],
        ['data-app-origin', d.audienceAppOrigin ?? ''],
        ['data-publication-id', d.audiencePublicationId ?? ''],
        ['data-canonical-url', d.audienceReturnUrl ?? ''],
      ],
    });
  }
  if (d.videoScriptHref) {
    entries.push({
      src: d.videoScriptHref,
      defer: true,
      attrs: [['data-gala-video-script', null]],
    });
  }
  if (d.diagramScriptHref) {
    entries.push({
      src: d.diagramScriptHref,
      defer: true,
      attrs: [
        ['data-gala-diagram-script', null],
        ...Object.entries(d.diagramMessages ?? {}).map(
          ([name, text]) =>
            /** @type {[string, string]} */ ([`data-${name}`, text]),
        ),
      ],
    });
  }
  if (d.pagesScriptHref) {
    entries.push({
      src: d.pagesScriptHref,
      defer: true,
      attrs: [
        ['data-gala-pages-script', null],
        ...Object.entries(d.pagesMessages ?? {}).map(
          ([name, text]) =>
            /** @type {[string, string]} */ ([`data-${name}`, text]),
        ),
      ],
    });
  }
  if (d.libraryScriptHref) {
    entries.push({
      src: d.libraryScriptHref,
      defer: true,
      attrs: [
        ['data-gala-library-script', null],
        ...Object.entries(d.libraryMessages ?? {}).map(
          ([name, text]) =>
            /** @type {[string, string]} */ ([`data-${name}`, text]),
        ),
        // The page's first frame is the library, not the plain listing: a
        // browser that knows the attribute paints only after the script ran.
        ['blocking', 'render'],
      ],
    });
  }
  if (d.readerScriptHref) {
    entries.push({
      src: d.readerScriptHref,
      defer: true,
      attrs: [
        ['data-gala-reader-script', null],
        ...Object.entries(d.readerMessages ?? {}).map(
          ([name, text]) =>
            /** @type {[string, string]} */ ([`data-${name}`, text]),
        ),
        // The page's first frame is the book, not the plain article: a
        // browser that knows the attribute paints only after the script ran.
        ['blocking', 'render'],
      ],
    });
  }
  if (d.listenScriptHref) {
    entries.push({
      src: d.listenScriptHref,
      defer: true,
      attrs: [['data-gala-listen-script', null]],
    });
  }
  if (d.consentScriptHref) {
    entries.push({ src: d.consentScriptHref, defer: true, attrs: [] });
  }
  const languageEntry = d.languageScriptHref
    ? { src: d.languageScriptHref, defer: false, attrs: [] }
    : undefined;
  /**
   * @param {import('./ads/script-loader.js').ScriptEntry} e a script
   * @returns {string} its tag
   */
  const scriptTag = (e) =>
    `<script src="${esc(e.src)}"${e.defer ? ' defer' : ''}${e.attrs
      .map(([n, v]) => (v === null ? ` ${n}` : ` ${n}="${esc(v)}"`))
      .join('')}></script>`;
  // A site with ads trusts its scripts by one hashed inline loader (strict
  // CSP, see ads/script-loader.js); every other site keeps its script tags.
  const scripts = d.scriptLoader
    ? audienceData +
      renderScriptLoader(languageEntry ? [...entries, languageEntry] : entries)
    : entries
        .map((e) =>
          e.attrs.some(([n]) => n === 'data-gala-audience-script')
            ? audienceData + scriptTag(e)
            : scriptTag(e),
        )
        .join('');
  const languageScriptTag =
    languageEntry && !d.scriptLoader ? scriptTag(languageEntry) : '';

  let image = '';
  if (d.ogImage) {
    image += `<meta property="og:image" content="${esc(d.ogImage)}">`;
    if (d.ogImageWidth) {
      image += `<meta property="og:image:width" content="${esc(d.ogImageWidth)}">`;
    }
    if (d.ogImageHeight) {
      image += `<meta property="og:image:height" content="${esc(d.ogImageHeight)}">`;
    }
    if (d.ogImageAlt) {
      image += `<meta property="og:image:alt" content="${esc(d.ogImageAlt)}">`;
    }
  }
  let twitterImage = '';
  if (d.ogImage) {
    twitterImage += `<meta name="twitter:image" content="${esc(d.ogImage)}">`;
    if (d.ogImageAlt) {
      twitterImage += `<meta name="twitter:image:alt" content="${esc(d.ogImageAlt)}">`;
    }
  }
  let authors = '';
  for (const authorUrl of d.articleAuthors ?? []) {
    authors += `<meta property="article:author" content="${esc(authorUrl)}">`;
  }
  let tags = '';
  for (const articleTag of d.articleTags ?? []) {
    tags += `<meta property="article:tag" content="${esc(articleTag)}">`;
  }

  return [
    '<!doctype html>',
    `<html lang="${esc(d.lang)}" dir="${esc(d.dir)}" ${APPEARANCE_ROOT_ATTRIBUTE} ${APPEARANCE_RESOLVED_MODE_ATTRIBUTE}="${esc(d.resolvedColorMode)}" ${APPEARANCE_DEFAULT_ATTRIBUTE}="${esc(d.colorModeDefault)}" ${APPEARANCE_ALLOWED_ATTRIBUTE}="${esc(d.colorModeAllowed)}">`,
    '<head>',
    '<meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width, initial-scale=1">',
    `<meta name="generator" content="${GENERATOR_META_CONTENT}">`,
    raw(d.cspMetaTag),
    colour,
    scripts,
    `<title>${esc(d.title)}</title>`,
    d.description
      ? `<meta name="description" content="${esc(d.description)}">`
      : '',
    d.robotsContent
      ? `<meta name="robots" content="${esc(d.robotsContent)}">`
      : '',
    d.canonicalUrl
      ? `<link rel="canonical" href="${esc(d.canonicalUrl)}">`
      : '',
    `<meta property="og:site_name" content="${esc(d.siteName)}">`,
    d.canonicalUrl
      ? `<meta property="og:url" content="${esc(d.canonicalUrl)}">`
      : '',
    `<meta property="og:type" content="${esc(d.ogType)}">`,
    `<meta property="og:title" content="${esc(d.ogTitle)}">`,
    d.socialDescription || d.description
      ? `<meta property="og:description" content="${esc(d.socialDescription || d.description)}">`
      : '',
    image,
    d.articlePublished
      ? `<meta property="article:published_time" content="${esc(d.articlePublished)}">`
      : '',
    d.articleModified
      ? `<meta property="article:modified_time" content="${esc(d.articleModified)}">`
      : '',
    authors,
    tags,
    `<meta name="twitter:card" content="${esc(d.twitterCard)}">`,
    `<meta name="twitter:title" content="${esc(d.ogTitle)}">`,
    d.socialDescription || d.description
      ? `<meta name="twitter:description" content="${esc(d.socialDescription || d.description)}">`
      : '',
    twitterImage,
    d.jsonLd
      ? `<script type="application/ld+json">${raw(d.jsonLd)}</script>`
      : '',
    `<link rel="alternate" type="application/atom+xml" href="${esc(d.atomFeedUrl)}" title="${esc(d.siteName)}">`,
    `<link rel="alternate" type="application/rss+xml" href="${esc(d.rssFeedUrl)}" title="${esc(d.siteName)}">${raw(d.languageFeedLinksHtml)}${raw(d.hreflangLinksHtml)}${languageScriptTag}`,
    `<link rel="stylesheet" href="${esc(d.baseStylesheetHref)}">`,
    ...(d.readerStylesheetHref
      ? [`<link rel="stylesheet" href="${esc(d.readerStylesheetHref)}">`]
      : []),
    raw(d.themeStylesheetLinksHtml),
    '</head>',
    `<body ${PAGE_KIND_ATTRIBUTE}="${esc(d.pageKind)}" data-gala-profile="${esc(composition?.profile)}" data-gala-home-layout="${esc(composition?.homeLayout)}" data-gala-article-layout="${esc(composition?.articleLayout)}" data-gala-author-layout="${esc(composition?.authorLayout)}" data-gala-listing-layout="${esc(composition?.listingLayout)}" data-gala-header-layout="${esc(composition?.headerLayout)}" data-gala-footer-layout="${esc(composition?.footerLayout)}" data-gala-media-ratio="${esc(composition?.mediaRatio)}" data-gala-density="${esc(composition?.density)}">`,
    raw(content),
    '</body>',
    '</html>',
    '',
  ].join('\n');
}
