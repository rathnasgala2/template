/**
 * The read-only JSON content API: static files under `/api/v1/` that another
 * website reads to show this site's posts in its own design. It exposes what
 * `posts.json` exposes ({@link selectExposedArticles}) plus the live,
 * indexable pages. The shape of every file is fixed by the JSON Schemas in
 * `docs/content-api/`; `v1` only ever gains members.
 *
 * Everything here is a pure function of the build input and the render's own
 * results, so two builds of one input give the same bytes.
 */

import { publicationFor, translatedAboutLanguage } from './translated-pages.js';
import {
  dropLeadingTitleHeading,
  contentLastModified,
  contentRoute,
  isSeoNoindex,
  pageDescription,
  sectionRouterFor,
} from './page-kinds.js';
import { readingMinutes } from './components.js';
import { cardMediaOf } from './first-body-image.js';
import { interactionsActive } from './interactions.js';
import {
  asciiReadablePrefix,
  deriveAuthorSlugs,
  deriveSeriesSegments,
  deriveTagSegments,
  routeSegmentForLabel,
} from './route-labels.js';
import { plainTextExcerpt } from './search-index.js';
import { escapeHtml, unescapeHtml } from './skeleton.js';
import { compareUtf8Bytes } from './source-inventory.js';
import { markdownRoute, selectExposedArticles } from './static-outputs.js';
import { languageSegment, localizeAuthor } from './translations.js';

/**
 * @typedef {import('../../../types/index.d.ts').ContentBuildRecord} ContentBuildRecord
 */

/** The API's root; every file of it is below this. */
export const CONTENT_API_ROOT = '/api/v1';
export const CONTENT_API_INDEX_ROUTE = `${CONTENT_API_ROOT}/index.json`;
/** Items on one page of a post listing. */
export const CONTENT_API_PAGE_SIZE = 20;

/**
 * The hosting adapter's ceilings (`github-pages`: 100,000 files, 1 GiB). The
 * API is left out of a build it would push past either one.
 */
export const CONTENT_API_FILE_CEILING = 100_000;
export const CONTENT_API_BYTE_CEILING = 1_073_741_824;

export const CONTENT_API_ROUTE_CONFLICT_FINDING = Object.freeze({
  code: 'CONTENT_API_ROUTE_CONFLICT',
  severity: /** @type {const} */ ('warning'),
  pointer: '/content',
  messageKey: 'content-api-route-conflict',
});

export const CONTENT_API_TOO_LARGE_FINDING = Object.freeze({
  code: 'CONTENT_API_TOO_LARGE',
  severity: /** @type {const} */ ('warning'),
  pointer: '/content',
  messageKey: 'content-api-too-large',
});

/**
 * Whether some document's page or redirect needs a path the API needs: the
 * same file, or a file where the other has a directory (letter case apart).
 *
 * @param {Iterable<string>} takenPaths output paths of pages and redirects
 * @param {Iterable<string>} apiPaths output paths of the API files
 * @returns {boolean}
 */
export function contentApiPathConflict(takenPaths, apiPaths) {
  /**
   * @param {string} filePath
   * @returns {string[]} the directories above it
   */
  const parents = (filePath) => {
    const parts = filePath.split('/');
    return parts.slice(1).map((_, i) => parts.slice(0, i + 1).join('/'));
  };
  const files = new Set([...apiPaths].map((p) => p.toLowerCase()));
  const directories = new Set([...files].flatMap(parents));
  for (const taken of takenPaths) {
    const lower = taken.toLowerCase();
    if (files.has(lower) || directories.has(lower)) return true;
    if (parents(lower).some((parent) => files.has(parent))) return true;
  }
  return false;
}

/**
 * Whether adding the API would take the artifact past a hosting ceiling.
 *
 * @param {{files: number, bytes: number}} rest the artifact without the API
 * @param {readonly {content: string}[]} apiFiles
 * @returns {boolean}
 */
export function contentApiTooLarge(rest, apiFiles) {
  const bytes = apiFiles.reduce(
    (total, file) => total + Buffer.byteLength(file.content),
    0,
  );
  return (
    rest.files + apiFiles.length > CONTENT_API_FILE_CEILING ||
    rest.bytes + bytes > CONTENT_API_BYTE_CEILING
  );
}

/**
 * Make every address in a body absolute against the post's public URL. Only
 * tags are touched, never text (a code sample that shows markup stays as it
 * is). A fragment link to an id inside the body stays a fragment, so
 * footnotes keep working where the body is shown.
 *
 * @param {string} html sanitized body HTML
 * @param {string} pageUrl the post's absolute URL
 * @returns {string}
 */
export function absolutizeContentHtml(html, pageUrl) {
  const ids = new Set(
    [...html.matchAll(/<[^<>]*?\sid="([^"]*)"/g)].map((match) => match[1]),
  );
  /**
   * @param {string} value an entity-encoded address
   * @returns {string}
   */
  const absolute = (value) => {
    const address = unescapeHtml(value);
    if (address.startsWith('#') && ids.has(value.slice(1))) return value;
    try {
      return escapeHtml(new URL(address, pageUrl).toString());
    } catch {
      return value;
    }
  };
  return html.replace(/<[a-z][^<>]*>/gi, (tag) =>
    tag.replace(
      /(\s(?:href|src|srcset|cite|poster|data-gala-dark-src)=")([^"]*)"/g,
      (_match, open, value) => {
        const next = open.includes('srcset=')
          ? value
              .split(', ')
              .map((/** @type {string} */ candidate) => {
                const [address, ...rest] = candidate.split(' ');
                return [absolute(address), ...rest].join(' ');
              })
              .join(', ')
          : absolute(value);
        return `${open}${next}"`;
      },
    ),
  );
}

/**
 * @param {ContentBuildRecord} record
 * @returns {string} the description, else the body's opening words as plain
 *   text (no HTML entities: a consumer prints it as text)
 */
function summaryOf(record) {
  return (
    record.frontmatter.description ||
    unescapeHtml(plainTextExcerpt(record.body))
  );
}

/**
 * @param {string} html a content body
 * @returns {{id: string, text: string, level: number}[]} its linkable headings
 */
function headingsOf(html) {
  return [
    ...html.matchAll(/<h([1-6])\b[^>]*?\sid="([^"]+)"[^>]*>([\s\S]*?)<\/h\1>/g),
  ].map((match) => ({
    id: match[2],
    text: unescapeHtml(match[3].replace(/<[^>]*>/g, ''))
      .replace(/\s+/g, ' ')
      .trim(),
    level: Number(match[1]),
  }));
}

/**
 * The file name of each document: its wanted name, or, when an earlier
 * document has it, the name with the document's id. Earlier means published
 * earlier, so a new post never renames an old one's file.
 *
 * @param {readonly ContentBuildRecord[]} records
 * @param {(record: ContentBuildRecord) => string} wanted
 * @param {readonly string[]} [reserved] names already taken
 * @returns {Map<ContentBuildRecord, string>}
 */
function fileNames(records, wanted, reserved = []) {
  const taken = new Set(reserved);
  /** @type {Map<ContentBuildRecord, string>} */
  const names = new Map();
  const oldestFirst = [...records].sort((a, b) =>
    compareUtf8Bytes(
      `${a.frontmatter.publishedAt} ${a.frontmatter.id}`,
      `${b.frontmatter.publishedAt} ${b.frontmatter.id}`,
    ),
  );
  for (const record of oldestFirst) {
    const name = wanted(record);
    const unique = taken.has(name) ? `${name}.${record.frontmatter.id}` : name;
    taken.add(unique);
    names.set(record, unique);
  }
  return names;
}

/**
 * A translation is `<translationOf>.<language>`, like its `/<language>/<slug>/`
 * address; every other post is `<slug>`. A slug holds no dot, so the two forms
 * never meet.
 *
 * @param {ContentBuildRecord} record
 * @returns {string}
 */
function postFileName({ frontmatter }) {
  return frontmatter.translationOf
    ? `${frontmatter.translationOf}.${languageSegment(frontmatter.language)}`
    : frontmatter.slug;
}

/**
 * @template T
 * @param {T[]} values
 * @param {(value: T) => string} key
 * @returns {T[]} a copy sorted by the key's bytes
 */
function sortedBy(values, key) {
  return [...values].sort((a, b) => compareUtf8Bytes(key(a), key(b)));
}

/**
 * @typedef {object} ContentApiOptions
 * @property {(route: string) => string} absoluteUrl a route's absolute URL
 * @property {ReadonlySet<ContentBuildRecord>} withMarkdown articles that have
 *   an `index.md`
 * @property {import('./route.js').RouteNormalizationProfile} routeProfile
 * @property {(body: string, language: string) => string} portableBody
 * @property {(ref: {path: string, sourceDigest: string} | undefined) => ({url: string, width?: number, height?: number}) | undefined} mediaImage
 * @property {import('./translations.js').TranslationResolution} translations
 * @property {{rss: string, atom: string, podcast?: string, languages: {language: string, rss: string, atom: string}[]}} feeds
 */

/**
 * Every file of the content API.
 *
 * @param {import('../../../types/index.d.ts').NormalizedBuildInput} validatedInput
 *   the build input, live records only
 * @param {ContentApiOptions} options
 * @returns {{route: string, content: string}[]} each file's un-joined route and
 *   exact text
 */
export function buildContentApi(validatedInput, options) {
  const {
    absoluteUrl,
    withMarkdown,
    routeProfile,
    portableBody,
    mediaImage,
    translations,
    feeds,
  } = options;
  const { publication, authors, content, baseUrl, buildEpoch } = validatedInput;
  /** @type {{route: string, content: string}[]} */
  const files = [];
  const head = { schemaVersion: '1', generatedAt: buildEpoch };
  const url = (/** @type {string} */ name) =>
    absoluteUrl(`${CONTENT_API_ROOT}/${name}`);
  const emit = (
    /** @type {string} */ name,
    /** @type {Record<string, unknown>} */ body,
  ) =>
    files.push({
      route: `${CONTENT_API_ROOT}/${name}`,
      content: `${JSON.stringify({ ...head, ...body })}\n`,
    });

  /**
   * One paged listing: `<directory>/page/N.json`. Page 1 exists even with no
   * items.
   *
   * @param {string} directory
   * @param {readonly unknown[]} items
   * @returns {string} the URL of page 1
   */
  const paged = (directory, items) => {
    const totalPages = Math.max(
      1,
      Math.ceil(items.length / CONTENT_API_PAGE_SIZE),
    );
    const pageUrl = (/** @type {number} */ page) =>
      url(`${directory}/page/${page}.json`);
    for (let page = 1; page <= totalPages; page += 1) {
      emit(`${directory}/page/${page}.json`, {
        page,
        pageSize: CONTENT_API_PAGE_SIZE,
        totalPosts: items.length,
        totalPages,
        first: pageUrl(1),
        previous: page > 1 ? pageUrl(page - 1) : null,
        next: page < totalPages ? pageUrl(page + 1) : null,
        last: pageUrl(totalPages),
        items: items.slice(
          (page - 1) * CONTENT_API_PAGE_SIZE,
          page * CONTENT_API_PAGE_SIZE,
        ),
      });
    }
    return pageUrl(1);
  };

  const tagSegments = deriveTagSegments(content);
  const tagSegment = (/** @type {string} */ tag) =>
    tagSegments.get(tag) ?? routeSegmentForLabel(tag);
  const seriesSegments = deriveSeriesSegments(content);
  const router = sectionRouterFor(validatedInput, translations);
  const authorSlugs = deriveAuthorSlugs(authors);
  const authorsById = new Map(authors.map((author) => [author.id, author]));
  const authorSlug = (/** @type {string} */ id) => authorSlugs.get(id) ?? id;

  /**
   * @param {ContentBuildRecord} record
   * @returns {{url: string, alt: string, width: number | null, height: number | null} | null}
   */
  const imageOf = (record) => {
    const media = cardMediaOf(record);
    const image = mediaImage(media?.file);
    return image
      ? {
          url: new URL(image.url, baseUrl).toString(),
          alt: media?.role === 'decorative' ? '' : (media?.alt ?? ''),
          width: image.width ?? null,
          height: image.height ?? null,
        }
      : null;
  };

  /**
   * @param {ContentBuildRecord} record
   * @returns {string} the record's body for another website
   */
  const contentHtmlOf = (record) => {
    const { frontmatter } = record;
    return absolutizeContentHtml(
      portableBody(
        dropLeadingTitleHeading(record.body, frontmatter.title),
        frontmatter.language,
      ),
      absoluteUrl(contentRoute(frontmatter)),
    );
  };

  /**
   * The members a post's or page's detail file adds to its listing item.
   *
   * @param {ContentBuildRecord} record
   * @returns {Record<string, unknown>}
   */
  const detailOf = (record) => {
    const { frontmatter } = record;
    const contentHtml = contentHtmlOf(record);
    return {
      contentHtml,
      headings: headingsOf(contentHtml),
      canonicalUrl:
        frontmatter.seo?.canonicalUrl || absoluteUrl(contentRoute(frontmatter)),
      seo: {
        title: frontmatter.seo?.title || frontmatter.title,
        description: pageDescription(
          record,
          publicationFor(publication, frontmatter.language).description,
        ),
      },
    };
  };

  // ---- posts ----
  const posts = selectExposedArticles(content, absoluteUrl);
  const postNames = fileNames(posts, postFileName);
  const postApiUrl = (/** @type {ContentBuildRecord} */ record) =>
    url(`posts/${postNames.get(record)}.json`);
  const items = posts.map((record) => {
    const { frontmatter } = record;
    const route = contentRoute(frontmatter);
    return {
      id: frontmatter.id,
      slug: frontmatter.slug,
      title: frontmatter.title,
      summary: summaryOf(record),
      url: absoluteUrl(route),
      apiUrl: postApiUrl(record),
      ...(withMarkdown.has(record)
        ? { markdownUrl: absoluteUrl(markdownRoute(route, routeProfile)) }
        : {}),
      publishedAt: frontmatter.publishedAt,
      updatedAt: contentLastModified(frontmatter),
      language: frontmatter.language,
      ...(frontmatter.translationOf
        ? { translationOf: frontmatter.translationOf }
        : {}),
      tags: frontmatter.tags.map((name) => ({
        name,
        slug: tagSegment(name),
        apiUrl: url(`tags/${tagSegment(name)}/page/1.json`),
      })),
      authors: frontmatter.authorIds.flatMap((id) => {
        const author = authorsById.get(id);
        if (!author) return [];
        const shown = translations.active
          ? localizeAuthor(author, frontmatter.language)
          : author;
        return [
          {
            id,
            name: shown.displayName,
            slug: authorSlug(id),
            url: absoluteUrl(`/authors/${authorSlug(id)}`),
          },
        ];
      }),
      image: imageOf(record),
      readingMinutes: readingMinutes(record.body),
    };
  });

  // Previous (newer) and next (older), within the post's own language.
  /** @type {Map<string, number[]>} */
  const byLanguage = new Map();
  posts.forEach((record, index) => {
    const language = languageSegment(record.frontmatter.language);
    byLanguage.set(language, [...(byLanguage.get(language) ?? []), index]);
  });
  const neighbour = (/** @type {number | undefined} */ index) =>
    index === undefined
      ? null
      : {
          title: items[index].title,
          url: items[index].url,
          apiUrl: items[index].apiUrl,
        };
  for (const indexes of byLanguage.values()) {
    indexes.forEach((index, position) => {
      const record = posts[index];
      const { frontmatter } = record;
      const series = frontmatter.series;
      const seriesSlug = series
        ? (seriesSegments.get(series) ?? routeSegmentForLabel(series))
        : undefined;
      emit(`posts/${postNames.get(record)}.json`, {
        ...items[index],
        ...detailOf(record),
        ...(series
          ? {
              series: {
                name: series,
                slug: seriesSlug,
                url: absoluteUrl(
                  router.route(frontmatter.language, `/series/${seriesSlug}`),
                ),
                ...(frontmatter.seriesOrder
                  ? { order: frontmatter.seriesOrder }
                  : {}),
              },
            }
          : {}),
        previous: neighbour(indexes[position - 1]),
        next: neighbour(indexes[position + 1]),
      });
    });
  }
  const firstPostsPage = paged('posts', items);

  // ---- per language, when the posts have more than one ----
  const languages =
    byLanguage.size < 2
      ? []
      : sortedBy([...byLanguage.keys()], (segment) => segment).map(
          (segment) => {
            const indexes = /** @type {number[]} */ (byLanguage.get(segment));
            const language = posts[indexes[0]].frontmatter.language;
            const feed = feeds.languages.find(
              (entry) => languageSegment(entry.language) === segment,
            );
            return {
              language,
              totalPosts: indexes.length,
              posts: paged(
                `languages/${segment}/posts`,
                indexes.map((index) => items[index]),
              ),
              rss: feed?.rss ?? null,
              atom: feed?.atom ?? null,
            };
          },
        );

  // ---- tags ----
  /** @type {Map<string, typeof items>} */
  const byTag = new Map();
  /** @type {Map<string, typeof items>} */
  const byAuthor = new Map();
  for (const item of items) {
    for (const { name } of item.tags) {
      const bucket = byTag.get(name);
      if (bucket) bucket.push(item);
      else byTag.set(name, [item]);
    }
    for (const id of new Set(item.authors.map((author) => author.id))) {
      const bucket = byAuthor.get(id);
      if (bucket) bucket.push(item);
      else byAuthor.set(id, [item]);
    }
  }
  emit('tags.json', {
    tags: sortedBy([...byTag], ([name]) => name).map(([name, tagged]) => ({
      name,
      slug: tagSegment(name),
      count: tagged.length,
      apiUrl: paged(`tags/${tagSegment(name)}`, tagged),
    })),
  });

  // ---- authors ----
  emit('authors.json', {
    authors: sortedBy(
      authors.filter((author) => byAuthor.has(author.id)),
      (author) => `${author.displayName} ${author.id}`,
    ).map((author) => {
      const written = /** @type {typeof items} */ (byAuthor.get(author.id));
      return {
        id: author.id,
        name: author.displayName,
        slug: authorSlug(author.id),
        url: absoluteUrl(`/authors/${authorSlug(author.id)}`),
        count: written.length,
        apiUrl: paged(`authors/${authorSlug(author.id)}`, written),
      };
    }),
  });

  // ---- pages: the About page, then the live, indexable pages ----
  /** @type {Record<string, unknown>[]} */
  const pages = [];
  const profile = publication.profile;
  const aboutName = profile
    ? asciiReadablePrefix(
        profile.route.split('/').filter(Boolean).pop() ?? '',
      ) || 'about'
    : undefined;
  if (profile && aboutName) {
    const address = absoluteUrl(profile.route);
    const contentHtml = absolutizeContentHtml(
      portableBody(profile.body.body, publication.defaultLanguage),
      address,
    );
    const item = {
      slug: aboutName,
      title: publication.title,
      summary: publication.description,
      url: address,
      apiUrl: url(`pages/${aboutName}.json`),
      language: publication.defaultLanguage,
    };
    pages.push(item);
    emit(`pages/${aboutName}.json`, {
      ...item,
      contentHtml,
      headings: headingsOf(contentHtml),
      canonicalUrl: address,
      seo: {
        title: publication.title,
        description: publication.description,
      },
    });
  }
  const documents = content.filter(
    (record) =>
      record.frontmatter.kind === 'page' &&
      record.frontmatter.status === 'published' &&
      !isSeoNoindex(record.frontmatter),
  );
  const pageNames = fileNames(
    documents,
    // A translated About page is `<slug>.<language>`, as a translation is.
    (record) => {
      const { slug, language } = record.frontmatter;
      return translatedAboutLanguage(record) === undefined
        ? slug
        : `${slug}.${languageSegment(language)}`;
    },
    aboutName ? [aboutName] : [],
  );
  for (const record of sortedBy(documents, (r) =>
    contentRoute(r.frontmatter),
  )) {
    const { frontmatter } = record;
    const name = pageNames.get(record);
    const item = {
      id: frontmatter.id,
      slug: frontmatter.slug,
      title: frontmatter.title,
      summary: summaryOf(record),
      url: absoluteUrl(contentRoute(frontmatter)),
      apiUrl: url(`pages/${name}.json`),
      language: frontmatter.language,
      publishedAt: frontmatter.publishedAt,
      updatedAt: contentLastModified(frontmatter),
      image: imageOf(record),
    };
    pages.push(item);
    emit(`pages/${name}.json`, { ...item, ...detailOf(record) });
  }
  emit('pages.json', { pages });

  // ---- the entry point ----
  const interactions = validatedInput.modules.interactions;
  const interactionsOn = interactionsActive(interactions);
  emit('index.json', {
    site: {
      id: publication.id,
      title: publication.title,
      description: publication.description,
      url: absoluteUrl('/'),
      language: publication.defaultLanguage,
      languages: languages.length
        ? languages.map((entry) => entry.language)
        : [posts[0]?.frontmatter.language ?? publication.defaultLanguage],
    },
    pageSize: CONTENT_API_PAGE_SIZE,
    totalPosts: items.length,
    totalPages: Math.max(1, Math.ceil(items.length / CONTENT_API_PAGE_SIZE)),
    links: {
      posts: firstPostsPage,
      tags: url('tags.json'),
      authors: url('authors.json'),
      pages: url('pages.json'),
      postsJson: absoluteUrl('/posts.json'),
    },
    feeds: {
      rss: feeds.rss,
      atom: feeds.atom,
      ...(feeds.podcast ? { podcast: feeds.podcast } : {}),
    },
    languages,
    interactions: {
      enabled: interactionsOn,
      apiUrl: interactionsOn ? (interactions?.apiOrigin ?? null) : null,
    },
  });
  return files;
}
