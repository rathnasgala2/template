/**
 * Page-kind assembly: builds every generated page's
 * `<main>` content, breadcrumb trail and route from a validated
 * `build-input:2.0.0` instance, and the shared site chrome (header, primary
 * navigation, footer) every page kind is composed with through
 * `internal/skeleton.js`'s {@link import('./skeleton.js').renderPageBody}.
 *
 * Page kinds this module produces:
 *
 * - `profile` — the publication's own optional profile page
 *   (`publication.profile`);
 * - `policy` — the two legal pages, `/terms` and `/privacy`
 *   (`internal/policy-pages.js`): the site's own text (`build-input.policies`,
 *   else the shipped defaults) followed by the template-owned Galascribe
 *   section; indexable but never searched, fed or listed in `llms`;
 * - `author` — one page per entry in `build-input.authors` (this array is
 *   already exactly the set of authors referenced by the selected content,
 *   publication contact or footer card — never an unreferenced author), at
 *   `/authors/<id>`;
 * - `article` / `page` — one page per `content[]` record, at its own
 *   `contentFrontmatterNormalized` route;
 * - an `edition` record (`kind: "edition"`, `internal/editions.js`) is an
 *   article page too, for the page-kind hook: it renders at
 *   `<article>/quick-read`, `/standard` or `/deep-dive`, names the article as
 *   its canonical URL, is `noindex, follow`, and never enters a listing;
 * - `index` — a paginated reverse-chronological listing of every
 *   `status: "published"` `kind: "article"` record (an `unlisted` record is
 *   reachable only by its own direct route or an authored navigation entry,
 *   never through a generated listing — the ordinary meaning of "unlisted");
 * - `tag` / `series` — one listing page per distinct authored tag/series
 *   value, plus one `/tags`/`/series` root page linking to each, present only
 *   when at least one record declares that field;
 * - `archive` — one listing page per UTC calendar year (from `publishedAt`),
 *   plus one `/archive` root page linking to each year.
 *
 * The `error` page kind ({@link renderErrorPageBody}) is exported as a pure
 * function, not wired into any generated route here: the one generated
 * `404.html` artifact is assembled elsewhere, which this module's own scope
 * notes forbid touching. That module composes its `404.html` from this same
 * function.
 *
 * Every generated page's own `route` field (see {@link GeneratedPage}) is an
 * un-joined `canonicalRoute`, in the same convention `internal/index.js`
 * already uses for content pages: the caller joins it with `basePath` via
 * `internal/route.js`'s `joinBasePathAndRoute` before route projection. Every
 * *link href* this module writes into a page's own body (breadcrumbs, tag and
 * series listings, pagination controls) is, by contrast, already joined with
 * `basePath` here, because it is read back only as literal HTML text, never
 * re-joined by a caller. This mirrors the navigation normalization rule: an
 * *authored* navigation item's route is used exactly as authored, never
 * synthesized or rewritten (so `internal/skeleton.js`'s navigation renderer
 * never joins it), while every route this renderer itself derives (every
 * page kind here) is basePath-joined at the point it becomes link text,
 * exactly like the redirect/content route projection elsewhere in this
 * renderer.
 *
 * Every listing here is a deliberately scoped decision this module documents
 * rather than assumes: page size, sort tie-break and the tag/series/archive
 * root pages have no externally fixed specification this renderer conforms
 * to verbatim.
 */

import {
  escapeHtml,
  renderBreadcrumbs,
  renderPagination,
  renderSlot,
  unescapeHtml,
} from './skeleton.js';
import {
  createComponents,
  createMediaImage,
  extractH2Headings,
  plainText,
  readingMinutes,
  renderImage,
  renderNewsletterPanel,
} from './components.js';
import {
  editionKindLabel,
  editionRoute,
  listedEditions,
  nofollowLinks,
  renderEditionSelector,
  resolveEditions,
} from './editions.js';
import {
  postActionAvailable,
  renderNewsletterAction,
  renderPostAction,
  resolvePostAction,
} from './post-action.js';
import { embedAllowed, renderEmbedFrame, socialOf } from './reader-extras.js';
import { faqPage, renderFaq, renderSummary } from './summary-faq.js';
import { renderGalascribeSection, resolvePolicyPages } from './policy-pages.js';
import { publicationFor, translatedSystemPages } from './translated-pages.js';
import { truncateAtWord } from './seo.js';
import { cardMediaOf } from './first-body-image.js';
import { coverLetter, renderLibrary } from './library.js';
import { createStructuredData } from './structured-data.js';
import { icon } from './icons.js';
import {
  readRecommendations,
  renderRecommendationsSection,
} from './recommendations.js';
import {
  countKinds,
  interactionsActive,
  renderCountSlot,
  renderInteractionsSection,
} from './interactions.js';
import { renderShareGroup } from './share.js';
import {
  CONTACT_ROUTE,
  PRODUCTION_APP_ORIGIN,
  newsletterRequestUrl,
  renderContactForm,
  renderFollowControl,
} from './audience.js';
import { listenTrackOf, renderListenPlaylist } from './listen.js';
import {
  languageLabel,
  languageSegment,
  localizeAuthor,
  resolveTranslations,
} from './translations.js';
import { resolveTextDirection } from './text-direction.js';
import {
  deriveAuthorSlugs,
  deriveSeriesSegments,
  deriveTagSegments,
  routeSegmentForLabel,
} from './route-labels.js';
import {
  derivePublicBasePath,
  joinBasePathAndRoute,
  joinPublicRoute,
} from './route.js';
import {
  buildListingModel,
  createCounterparts,
  createSectionRouter,
  paginate,
} from './listing-model.js';
import {
  assertSupportedComposition,
  EDITORIAL_COMPOSITION,
} from './template-composition.js';

/** The default listing page size (index, per-year archive and section pages).
 * An author sets another with `publication.listing.pageSize` (1 to 50).
 * @type {number} */
export const LISTING_PAGE_SIZE = 10;

/**
 * The semantic template-owned attribute this renderer sets on every
 * generated page's `<body>`: `contracts/theme-styling-contract.jcs` exposes
 * this as a public theme hook, one per {@link PAGE_KIND_VALUES} entry, so a
 * theme can vary presentation by page kind — e.g. a different article vs.
 * listing background — without the template ever promoting a
 * private/incidental selector. This attribute is a deliberate addition,
 * introduced specifically because the published styling contract needs a
 * page-kind-targeting hook.
 *
 * @type {string}
 */
export const PAGE_KIND_ATTRIBUTE = 'data-gala-page-kind';

/**
 * Every value {@link PAGE_KIND_ATTRIBUTE} may carry: every {@link GeneratedPage}
 * `kind` plus the synthetic `error` kind (`internal/index.js`'s always-present
 * generated `404.html`), sorted by UTF-8 bytes (this renderer's own
 * attribute-value sort convention throughout).
 *
 * @type {readonly string[]}
 */
export const PAGE_KIND_VALUES = Object.freeze(
  [
    'archive',
    'article',
    'author',
    'error',
    'index',
    'page',
    'policy',
    'profile',
    'series',
    'tag',
  ].sort(),
);

/**
 * @param {import('../../../types/index.d.ts').ContentFrontmatterNormalized} frontmatter
 * @returns {string} the record's own canonical route (un-joined); an
 *   edition's is derived from the article it restates, never authored
 */
export function contentRoute(frontmatter) {
  if (frontmatter.kind === 'edition' && frontmatter.edition) {
    return editionRoute(frontmatter.edition);
  }
  if (frontmatter.route) return frontmatter.route;
  if (frontmatter.translationOf) {
    return `/${languageSegment(frontmatter.language)}/${frontmatter.translationOf}`;
  }
  return `/${frontmatter.slug}`;
}

/**
 * @typedef {object} GeneratedPage
 * @property {'profile' | 'policy' | 'author' | 'article' | 'page' | 'index' | 'tag' | 'series' | 'archive'} kind
 * @property {string} route an un-joined `canonicalRoute` (caller joins with
 *   `basePath`)
 * @property {string} [canonicalRoute] the un-joined route the page's
 *   `<link rel="canonical">` names when it is not the page's own (an edition
 *   names its article)
 * @property {string} title the page's `<title>` text
 * @property {string} language the page's BCP-47 language tag
 * @property {{language: string, route: string}[]} [alternates] every
 *   language variant of the page's group, itself included (un-joined routes);
 *   absent outside a group
 * @property {{language: string, route: string}[]} [variants] every variant
 *   of the page's group, `seo.noindex` ones included (the language switcher)
 * @property {string} [xDefaultRoute] the group's primary, the `x-default`
 *   alternate (un-joined route)
 * @property {string} [direction] the page's resolved base text direction (assigned by buildGeneratedPages's own return mapping)
 * @property {string} bodyHtml the page's complete `<main>` inner HTML
 *   (breadcrumb included), containing exactly one `<h1>`
 * @property {string} [description] an optional plain-text
 *   description this page's SEO/Open-Graph/Twitter `<meta>` tags are built
 *   from (never HTML, never the sanitized body — a distinct authored or
 *   publication-level plain-text field)
 * @property {string} [documentTitle] the `<title>` element text
 *   (`<Page> | <Publication>`; the home page is
 *   `<Publication> – <tagline>`); `title` stays the bare page name used for
 *   `og:title` and structured data
 * @property {string} [jsonLd] the page's one embed-safe JSON-LD document
 *   (see `internal/structured-data.js`)
 * @property {string} [socialImageAlt] alternative text for the social image
 * @property {{publishedTime: string, modifiedTime?: string, authorUrls: string[], tags: string[]}} [articleMeta]
 *   the `article:*` Open Graph facts of an article page
 * @property {'website' | 'article' | 'profile'} [ogType]
 *   the Open Graph `og:type` this page kind maps to; defaults to `'website'`
 *   when omitted
 * @property {{path: string, sourceDigest: string} | undefined} [socialImageRef]
 *   an optional `resolvedFile` reference this page's
 *   social image is resolved from (the caller, `src/core/index.js`, is the
 *   one place that can turn this into an absolute derivative URL, because
 *   only it has run the media pipeline and knows the derivative
 *   output path a given `sourceDigest` produced)
 * @property {boolean} [interactionBearing] whether this page carries the
 *   reader-interactions section (article pages when the module is on)
 * @property {import('./listen.js').ListenTrack} [listenTrack] the article's own
 *   episode, on an article page with audio when Listen is live (the page then
 *   gets the "Listen to this post" button and the current-track blob)
 * @property {string} [socialTitle] the `og:title`/`twitter:title` when it
 *   differs from `title` (`social.title`, else `seo.title`)
 * @property {string} [socialDescription] the `og:description` and
 *   `twitter:description` when they differ from `description`
 *   (`social.description`)
 * @property {string} [canonicalUrl] an absolute canonical URL overriding the
 *   page's own (`seo.canonicalUrl`); such a page is left out of the sitemap
 * @property {string} [robotsContent] an optional
 *   `<meta name="robots">` content value (e.g. `'noindex, follow'` for
 *   `status: "unlisted"` content); omitted entirely for ordinarily indexable
 *   pages, matching this renderer's "documented, not silently assumed" style
 *   elsewhere — every page kind's robots decision is made once, here, rather
 *   than re-derived by every later consumer (sitemap, search index)
 * @property {string} [lastModified] an optional
 *   `rfc3339` timestamp the generated sitemap's `<lastmod>` for this page is
 *   drawn from — always derived from authored content timestamps
 *   (`publishedAt`/`updatedAt`), never build time. Omitted
 *   for a page kind with no natural underlying timestamp (`profile`, or
 *   an `author` with no published article), which the generated sitemap then emits with no `<lastmod>`
 *   element at all (a sitemap's own `<lastmod>` is optional per the Sitemaps
 *   0.9 protocol).
 */

/**
 * The reverse-chronological, deterministically tie-broken set of every
 * `status: "published"`, `kind: "article"` record — the exact selection and
 * ordering the `index` page kind paginates, and the
 * same selection the generated feeds draw from, so a feed's item order can
 * never drift from the index listing's own order. Extracted to its own
 * export rather than duplicated, since `internal/fs-walk.js`'s duplication
 * gate (`jscpd`, 3%/50 tokens) would otherwise flag a second copy of this
 * sort comparator.
 *
 * @param {readonly import('../../../types/index.d.ts').ContentBuildRecord[]} content
 * @returns {import('../../../types/index.d.ts').ContentBuildRecord[]} the
 *   selected records, most recently published first
 */
export function selectPublishedArticles(content) {
  return content
    .filter(
      (record) =>
        record.frontmatter.kind === 'article' &&
        record.frontmatter.status === 'published',
    )
    .slice()
    .sort((a, b) => {
      if (a.frontmatter.publishedAt !== b.frontmatter.publishedAt) {
        return a.frontmatter.publishedAt < b.frontmatter.publishedAt ? 1 : -1;
      }
      return a.frontmatter.id < b.frontmatter.id ? -1 : 1;
    });
}

/**
 * The fewest posts a tag page needs to be offered to search engines. Below it
 * the page is `noindex, follow` and out of the sitemap. Measured 2026-12-27 on
 * blog.galascribe.com: 100 of its 167 sitemap entries were tag pages, and 60 of
 * those listed a single post.
 */
const INDEXABLE_TAG_POSTS = 3;

/**
 * Whether a record opted out of search engines with `seo.noindex`. Such a
 * record stays listed on the site (cards, archive, tags) but is left out of
 * the sitemap, feeds, `llms.txt` and the search index.
 *
 * @param {import('../../../types/index.d.ts').ContentFrontmatterNormalized} frontmatter
 * @returns {boolean} `true` when the record is `seo.noindex`
 */
export function isSeoNoindex(frontmatter) {
  return frontmatter.seo?.noindex === true;
}

/**
 * @param {import('../../../types/index.d.ts').ContentBuildRecord} record
 * @param {string} publicationDescription the site's own description
 * @returns {string} the page description: `seo.description`, else the
 *   subtitle, else the body's opening words (heading text skipped)
 */
export function pageDescription(record, publicationDescription) {
  return (
    record.frontmatter.seo?.description ||
    record.frontmatter.description ||
    // Heading text is not a sentence: skip it for the fallback. A body of
    // headings only falls back to the whole text, then to the site's own
    // description, so no page is left without a meta description.
    truncateAtWord(
      plainText(record.body.replace(/<h[1-6][\s>][\s\S]*?<\/h[1-6]>/gi, ' ')) ||
        plainText(record.body),
      DESCRIPTION_MAX,
    ) ||
    truncateAtWord(publicationDescription, DESCRIPTION_MAX) ||
    record.frontmatter.title
  );
}

/**
 * The most recent of a content record's own `updatedAt` (when authored) or
 * `publishedAt` — this renderer's one definition of "a content record's own
 * last-modified instant" (the sitemap's `<lastmod>` and the
 * static search index both read this, rather than each re-deriving it).
 *
 * @param {import('../../../types/index.d.ts').ContentFrontmatterNormalized} frontmatter
 * @returns {string} an `rfc3339` timestamp
 */
export function contentLastModified(frontmatter) {
  return frontmatter.updatedAt ?? frontmatter.publishedAt;
}

/**
 * The latest {@link contentLastModified} across a non-empty set of records —
 * this renderer's definition of "a generated listing page's own
 * `<lastmod>`": the most recent authored timestamp
 * among the content actually shown on that page, never build time.
 *
 * @param {readonly import('../../../types/index.d.ts').ContentBuildRecord[]} records
 * @returns {string | undefined} the latest timestamp, or `undefined` for an
 *   empty set
 */
function latestContentTimestamp(records) {
  return records.reduce(
    /** @type {(latest: string | undefined, record: import('../../../types/index.d.ts').ContentBuildRecord) => string} */ (
      latest,
      record,
    ) => {
      const candidate = contentLastModified(record.frontmatter);
      return !latest || candidate > latest ? candidate : latest;
    },
    /** @type {string | undefined} */ (undefined),
  );
}

/** Number of articles after the featured one shown as cards on the home page. */
export const LATEST_CARD_COUNT = 6;
/** Number of related articles shown in "Keep reading". */
export const RELATED_COUNT = 3;
/** Minimum h2 headings an article needs before a contents list renders. */
export const CONTENTS_MIN_HEADINGS = 2;
/** Longest generated or truncated `<meta name="description">`. */
export const DESCRIPTION_MAX = 155;
/** Longest home-page `<title>` before the tagline is shortened. */
export const HOME_TITLE_MAX = 60;
/** Maximum tag pills on the home page. */
const HOME_TAG_PILL_LIMIT = 12;

/**
 * Select the "Keep reading" articles: other published articles ranked by
 * the number of shared tags (most first), then by recency (the input order),
 * at most {@link RELATED_COUNT}.
 *
 * @param {import('../../../types/index.d.ts').ContentBuildRecord} record
 * @param {readonly import('../../../types/index.d.ts').ContentBuildRecord[]} published
 *   every published article, newest first
 * @returns {import('../../../types/index.d.ts').ContentBuildRecord[]}
 */
export function selectRelatedArticles(record, published) {
  const tags = new Set(record.frontmatter.tags);
  return published
    .filter((other) => other.frontmatter.id !== record.frontmatter.id)
    .map((other, order) => ({
      other,
      order,
      shared: other.frontmatter.tags.filter((tag) => tags.has(tag)).length,
    }))
    .sort((a, b) => b.shared - a.shared || a.order - b.order)
    .slice(0, RELATED_COUNT)
    .map((entry) => entry.other);
}

/**
 * The page head already prints the title as the one `<h1>`; a body that opens
 * with an `<h1>` repeating it would show the title twice, so that leading
 * heading is dropped from the rendered article body.
 *
 * @param {string} body sanitized body HTML
 * @param {string} title the record title
 * @returns {string} the body without a leading `<h1>` that equals the title
 */
export function dropLeadingTitleHeading(body, title) {
  const match = /^\s*<h1(?:\s[^>]*)?>([\s\S]*?)<\/h1>\s*/i.exec(body);
  if (!match) return body;
  const heading = unescapeHtml(match[1].replace(/<[^>]*>/g, ''));
  return normalizeTitleText(heading) === normalizeTitleText(title)
    ? body.slice(match[0].length)
    : body;
}

/**
 * @param {string} value a title or tagline
 * @returns {string} trimmed, whitespace-collapsed, lower-cased for comparison
 */
function normalizeTitleText(value) {
  return value.replace(/\s+/g, ' ').trim().toLowerCase();
}

/**
 * The home page `<title>`: `<Publication> – <tagline>`, with the tagline cut
 * at a word boundary (and an ellipsis) so the whole stays within
 * {@link HOME_TITLE_MAX} characters; the publication name alone when there is
 * no tagline or too little room for a meaningful one.
 *
 * @param {string} name the publication title
 * @param {string | undefined} tagline the publication description
 * @returns {string} the home page title
 */
export function homeDocumentTitle(name, tagline) {
  const separator = ' \u2013 ';
  const line = (tagline ?? '').replace(/\s+/g, ' ').trim();
  if (!line) return name;
  // A tagline that only repeats the name adds nothing to the title.
  if (normalizeTitleText(line) === normalizeTitleText(name)) return name;
  if (Array.from(`${name}${separator}${line}`).length <= HOME_TITLE_MAX) {
    return `${name}${separator}${line}`;
  }
  const room = HOME_TITLE_MAX - Array.from(`${name}${separator}`).length - 1;
  if (room < 12) return name;
  const clipped = Array.from(line).slice(0, room).join('');
  const cut = /\s/.test(clipped) ? clipped.replace(/\s+\S*$/, '') : clipped;
  return `${name}${separator}${cut.replace(/[\s,;:.\u2013-]+$/, '')}\u2026`;
}

/**
 * @param {{linkHeadings?: (html: string, messages?: import('./messages-core.js').MessageCatalog) => string}} options
 * @param {string} html a page body
 * @param {import('./messages-core.js').MessageCatalog} messages the page's language
 * @returns {string} the body with its section links, or as it is
 */
function linkHeadings(options, html, messages) {
  return options.linkHeadings === undefined
    ? html
    : options.linkHeadings(html, messages);
}

/**
 * The language-section router of a build: which routes every non-default
 * language mirrors, and each default route's section counterpart. Built from
 * the same inputs `buildGeneratedPages` uses, so the chrome (navigation,
 * footer, brand) and the page builders agree.
 *
 * @param {import('../../../types/index.d.ts').NormalizedBuildInput} validatedInput
 * @param {import('./translations.js').TranslationResolution} translations
 * @returns {import('./listing-model.js').SectionRouter}
 */
export function sectionRouterFor(validatedInput, translations) {
  const { publication, authors, content } = validatedInput;
  const tagSegments = deriveTagSegments(content);
  const seriesSegments = deriveSeriesSegments(content);
  const authorSlugs = deriveAuthorSlugs(authors);
  return createSectionRouter({
    sections: translations.sections,
    systemPages: translatedSystemPages(
      content,
      validatedInput.policies,
      translations.sections,
    ),
    published: selectPublishedArticles(content),
    seriesPool: content.filter(
      (r) =>
        r.frontmatter.kind !== 'edition' &&
        r.frontmatter.status === 'published',
    ),
    authors,
    segmentOf: (r) => languageSegment(r.frontmatter.language),
    pageSize: publication.listing?.pageSize ?? LISTING_PAGE_SIZE,
    latestCount: LATEST_CARD_COUNT,
    tagSegment: (tag) => tagSegments.get(tag) ?? routeSegmentForLabel(tag),
    seriesSegment: (name) =>
      seriesSegments.get(name) ?? routeSegmentForLabel(name),
    authorRoute: (author) =>
      `/authors/${authorSlugs.get(author.id) ?? author.id}`,
  });
}

/**
 * Build every generated page (every kind except `error`) from a validated
 * `build-input:2.0.0` instance.
 *
 * @param {import('../../../types/index.d.ts').NormalizedBuildInput} validatedInput
 * @param {object} options rendering options
 * @param {(bcp47?: string) => import('./messages-core.js').MessageCatalog} options.getMessages
 *   the chrome-catalog lookup (`getMessages` from `messages.js` in Node, one
 *   built by `loadMessagesFor` in a browser)
 * @param {() => import('./policy-defaults.js').SitePolicyDefaults} [options.loadPolicyDefaults]
 *   returns the default Terms and Privacy text (`loadSitePolicyDefaults` from
 *   `policy-defaults-node.js` in Node); needed when the build input carries no
 *   `policies`
 * @param {boolean} [options.profile] build the publication's profile page
 *   only
 * @param {'terms' | 'privacy'} [options.policy] build that policy page only
 * @param {boolean} [options.contact] build the contact page only (the site's contact form must be on)
 * @param {string} [options.section] a language segment: build that language
 *   section's home (page 1) only
 * @param {string} [options.language] with `profile` or `policy`: the language
 *   segment the page is built in (preview)
 * @param {boolean} [options.home] build the home page (route `/`, page 1 of
 *   the index listing) only; none of the other pages
 * @param {string} [options.only] a content id: build the page of that one
 *   record only (none of the site-wide pages, no policy pages); an unknown id
 *   yields no pages
 * @param {(body: string, messages?: import('./messages-core.js').MessageCatalog) => string} options.pageBody
 * @param {(html: string, messages?: import('./messages-core.js').MessageCatalog) => string} [options.linkHeadings] adds the section links to a page body (articles, pages, the About page); identity when absent
 *   turns a body into its page form (every image naming its media
 *   derivatives, lazily loaded; galleries and block cards drawn in the given
 *   chrome catalog)
 * @param {import('./editions.js').EditionResolution} [options.editions] where
 *   each edition sits beside its article; resolved from the build input when
 *   the caller has not already done so
 * @param {readonly {path: string, mediaType: string}[]} [options.mediaAssets]
 *   the media pipeline's finished `assets` list, used to resolve every
 *   image reference (hero, avatar) to its emitted URL; an image with no
 *   processed derivative renders as the placeholder/monogram fallback
 * @param {Readonly<Record<string, {width: number, height: number}>>} [options.mediaDimensions]
 *   the media pipeline's pixel dimensions per derivative path
 * @param {(derivativePath: string) => string} [options.mediaUrlOf] the
 *   emitted URL of a media derivative (default: the path under the public
 *   base path); the article preview supplies the caller's own image URLs
 * @param {import('../../../types/index.d.ts').InteractionsModule} [options.interactions]
 *   the validated interactions module; when set, every article page carries
 *   the interactions section and is interaction-bearing
 * @param {boolean} [options.standalone] standalone build: the policy pages'
 *   Galascribe section carries no Galascribe claim or link
 * @param {import('./ads/module.js').AdsModule} [options.ads] the validated ads
 *   module; when set, the Galascribe section carries the ads paragraph
 * @param {import('../../../types/index.d.ts').AnalyticsModule} [options.analytics]
 *   the validated analytics module; when set, the Galascribe section of both
 *   policy pages carries the analytics and consent paragraph
 * @param {{follows: boolean, publicCount?: boolean, savedPosts?: boolean, appOrigin: string}} [options.audience] what the
 *   audience features need from the interactions module: whether the Follow
 *   control is on (`interactions-config.follows.enabled`), whether its follower
 *   count is public (`follows.publicCount`), whether "Save for later" shows
 *   (`savedPosts`) and the App origin
 *   the Galascribe newsletter's no-JavaScript Subscribe link points at
 *   (default: follows off, the production App)
 * @param {import('./translations.js').TranslationResolution} [options.translations]
 *   the language-variant resolution (default: resolved from `content`)
 * @param {import('./listen.js').ListenResolution} [options.listen] which
 *   published articles carry audio when Listen is live (default: none)
 * @param {import('./route.js').RouteNormalizationProfile} [options.routeProfile]
 *   the route normalization profile deciding every emitted page URL's form
 *   (default `directory-index`)
 * @param {unknown} [options.composition] the schema-validated structural
 *   composition selected by the theme; defaults to Editorial only for
 *   theme-less renderer use
 * @returns {GeneratedPage[]} every generated page, in a stable, deterministic
 *   order
 */
export function buildGeneratedPages(validatedInput, options) {
  const { publication, authors, content, basePath, baseUrl } = validatedInput;
  const composition = assertSupportedComposition(
    options.composition ?? EDITORIAL_COMPOSITION,
  );
  // The Reader composition changes only the article; every other page kind
  // is laid out as Personal's.
  const layoutProfile =
    composition.profile === 'reader' ? 'personal' : composition.profile;
  /**
   * Preserve every content region while giving each article direction its
   * own reading sequence and semantic container.
   *
   * @param {{head: string, cover: string, toc: string, prose: string, foot: string}} parts
   * @returns {string}
   */
  const articleStructure = ({ head, cover, toc, prose, foot }) => {
    /**
     * @param {string} contents rendered article regions
     * @param {string} [element] semantic wrapper element
     * @returns {string}
     */
    const grid = (contents, element = 'div') =>
      `<${element} class="g-wrap g-article-grid">${contents}</${element}>`;
    if (composition.profile === 'reader') {
      // The book layout: the title and its quiet byline, the body, then every
      // other region after it. The reading view's script pages the first two
      // and keeps the rest for its end page; without it this is one column.
      return `<section>${head}${grid(prose)}${foot}</section>`;
    }
    if (composition.profile === 'newsletter') {
      return `<section>${head}${cover}${grid(prose + toc, 'section')}${foot}</section>`;
    }
    if (composition.profile === 'visual') {
      return `<div>${cover}${head}${grid(prose + toc)}</div>${foot}`;
    }
    if (composition.profile === 'personal') {
      // Without a cover the head joins the grid, so the rail (column 1)
      // starts beside the title and stays sticky down the post. A full-width
      // cover sits between the head and the body, so the rail would have to
      // cross it: with a cover the rail starts beside the body.
      return cover === ''
        ? `<section>${grid(head + toc + prose)}${foot}</section>`
        : `<section>${head}${cover}${grid(toc + prose)}${foot}</section>`;
    }
    if (composition.profile === 'developer') {
      return `<div>${head}${cover}${grid(toc + prose, 'section')}${foot}</div>`;
    }
    return head + cover + grid(toc + prose) + foot;
  };
  const interactionsModule = interactionsActive(options.interactions)
    ? options.interactions
    : undefined;
  // Public counts on cards, the home cover story and article headers: an
  // empty slot per post, only for the kinds the site shows (see `countKinds`).
  const countSlotKinds = countKinds(interactionsModule);
  const countSlotOf = (
    /** @type {import('../../../types/index.d.ts').ContentBuildRecord} */ record,
  ) =>
    countSlotKinds && record.frontmatter.kind === 'article'
      ? renderCountSlot({
          kinds: countSlotKinds,
          contentId: record.frontmatter.id,
        })
      : '';
  const followsOn = options.audience?.follows === true;
  const followsPublicCountOn =
    followsOn && options.audience?.publicCount === true;
  const savedPostsOn = options.audience?.savedPosts === true;
  const appOrigin = options.audience?.appOrigin ?? PRODUCTION_APP_ORIGIN;
  const publicBasePath = derivePublicBasePath(baseUrl, basePath);
  const routeProfile = options.routeProfile ?? 'directory-index';
  const translations =
    options.translations ??
    resolveTranslations(content, publication.defaultLanguage);
  const {
    getMessages,
    only,
    home = false,
    profile: profileOnly = false,
    policy: policyOnly,
    section: sectionOnly,
    contact: contactOnly = false,
    language: onlyLanguage,
  } = options;
  // A single-page build (one record's page, the home page, the profile page,
  // one policy page or one language section home): none of the site-wide
  // pages, and the one page asked for is picked out at the end.
  const system = profileOnly || policyOnly !== undefined || contactOnly;
  const single =
    only !== undefined || home || system || sectionOnly !== undefined;
  const defaultMessages = getMessages(publication.defaultLanguage);
  // Posts per listing page: the author's `listing.pageSize`, else the default.
  const pageSize = publication.listing?.pageSize ?? LISTING_PAGE_SIZE;
  let messages = defaultMessages;
  // The site's title and description as the page being built names them.
  let shown = publication;
  const authorsById = new Map(authors.map((author) => [author.id, author]));
  const editions = options.editions ?? resolveEditions(content, contentRoute);

  /**
   * @param {string} route an un-joined route
   * @returns {string} the `basePath`-joined absolute route
   */
  const site = (route) => joinPublicRoute(publicBasePath, route, routeProfile);
  // Decided once from the site's whole label set, so a segment moves only when
  // the label set does (D8).
  const tagSegments = deriveTagSegments(content);
  const seriesSegments = deriveSeriesSegments(content);
  const tagSegment = (/** @type {string} */ tag) =>
    tagSegments.get(tag) ?? routeSegmentForLabel(tag);
  const seriesSegment = (/** @type {string} */ name) =>
    seriesSegments.get(name) ?? routeSegmentForLabel(name);
  // Which routes each language section mirrors, and the language of the page
  // being built: a link to a listing resolves to the page's own section
  // counterpart when that page exists, else to the default-language page.
  const router = sectionRouterFor(validatedInput, translations);
  let pageLanguage = publication.defaultLanguage;
  const localRoute = (/** @type {string} */ route) =>
    router.route(pageLanguage, route);
  /**
   * @param {string} route a default-language route
   * @returns {string} its joined href in the page's language
   */
  const siteLocal = (route) => site(localRoute(route));
  const tagHref = (/** @type {string} */ tag) =>
    siteLocal(`/tags/${tagSegment(tag)}`);
  const seriesHref = (/** @type {string} */ series) =>
    siteLocal(`/series/${seriesSegment(series)}`);
  const recordHref = (
    /** @type {import('../../../types/index.d.ts').ContentBuildRecord} */ record,
  ) => site(contentRoute(record.frontmatter));
  const authorSlugs = deriveAuthorSlugs(authors);
  const authorRoute = (
    /** @type {import('../../../types/index.d.ts').AuthorNormalized} */ author,
  ) => `/authors/${authorSlugs.get(author.id) ?? author.id}`;
  const authorHref = (
    /** @type {import('../../../types/index.d.ts').AuthorNormalized} */ author,
  ) => siteLocal(authorRoute(author));
  const mediaImage = createMediaImage({
    mediaAssets: options.mediaAssets ?? [],
    publicBasePath,
    mediaDimensions: options.mediaDimensions,
    urlOf: options.mediaUrlOf,
  });
  /**
   * @param {Readonly<Record<string, string | ((...args: string[]) => string)>>} catalog
   * @returns {ReturnType<typeof createComponents>}
   */
  const createUi = (catalog) =>
    createComponents({
      messages: catalog,
      site,
      mediaImage,
      authorHref,
      authorsById,
      recordHref,
      tagHref,
      // A tag only unlisted posts carry has no listing page: plain text.
      hasTagPage: (tag) => tagSegments.has(tag),
      variantsOf: translations.variantsOf,
      countSlot: countSlotOf,
      followControl: (author) =>
        followsOn
          ? renderFollowControl({
              author,
              messages: catalog,
              publicCount: followsPublicCountOn,
              // Email-only readers: point at the sign-up when the site has one.
              subscribeHref:
                publication.newsletter?.mode === 'galascribe'
                  ? newsletterRequestUrl(appOrigin, publication.id)
                  : publication.newsletter?.url,
            })
          : '',
      languageLabel: (tag) => languageLabel(tag, translations.languages),
      localizeAuthor: translations.active
        ? (author, record) =>
            localizeAuthor(author, record.frontmatter.language)
        : undefined,
    });
  /** @type {Map<unknown, ReturnType<typeof createUi>>} */
  const uiByCatalog = new Map();
  let ui = createUi(messages);
  uiByCatalog.set(messages, ui);
  let { text, call, chip, langChips, byline, card, avatar, follow } = ui;
  /**
   * Render the following pages' chrome strings in a page's own language: its
   * catalog when it has one, else the site's.
   *
   * @param {string} language a BCP-47 tag
   */
  const useChrome = (language) => {
    // Per-page catalogs apply only to sites with language variants.
    messages = getMessages(
      translations.active ? language : publication.defaultLanguage,
    );
    pageLanguage = translations.active ? language : publication.defaultLanguage;
    ui = uiByCatalog.get(messages) ?? createUi(messages);
    uiByCatalog.set(messages, ui);
    ({ text, call, chip, langChips, byline, card, avatar, follow } = ui);
    shown = publicationFor(publication, language);
    sd = structuredDataFor(shown, language);
    defaultSocial = defaultSocialFor(shown.title);
    homeStep = {
      label: /** @type {string} */ (messages.homeLinkLabel),
      route: siteLocal('/'),
    };
  };

  const msg = (/** @type {string} */ key, /** @type {string[]} */ ...args) =>
    /** @type {(...a: string[]) => string} */ (messages[key])(...args);
  /**
   * @param {string} name a bare page name
   * @returns {string} `<Page> | <Publication>`
   */
  const documentTitleOf = (name) => `${name} | ${shown.title}`;
  const absolute = (/** @type {string} */ joinedRoute) =>
    new URL(joinedRoute, baseUrl).toString();
  const absoluteImage = (
    /** @type {{path: string, sourceDigest: string} | undefined} */ ref,
  ) => {
    const image = mediaImage(ref);
    return image ? { ...image, url: absolute(image.url) } : undefined;
  };
  const structuredDataFor = (
    /** @type {typeof publication} */ named,
    /** @type {string} */ language,
  ) =>
    createStructuredData({
      // A translated title is in the page's language, not the default one.
      publication:
        named === publication
          ? publication
          : { ...named, defaultLanguage: language },
      absolute,
      brandMark: absoluteImage(validatedInput.appearance.brandMark),
      // The ids hang off the public site root, base path included.
      siteUrl: absolute(site('/')),
      sameAs: publication.socialLinks.flatMap((entry) => {
        const uri = /** @type {Record<string, unknown>} */ (entry)?.uri;
        return typeof uri === 'string' ? [uri] : [];
      }),
    });
  let sd = structuredDataFor(publication, publication.defaultLanguage);
  /** The publication-default social image and its alt, when one is set. */
  /**
   * @param {string} alt the image's alt text: the site's title
   * @returns {{socialImageRef?: {path: string, sourceDigest: string}, socialImageAlt?: string}}
   */
  const defaultSocialFor = (alt) =>
    publication.defaultImage
      ? { socialImageRef: publication.defaultImage, socialImageAlt: alt }
      : {};
  let defaultSocial = defaultSocialFor(shown.title);
  /**
   * @param {import('../../../types/index.d.ts').ContentBuildRecord} record
   * @returns {{socialImageRef?: {path: string, sourceDigest: string}, socialImageAlt?: string}}
   */
  const socialOfContent = (record) => {
    const fm = record.frontmatter;
    const media = cardMediaOf(record);
    return fm.socialImage
      ? { socialImageRef: fm.socialImage, socialImageAlt: fm.title }
      : media
        ? {
            socialImageRef: media.file,
            socialImageAlt:
              media.role === 'informative' && media.alt ? media.alt : fm.title,
          }
        : defaultSocial;
  };
  const contentDescription = (
    /** @type {import('../../../types/index.d.ts').ContentBuildRecord} */ record,
  ) => pageDescription(record, shown.description);

  const text0 = (/** @type {string} */ key) =>
    /** @type {string} */ (messages[key]);
  let homeStep = {
    label: /** @type {string} */ (messages.homeLinkLabel),
    route: site('/'),
  };
  const crumbs = (
    /** @type {import('./skeleton.js').BreadcrumbStep[][]} */ ...groups
  ) => renderBreadcrumbs({ trail: [homeStep, ...groups.flat()], messages });

  // A group of language variants is listed once, by its primary.
  const allPublishedArticles = selectPublishedArticles(content);
  const publishedArticles = allPublishedArticles.filter(translations.isListed);
  /**
   * The articles a page's pager and "Keep reading" draw from: a section
   * language's own articles, else the listed ones, each in the page's own
   * language when its group has a variant in it.
   *
   * @param {import('../../../types/index.d.ts').ContentBuildRecord} record
   * @returns {import('../../../types/index.d.ts').ContentBuildRecord[]}
   */
  const poolFor = (record) => {
    if (!translations.active) return publishedArticles;
    // A section language's pager and related cards stay in that language.
    const section = router.sectionOf(record.frontmatter.language);
    if (section) return section.model.articles;
    return publishedArticles.map((listed) =>
      variantIn(listed, record.frontmatter.language),
    );
  };
  /**
   * @param {import('../../../types/index.d.ts').ContentBuildRecord} listed a listed record
   * @param {string} language a BCP-47 tag
   * @returns {import('../../../types/index.d.ts').ContentBuildRecord} the
   *   group's variant in that language, else the listed record itself
   */
  function variantIn(listed, language) {
    const wanted = language.toLowerCase();
    return (
      translations
        .variantsOf(listed)
        .find((v) => v.frontmatter.language.toLowerCase() === wanted) ?? listed
    );
  }
  // A tag or series carried by any member of a group lists the group (shown
  // by its primary).
  /**
   * @param {import('../../../types/index.d.ts').ContentBuildRecord} r
   * @param {(f: import('../../../types/index.d.ts').ContentFrontmatterNormalized) => readonly string[]} pick
   * @returns {string[]}
   */
  const unionOf = (r, pick) => [
    ...new Set(translations.variantsOf(r).flatMap((v) => pick(v.frontmatter))),
  ];
  /**
   * @param {import('../../../types/index.d.ts').ContentBuildRecord} r
   * @param {string} name
   * @returns {number}
   */
  const seriesOrderIn = (r, name) =>
    translations
      .variantsOf(r)
      .find((v) => v.frontmatter.series === name && v.frontmatter.seriesOrder)
      ?.frontmatter.seriesOrder ?? 0;
  // The default language's listing model; each language section has its own
  // (`router.sections`), built from that language's articles only.
  const defaultModel = buildListingModel({
    segment: undefined,
    language: publication.defaultLanguage,
    articles: publishedArticles,
    seriesRecords: content.filter(
      (r) =>
        r.frontmatter.kind !== 'edition' &&
        r.frontmatter.status === 'published' &&
        translations.isListed(r),
    ),
    tagsOf: (r) => unionOf(r, (f) => f.tags),
    seriesOf: (r) => unionOf(r, (f) => (f.series ? [f.series] : [])),
    orderOf: seriesOrderIn,
  });
  /**
   * The members of a series as the given record's language shows them: a
   * section language's own articles, else the default groups each in the
   * record's language.
   *
   * @param {string | undefined} series
   * @param {import('../../../types/index.d.ts').ContentBuildRecord} record
   * @returns {import('../../../types/index.d.ts').ContentBuildRecord[] | undefined}
   */
  const seriesMembersFor = (series, record) => {
    if (!series) return undefined;
    const section = router.sectionOf(record.frontmatter.language);
    if (section) return section.model.bySeries.get(series);
    return defaultModel.bySeries
      .get(series)
      ?.map((member) => variantIn(member, record.frontmatter.language));
  };

  /**
   * @param {import('../../../types/index.d.ts').ContentBuildRecord} record
   * @returns {string | undefined} "Part N of M" when the record is a
   *   published member of its series
   */
  const partLabelOf = (record) => {
    const series = record.frontmatter.series;
    const members = seriesMembersFor(series, record);
    const index = members ? members.indexOf(record) : -1;
    return members && index >= 0
      ? /** @type {(a: string, b: string) => string} */ (
          messages.seriesPartLabel
        )(String(index + 1), String(members.length))
      : undefined;
  };
  /**
   * @param {import('../../../types/index.d.ts').ContentBuildRecord} record
   * @param {'grid' | 'row'} [variant]
   * @param {number} [headingLevel] the title's heading level
   * @returns {string}
   */
  const cardOf = (record, variant = 'grid', headingLevel = 3) =>
    card(record, { partLabel: partLabelOf(record), headingLevel }, variant);

  /**
   * @param {string} href
   * @param {string} label
   * @param {number | undefined} count
   * @param {string} iconName
   * @param {boolean} [current]
   * @returns {string}
   */
  const pill = (href, label, count, iconName, current = false) =>
    `<li><a class="g-pill" href="${escapeHtml(href)}"${current ? ' aria-current="page"' : ''}>${icon(iconName)}` +
    `<span>${escapeHtml(label)}</span>` +
    (count === undefined ? '' : `<span class="g-pill-count">${count}</span>`) +
    `</a></li>`;
  /**
   * @param {import('./listing-model.js').ListingModel} model
   * @param {string} [currentTag]
   * @returns {string}
   */
  const tagPills = (model, currentTag = '') =>
    `<ul class="g-pills">${model.sortedTags
      .map((tag) =>
        pill(
          tagHref(tag),
          tag,
          model.byTag.get(tag)?.length,
          'hash',
          tag === currentTag,
        ),
      )
      .join('')}</ul>`;

  /**
   * The header block shared by tag, series, archive and author pages and
   * their root listings.
   *
   * @param {object} head
   * @param {string} head.breadcrumbHtml
   * @param {string} head.kicker the label before the count
   * @param {number | undefined} head.count article count
   * @param {string} head.title the page's `<h1>` text
   * @param {string} [head.descriptionHtml] already-rendered intro markup
   * @param {string} [head.markHtml] a leading avatar instead of an icon
   * @param {string} [head.iconName]
   * @param {string} [head.extraHtml] markup after the intro (pills)
   * @returns {string}
   */
  const listingHead = ({
    breadcrumbHtml,
    kicker,
    count,
    title,
    descriptionHtml = '',
    markHtml,
    iconName = 'hash',
    extraHtml = '',
  }) =>
    `<section class="g-wrap g-topic-hero">${breadcrumbHtml}` +
    `<div class="g-topic-head"><span class="g-topic-icon">${markHtml ?? icon(iconName)}</span>` +
    `<div><p class="g-label">${escapeHtml(kicker)}` +
    (count === undefined
      ? ''
      : `<span class="g-dot" aria-hidden="true"></span>${call('articleCountLabel', String(count))}`) +
    `</p><h1>${escapeHtml(title)}</h1></div></div>` +
    descriptionHtml +
    extraHtml +
    `</section>`;

  /**
   * @param {readonly import('../../../types/index.d.ts').ContentBuildRecord[]} items
   * @param {string} [afterHtml] markup after the list (pagination)
   * @returns {string}
   */
  const rowList = (items, afterHtml = '') => {
    const grid = composition.listingLayout === 'image-grid';
    const issueCards = composition.listingLayout === 'issues';
    const datedRows = composition.listingLayout === 'dated-rows';
    const outer =
      layoutProfile === 'personal' || layoutProfile === 'developer'
        ? 'div'
        : 'section';
    const contents =
      items.length > 0
        ? datedRows
          ? `<div class="g-list g-dated-list">${items
              .map(
                (record) =>
                  `<div class="g-dated-row"><time class="g-date-stamp" datetime="${escapeHtml(record.frontmatter.publishedAt)}" data-gala-date>` +
                  `${call('formatDate', record.frontmatter.publishedAt)}</time>${cardOf(record, 'row', 2)}</div>`,
              )
              .join('')}</div>`
          : `<div class="${grid ? 'g-grid' : 'g-list'}">${items
              .map((record) =>
                cardOf(record, grid || issueCards ? 'grid' : 'row', 2),
              )
              .join('')}</div>`
        : `<p>${text('emptyListingLabel')}</p>`;
    return `<${outer} class="g-wrap g-section" data-gala-listing-layout="${composition.listingLayout}">${contents}${afterHtml}</${outer}>`;
  };

  // ---- the Reader composition's library (home and every post listing) ----
  const library = composition.listingLayout === 'library';
  /** @type {import('./listing-model.js').ListingModel | undefined} */
  let libraryModel;
  /**
   * @param {import('../../../types/index.d.ts').ContentBuildRecord} record
   * @returns {import('./library.js').LibraryItem} the record as a shelf row
   */
  const libraryItem = (record) => {
    const fm = record.frontmatter;
    const media = cardMediaOf(record);
    const reference = media?.file;
    let cover;
    if (reference) {
      // The smallest derivative the image pipeline wrote (320 wide), or the
      // original when the picture is narrower than that.
      const hex = reference.sourceDigest.replace(/^sha256:/, '');
      const small = (options.mediaAssets ?? []).find((asset) =>
        asset.path.startsWith(`assets/media/${hex}/320w.`),
      );
      cover = small
        ? options.mediaUrlOf
          ? options.mediaUrlOf(small.path)
          : joinBasePathAndRoute(publicBasePath, `/${small.path}`)
        : mediaImage(reference)?.url;
    }
    const first = fm.tags[0];
    const minutes = call(
      'readingTimeLabel',
      String(readingMinutes(record.body)),
    );
    return {
      href: recordHref(record),
      title: fm.title,
      meta: first ? `${first} · ${minutes}` : minutes,
      letter: coverLetter(fm.title, fm.language),
      cover,
      published: fm.publishedAt,
    };
  };
  /**
   * @param {import('./listing-model.js').ListingModel} model
   * @returns {import('./library.js').LibraryLink[]} every post collection
   */
  const libraryLinks = (model) => [
    {
      href: siteLocal('/'),
      label: text('indexHeading'),
      count: model.articles.length,
    },
    ...model.sortedTags.map((tag) => ({
      href: tagHref(tag),
      label: tag,
      count: model.byTag.get(tag)?.length ?? 0,
    })),
    ...[...model.bySeries.keys()].map((name) => ({
      href: seriesHref(name),
      label: name,
      count: model.bySeries.get(name)?.length ?? 0,
    })),
  ];
  /**
   * @param {{title: string, count?: number}} head the page's heading and count
   * @param {readonly import('../../../types/index.d.ts').ContentBuildRecord[]} items
   * @param {string} [afterHtml] the listing's pagination
   * @param {'first' | 'later'} [index] the index shelf: its first page (the
   *   home page) or a later one
   * @returns {string} the library section
   */
  const libraryBody = (head, items, afterHtml = '', index) =>
    renderLibrary({
      siteName: shown.title,
      description: shown.description,
      heading: index ? text('libraryHeading') : head.title,
      home: index === 'first',
      countLabel: call('articleCountLabel', String(head.count ?? items.length)),
      items: items.map(libraryItem),
      paginationHtml: afterHtml,
      links: libraryModel ? libraryLinks(libraryModel) : [],
      emptyLabel: text('emptyListingLabel'),
      collectionsLabel: text('libraryCollectionsLabel'),
    });
  /**
   * A post listing: the library on a Reader site, otherwise the heading and
   * the rows.
   *
   * @param {Parameters<typeof listingHead>[0]} head
   * @param {readonly import('../../../types/index.d.ts').ContentBuildRecord[]} items
   * @param {string} [afterHtml]
   * @returns {string}
   */
  const listingPage = (head, items, afterHtml = '') =>
    library
      ? libraryBody(head, items, afterHtml)
      : listingHead(head) + rowList(items, afterHtml);

  /**
   * One listing page's metadata: bare title, `<title>`, description,
   * social image and JSON-LD.
   *
   * @param {object} spec
   * @param {string} spec.name the bare page name
   * @param {string} spec.description the meta description
   * @param {string} spec.route the un-joined route
   * @param {readonly {label: string, route?: string}[]} [spec.parents]
   *   breadcrumb steps between home and this page (joined routes)
   * @param {string} [spec.language] the page's language (default: the
   *   publication's)
   * @returns {Pick<GeneratedPage, 'title' | 'documentTitle' | 'description' | 'ogType' | 'socialImageRef' | 'socialImageAlt' | 'jsonLd'>}
   */
  const listingMeta = ({
    name,
    description,
    route,
    parents = [],
    language = pageLanguage,
  }) => ({
    title: name,
    documentTitle: documentTitleOf(name),
    description,
    ogType: 'website',
    ...defaultSocial,
    jsonLd: sd.serialize(
      sd.collection({
        name,
        description,
        url: absolute(site(route)),
        language,
        trail: [homeStep, ...parents, { label: name, route: site(route) }],
      }),
    ),
  });

  const galascribeNewsletter =
    publication.newsletter?.mode === 'galascribe'
      ? publication.newsletter
      : undefined;
  const subscribeUrl = galascribeNewsletter
    ? newsletterRequestUrl(appOrigin, publication.id)
    : undefined;
  const newsletterHtml = renderNewsletterPanel({
    newsletter: publication.newsletter,
    messages,
    subscribeUrl,
  });
  // An article page shows the panel in the page's own language when the
  // Galascribe signup is on (its run-time sentences are in that language too);
  // the link-mode panel stays in the site language, as it always has.
  const articleNewsletter = () =>
    galascribeNewsletter && translations.active
      ? renderNewsletterPanel({
          newsletter: galascribeNewsletter,
          messages,
          subscribeUrl,
        })
      : newsletterHtml;
  // The same panel with the end-of-post action's own heading and text, when
  // it gave them (`postAction.kind: "newsletter"`).
  /**
   * @param {{heading?: string, text?: string}} action
   * @returns {string} the panel markup
   */
  const actionNewsletter = (action) => {
    const base =
      galascribeNewsletter && translations.active
        ? galascribeNewsletter
        : publication.newsletter;
    if (!base) return '';
    const title = action.heading ?? base.title;
    const text = action.text ?? base.text;
    return renderNewsletterPanel({
      newsletter:
        base.mode === 'galascribe'
          ? { ...base, title, text }
          : { ...base, title, text },
      messages,
      subscribeUrl,
    });
  };

  /** @type {GeneratedPage[]} */
  const pages = [];

  if ((!single || profileOnly) && publication.profile) {
    // The preview shows the page in one section's language.
    const section =
      onlyLanguage === undefined ? undefined : router.sectionOf(onlyLanguage);
    if (section) useChrome(section.language);
    const route = section
      ? `/${section.segment}${publication.profile.route}`
      : publication.profile.route;
    const language = section?.language ?? publication.defaultLanguage;
    pages.push({
      kind: 'profile',
      route,
      title: shown.title,
      documentTitle: documentTitleOf(text0('aboutPageTitle')),
      language,
      description: shown.description,
      ogType: 'website',
      ...defaultSocial,
      jsonLd: sd.serialize(
        sd.webPage({
          name: shown.title,
          description: shown.description,
          url: absolute(site(route)),
          language,
          trail: [
            homeStep,
            {
              label: text0('aboutPageTitle'),
              route: site(route),
            },
          ],
        }),
      ),
      bodyHtml:
        `<article class="g-article"><div class="g-wrap g-article-head">` +
        `<h1>${escapeHtml(shown.title)}</h1></div>` +
        `<div class="g-wrap g-article-grid"><div class="g-prose">${linkHeadings(options, options.pageBody(publication.profile.body.body, messages), messages)}</div></div>` +
        renderRecommendationsSection({
          recommendations: readRecommendations(publication.recommendations),
          siteTitle: shown.title,
          messages,
        }) +
        `</article>`,
    });
    useChrome(publication.defaultLanguage);
  }

  const pushPolicyPage = (
    /** @type {{route: string, title: string, body: string}} */ policy,
    /** @type {string} */ language,
  ) => {
    const galascribeSection = renderGalascribeSection({
      publicationName: shown.title,
      authoredText: validatedInput.policies !== undefined,
      interactionsOn: Boolean(interactionsModule),
      analytics: options.analytics,
      ads: options.ads,
      standalone: options.standalone === true,
    });
    pages.push({
      kind: 'policy',
      route: policy.route,
      title: policy.title,
      documentTitle: documentTitleOf(policy.title),
      language,
      description: shown.description,
      robotsContent: 'index, follow',
      ...defaultSocial,
      jsonLd: sd.serialize(
        sd.webPage({
          name: policy.title,
          description: shown.description,
          url: absolute(site(policy.route)),
          language,
          trail: [homeStep, { label: policy.title, route: site(policy.route) }],
        }),
      ),
      // The title is the one `<h1>`; the site's own text goes in as an
      // article or page body does, then the template-owned section.
      bodyHtml:
        `<article class="g-article"><div class="g-wrap g-article-head">${crumbs([{ label: policy.title }])}` +
        `<h1>${escapeHtml(policy.title)}</h1></div>` +
        `<div class="g-wrap g-article-grid"><div class="g-prose">` +
        options.pageBody(
          dropLeadingTitleHeading(policy.body, policy.title),
          messages,
        ) +
        // The template's own section is English in every language.
        `${
          language === publication.defaultLanguage
            ? galascribeSection
            : galascribeSection.replace('<section>', '<section lang="en">')
        }</div></div></article>`,
    });
  };
  if (!single || policyOnly !== undefined) {
    for (const policy of resolvePolicyPages(
      validatedInput.policies,
      options.loadPolicyDefaults,
    )) {
      pushPolicyPage(policy, publication.defaultLanguage);
    }
    const owned = translatedSystemPages(
      content,
      validatedInput.policies,
      translations.sections,
    );
    for (const name of /** @type {const} */ (['terms', 'privacy'])) {
      for (const [file, segment] of owned.get(`/${name}`) ?? []) {
        const translated = validatedInput.policies?.translations?.find(
          (entry) => entry.language.toLowerCase() === file,
        )?.[name];
        const section = router.sectionOf(segment);
        if (!translated || !section) continue;
        useChrome(section.language);
        pushPolicyPage(
          {
            route: `/${segment}/${name}`,
            title: translated.title ?? text0(`${name}LinkLabel`),
            body: translated.body.body,
          },
          section.language,
        );
      }
    }
    useChrome(publication.defaultLanguage);
  }

  // The Contact page: a system page like the policy pages (same page-kind
  // hook, indexable, in the sitemap, in no feed, search index or `llms`
  // document) that exists only while the site's contact form is on. Its intro
  // is the optional `gala/theme-pages/contact.md` body, else a short default.
  if ((!single || contactOnly) && publication.contactForm?.enabled) {
    const contactTitle = text0('contactPageTitle');
    const authoredIntro = publication.contactForm.intro
      ? dropLeadingTitleHeading(
          publication.contactForm.intro.body,
          contactTitle,
        )
      : undefined;
    const contactIntro =
      authoredIntro !== undefined
        ? options.pageBody(authoredIntro, messages)
        : `<p>${text('contactDefaultIntro')}</p>`;
    pages.push({
      kind: 'policy',
      route: CONTACT_ROUTE,
      title: contactTitle,
      documentTitle: documentTitleOf(contactTitle),
      language: publication.defaultLanguage,
      description:
        truncateAtWord(
          plainText(authoredIntro ?? contactIntro),
          DESCRIPTION_MAX,
        ) || shown.description,
      robotsContent: 'index, follow',
      ...defaultSocial,
      jsonLd: sd.serialize(
        sd.webPage({
          name: contactTitle,
          description: shown.description,
          url: absolute(site(CONTACT_ROUTE)),
          language: publication.defaultLanguage,
          trail: [
            homeStep,
            { label: contactTitle, route: site(CONTACT_ROUTE) },
          ],
        }),
      ),
      bodyHtml:
        `<article class="g-article"><div class="g-wrap g-article-head">${crumbs([{ label: contactTitle }])}` +
        `<h1 id="contact-title">${escapeHtml(contactTitle)}</h1></div>` +
        `<div class="g-wrap g-article-grid"><div class="g-prose">${contactIntro}</div>` +
        `<div class="g-prose g-contact">${renderContactForm({ fields: publication.contactForm.fields, messages })}</div></div></article>`,
    });
  }

  const ownRoute = (
    /** @type {string | undefined} */ segment,
    /** @type {string} */ route,
  ) =>
    segment === undefined ? route : `/${segment}${route === '/' ? '' : route}`;
  /**
   * One author page: the default language's, or a language section's (the
   * author as that language shows them, listing only its articles).
   *
   * @param {import('../../../types/index.d.ts').AuthorNormalized} author
   * @param {import('../../../types/index.d.ts').ContentBuildRecord[]} authored
   * @param {import('./listing-model.js').ListingModel} model
   */
  const pushAuthorPage = (author, authored, model) => {
    libraryModel = model;
    const links =
      author.links.length > 0
        ? `<ul class="g-social">${author.links
            .map((link) => {
              const label = escapeHtml(link.label ?? link.uri);
              return `<li><a class="g-icon-btn" href="${escapeHtml(link.uri)}" aria-label="${label}" title="${label}">${icon('upright')}</a></li>`;
            })
            .join('')}</ul>`
        : '';
    const intro =
      (author.pronouns
        ? `<p class="g-label">${escapeHtml(author.pronouns)}</p>`
        : '') +
      (author.biography
        ? `<p class="g-dek">${escapeHtml(author.biography)}</p>`
        : '') +
      links +
      follow(author);
    const authorHead = listingHead({
      breadcrumbHtml: crumbs(
        [{ label: /** @type {string} */ (messages.authorsSectionLabel) }],
        [{ label: author.displayName }],
      ),
      kicker: /** @type {string} */ (messages.authorKickerLabel),
      count: authored.length,
      title: author.displayName,
      descriptionHtml: intro,
      markHtml: avatar(author),
    });
    const authoredList = library ? '' : rowList(authored);
    const authorContents = library
      ? libraryBody(
          { title: author.displayName, count: authored.length },
          authored,
        )
      : layoutProfile === 'newsletter'
        ? `<section>${authorHead}${authoredList}</section>`
        : layoutProfile === 'visual'
          ? `<div>${authorHead}<section>${authoredList}</section></div>`
          : layoutProfile === 'personal'
            ? `<section>${authorHead}<div>${authoredList}</div></section>`
            : layoutProfile === 'developer'
              ? `<div>${authorHead}<div>${authoredList}</div></div>`
              : authorHead + authoredList;
    pages.push({
      kind: 'author',
      route: ownRoute(model.segment, authorRoute(author)),
      title: author.displayName,
      documentTitle: documentTitleOf(author.displayName),
      language: model.language,
      description:
        truncateAtWord(author.biography, DESCRIPTION_MAX) ||
        msg('authorPageDescription', author.displayName, shown.title),
      ogType: 'profile',
      lastModified: latestContentTimestamp(authored),
      ...(author.avatar
        ? {
            socialImageRef: author.avatar,
            socialImageAlt: author.displayName,
          }
        : defaultSocial),
      jsonLd: sd.serialize(
        sd.profile({
          name: author.displayName,
          description: author.biography || undefined,
          url: absolute(authorHref(author)),
          language: model.language,
          image: absoluteImage(author.avatar),
          sameAs: author.links.map((link) => link.uri),
        }),
      ),
      bodyHtml:
        `<div data-gala-author-layout="${composition.authorLayout}">` +
        authorContents +
        `</div>`,
    });
  };
  for (const author of single ? [] : authors) {
    pushAuthorPage(
      author,
      publishedArticles.filter((record) =>
        translations
          .variantsOf(record)
          .some((variant) => variant.frontmatter.authorIds.includes(author.id)),
      ),
      defaultModel,
    );
  }

  /**
   * @param {import('../../../types/index.d.ts').ContentBuildRecord} record
   * @returns {{alternates?: {language: string, route: string}[], variants?: {language: string, route: string}[], xDefaultRoute?: string}}
   */
  const alternatesOf = (record) => {
    const group = translations.groupOf.get(record);
    if (
      !group ||
      group.members.length < 2 ||
      record.frontmatter.kind !== 'article'
    ) {
      return {};
    }
    const routed = (/** @type {typeof group.members} */ members) =>
      members.map((member) => ({
        language: member.frontmatter.language,
        route: contentRoute(member.frontmatter),
      }));
    // Alternates must be reciprocal: a `seo.noindex` member neither carries
    // nor receives them.
    const indexable = group.members.filter(
      (member) => !isSeoNoindex(member.frontmatter),
    );
    return {
      variants: routed(group.members),
      ...(isSeoNoindex(record.frontmatter) || indexable.length < 2
        ? {}
        : {
            alternates: routed(indexable),
            ...(isSeoNoindex(group.primary.frontmatter)
              ? {}
              : { xDefaultRoute: contentRoute(group.primary.frontmatter) }),
          }),
    };
  };
  for (const record of home || system || sectionOnly !== undefined
    ? []
    : only
      ? content.filter((candidate) => candidate.frontmatter.id === only)
      : content) {
    const { frontmatter } = record;
    useChrome(frontmatter.language);
    const isArticle = frontmatter.kind === 'article';
    // The episode of an article with audio (Listen live).
    const listenEntry = isArticle
      ? options.listen?.byRecord.get(record)
      : undefined;
    const listenTrack = listenEntry
      ? listenTrackOf(listenEntry, recordHref(record))
      : undefined;
    // An edition restates `original`; a document that is not one is its own.
    const edition = editions.byRecord.get(record);
    const isEdition = edition !== undefined;
    const original = edition?.original ?? record;
    // An edition with no cover of its own wears its article's.
    const heroMedia = isEdition
      ? (frontmatter.hero ?? original.frontmatter.hero)
      : frontmatter.hero;
    const hero = mediaImage(heroMedia?.file);
    const headings = extractH2Headings(record.body);
    const contents =
      headings.length >= CONTENTS_MIN_HEADINGS
        ? `<ol class="g-toc-list">${headings
            .map(
              (heading) =>
                `<li><a href="#${escapeHtml(heading.id)}" data-toc="${escapeHtml(heading.id)}">${escapeHtml(heading.text)}</a></li>`,
            )
            .join('')}</ol>`
        : '';
    const firstTag = original.frontmatter.tags[0];
    const trail = [
      ...((isArticle || isEdition) && firstTag && tagSegments.has(firstTag)
        ? [{ label: firstTag, route: tagHref(firstTag) }]
        : []),
      ...(edition
        ? [
            { label: original.frontmatter.title, route: recordHref(original) },
            { label: editionKindLabel(edition.kind, messages) },
          ]
        : [{ label: frontmatter.title }]),
    ];
    const partLabel = partLabelOf(record);
    const series = frontmatter.series;
    const seriesTag = series
      ? `<a class="g-series-tag" href="${escapeHtml(seriesHref(series))}">${icon('book')}` +
        (partLabel
          ? `${escapeHtml(partLabel)}<span class="g-dot" aria-hidden="true"></span>`
          : '') +
        `${escapeHtml(series)}</a>`
      : '';
    // The post's canonical URL, as the page's own canonical link names it.
    const share = renderShareGroup({
      sharing: publication.sharing,
      title: frontmatter.title,
      // `social.shareUrl` wins for every share target; the canonical link
      // and `og:url` never use it.
      explicitUrl: Boolean(socialOf(frontmatter).shareUrl),
      url:
        socialOf(frontmatter).shareUrl ||
        frontmatter.seo?.canonicalUrl ||
        absolute(recordHref(record)),
      messages,
      savedPosts: savedPostsOn,
    });
    // The article and each of its editions offer the same selector.
    const editionSelector = renderEditionSelector({
      messages,
      originalHref: recordHref(original),
      entries: listedEditions(editions.byOriginal.get(original), edition),
      current: edition,
      site,
    });
    // The book layout (the Reader composition): the title, the description
    // (when there is one) as a subtitle, then one quiet line naming the
    // author(s), or the site when there is none.
    const book = composition.articleLayout === 'book';
    const bookByline = ui
      .recordAuthors(record)
      .map((author) => author.displayName)
      .join(', ');
    const head = book
      ? `<div class="g-wrap g-article-head"><h1>${escapeHtml(frontmatter.title)}</h1>` +
        (frontmatter.description
          ? `<p class="g-subtitle">${escapeHtml(frontmatter.description)}</p>`
          : '') +
        `<p class="g-dek">${escapeHtml(bookByline || shown.title)}</p></div>`
      : `<div class="g-wrap g-article-head">${renderBreadcrumbs({ trail: [homeStep, ...trail], messages })}` +
        (isArticle
          ? `<div class="g-article-labels">${firstTag ? chip(firstTag) : ''}${seriesTag}${countSlotOf(record)}</div>`
          : '') +
        `<h1>${escapeHtml(frontmatter.title)}</h1>` +
        (frontmatter.description
          ? `<p class="g-dek">${escapeHtml(frontmatter.description)}</p>`
          : '') +
        (isArticle || isEdition
          ? `<div class="g-article-meta">${byline(record, true, isArticle)}${isArticle ? langChips(record) : ''}${isArticle ? share : ''}</div>`
          : '') +
        editionSelector +
        (isArticle
          ? renderSummary({
              summary: frontmatter.summary,
              heading: text('summaryHeading'),
              icon: icon('list'),
            })
          : '') +
        `</div>`;
    const cover = hero
      ? `<figure class="${composition.articleLayout === 'full-bleed' ? 'g-article-cover g-article-cover-full-bleed' : 'g-wrap g-article-cover'}">${renderImage({ image: hero, alt: heroMedia?.role === 'decorative' ? '' : (heroMedia?.alt ?? ''), priority: true })}</figure>`
      : '';
    const tocNav = contents
      ? `<nav class="g-toc" aria-label="${text('onThisPageLabel')}"><p class="g-label">${icon('list')}${text('onThisPageLabel')}</p>${contents}</nav>`
      : '';
    const tocMobile = contents
      ? `<details class="g-toc-mobile"><summary>${icon('list')}${text('onThisPageLabel')}</summary>${contents}</details>`
      : '';
    const tags =
      isArticle && frontmatter.tags.length > 0
        ? `<ul class="g-tags" aria-label="${text('tagListLabel')}">${frontmatter.tags
            .map((tag) =>
              tagSegments.has(tag)
                ? `<li><a class="g-tag" href="${escapeHtml(tagHref(tag))}">${icon('hash')}${escapeHtml(tag)}</a></li>`
                : `<li><span class="g-tag">${icon('hash')}${escapeHtml(tag)}</span></li>`,
            )
            .join('')}</ul>`
        : '';
    // The end-of-post action block: the post's own choice, else the site's.
    // An unavailable kind renders nothing (the build records a manifest
    // finding for it, `postActionFindings`).
    const chosenAction = isArticle
      ? resolvePostAction({
          siteAction: publication.postAction,
          postAction: frontmatter.action,
        })
      : undefined;
    const actionAuthor = isArticle ? ui.recordAuthors(record)[0] : undefined;
    const actionShown =
      chosenAction !== undefined &&
      postActionAvailable({
        action: chosenAction,
        followsOn,
        hasAuthor: actionAuthor !== undefined,
        hasNewsletter: publication.newsletter !== undefined,
      });
    const actionBlock =
      !actionShown || chosenAction === undefined
        ? ''
        : chosenAction.kind === 'newsletter'
          ? renderNewsletterAction(actionNewsletter(chosenAction))
          : renderPostAction({
              action: chosenAction,
              followHeading: actionAuthor
                ? /** @type {(name: string) => string} */ (
                    messages.followAriaLabel
                  )(actionAuthor.displayName)
                : '',
              followControl: actionAuthor ? follow(actionAuthor) : '',
              sitePath: siteLocal,
            });
    // The panel moves into the block; it is not repeated after "Keep reading".
    const newsletterMoved =
      actionBlock !== '' && chosenAction?.kind === 'newsletter';
    // One frame after the body, only for an origin the publication allows
    // (`internal/reader-extras.js`); a post's Markdown never emits one.
    const embedBlock =
      isArticle &&
      frontmatter.embed !== undefined &&
      embedAllowed(frontmatter.embed, publication.embeds)
        ? renderEmbedFrame({ embed: frontmatter.embed })
        : '';
    const proseBody = (
      isEdition ? nofollowLinks : (/** @type {string} */ html) => html
    )(
      linkHeadings(
        options,
        options.pageBody(
          dropLeadingTitleHeading(record.body, frontmatter.title),
          messages,
        ),
        messages,
      ),
    );
    const faqBlock = isArticle
      ? renderFaq({
          faq: frontmatter.faq,
          heading: text('faqHeading'),
          icon: icon('bookmark'),
        })
      : '';
    // The book layout keeps the post alone in its prose container (cover,
    // body, questions) and moves every other region after it.
    const bookExtras = book
      ? renderSlot('article-preamble') +
        editionSelector +
        embedBlock +
        actionBlock +
        tags +
        renderSlot('article-end') +
        renderSlot('article-footer-ad', { collapsed: true })
      : '';
    const prose = book
      ? `<div class="g-prose">${cover}${proseBody}${faqBlock}</div>`
      : `<div class="g-prose">${tocMobile}` +
        renderSlot('article-preamble') +
        proseBody +
        faqBlock +
        embedBlock +
        actionBlock +
        tags +
        renderSlot('article-end') +
        renderSlot('article-footer-ad', { collapsed: true }) +
        `</div>`;

    let foot = '';
    let after = '';
    let interactions = '';
    if (isArticle) {
      const authorCards = ui
        .recordAuthors(record)
        .map(
          (author) =>
            `<section class="g-author-card" aria-label="${text('aboutTheAuthorLabel')}">${avatar(author)}<div>` +
            `<p class="g-label">${text('writtenByLabel')}</p>` +
            `<p class="g-author-name"><a href="${escapeHtml(authorHref(author))}">${escapeHtml(author.displayName)}</a></p>` +
            (author.biography
              ? `<p class="g-author-bio">${escapeHtml(author.biography)}</p>`
              : '') +
            follow(author) +
            `</div></section>`,
        )
        .join('');
      const members = seriesMembersFor(series, record);
      const seriesBox =
        series && members && members.includes(record)
          ? `<section class="g-series-box" aria-label="${escapeHtml(series)}"><p class="g-label">${icon('book')}${escapeHtml(series)}</p><ol class="g-series-list">` +
            members
              .map((member, index) => {
                const here = member === record;
                return (
                  `<li${here ? ' aria-current="true"' : ''}><a href="${escapeHtml(recordHref(member))}">` +
                  `<span class="g-series-n">${index + 1}</span><span>${escapeHtml(member.frontmatter.title)}</span>` +
                  (here
                    ? `<span class="g-series-here">${text('youAreHereLabel')}</span>`
                    : '') +
                  `</a></li>`
                );
              })
              .join('') +
            `</ol></section>`
          : '';
      const pool = poolFor(record);
      const position = pool.indexOf(record);
      const newer = position > 0 ? pool[position - 1] : undefined;
      const older = position >= 0 ? pool[position + 1] : undefined;
      const pagerLink = (
        /** @type {import('../../../types/index.d.ts').ContentBuildRecord} */ target,
        /** @type {boolean} */ isOlder,
      ) =>
        `<a class="g-pager-link${isOlder ? ' g-pager-next' : ''}" rel="${isOlder ? 'next' : 'prev'}" href="${escapeHtml(recordHref(target))}">` +
        `<span class="g-label">${isOlder ? `${text('olderArticleLabel')}${icon('arrow')}` : `${icon('back')}${text('newerArticleLabel')}`}</span>` +
        `<span>${escapeHtml(target.frontmatter.title)}</span></a>`;
      const pager =
        newer || older
          ? `<nav class="g-pager" aria-label="${text('moreArticlesNavigationLabel')}">${newer ? pagerLink(newer, false) : ''}${older ? pagerLink(older, true) : ''}</nav>`
          : '';
      interactions = interactionsModule
        ? renderInteractionsSection({
            module: interactionsModule,
            messages,
            publicationId: publication.id,
            contentId: frontmatter.id,
            canonicalUrl: absolute(recordHref(record)),
          })
        : '';
      foot = `<div class="g-wrap g-article-foot">${bookExtras}${authorCards}${interactions}${seriesBox}${pager}</div>`;
      const related = selectRelatedArticles(record, poolFor(record));
      after =
        related.length > 0
          ? `<section class="g-wrap g-section" aria-labelledby="related-title"><div class="g-section-head">` +
            `<h2 id="related-title">${text('keepReadingHeading')}</h2>` +
            (firstTag && tagSegments.has(firstTag)
              ? `<a class="g-more" href="${escapeHtml(tagHref(firstTag))}">${call('moreInTagLabel', firstTag)}${icon('arrow')}</a>`
              : '') +
            `</div><div class="g-grid">${related.map((r) => cardOf(r)).join('')}</div></section>`
          : '';
    }
    if (book && !isArticle && bookExtras !== '') {
      foot = `<div class="g-wrap g-article-foot">${bookExtras}</div>`;
    }
    // An edition keeps its own title and canonicalises to its article, so only
    // `seo.description` applies to it.
    const seoTitle = isEdition
      ? undefined
      : frontmatter.seo?.title || undefined;
    // Social cards only: an edition keeps its own, like `seo`.
    const socialMembers = isEdition ? {} : socialOf(frontmatter);
    const seoCanonical = isEdition
      ? undefined
      : frontmatter.seo?.canonicalUrl || undefined;
    const ownUrl = absolute(recordHref(record));
    // JSON-LD names the same URL the canonical link does.
    const graphUrl = seoCanonical ?? ownUrl;
    const recordAuthors = ui.recordAuthors(record);
    const articleTrail = [
      homeStep,
      ...trail.slice(0, -1),
      {
        label: trail.at(-1)?.label ?? frontmatter.title,
        route: recordHref(record),
      },
    ];
    // An edition with no social image of its own shares its article's.
    const social = socialOfContent(
      isEdition && !frontmatter.socialImage && !frontmatter.hero
        ? original
        : record,
    );
    const articleGraph = isArticle
      ? sd
          .article({
            url: graphUrl,
            headline: frontmatter.title,
            description: contentDescription(record),
            image: absoluteImage(socialOfContent(record).socialImageRef),
            datePublished: frontmatter.publishedAt,
            dateModified: contentLastModified(frontmatter),
            language: frontmatter.language,
            authors: recordAuthors.map((author) => ({
              name: author.displayName,
              url: absolute(authorHref(author)),
              sameAs: author.links.map((link) => link.uri),
            })),
            tags: frontmatter.tags,
            series: series
              ? { name: series, url: absolute(seriesHref(series)) }
              : undefined,
            trail: articleTrail,
          })
          .concat(
            faqPage({
              url: graphUrl,
              language: frontmatter.language,
              faq: frontmatter.faq,
            }),
          )
      : sd.webPage({
          name: frontmatter.title,
          description: contentDescription(record),
          url: graphUrl,
          language: frontmatter.language,
          trail: articleTrail,
          dateModified: contentLastModified(frontmatter),
        });
    pages.push({
      // An edition is an article page for the page-kind hook.
      kind: frontmatter.kind === 'edition' ? 'article' : frontmatter.kind,
      route: contentRoute(frontmatter),
      canonicalRoute: edition ? contentRoute(original.frontmatter) : undefined,
      title: frontmatter.title,
      documentTitle: documentTitleOf(
        edition
          ? msg(
              'editionPageTitle',
              frontmatter.title,
              editionKindLabel(edition.kind, messages),
            )
          : (seoTitle ?? frontmatter.title),
      ),
      socialTitle: socialMembers.title ?? seoTitle,
      socialDescription: socialMembers.description,
      canonicalUrl: seoCanonical,
      language: frontmatter.language,
      ...alternatesOf(record),
      description: contentDescription(record),
      ogType: isArticle || isEdition ? 'article' : 'website',
      ...social,
      jsonLd: sd.serialize(articleGraph),
      articleMeta: isArticle
        ? {
            publishedTime: frontmatter.publishedAt,
            modifiedTime: frontmatter.updatedAt,
            authorUrls: recordAuthors.map((author) =>
              absolute(authorHref(author)),
            ),
            tags: [...frontmatter.tags],
          }
        : undefined,
      // An edition is never indexed: its article is the reference.
      robotsContent:
        isEdition ||
        frontmatter.status === 'unlisted' ||
        isSeoNoindex(frontmatter)
          ? 'noindex, follow'
          : undefined,
      interactionBearing: Boolean(interactions),
      listenTrack,
      lastModified: contentLastModified(frontmatter),
      bodyHtml:
        `<article class="g-article" data-gala-article-layout="${composition.articleLayout}"${book ? ` data-path="${escapeHtml(recordHref(record))}"` : ''}>${(isArticle || isEdition) && !book ? '<div class="g-progress" aria-hidden="true"></div>' : ''}` +
        `${articleStructure({ head, cover: book ? '' : cover, toc: tocNav, prose, foot })}</article>` +
        after +
        (isArticle && !newsletterMoved ? articleNewsletter() : ''),
    });
  }

  useChrome(publication.defaultLanguage);
  const counterpartsOf = createCounterparts({
    defaultLanguage: publication.defaultLanguage,
    router,
  });
  /**
   * @param {GeneratedPage[]} selected the pages to return
   * @returns {GeneratedPage[]} them with their text direction and, on a
   *   mirrored listing page, its counterparts in the other languages
   */
  const finalize = (selected) => {
    const existing = new Set([
      ...pages.map((page) => page.route),
      ...[...router.sections.values()].flatMap((plan) => [...plan.routes]),
    ]);
    const hidden = new Set(
      pages
        .filter((page) => page.robotsContent?.startsWith('noindex'))
        .map((page) => page.route),
    );
    return selected.map((page) => ({
      ...counterpartsOf(page, existing, hidden),
      direction: resolveTextDirection(page.language),
    }));
  };
  /**
   * The index of one listing model: page 1 is the home page (featured, tag
   * pills, latest cards, series card, newsletter); every index page carries a
   * slice of the older articles with pagination. The default language's model
   * is `/`, a section's is `/<segment>/`.
   *
   * @param {import('./listing-model.js').ListingModel} model
   */
  const pushIndexPages = (model) => {
    libraryModel = model;
    const indexNewsletter =
      model.segment === undefined ? newsletterHtml : articleNewsletter();
    // Index: page 1 is the home page (featured, tag pills, latest cards, series
    // card, newsletter); every index page carries a slice of the older
    // articles with pagination.
    const [featured, ...rest] = model.articles;
    const latest = rest.slice(0, LATEST_CARD_COUNT);
    const older = rest.slice(LATEST_CARD_COUNT);
    const indexPages = paginate(older, pageSize);
    const indexRoute = (/** @type {number} */ n) =>
      siteLocal(n === 1 ? '/' : `/page/${n}`);
    const seriesName = model.articles.find((r) => r.frontmatter.series)
      ?.frontmatter.series;
    const seriesParts =
      (seriesName ? model.bySeries.get(seriesName) : undefined) ?? [];
    const homeFeatured = featured
      ? (() => {
          const fm = featured.frontmatter;
          const cardMedia = cardMediaOf(featured);
          const hero = mediaImage(cardMedia?.file);
          const href = escapeHtml(recordHref(featured));
          return (
            `<section class="g-wrap g-hero" aria-labelledby="hero-title">` +
            `<div class="g-hero-media">` +
            (hero
              ? renderImage({
                  image: hero,
                  alt:
                    cardMedia?.role === 'decorative'
                      ? ''
                      : (cardMedia?.alt ?? ''),
                  priority: true,
                })
              : `<span class="g-card-placeholder">${icon('sparkle')}</span>`) +
            `</div><div class="g-hero-body"><p class="g-eyebrow"><span class="g-badge">${icon('sparkle')}${text('featuredLabel')}</span>` +
            (fm.tags[0] ? chip(fm.tags[0]) : '') +
            langChips(featured) +
            countSlotOf(featured) +
            `</p><h2 id="hero-title"><a href="${href}">${escapeHtml(fm.title)}</a></h2>` +
            (fm.description
              ? `<p class="g-dek">${escapeHtml(fm.description)}</p>`
              : '') +
            byline(featured) +
            `<a class="g-btn" href="${href}">${text('readEssayLabel')}${icon('arrow')}</a></div></section>`
          );
        })()
      : `<section class="g-wrap g-topic-hero"><h2>${text('indexHeading')}</h2><p>${text('emptyListingLabel')}</p></section>`;
    const homeHeading = `<h1 class="g-sr">${escapeHtml(shown.title)}</h1>`;
    // The Listen playlist (Listen live): every listed article with audio, newest
    // first, after the intro and before the post list.
    const listenTracks = model.articles.flatMap((record) => {
      const entry = options.listen?.byRecord.get(record);
      return entry ? [listenTrackOf(entry, recordHref(record))] : [];
    });
    const homeListen =
      listenTracks.length > 0
        ? renderListenPlaylist({ tracks: listenTracks, messages })
        : '';
    const homeTags =
      model.sortedTags.length > 0
        ? `<section class="g-wrap g-topic-strip" aria-label="${text('browseByTagLabel')}"><ul class="g-pills">${[
            ...model.sortedTags,
          ]
            .sort(
              (a, b) =>
                (model.byTag.get(b)?.length ?? 0) -
                  (model.byTag.get(a)?.length ?? 0) || (a < b ? -1 : 1),
            )
            .slice(0, HOME_TAG_PILL_LIMIT)
            .map((tag) =>
              pill(tagHref(tag), tag, model.byTag.get(tag)?.length, 'hash'),
            )
            .join('')}</ul></section>`
        : '';
    const homeLatest =
      latest.length > 0
        ? `<section class="g-wrap g-section" aria-labelledby="latest-title"><div class="g-section-head"><h2 id="latest-title">${text('latestHeading')}</h2>` +
          `<a class="g-more" href="${escapeHtml(siteLocal('/archive'))}">${text('archiveSectionLabel')}${icon('arrow')}</a></div>` +
          `<div class="g-grid">${latest.map((r) => cardOf(r)).join('')}</div></section>`
        : '';
    const homeSeries =
      seriesName && seriesParts.length > 0
        ? `<section class="g-wrap g-section"><div class="g-series-card">` +
          `<p class="g-label">${icon('book')}${text('seriesCardLabel')}<span class="g-dot" aria-hidden="true"></span>${call('partsCountLabel', String(seriesParts.length))}</p>` +
          `<h2><a href="${escapeHtml(seriesHref(seriesName))}">${escapeHtml(seriesName)}</a></h2>` +
          `<ol class="g-series-list">${seriesParts
            .map(
              (member, index) =>
                `<li><a href="${escapeHtml(recordHref(member))}"><span class="g-series-n">${index + 1}</span><span>${escapeHtml(member.frontmatter.title)}</span></a></li>`,
            )
            .join('')}</ol>` +
          `<a class="g-btn" href="${escapeHtml(recordHref(seriesParts[0]))}">${text('startSeriesLabel')}${icon('arrow')}</a></div></section>`
        : '';
    indexPages.forEach((items, pageIndex) => {
      const pageNumber = pageIndex + 1;
      const pagination = renderPagination({
        currentPage: pageNumber,
        totalPages: indexPages.length,
        routeForPage: indexRoute,
        messages,
      });
      const moreList =
        items.length > 0
          ? `<section class="g-wrap g-section"><div class="g-section-head"><h2>${text('moreArticlesHeading')}</h2></div>` +
            `<div class="g-list">${items.map((r) => cardOf(r, 'row')).join('')}</div>${pagination}</section>`
          : '';
      const homeParts =
        layoutProfile === 'newsletter'
          ? homeHeading +
            homeTags +
            homeFeatured +
            homeListen +
            homeLatest +
            moreList +
            homeSeries +
            indexNewsletter
          : layoutProfile === 'visual'
            ? homeHeading +
              homeFeatured +
              homeListen +
              homeLatest +
              homeSeries +
              homeTags +
              moreList +
              indexNewsletter
            : layoutProfile === 'personal'
              ? homeHeading +
                homeListen +
                homeLatest +
                homeFeatured +
                moreList +
                homeTags +
                homeSeries +
                indexNewsletter
              : layoutProfile === 'developer'
                ? homeHeading +
                  homeTags +
                  homeListen +
                  homeLatest +
                  homeSeries +
                  homeFeatured +
                  moreList +
                  indexNewsletter
                : homeHeading +
                  homeFeatured +
                  homeTags +
                  homeListen +
                  homeLatest +
                  homeSeries +
                  moreList +
                  indexNewsletter;
      const bodyHtml = library
        ? libraryBody(
            { title: text('indexHeading'), count: model.articles.length },
            pageNumber === 1
              ? [...(featured ? [featured] : []), ...latest, ...items]
              : items,
            pagination,
            pageNumber === 1 ? 'first' : 'later',
          ) + (pageNumber === 1 ? indexNewsletter : '')
        : pageNumber === 1
          ? `<div data-gala-home-layout="${composition.homeLayout}">${homeParts}</div>`
          : listingPage(
              {
                breadcrumbHtml: crumbs([
                  { label: /** @type {string} */ (messages.indexHeading) },
                ]),
                kicker: /** @type {(c: string, t: string) => string} */ (
                  messages.pageStatusLabel
                )(String(pageNumber), String(indexPages.length)),
                count: undefined,
                title: /** @type {string} */ (messages.indexHeading),
                iconName: 'layers',
              },
              items,
              pagination,
            );
      const indexTitle =
        pageNumber === 1
          ? shown.title
          : `${text0('indexHeading')} \u2013 ${msg('pageStatusLabel', String(pageNumber), String(indexPages.length))}`;
      const indexUrl = absolute(indexRoute(pageNumber));
      pages.push({
        kind: 'index',
        route: ownRoute(
          model.segment,
          pageNumber === 1 ? '/' : `/page/${pageNumber}`,
        ),
        title: indexTitle,
        documentTitle:
          pageNumber === 1
            ? homeDocumentTitle(shown.title, shown.description)
            : documentTitleOf(indexTitle),
        language: model.language,
        description:
          pageNumber === 1
            ? shown.description
            : msg('indexPageDescription', shown.title),
        ogType: 'website',
        ...defaultSocial,
        jsonLd: sd.serialize(
          pageNumber === 1
            ? sd.home({
                ...(model.segment === undefined
                  ? {}
                  : { url: indexUrl, language: model.language }),
                posts: model.articles.slice(0, 10).map((record) => ({
                  url: absolute(recordHref(record)),
                  headline: record.frontmatter.title,
                  datePublished: record.frontmatter.publishedAt,
                })),
              })
            : sd.collection({
                name: indexTitle,
                description: msg('indexPageDescription', shown.title),
                url: indexUrl,
                language: model.language,
                trail: [
                  homeStep,
                  { label: indexTitle, route: indexRoute(pageNumber) },
                ],
              }),
        ),
        lastModified: latestContentTimestamp(
          pageNumber === 1
            ? model.articles.slice(0, 1 + LATEST_CARD_COUNT)
            : items,
        ),
        bodyHtml,
      });
    });
  };
  /**
   * The tag, series and archive pages of one listing model.
   *
   * @param {import('./listing-model.js').ListingModel} model
   */
  const pushListingPages = (model) => {
    libraryModel = model;
    const R = (/** @type {string} */ route) => ownRoute(model.segment, route);
    if (model.sortedTags.length > 0) {
      pages.push({
        kind: 'tag',
        route: R('/tags'),
        ...listingMeta({
          name: text0('tagsSectionLabel'),
          description: msg(
            'tagsRootDescription',
            String(model.sortedTags.length),
            shown.title,
          ),
          route: R('/tags'),
        }),
        language: model.language,
        lastModified: latestContentTimestamp(model.articles),
        bodyHtml: listingHead({
          breadcrumbHtml: crumbs([
            { label: /** @type {string} */ (messages.tagsSectionLabel) },
          ]),
          kicker: /** @type {string} */ (messages.tagKickerLabel),
          count: undefined,
          title: /** @type {string} */ (messages.tagsSectionLabel),
          extraHtml: tagPills(model),
        }),
      });
    }
    for (const tag of model.sortedTags) {
      const items =
        /** @type {import('../../../types/index.d.ts').ContentBuildRecord[]} */ (
          model.byTag.get(tag)
        );
      pages.push({
        kind: 'tag',
        route: R(`/tags/${tagSegment(tag)}`),
        ...listingMeta({
          name: msg('tagPageTitle', tag),
          description: msg(
            'tagPageDescription',
            String(items.length),
            tag,
            shown.title,
          ),
          route: R(`/tags/${tagSegment(tag)}`),
          parents: [
            { label: text0('tagsSectionLabel'), route: siteLocal('/tags') },
          ],
        }),
        language: model.language,
        lastModified: latestContentTimestamp(items),
        // A tag used once or twice repeats what its posts already say, so it
        // stays a page for readers and is kept from search engines.
        robotsContent:
          items.length < INDEXABLE_TAG_POSTS ? 'noindex, follow' : undefined,
        bodyHtml: listingPage(
          {
            breadcrumbHtml: crumbs(
              [
                {
                  label: /** @type {string} */ (messages.tagsSectionLabel),
                  route: siteLocal('/tags'),
                },
              ],
              [{ label: tag }],
            ),
            kicker: /** @type {string} */ (messages.tagKickerLabel),
            count: items.length,
            title: tag,
            extraHtml: tagPills(model, tag),
          },
          items,
        ),
      });
    }

    if (model.sortedSeries.length > 0) {
      pages.push({
        kind: 'series',
        route: R('/series'),
        ...listingMeta({
          name: text0('seriesSectionLabel'),
          description: msg(
            'seriesRootDescription',
            String(model.sortedSeries.length),
            shown.title,
          ),
          route: R('/series'),
        }),
        language: model.language,
        lastModified: latestContentTimestamp(
          [...model.bySeries.values()].flat(),
        ),
        bodyHtml: listingHead({
          breadcrumbHtml: crumbs([
            { label: /** @type {string} */ (messages.seriesSectionLabel) },
          ]),
          kicker: /** @type {string} */ (messages.seriesKickerLabel),
          count: undefined,
          title: /** @type {string} */ (messages.seriesSectionLabel),
          iconName: 'book',
          extraHtml: `<ul class="g-pills">${model.sortedSeries
            .map((name) =>
              pill(
                seriesHref(name),
                name,
                model.bySeries.get(name)?.length,
                'book',
              ),
            )
            .join('')}</ul>`,
        }),
      });
    }
    for (const name of model.sortedSeries) {
      const items =
        /** @type {import('../../../types/index.d.ts').ContentBuildRecord[]} */ (
          model.bySeries.get(name)
        );
      pages.push({
        kind: 'series',
        route: R(`/series/${seriesSegment(name)}`),
        ...listingMeta({
          name,
          description: msg(
            'seriesPageDescription',
            String(items.length),
            name,
            shown.title,
          ),
          route: R(`/series/${seriesSegment(name)}`),
          parents: [
            { label: text0('seriesSectionLabel'), route: siteLocal('/series') },
          ],
        }),
        language: model.language,
        lastModified: latestContentTimestamp(items),
        bodyHtml: listingPage(
          {
            breadcrumbHtml: crumbs(
              [
                {
                  label: /** @type {string} */ (messages.seriesSectionLabel),
                  route: siteLocal('/series'),
                },
              ],
              [{ label: name }],
            ),
            kicker: /** @type {string} */ (messages.seriesKickerLabel),
            count: items.length,
            title: name,
            iconName: 'book',
          },
          items,
        ),
      });
    }

    if (model.sortedYears.length > 0) {
      pages.push({
        kind: 'archive',
        route: R('/archive'),
        ...listingMeta({
          name: text0('archiveSectionLabel'),
          description: msg(
            'archiveRootDescription',
            String(model.articles.length),
            shown.title,
          ),
          route: R('/archive'),
        }),
        language: model.language,
        lastModified: latestContentTimestamp(model.articles),
        bodyHtml: listingHead({
          breadcrumbHtml: crumbs([
            { label: /** @type {string} */ (messages.archiveSectionLabel) },
          ]),
          kicker: /** @type {string} */ (messages.archiveKickerLabel),
          count: model.articles.length,
          title: /** @type {string} */ (messages.archiveSectionLabel),
          iconName: 'layers',
          extraHtml: `<ul class="g-pills">${model.sortedYears
            .map((year) =>
              pill(
                siteLocal(`/archive/${year}`),
                year,
                model.byYear.get(year)?.length,
                'layers',
              ),
            )
            .join('')}</ul>`,
        }),
      });
    }
    for (const year of model.sortedYears) {
      const items =
        /** @type {import('../../../types/index.d.ts').ContentBuildRecord[]} */ (
          model.byYear.get(year)
        );
      const yearPages = paginate(items, pageSize);
      const yearRoute = (/** @type {number} */ n) =>
        n === 1 ? `/archive/${year}` : `/archive/${year}/page/${n}`;
      yearPages.forEach((pageItems, pageIndex) => {
        const pageNumber = pageIndex + 1;
        pages.push({
          kind: 'archive',
          route: R(yearRoute(pageNumber)),
          ...listingMeta({
            name:
              pageNumber === 1
                ? msg('archivePageTitle', year)
                : `${msg('archivePageTitle', year)} \u2013 ${msg('pageStatusLabel', String(pageNumber), String(yearPages.length))}`,
            description: msg(
              'archivePageDescription',
              String(items.length),
              year,
              shown.title,
            ),
            route: R(yearRoute(pageNumber)),
            parents: [
              {
                label: text0('archiveSectionLabel'),
                route: siteLocal('/archive'),
              },
            ],
          }),
          language: model.language,
          lastModified: latestContentTimestamp(pageItems),
          bodyHtml: listingPage(
            {
              breadcrumbHtml: crumbs(
                [
                  {
                    label: /** @type {string} */ (messages.archiveSectionLabel),
                    route: siteLocal('/archive'),
                  },
                ],
                [{ label: year }],
              ),
              kicker: /** @type {string} */ (messages.archiveKickerLabel),
              count: items.length,
              title: year,
              iconName: 'layers',
            },

            pageItems,
            renderPagination({
              currentPage: pageNumber,
              totalPages: yearPages.length,
              routeForPage: (n) => siteLocal(yearRoute(n)),
              messages,
            }),
          ),
        });
      });
    }
  };
  if (!only && !system) {
    pushIndexPages(defaultModel);
    if (home) {
      return finalize(
        pages.filter((page) => page.kind === 'index' && page.route === '/'),
      );
    }

    pushListingPages(defaultModel);

    // One mirror per non-default language with a published article: its own
    // chrome catalog and every listing kind built from that language's
    // articles only, by the same builders as the default language's.
    for (const plan of router.sections.values()) {
      useChrome(plan.language);
      pushIndexPages(plan.model);
      if (sectionOnly !== undefined) continue;
      pushListingPages(plan.model);
      for (const author of plan.authors) {
        pushAuthorPage(
          localizeAuthor(author, plan.language),
          plan.model.articles.filter((record) =>
            record.frontmatter.authorIds.includes(author.id),
          ),
          plan.model,
        );
      }
    }
  }
  useChrome(publication.defaultLanguage);

  return finalize(
    pages.filter(
      (page) =>
        (!profileOnly || page.kind === 'profile') &&
        (!contactOnly ||
          (page.kind === 'policy' && page.route === CONTACT_ROUTE)) &&
        (policyOnly === undefined ||
          (page.kind === 'policy' &&
            page.route ===
              router.route(
                onlyLanguage ?? publication.defaultLanguage,
                `/${policyOnly}`,
              ))) &&
        (sectionOnly === undefined ||
          (page.kind === 'index' && page.route === `/${sectionOnly}`)),
    ),
  );
}

/**
 * Render the `error` page kind's `<main>` body. This is
 * a pure function with no route/build-input dependency, exported for a
 * caller elsewhere (the generated `404.html`, assembled outside this module)
 * and for this repository's own structural/golden tests.
 *
 * @param {object} options rendering options
 * @param {Readonly<Record<string, string | ((...args: string[]) => string)>>} options.messages
 *   the resolved message catalog
 * @param {string} options.homeRoute the publication's own (already joined)
 *   home route
 * @param {string} [options.archiveRoute] the archive page's (already joined)
 *   route; a second link to it is offered when the site has one. Search is
 *   the header's own dialog on every page, so the 404 adds no link for it.
 * @returns {string} the error page's `<main>` inner HTML, starting with
 *   exactly one `<h1>`
 */
export function renderErrorPageBody({ messages, homeRoute, archiveRoute }) {
  const heading = escapeHtml(/** @type {string} */ (messages.errorPageHeading));
  const body = escapeHtml(/** @type {string} */ (messages.errorPageBody));
  const returnLabel = escapeHtml(
    /** @type {string} */ (messages.errorPageReturnHomeLabel),
  );
  const archiveLabel = escapeHtml(
    /** @type {string} */ (messages.errorPageArchiveLabel),
  );
  return (
    `<section class="g-wrap g-topic-hero"><h1>${heading}</h1>` +
    `<p class="g-dek">${body}</p>` +
    `<p><a class="g-btn" href="${escapeHtml(homeRoute)}">${returnLabel}${icon('arrow')}</a>` +
    (archiveRoute === undefined
      ? ''
      : ` <a class="g-more" href="${escapeHtml(archiveRoute)}">${archiveLabel}${icon('arrow')}</a>`) +
    `</p></section>`
  );
}
