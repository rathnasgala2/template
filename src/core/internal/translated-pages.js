/**
 * A translated site (schemas 3.82.0): the site's title and description in other
 * languages (`publication.translations`), and translated About, Terms and
 * Privacy pages served at `/<segment>/about`, `/terms` and `/privacy`.
 *
 * One rule picks a translation everywhere: the page's own language tag, else
 * its base language (`ta-IN` to `ta`), else the default language's text.
 *
 * A translated page exists only inside a language section, and a section
 * exists only by the router's rule (`internal/translations.js`): a
 * `translationOf` variant on the site and a published article in the language.
 * A translated file for any other language is ignored.
 */

/** A translated About page's source file (`about.<language>.md`). */
const TRANSLATED_ABOUT_PATH = /^gala\/theme-pages\/about\.([A-Za-z0-9-]+)\.md$/;

/** The default-language routes of the pages that can be translated. */
export const TRANSLATABLE_ROUTES = Object.freeze([
  '/about',
  '/terms',
  '/privacy',
]);

/**
 * @param {string} tag a lower-cased BCP-47 tag
 * @returns {string} its base language
 */
const baseOf = (tag) => tag.split('-')[0] ?? tag;

/**
 * The publication as a page in `language` names it: the matching
 * `translations[]` entry's title and description, else the publication itself
 * (the same object).
 *
 * @template {{title: string, description: string, defaultLanguage: string}} P
 * @param {P} publication the build input's `publication`
 * @param {string} language the page's BCP-47 tag
 * @returns {P}
 */
export function publicationFor(publication, language) {
  const entries =
    /** @type {{translations?: {language: string, title: string, description: string}[]}} */ (
      /** @type {unknown} */ (publication)
    ).translations;
  const wanted = language.toLowerCase();
  if (!entries || wanted === publication.defaultLanguage.toLowerCase()) {
    return publication;
  }
  const find = (/** @type {string} */ tag) =>
    entries.find((entry) => entry.language.toLowerCase() === tag);
  const match = find(wanted) ?? find(baseOf(wanted));
  return match
    ? { ...publication, title: match.title, description: match.description }
    : publication;
}

/**
 * Which section serves each translation of one page: the section of the same
 * tag, else the first (by segment) region section of that base language that
 * has no translation of its own. One translation is served at one address.
 *
 * @param {readonly string[]} segments the sections' segments, sorted
 * @param {Iterable<string>} fileLanguages the lower-cased languages the page
 *   is translated into
 * @returns {Map<string, string>} translation language to section segment
 */
export function assignOwners(segments, fileLanguages) {
  const files = new Set(fileLanguages);
  /** @type {Map<string, string>} */
  const owners = new Map();
  for (const language of files) {
    const owner = segments.includes(language)
      ? language
      : segments.find(
          (segment) => baseOf(segment) === language && !files.has(segment),
        );
    if (owner !== undefined) owners.set(language, owner);
  }
  return owners;
}

/**
 * The section whose page a section links to: its own translation's, else its
 * base language's.
 *
 * @param {string} segment a section's segment
 * @param {ReadonlyMap<string, string>} owners {@link assignOwners}
 * @returns {string | undefined} the owning segment, or none
 */
export function linkedOwner(segment, owners) {
  return owners.get(segment) ?? owners.get(baseOf(segment));
}

/**
 * @param {{sourcePath?: string}} record a content record
 * @returns {string | undefined} the lower-cased language of a translated About
 *   page, else nothing
 */
export function translatedAboutLanguage(record) {
  return TRANSLATED_ABOUT_PATH.exec(
    record.sourcePath ?? '',
  )?.[1]?.toLowerCase();
}

/**
 * The content with each translated About page placed at its section's
 * `/<segment>/about`, in the section's language; one with no section is left
 * out. Without a translated About page the list is returned as it is.
 *
 * @param {import('../../../types/index.d.ts').ContentBuildRecord[]} content
 * @param {readonly {language: string, segment: string}[]} sections
 * @returns {import('../../../types/index.d.ts').ContentBuildRecord[]}
 */
export function placeTranslatedPages(content, sections) {
  const languages = content
    .map((record) => translatedAboutLanguage(record))
    .filter((language) => language !== undefined);
  if (languages.length === 0) return content;
  const owners = assignOwners(
    sections.map((section) => section.segment),
    languages,
  );
  return content.flatMap((record) => {
    const language = translatedAboutLanguage(record);
    if (language === undefined) return [record];
    const section = sections.find((s) => s.segment === owners.get(language));
    if (section === undefined) return [];
    return [
      {
        ...record,
        frontmatter: {
          ...record.frontmatter,
          language: section.language,
          route: `/${section.segment}/about`,
          redirects: [],
          tags: [],
        },
      },
    ];
  });
}

/**
 * The translated About, Terms and Privacy pages of a build, by default route:
 * which section serves each translation.
 *
 * @param {readonly import('../../../types/index.d.ts').ContentBuildRecord[]} content
 *   the placed content ({@link placeTranslatedPages})
 * @param {import('../../../types/index.d.ts').PoliciesNormalized | undefined} policies
 * @param {readonly {segment: string}[]} sections
 * @returns {Map<string, Map<string, string>>} default route to owners
 */
export function translatedSystemPages(content, policies, sections) {
  const segments = sections.map((section) => section.segment);
  /** @type {Map<string, Map<string, string>>} */
  const pages = new Map();
  const about = new Map();
  for (const record of content) {
    const language = translatedAboutLanguage(record);
    if (language !== undefined) {
      about.set(language, record.frontmatter.route?.split('/')[1]);
    }
  }
  pages.set('/about', about);
  for (const page of /** @type {const} */ (['terms', 'privacy'])) {
    pages.set(
      `/${page}`,
      assignOwners(
        segments,
        (policies?.translations ?? [])
          .filter((entry) => entry[page] !== undefined)
          .map((entry) => entry.language.toLowerCase()),
      ),
    );
  }
  return pages;
}

/**
 * Every policy page body of a build input, the default pages first.
 *
 * @param {import('../../../types/index.d.ts').PoliciesNormalized | undefined} policies
 * @returns {{name: string, pointer: string, body: import('../../../types/index.d.ts').RenderableBody}[]}
 */
export function policyBodies(policies) {
  if (policies === undefined) return [];
  const pages = /** @type {const} */ (['terms', 'privacy']);
  return [
    ...pages.map((page) => ({
      name: `policies.${page}.body`,
      pointer: `/policies/${page}/body/body`,
      body: policies[page].body,
    })),
    ...(policies.translations ?? []).flatMap((entry, index) =>
      pages.flatMap((page) => {
        const translated = entry[page];
        return translated
          ? [
              {
                name: `policies.translations[${index}].${page}.body`,
                pointer: `/policies/translations/${index}/${page}/body/body`,
                body: translated.body,
              },
            ]
          : [];
      }),
    ),
  ];
}
