/**
 * The tab icon of a site with no brand mark: one small SVG file, written as a
 * fixed-path asset beside the base stylesheet and linked with
 * `<link rel="icon" type="image/svg+xml">`. It draws the same initials the
 * site header's mark shows (`components.js` `monogram`) on a rounded square.
 * The two colours are fixed literals: the picture is a standalone file that
 * cannot read the page's custom properties, and one dark-slate square with
 * white letters reads on both light and dark browser chrome. A same-origin
 * file needs no content-policy change (a `data:` address would).
 */

import { monogram } from '../components.js';
import { escapeHtml } from '../skeleton.js';

/** @type {string} the file's fixed path in the output (no leading slash). */
export const SITE_ICON_PATH = 'assets/gala-site-icon-v1.svg';

/** @type {string} the file's media type. */
export const SITE_ICON_MEDIA_TYPE = 'image/svg+xml';

/**
 * @param {string} name the publication title
 * @returns {string} the SVG document
 */
export function renderSiteIconSvg(name) {
  const letters = monogram(name);
  const hasLetter = /[\p{L}\p{N}]/u.test(letters);
  const size = Array.from(letters).length > 1 ? 28 : 34;
  const label = hasLetter
    ? `<text x="32" y="33" text-anchor="middle" dominant-baseline="central" font-family="system-ui, -apple-system, 'Segoe UI', Helvetica, Arial, sans-serif" font-size="${size}" font-weight="700" fill="#ffffff">${escapeHtml(letters)}</text>`
    : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64"><rect width="64" height="64" rx="14" fill="#1f2933"/>${label}</svg>\n`;
}
