/**
 * Former author addresses. An author's page lives at `/authors/<slug>/` where
 * the slug is a readable form of the display name
 * (`route-labels.js#deriveAuthorSlugs`), so renaming an author moves the page.
 * The API records each previous display name in the author's file; the build
 * input carries them as the optional `formerNames` of an author (newest last).
 * Each one that reads as a slug other than the author's current one becomes a
 * redirect document at the old address, the same document a post's
 * `redirects` produce, so it is a manifest redirect and never a generated
 * page: it is in no sitemap, feed, search index or `llms` file.
 *
 * The schema validates `formerNames` before this runs (a malformed value is a
 * validation failure); this reader stays defensive, and any name that yields no slug, names the current slug of
 * any author, an address a page already has, or an address an earlier
 * redirect took.
 */

import { asciiReadablePrefix, deriveAuthorSlugs } from './route-labels.js';

/** The most former names read for one author (the newest ones). */
export const MAX_FORMER_NAMES = 20;

const AUTHORS_SEGMENT = '/authors/';

/**
 * @param {unknown} value an author's `formerNames`
 * @returns {string[]} its strings, oldest first, at most the newest {@link MAX_FORMER_NAMES}
 */
function readFormerNames(value) {
  if (!Array.isArray(value)) return [];
  const names = value.filter(
    (name) => typeof name === 'string' && name.trim() !== '',
  );
  return names.slice(Math.max(0, names.length - MAX_FORMER_NAMES));
}

/**
 * @param {object} input
 * @param {readonly {id: string, displayName: string, formerNames?: unknown}[]} input.authors
 *   every author of the build
 * @param {readonly {kind: string, route: string}[]} input.generatedPages
 *   every generated page (un-joined routes)
 * @param {Iterable<string>} input.takenRoutes un-joined routes other documents use
 * @returns {{sourceRoute: string, targetRoute: string}[]} one redirect per
 *   former address of an author page that exists, in author id then name order
 */
export function formerAuthorRedirects({
  authors,
  generatedPages,
  takenRoutes,
}) {
  const slugs = deriveAuthorSlugs(authors);
  /** @type {Map<string, string>} */
  const idOfSlug = new Map([...slugs].map(([id, slug]) => [slug, id]));
  const claimed = new Set([
    ...takenRoutes,
    ...generatedPages.map((page) => page.route),
  ]);
  const currentSlugs = new Set([
    ...slugs.values(),
    ...authors.map((a) => a.id),
  ]);
  const ordered = authors.slice().sort((a, b) => (a.id < b.id ? -1 : 1));
  /** @type {{sourceRoute: string, targetRoute: string}[]} */
  const redirects = [];
  for (const author of ordered) {
    const former = readFormerNames(author.formerNames);
    if (former.length === 0) continue;
    const pages = generatedPages.filter((page) => {
      if (page.kind !== 'author') return false;
      const at = page.route.lastIndexOf(AUTHORS_SEGMENT);
      return (
        at >= 0 &&
        idOfSlug.get(page.route.slice(at + AUTHORS_SEGMENT.length)) ===
          author.id
      );
    });
    // Newest name first, so the most recent address wins a shared slug.
    for (const name of former.slice().reverse()) {
      const slug = asciiReadablePrefix(name);
      if (slug === '' || currentSlugs.has(slug)) continue;
      for (const page of pages) {
        const at = page.route.lastIndexOf(AUTHORS_SEGMENT);
        const sourceRoute = `${page.route.slice(0, at)}${AUTHORS_SEGMENT}${slug}`;
        if (claimed.has(sourceRoute)) continue;
        claimed.add(sourceRoute);
        redirects.push({ sourceRoute, targetRoute: page.route });
      }
    }
  }
  return redirects;
}
