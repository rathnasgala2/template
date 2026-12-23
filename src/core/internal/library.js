/**
 * The Reader composition's library: the home page and every post listing of a
 * site rendered with `homeLayout: 'library'` / `listingLayout: 'library'`.
 * Server markup only; `gala-library.js` turns it into the e-reader's shelf.
 *
 * Without a script the markup is a plain page: the site name and description,
 * the shelf's heading with its count, one row per post (cover, title, first
 * tag and reading time), the listing pagination, and the tags, series and
 * site links as a list. Every class here is structure-only, styled by the base
 * layer; the published styling contract has none of them.
 */

import { escapeHtml } from './skeleton.js';

/** The marker a page carries when it holds the library (links its script). */
export const LIBRARY_MARKER = '<section class="g-library" data-gala-library';

/** The library script's output-relative path. */
export const LIBRARY_SCRIPT_PATH = 'assets/gala-library-v1.js';

/**
 * The letter of a typeset cover in the list: the title's first letter, after a
 * leading English "The", "A" or "An" (other languages use their first letter).
 *
 * @param {string} title the post's title
 * @param {string} language the post's BCP-47 language
 * @returns {string} one letter (or the title's first character)
 */
export function coverLetter(title, language) {
  const english = /^en(?:-|$)/i.test(language);
  const trimmed = english ? title.replace(/^(?:The|A|An)\s+/i, '') : title;
  const first = Array.from(trimmed.trim())[0] ?? Array.from(title)[0] ?? '';
  return first.toLocaleUpperCase(language || undefined);
}

/**
 * @typedef {object} LibraryItem
 * @property {string} href the post's address (already joined with the base path)
 * @property {string} title
 * @property {string} meta the quiet line: first tag and reading time
 * @property {string} letter the typeset cover's letter
 * @property {string} [cover] a small cover picture's address
 * @property {string} published the publication date (ISO 8601)
 */

/**
 * @typedef {object} LibraryLink
 * @property {string} href
 * @property {string} label
 * @property {number} count
 */

/**
 * @param {object} spec
 * @param {string} spec.siteName
 * @param {string} spec.description
 * @param {string} spec.heading the shelf's name
 * @param {boolean} spec.home whether this is the home page (its `<h1>` is the site name)
 * @param {string} spec.countLabel "12 articles"
 * @param {readonly LibraryItem[]} spec.items
 * @param {string} spec.paginationHtml the listing's own pagination (may be empty)
 * @param {readonly LibraryLink[]} spec.links the collections
 * @param {string} spec.emptyLabel shown when the shelf holds no post
 * @param {string} spec.collectionsLabel the links' navigation label
 * @returns {string} the library section
 */
export function renderLibrary({
  siteName,
  description,
  heading,
  home,
  countLabel,
  items,
  paginationHtml,
  links,
  emptyLabel,
  collectionsLabel,
}) {
  const name = home
    ? `<h1 class="g-library-title">${escapeHtml(siteName)}</h1>`
    : `<p class="g-library-title">${escapeHtml(siteName)}</p>`;
  const shelf =
    items.length > 0
      ? `<ol class="g-shelf">${items
          .map(
            (item) =>
              `<li class="g-shelf-item"><a class="g-shelf-link" href="${escapeHtml(item.href)}" data-published="${escapeHtml(item.published)}">` +
              (item.cover
                ? `<span class="g-cover g-cover-picture"><img src="${escapeHtml(item.cover)}" alt="" loading="lazy" decoding="async"></span>`
                : `<span class="g-cover"><span>${escapeHtml(item.letter)}</span></span>`) +
              `<span class="g-shelf-text"><span class="g-shelf-title">${escapeHtml(item.title)}</span>` +
              `<span class="g-shelf-meta">${escapeHtml(item.meta)}</span></span></a></li>`,
          )
          .join('')}</ol>`
      : `<p class="g-library-empty">${escapeHtml(emptyLabel)}</p>`;
  const collections =
    links.length > 0
      ? `<nav class="g-library-links" aria-label="${escapeHtml(collectionsLabel)}"><ul>${links
          .map(
            (link) =>
              `<li><a href="${escapeHtml(link.href)}">${escapeHtml(link.label)}</a> <span>${link.count}</span></li>`,
          )
          .join('')}</ul></nav>`
      : '';
  return (
    `<section class="g-library" data-gala-library>` +
    `<div class="g-library-top">${name}` +
    (description
      ? `<p class="g-library-about">${escapeHtml(description)}</p>`
      : '') +
    `</div>` +
    `<div class="g-library-head">${home ? '<h2>' : '<h1>'}${escapeHtml(heading)}${home ? '</h2>' : '</h1>'}<span>${escapeHtml(countLabel)}</span></div>` +
    shelf +
    paginationHtml +
    collections +
    `</section>`
  );
}
