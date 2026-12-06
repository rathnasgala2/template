/**
 * Heading links: after each heading of a page body that carries an id, a small
 * `#` link to it, so a reader can copy the address of a section.
 *
 * It is added when a body is turned into its page form (`pageBody` in
 * `site-render.js`), never to the stored body: the feed, the email fragment,
 * the search index text, the reading time and the table of contents all read
 * the body as it was written, so none of them ever sees the link. The link's
 * accessible name is the `headingLinkLabel` message followed by the heading's
 * own text, so it names the section it points to.
 *
 * The class is `gala-anchor`, not a `g-*` component class on purpose: every
 * `g-*` class is a published styling hook, and adding one changes the styling
 * contract's `catalogDigest`, which every theme's `theme.json` must repeat
 * byte for byte. A template-internal class keeps the contract (and so every
 * released theme) as it is; the base layer styles it.
 */

import { escapeHtml, unescapeHtml } from './skeleton.js';

const HEADING = /<h([2-6]) id="([^"]+)">([\s\S]*?)<\/h\1>/g;

/**
 * @param {string} html heading inner HTML
 * @returns {string} its text
 */
function textOf(html) {
  return unescapeHtml(html.replace(/<[^>]*>/g, ''))
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * @param {string} body a body's HTML
 * @param {string} label the page language's "Link to this section"
 * @returns {string} the body with a `gala-anchor` link at the end of each
 *   `h2` to `h6` that has an id
 */
export function addHeadingLinks(body, label) {
  return body.replace(HEADING, (_whole, level, id, inner) => {
    const name = textOf(inner);
    const accessible = name === '' ? label : `${label}: ${name}`;
    return (
      `<h${level} id="${id}">${inner} ` +
      `<a class="gala-anchor" href="#${id}" aria-label="${escapeHtml(accessible)}">#</a>` +
      `</h${level}>`
    );
  });
}
