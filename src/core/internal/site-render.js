/**
 * Per-page assembly: every HTML page, redirect document and notice page of a
 * site, as complete documents, from a validated build input and the facts the
 * caller has already gathered (theme, media, translations). No file access and
 * no `node:` import, so it runs in a browser; `index.js` reads the inputs and
 * writes the outputs.
 */

import { appearanceBootstrapScriptHref } from './appearance/contract.js';
import {
  SITE_ICON_MEDIA_TYPE,
  SITE_ICON_PATH,
} from './appearance/site-icon.js';
import {
  GALA_BASE_DEFAULT_TOKENS,
  GALA_BASE_STYLESHEET_PATH,
} from './appearance/base-layer.js';
import { renderAppearanceControl } from './appearance/controller-markup.js';
import { resolveColorModePresentation } from './appearance/contract.js';
import { RenderOptionsError } from '../errors.js';
import { contentSecurityPolicyMetaTag } from './content-security.js';
import { CONSENT_SCRIPT_PATH } from './analytics/consent-script.js';
import { LANGUAGE_SCRIPT_PATH } from './language-preference.js';
import { renderConsentBanner } from './analytics/markup.js';
import { analyticsActive } from './analytics/module.js';
import {
  AUDIENCE_MARKER,
  AUDIENCE_SCRIPT_PATH,
  audienceOrigins,
  followsEnabled,
  followsPublicCount,
  savedPostsOn,
  serializeAudienceMessages,
} from './audience.js';
import {
  COUNTS_SCRIPT_PATH,
  COUNT_SLOT_MARKER,
  INTERACTIONS_SCRIPT_PATH,
  SIGNALS_SCRIPT_PATH,
  countKinds,
  interactionsActive,
} from './interactions.js';
import { RSS_FEED_ROUTE, buildFeeds } from './feeds.js';
import { readPodcast } from './podcast.js';
import { languageLabel, localizeAuthor } from './translations.js';
import { localizeNavigation } from './listing-model.js';
import { publicationFor, translatedAboutLanguage } from './translated-pages.js';
import {
  LISTEN_SCRIPT_PATH,
  LISTEN_SECTION_ID,
  renderListenNav,
  renderListenPage,
  resolveListen,
} from './listen.js';
import { TEMPLATE_RENDERER_VERSION } from './package-version.js';
import { diagramOutputPath } from './diagrams.js';
import { renderDocumentShell } from './document-shell.js';
import {
  DIAGRAM_MARKER,
  DIAGRAM_SCRIPT_PATH,
  PAGES_MARKER,
  PAGES_SCRIPT_PATH,
  VIDEO_MARKER,
  VIDEO_SCRIPT_PATH,
  decorateBlocks,
  portableBlocks,
  portableDiagrams,
  decorateDiagrams,
  leanBlocks,
  wrapGalleries,
} from './content-blocks.js';
import {
  READER_MARKER,
  READER_SCRIPT_PATH,
  READER_STYLESHEET_PATH,
} from './reader-assets.js';
import { LIBRARY_MARKER, LIBRARY_SCRIPT_PATH } from './library.js';
import { rewriteBodyImages } from './media/content-images.js';
import {
  buildGeneratedPages,
  contentRoute,
  sectionRouterFor,
  renderErrorPageBody,
  selectPublishedArticles,
} from './page-kinds.js';
import {
  deriveAuthorSlugs,
  deriveTagSegments,
  routeSegmentForLabel,
} from './route-labels.js';
import { formerAuthorRedirects } from './author-redirects.js';
import { addHeadingLinks } from './heading-links.js';
import {
  derivePublicBasePath,
  errorDocumentPath,
  joinPublicRoute,
  joinBasePathAndRoute,
  projectRouteToFilePath,
  renderRedirectDocument,
} from './route.js';
import {
  hreflangAlternates,
  renderHreflangLinks,
  resolveOriginalDerivativePath,
  resolveSocialImage,
  resolveSocialImageUrl,
  twitterCardType,
} from './seo.js';
import { readAiPolicy, withTrainingOptOut } from './robots.js';
import { renderRemovedPostBody, renderVersionBody } from './notice-pages.js';
import { buildVersionInfo } from './static-outputs.js';
import { defaultThemeStylesheetLinksHtml } from './theme-paths.js';
import { EDITORIAL_COMPOSITION } from './template-composition.js';
import { resolveTextDirection } from './text-direction.js';
import {
  escapeHtml,
  renderPageBody,
  renderPrimaryNavigation,
} from './skeleton.js';
import { renderFooter, renderHeader } from './chrome.js';
import {
  createComponents,
  createContentImage,
  createMediaImage,
} from './components.js';

/** @type {string} the un-joined route the static search index is published at. */
/**
 * @param {unknown} message a catalogue sentence: text, or a function of one word
 * @param {string} token the placeholder the browser script fills in
 * @returns {string} the sentence with the placeholder left in it
 */
function bookText(message, token) {
  return typeof message === 'function'
    ? String(/** @type {(a: string) => string} */ (message)(token))
    : String(message);
}

export const SEARCH_INDEX_ROUTE = '/search-index.json';
/** What built the site, as a page; its JSON is `/version.json`. */
export const VERSION_PAGE_ROUTE = '/version';

/**
 * The site-wide facts one build decides once, from the build input alone.
 *
 * @param {import('../../../types/index.d.ts').NormalizedBuildInput} validatedInput the validated build input
 * @param {object} options
 * @param {(bcp47?: string) => import('./messages-core.js').MessageCatalog} options.getMessages the chrome-catalog lookup
 * @param {import('./route.js').RouteNormalizationProfile} options.routeProfile the route normalization profile
 * @returns {SiteContext} the site facts
 */
export function deriveSiteContext(
  validatedInput,
  { getMessages, routeProfile },
) {
  const siteMessages = getMessages(validatedInput.publication.defaultLanguage);
  // Every emitted URL carries the `baseUrl` path (for example `/g9/` on a
  // GitHub project site); output file paths keep using `basePath` alone.
  const publicBasePath = derivePublicBasePath(
    validatedInput.baseUrl,
    validatedInput.basePath,
  );
  const interactionsModule = validatedInput.modules.interactions;
  const interactionsOn = interactionsActive(interactionsModule);
  // The counts script: only when the site shows public counts on cards and
  // article headers (see `countKinds`).
  const countsOn = countKinds(interactionsModule) !== undefined;
  // The audience script: only when the site turns on the author Follow
  // control, the Galascribe newsletter signup or the contact form.
  const followsOn = followsEnabled(interactionsModule);
  const contactOn = validatedInput.publication.contactForm?.enabled === true;
  const audienceOn =
    followsOn ||
    contactOn ||
    validatedInput.publication.newsletter?.mode === 'galascribe';
  const { apiOrigin: audienceApiOrigin, appOrigin: audienceAppOrigin } =
    audienceOrigins(interactionsModule);
  // Listen: one decision for the whole build (`internal/listen.js`). It is
  // live when the site turns it on and a published article carries audio; a
  // build that is not live renders and emits nothing for it.
  const listen = resolveListen({
    publication: validatedInput.publication,
    articles: selectPublishedArticles(validatedInput.content),
    hrefOf: (filePath) =>
      joinPublicRoute(publicBasePath, `/${filePath}`, routeProfile),
  });

  return {
    siteMessages,
    publicBasePath,
    interactionsModule,
    interactionsOn,
    countsOn,
    followsOn,
    contactOn,
    audienceOn,
    audienceApiOrigin,
    audienceAppOrigin,
    listen,
  };
}

/**
 * Every HTML page, redirect document and notice page of a site, as complete
 * documents, plus the site-wide values the asset documents are built from.
 *
 * @param {import('../../../types/index.d.ts').NormalizedBuildInput} validatedInput the validated build input
 * @param {PageDocumentsContext} ctx what the caller has gathered
 * @returns {PageDocuments} the documents and derived values
 */
export function buildPageDocuments(validatedInput, ctx) {
  const {
    getMessages,
    routeProfile,
    liveSplit,
    contentImages,
    contentFiles = new Map(),
    diagrams = new Map(),
    diagramUrl,
    editions,
    translations,
    site,
    themeAssets: themeAssetsResult,
    media,
  } = ctx;
  const { mediaAssets, mediaDimensions, mediaVariants, urlOf } = media;
  const {
    only,
    home = false,
    profile = false,
    policy,
    section,
    contact = false,
    renderDocument = renderDocumentShell,
    standalone = false,
  } = ctx;
  // A single-page build (one record's page, the home page, the profile page,
  // one policy page or one language section home).
  const single =
    only !== undefined ||
    home ||
    profile ||
    contact ||
    policy !== undefined ||
    section !== undefined;
  const {
    siteMessages,
    publicBasePath,
    interactionsModule,
    interactionsOn,
    countsOn,
    followsOn,
    contactOn,
    audienceOn,
    audienceApiOrigin,
    audienceAppOrigin,
    listen,
  } = site;
  // One CSP per build: the production policy, plus (local stack only) the
  // interactions module's differing API origin in `connect-src`.
  // Consent and analytics are a core privacy setting: when the analytics
  // module is on, its provider's sources join the CSP and the consent banner,
  // footer button and script render on every HTML page.
  const analyticsModule = validatedInput.modules.analytics;
  const analyticsOn = analyticsActive(analyticsModule);
  // The ads module (schemas 3.64.0) rides on the same banner and the same
  // choice; the 404 and other notice pages never carry it.
  const adsModule =
    /** @type {import('./ads/module.js').AdsModule | undefined} */ (
      /** @type {any} */ (validatedInput.modules).ads
    );
  const adsOn = adsModule !== undefined;
  const cspMetaTag = contentSecurityPolicyMetaTag(
    interactionsModule?.apiOrigin,
    analyticsModule?.config.provider.kind,
    standalone,
    /** @type {any} */ (validatedInput.publication).embeds?.allowedOrigins,
    adsModule?.config.provider,
  );
  const consentScriptHref =
    analyticsOn || adsOn
      ? joinBasePathAndRoute(publicBasePath, `/${CONSENT_SCRIPT_PATH}`)
      : undefined;
  const languageScriptHref =
    translations.active && translations.sections.length > 0
      ? joinBasePathAndRoute(publicBasePath, `/${LANGUAGE_SCRIPT_PATH}`)
      : undefined;
  /**
   * The chrome a page of the given language renders with: its message
   * catalog (the site's own when the language has none), consent banner and
   * appearance control. One per language.
   *
   * @type {Map<string, {messages: typeof siteMessages, consentHtml: string, noticeConsentHtml: string, appearanceControlHtml: string, listen?: ListenChrome}>}
   */
  const chromeByLanguage = new Map();
  /**
   * The Listen markup a page of one language renders with (live builds only):
   * the two top-bar buttons and the per-page fragment.
   *
   * @typedef {object} ListenChrome
   * @property {string} navLinkHtml the link to the home page playlist
   * @property {string} navButtonHtml the "Listen to this post" button
   * @property {(current: import('./listen.js').ListenTrack | undefined) => string} pageHtml
   *   the blobs and UI template, with the page's own track when it has one
   */
  /**
   * @param {string} language a BCP-47 tag
   * @returns {{messages: typeof siteMessages, consentHtml: string, noticeConsentHtml: string, appearanceControlHtml: string, listen?: ListenChrome}}
   */
  const chromeFor = (language) => {
    const messages = getMessages(
      translations.active ? language : defaultLanguage,
    );
    let chrome = chromeByLanguage.get(language);
    if (!chrome) {
      const privacyRoute = router.route(language, '/privacy');
      chrome = {
        messages,
        consentHtml:
          analyticsOn || adsOn
            ? renderConsentBanner({
                module: analyticsModule,
                ads: adsModule,
                messages,
                publicBasePath,
                routeProfile,
                privacyRoute,
              })
            : '',
        noticeConsentHtml:
          analyticsOn && analyticsModule
            ? renderConsentBanner({
                module: analyticsModule,
                messages,
                publicBasePath,
                routeProfile,
                privacyRoute,
              })
            : '',
        appearanceControlHtml: renderAppearanceControl({
          messages,
          toggle: colorMode.toggle,
        }),
        listen: listen.live
          ? {
              navLinkHtml: renderListenNav({
                messages,
                playlistUrl: listenPlaylistUrl,
                current: false,
              }),
              navButtonHtml: renderListenNav({
                messages,
                playlistUrl: listenPlaylistUrl,
                current: true,
              }),
              pageHtml: (current) =>
                renderListenPage({
                  messages,
                  config: {
                    siteTitle: publicationFor(
                      validatedInput.publication,
                      language,
                    ).title,
                    playlistUrl: listenPlaylistUrl,
                    artwork: brandMark
                      ? new URL(
                          brandMark.url,
                          validatedInput.baseUrl,
                        ).toString()
                      : null,
                  },
                  current,
                }),
            }
          : undefined,
      };
      chromeByLanguage.set(language, chrome);
    }
    return chrome;
  };
  const interactionsScriptHref = joinBasePathAndRoute(
    publicBasePath,
    `/${INTERACTIONS_SCRIPT_PATH}`,
  );
  const countsScriptHref = joinBasePathAndRoute(
    publicBasePath,
    `/${COUNTS_SCRIPT_PATH}`,
  );
  const signalsScriptHref = joinBasePathAndRoute(
    publicBasePath,
    `/${SIGNALS_SCRIPT_PATH}`,
  );
  const audienceScriptHref = joinBasePathAndRoute(
    publicBasePath,
    `/${AUDIENCE_SCRIPT_PATH}`,
  );
  const videoScriptHref = joinBasePathAndRoute(
    publicBasePath,
    `/${VIDEO_SCRIPT_PATH}`,
  );
  const diagramScriptHref = joinBasePathAndRoute(
    publicBasePath,
    `/${DIAGRAM_SCRIPT_PATH}`,
  );
  const pagesScriptHref = joinBasePathAndRoute(
    publicBasePath,
    `/${PAGES_SCRIPT_PATH}`,
  );
  const readerScriptHref = joinBasePathAndRoute(
    publicBasePath,
    `/${READER_SCRIPT_PATH}`,
  );
  const readerStylesheetHref = joinBasePathAndRoute(
    publicBasePath,
    `/${READER_STYLESHEET_PATH}`,
  );
  const libraryScriptHref = joinBasePathAndRoute(
    publicBasePath,
    `/${LIBRARY_SCRIPT_PATH}`,
  );
  const listenScriptHref = joinBasePathAndRoute(
    publicBasePath,
    `/${LISTEN_SCRIPT_PATH}`,
  );
  const urlPrefix = derivePublicBasePath(validatedInput.baseUrl, '/');
  const homeRoute = joinPublicRoute(publicBasePath, '/', routeProfile);
  // The language sections' mirrored routes: a section page's brand, footer
  // and navigation resolve to its own language's pages.
  const router = sectionRouterFor(validatedInput, translations);
  const homeRouteFor = (/** @type {string} */ language) =>
    joinPublicRoute(
      publicBasePath,
      translations.active ? router.route(language, '/') : '/',
      routeProfile,
    );
  // Where the top-bar Listen link and the script go for the playlist.
  const listenPlaylistUrl = `${homeRoute}#${LISTEN_SECTION_ID}`;

  // "Visitors see": the author's colour-mode default and allowed modes.
  const colorMode = resolveColorModePresentation(
    /** @type {{default: string, allowed: readonly string[]} | undefined} */ (
      validatedInput.appearance.colorMode
    ),
  );
  const colorModeData = {
    resolvedColorMode: colorMode.resolvedMode,
    colorModeDefault: colorMode.defaultMode,
    colorModeAllowed: colorMode.allowedModes.join(' '),
    colorScheme: colorMode.colorScheme,
  };
  const themeStylesheetLinksHtml = themeAssetsResult
    ? themeAssetsResult.linkTagsHtml
    : defaultThemeStylesheetLinksHtml(publicBasePath);
  const composition = themeAssetsResult?.composition ?? EDITORIAL_COMPOSITION;

  const contentImage = createContentImage({
    mediaVariants,
    publicBasePath,
    urlOf,
  });
  /** @type {import('./content-blocks.js').FileResolver} an emitted file's address */
  const resolveFile = (rawHref) => {
    const file = contentFiles.get(rawHref);
    return file === undefined
      ? undefined
      : {
          url: joinBasePathAndRoute(publicBasePath, `/${file.outputPath}`),
          bytes: file.byteLength,
        };
  };
  /** @type {import('./content-blocks.js').DiagramResolver} a drawn diagram's images */
  const resolveDiagram = (source) => {
    const diagram = diagrams.get(source);
    if (diagram === undefined) return undefined;
    const address =
      diagramUrl ??
      ((/** @type {string} */ hash, /** @type {'light' | 'dark'} */ mode) =>
        joinBasePathAndRoute(
          publicBasePath,
          `/${diagramOutputPath(hash, mode)}`,
        ));
    return {
      lightUrl: address(diagram.hash, 'light', diagram),
      darkUrl: address(diagram.hash, 'dark', diagram),
      width: diagram.width,
      height: diagram.height,
      ...(diagram.alt === undefined ? {} : { alt: diagram.alt }),
    };
  };
  /** @type {import('./content-blocks.js').SitePathResolver} a `cta` block's site path as the page links it */
  const resolveSitePath = (path) =>
    joinPublicRoute(publicBasePath, path, routeProfile);
  /** @type {(body: string, messages?: typeof siteMessages) => string} a body's page form (galleries, block cards in the page's language, drawn diagrams) */
  const pageBody = (body, messages = siteMessages) =>
    decorateDiagrams(
      rewriteBodyImages(
        decorateBlocks(wrapGalleries(body), {
          messages,
          resolveFile,
          resolveSitePath,
        }),
        contentImages,
        contentImage.page,
      ),
      { messages, resolveDiagram },
    );
  /** @type {(html: string, messages?: typeof siteMessages) => string} a page body's section links (articles, pages and the About page, not legal pages or the contact intro) */
  const linkHeadings = (html, messages = siteMessages) =>
    addHeadingLinks(html, String(messages.headingLinkLabel));
  /** @type {(body: string, language: string) => string} a body's form for another website (the JSON content API): the page's pictures, portable blocks */
  const portableBody = (body, language) => {
    const { messages } = chromeFor(language);
    return portableDiagrams(
      rewriteBodyImages(
        portableBlocks(wrapGalleries(body), {
          messages,
          resolveFile,
          resolveSitePath,
        }),
        contentImages,
        contentImage.page,
      ),
      { messages, resolveDiagram },
    );
  };
  /** @type {(body: string) => string} a body's feed form */
  const feedBody = (body) =>
    rewriteBodyImages(
      leanBlocks(body, resolveFile, siteMessages),
      contentImages,
      contentImage.feed,
    );
  /** @type {(body: string) => string} a body's email form (largest image) */
  const emailBody = (body) =>
    rewriteBodyImages(
      leanBlocks(body, resolveFile, siteMessages),
      contentImages,
      contentImage.email,
    );
  const mediaImage = createMediaImage({
    mediaAssets,
    publicBasePath,
    mediaDimensions,
    urlOf,
  });
  const brandMark = mediaImage(validatedInput.appearance.brandMark);
  // Site icon and browser chrome colour. The icon is the brand mark's original
  // derivative (already `basePath`-joined), or the generated initials icon.
  // The colour is on every page: the resolved page canvas of each mode the
  // site allows: the palette sheet's when a theme is supplied, else
  // the base layer's own default.
  const canvas = themeAssetsResult
    ? themeAssetsResult.canvas
    : {
        light: GALA_BASE_DEFAULT_TOKENS['color-canvas'][0],
        dark: GALA_BASE_DEFAULT_TOKENS['color-canvas'][1],
      };
  /** @type {{color: string, media?: string}[]} */
  const themeColors = [];
  if (canvas) {
    if (colorMode.colorScheme === 'dark') {
      themeColors.push({ color: canvas.dark });
    } else {
      themeColors.push({ color: canvas.light });
      if (colorMode.colorScheme !== 'light') {
        themeColors.push({
          color: canvas.dark,
          media: '(prefers-color-scheme: dark)',
        });
      }
    }
  }
  // `type` names the mark's media type. `apple-touch-icon` is only emitted for
  // a PNG or JPEG that the media pipeline measured as square: iOS rejects SVG
  // and distorts a non-square image, so such a mark gets `rel="icon"` alone.
  const markPath = resolveOriginalDerivativePath(
    mediaAssets,
    validatedInput.appearance.brandMark,
  );
  const markType = mediaAssets.find(
    (asset) => asset.path === markPath,
  )?.mediaType;
  const siteHeadData = {
    // Without a brand mark the site gets the generated initials icon
    // (`appearance/site-icon.js`), a fixed-path file `index.js` writes.
    iconHref:
      brandMark?.url ??
      joinBasePathAndRoute(publicBasePath, `/${SITE_ICON_PATH}`),
    iconType: brandMark ? markType : SITE_ICON_MEDIA_TYPE,
    appleTouchIcon:
      brandMark !== undefined &&
      (markType === 'image/png' || markType === 'image/jpeg') &&
      brandMark?.width !== undefined &&
      brandMark.width === brandMark.height,
    themeColors,
  };
  const searchIndexHref = joinBasePathAndRoute(
    publicBasePath,
    SEARCH_INDEX_ROUTE,
  );
  const rssHref = joinBasePathAndRoute(publicBasePath, RSS_FEED_ROUTE);
  const publication = validatedInput.publication;
  // The author's AI-use choices. Training blocked adds the `noai, noimageai`
  // robots directives to every HTML page.
  const aiPolicy = readAiPolicy(publication);
  const trainingBlocked = aiPolicy.granular && aiPolicy.training === 'block';
  const footerCard = publication.footerCard;
  // Already verified render-policy-conformant HTML by
  // assertRenderPolicyCompliance's assertPolicyConformantHtml call above —
  // inserted as-is, never re-parsed as Markdown.
  const footerProfileHtml = footerCard?.enabled
    ? pageBody(footerCard.body.body)
    : '';
  const authorsById = new Map(
    validatedInput.authors.map((author) => [author.id, author]),
  );
  const footerAuthor =
    authorsById.get(publication.contactAuthorId ?? '') ??
    validatedInput.authors[0];
  const authorSlugs = deriveAuthorSlugs(validatedInput.authors);
  const authorHref = (
    /** @type {import('../../../types/index.d.ts').AuthorNormalized} */ author,
    /** @type {string} */ language = publication.defaultLanguage,
  ) =>
    joinPublicRoute(
      publicBasePath,
      router.route(
        language,
        `/authors/${authorSlugs.get(author.id) ?? author.id}`,
      ),
      routeProfile,
    );
  const footerTagSegments = deriveTagSegments(validatedInput.content);
  const footerComponents = createComponents({
    messages: siteMessages,
    site: (route) => joinPublicRoute(publicBasePath, route, routeProfile),
    mediaImage,
    authorHref,
    authorsById,
    recordHref: (record) =>
      joinPublicRoute(
        publicBasePath,
        contentRoute(record.frontmatter),
        routeProfile,
      ),
    tagHref: (tag) =>
      joinPublicRoute(
        publicBasePath,
        `/tags/${footerTagSegments.get(tag) ?? routeSegmentForLabel(tag)}`,
        routeProfile,
      ),
  });
  const footerAuthorHtmlFor = (
    /** @type {string} */ language,
    /** @type {typeof siteMessages} */ pageMessages,
  ) => {
    if (!footerAuthor) return '';
    const shownAuthor = translations.active
      ? localizeAuthor(footerAuthor, language)
      : footerAuthor;
    return (
      `<p class="g-label">${escapeHtml(/** @type {string} */ (pageMessages.writtenByLabel))}</p>` +
      `<div class="g-byline">${footerComponents.avatar(shownAuthor)}<div class="g-byline-text">` +
      `<a href="${escapeHtml(authorHref(footerAuthor, language))}">${escapeHtml(shownAuthor.displayName)}</a>` +
      `</div></div>`
    );
  };
  // A translated About page never moves the site's copyright year.
  const latestYear = validatedInput.content
    .filter(
      (record) =>
        record.frontmatter.kind !== 'edition' &&
        translatedAboutLanguage(record) === undefined,
    )
    .map((record) => record.frontmatter.publishedAt.slice(0, 4))
    .sort()
    .at(-1);
  /** @type {Map<string, string>} */
  const footerCache = new Map();
  /**
   * The footer for a page carrying the given tags (the Galascribe link names
   * them), in the page's language; one render per distinct tag list,
   * language and language switcher.
   *
   * @param {readonly string[]} [pageTags] the page's tags
   * @param {string} [language] the page's language (default: the site's)
   * @param {string} [languageSwitcherHtml] the language switcher markup
   * @returns {string}
   */
  const footerFor = (
    pageTags = [],
    language = validatedInput.publication.defaultLanguage,
    languageSwitcherHtml = '',
  ) => {
    const pageMessages = chromeFor(language).messages;
    const key = JSON.stringify([
      pageTags,
      translations.active ||
      publicationFor(publication, language) !== publication
        ? language
        : '',
      languageSwitcherHtml,
    ]);
    let html = footerCache.get(key);
    if (html === undefined) {
      html = renderFooterFor(
        pageTags,
        pageMessages,
        languageSwitcherHtml,
        language,
      );
      footerCache.set(key, html);
    }
    return html;
  };
  const renderFooterFor = (
    /** @type {readonly string[]} */ pageTags,
    /** @type {typeof siteMessages} */ pageMessages,
    /** @type {string} */ languageSwitcherHtml,
    /** @type {string} */ language,
  ) => {
    const shown = publicationFor(publication, language);
    return renderFooter({
      homeRoute: homeRouteFor(language),
      publicationName: shown.title,
      description: shown.description,
      termsRoute: router.route(language, '/terms'),
      privacyRoute: router.route(language, '/privacy'),
      brandMark,
      socialLinks: publication.socialLinks,
      rssHref,
      primaryItems: localizeNavigation(
        validatedInput.navigation.items,
        language,
        router,
        pageMessages,
        validatedInput.basePath,
      ),
      footerItems: localizeNavigation(
        validatedInput.navigation.footerItems,
        language,
        router,
        pageMessages,
        validatedInput.basePath,
      ),
      urlPrefix,
      routeProfile,
      authorHtml: footerAuthorHtmlFor(language, pageMessages),
      footerProfileHtml,
      copyrightText: `${pageMessages.footerCopyrightPrefix} ${latestYear ? `${latestYear} ` : ''}${shown.title}`,
      // The whitelabel switch: a core appearance setting, not a module.
      showAttribution:
        validatedInput.appearance.attribution?.showMadeWith !== false,
      messages: pageMessages,
      languageSwitcherHtml,
      profile:
        composition.profile === 'reader' ? 'personal' : composition.profile,
      footerLayout: composition.footerLayout,
      baseUrl: validatedInput.baseUrl,
      publicBasePath,
      pageTags,
      consentOn: analyticsOn || adsOn,
      contactOn,
    });
  };

  /**
   * One page's `<header>`, with the primary navigation marking that page's
   * own route current.
   *
   * @param {string | undefined} currentRoute the page's joined route
   * @param {string} [language] the page's language (default: the site's)
   * @param {string} [languageSwitcherHtml] the language switcher markup
   * @param {boolean} [listenCurrent] whether the page is an article with
   *   audio (its Listen button opens the player instead of the playlist)
   * @returns {string}
   */
  const headerFor = (
    currentRoute,
    language = validatedInput.publication.defaultLanguage,
    languageSwitcherHtml = '',
    listenCurrent = false,
  ) => {
    const chrome = chromeFor(language);
    const shown = publicationFor(publication, language);
    return renderHeader({
      homeRoute: homeRouteFor(language),
      publicationName: shown.title,
      tagline: shown.description,
      brandMark,
      navHtml: renderPrimaryNavigation({
        items: localizeNavigation(
          validatedInput.navigation.items,
          language,
          router,
          chrome.messages,
          validatedInput.basePath,
        ),
        currentRoute,
        messages: chrome.messages,
        urlPrefix,
        routeProfile,
      }),
      navItems: localizeNavigation(
        validatedInput.navigation.items,
        language,
        router,
        chrome.messages,
        validatedInput.basePath,
      ),
      currentRoute,
      urlPrefix,
      routeProfile,
      searchIndexHref,
      appearanceControlHtml: chrome.appearanceControlHtml,
      languageSwitcherHtml,
      listenNavHtml: chrome.listen
        ? listenCurrent
          ? chrome.listen.navButtonHtml
          : chrome.listen.navLinkHtml
        : '',
      messages: chrome.messages,
      headerLayout: composition.headerLayout,
    });
  };

  // The site-wide feeds, resolved once so every page's feed-discovery
  // `<link>` tags and the feed documents themselves agree on the exact same
  // self URLs.
  const siteNameFor = (/** @type {string} */ language) =>
    publicationFor(validatedInput.publication, language).title;
  const podcastConfig = readPodcast(validatedInput.publication);
  const feeds = buildFeeds(validatedInput, {
    feedBody,
    routeProfile,
    translations,
    ...(podcastConfig
      ? {
          podcast: {
            config: podcastConfig,
            entries: listen.entries,
            coverUrl: resolveSocialImageUrl({
              mediaAssets,
              reference: podcastConfig.cover,
              baseUrl: validatedInput.baseUrl,
              basePath: publicBasePath,
              urlOf,
            }),
          },
        }
      : {}),
    selfUrlsOnly: single,
  });
  const absoluteSiteUrl = (/** @type {string} */ route) =>
    new URL(
      joinPublicRoute(publicBasePath, route, routeProfile),
      validatedInput.baseUrl,
    ).toString();
  // Per-language feeds, advertised in every page's `<head>` with `hreflang`.
  /** @type {(language: string) => string} the feed links, titled as the page names the site */
  const languageFeedLinksFor = (language) => {
    const siteName = siteNameFor(language);
    const podcastFeedLinkHtml = feeds.podcastSelfUrl
      ? `<link rel="alternate" type="application/rss+xml" href="${escapeHtml(feeds.podcastSelfUrl)}" title="${escapeHtml(siteName)}">`
      : '';
    return (
      podcastFeedLinkHtml +
      feeds.languageFeeds
        .map(
          (feed) =>
            `<link rel="alternate" type="application/atom+xml" hreflang="${escapeHtml(feed.language)}" href="${escapeHtml(feed.atomSelfUrl)}" title="${escapeHtml(siteName)}">` +
            `<link rel="alternate" type="application/rss+xml" hreflang="${escapeHtml(feed.language)}" href="${escapeHtml(feed.rssSelfUrl)}" title="${escapeHtml(siteName)}">`,
        )
        .join('')
    );
  };
  const defaultLanguage = validatedInput.publication.defaultLanguage;
  /**
   * The compact language switcher of a page: the variants of its article
   * group, else the home page and each language's section. Empty unless the
   * site has more than one language.
   *
   * @param {import('./page-kinds.js').GeneratedPage} page
   * @returns {string}
   */
  const languageSwitcherFor = (page) => {
    if (!translations.active || translations.sections.length === 0) return '';
    const entries = page.variants ?? [
      { language: defaultLanguage, route: '/' },
      ...translations.sections.map((section) => ({
        language: section.language,
        route: `/${section.segment}`,
      })),
    ];
    const pageMessages = chromeFor(page.language).messages;
    const links = entries
      .map((entry) => {
        const current =
          entry.language.toLowerCase() === page.language.toLowerCase();
        const attrs = `class="g-chip g-lang-chip" lang="${escapeHtml(entry.language)}"`;
        const label = escapeHtml(
          languageLabel(entry.language, translations.languages),
        );
        return current
          ? `<span ${attrs} aria-current="true">${label}</span>`
          : `<a ${attrs} hreflang="${escapeHtml(entry.language)}" href="${escapeHtml(joinPublicRoute(publicBasePath, entry.route, routeProfile))}">${label}</a>`;
      })
      .join('');
    return `<nav class="g-lang-switch" aria-label="${escapeHtml(/** @type {string} */ (pageMessages.languageSwitcherLabel))}">${links}</nav>`;
  };
  const appearanceScriptHrefValue =
    appearanceBootstrapScriptHref(publicBasePath);
  // TPL-H3/TPL-M7: the template-owned gala-base stylesheet's own basePath-
  // joined href, computed the same way as the appearance script href above
  // so it can never drift from the physical file/manifest path written
  // below.
  const baseStylesheetHrefValue = joinBasePathAndRoute(
    publicBasePath,
    `/${GALA_BASE_STYLESHEET_PATH}`,
  );

  /** @type {{virtualPath: string, content: string, permalink: string, data: import('./document-shell.js').DocumentShellData}[]} */
  const contentPages = [];
  /** @type {{joinedSource: string, joinedTarget: string, publicTarget: string, filePath: string}[]} */
  const redirectProjections = [];

  const generatedPages = buildGeneratedPages(validatedInput, {
    getMessages,
    loadPolicyDefaults: ctx.loadPolicyDefaults,
    routeProfile,
    only,
    home,
    profile,
    policy,
    section,
    contact,
    language: ctx.language,
    pageBody,
    linkHeadings,
    editions,
    translations,
    mediaAssets,
    mediaDimensions,
    mediaUrlOf: urlOf,
    interactions: interactionsOn ? interactionsModule : undefined,
    analytics: analyticsOn ? analyticsModule : undefined,
    ads: adsModule,
    standalone,
    audience: {
      follows: followsOn,
      publicCount: followsPublicCount(interactionsModule),
      savedPosts: savedPostsOn(interactionsModule),
      appOrigin: audienceAppOrigin,
    },
    listen,
    composition,
  });
  /** @type {Set<string>} output paths of the interaction-bearing routes */
  const interactionBearingPaths = new Set();
  generatedPages.forEach((page, index) => {
    const joinedRoute = joinBasePathAndRoute(
      validatedInput.basePath,
      page.route,
    );
    const pageChrome = chromeFor(page.language);
    const switcherHtml = languageSwitcherFor(page);
    const bodyHtml = renderPageBody({
      messages: pageChrome.messages,
      headerHtml: headerFor(
        joinedRoute,
        page.language,
        switcherHtml,
        page.listenTrack !== undefined,
      ),
      footerHtml: footerFor(
        page.articleMeta?.tags,
        page.language,
        switcherHtml,
      ),
      mainHtml: page.bodyHtml,
      consentHtml: pageChrome.consentHtml,
      listenHtml: pageChrome.listen?.pageHtml(page.listenTrack) ?? '',
    });
    const ogImageInfo = resolveSocialImage({
      mediaAssets,
      mediaDimensions,
      reference: page.socialImageRef,
      baseUrl: validatedInput.baseUrl,
      basePath: publicBasePath,
      urlOf,
    });
    const ogImage = ogImageInfo?.url;
    const pagePermalink = projectRouteToFilePath(joinedRoute, routeProfile);
    if (page.interactionBearing) interactionBearingPaths.add(pagePermalink);
    contentPages.push({
      virtualPath: `pages/${page.kind}-${index}.html`,
      content: bodyHtml,
      permalink: pagePermalink,
      data: {
        title: page.documentTitle ?? page.title,
        ogTitle: page.socialTitle ?? page.title,
        lang: page.language,
        dir: page.direction,
        pageKind: page.kind,
        description: page.description,
        socialDescription: page.socialDescription,
        robotsContent: withTrainingOptOut(page.robotsContent, trainingBlocked),
        canonicalUrl:
          page.canonicalUrl ??
          new URL(
            joinPublicRoute(
              publicBasePath,
              page.canonicalRoute ?? page.route,
              routeProfile,
            ),
            validatedInput.baseUrl,
          ).toString(),
        siteName: siteNameFor(page.language),
        ogType: page.ogType ?? 'website',
        ogImage,
        ogImageWidth: ogImageInfo?.width,
        ogImageHeight: ogImageInfo?.height,
        ogImageAlt: ogImage ? page.socialImageAlt : undefined,
        articlePublished: page.articleMeta?.publishedTime,
        articleModified: page.articleMeta?.modifiedTime,
        articleAuthors: page.articleMeta?.authorUrls ?? [],
        articleTags: page.articleMeta?.tags ?? [],
        jsonLd: page.jsonLd,
        twitterCard: twitterCardType(Boolean(ogImage)),
        atomFeedUrl: feeds.atomSelfUrl,
        rssFeedUrl: feeds.rssSelfUrl,
        languageFeedLinksHtml: languageFeedLinksFor(page.language),
        hreflangLinksHtml: renderHreflangLinks(
          hreflangAlternates(page, absoluteSiteUrl),
        ),
        appearanceScriptHref: appearanceScriptHrefValue,
        interactionsScriptHref: page.interactionBearing
          ? interactionsScriptHref
          : undefined,
        // The reading-signals script (Today) rides with the interactions
        // section: it reads the section's origin, publication and content ids.
        ...(page.interactionBearing ? { signalsScriptHref } : {}),
        // The counts script rides on exactly the pages that carry a count
        // slot, and reads its API origin and publication id from its own tag.
        ...(countsOn && page.bodyHtml.includes(COUNT_SLOT_MARKER)
          ? {
              countsScriptHref,
              countsApiOrigin: interactionsModule?.apiOrigin,
              countsPublicationId: validatedInput.publication.id,
            }
          : {}),
        // The audience script rides on exactly the pages that carry an
        // audience element; it reads its origins, publication id and return
        // address from its own tag and its sentences from a JSON data block.
        ...(audienceOn && page.bodyHtml.includes(AUDIENCE_MARKER)
          ? {
              audienceScriptHref,
              audienceApiOrigin,
              audienceAppOrigin,
              audiencePublicationId: validatedInput.publication.id,
              audienceReturnUrl: absoluteSiteUrl(page.route),
              audienceMessages: serializeAudienceMessages(pageChrome.messages),
            }
          : {}),
        // The click-to-play script rides on exactly the pages that carry a
        // video card.
        ...(page.bodyHtml.includes(VIDEO_MARKER) ? { videoScriptHref } : {}),
        // The diagram viewer rides on exactly the pages that carry a drawn
        // diagram, with its sentences as attributes of its own tag.
        ...(page.bodyHtml.includes(DIAGRAM_MARKER)
          ? {
              diagramScriptHref,
              diagramMessages: {
                'diagram-open': String(pageChrome.messages.diagramOpenLabel),
                'diagram-close': String(pageChrome.messages.diagramCloseLabel),
                'diagram-zoom-in': String(
                  pageChrome.messages.diagramZoomInLabel,
                ),
                'diagram-zoom-out': String(
                  pageChrome.messages.diagramZoomOutLabel,
                ),
                'diagram-fit': String(pageChrome.messages.diagramFitLabel),
              },
            }
          : {}),
        // The pages script rides on exactly the pages whose post holds a
        // page break, with its sentences as attributes of its own tag.
        ...(page.bodyHtml.includes(PAGES_MARKER) &&
        !page.bodyHtml.includes(READER_MARKER)
          ? {
              pagesScriptHref,
              pagesMessages: {
                'pages-previous': String(pageChrome.messages.previousPageLabel),
                'pages-next': String(pageChrome.messages.nextPageLabel),
                'pages-status':
                  /** @type {(c: string, t: string) => string} */ (
                    pageChrome.messages.pageStatusLabel
                  )('{current}', '{total}'),
              },
            }
          : {}),
        // The reading view's script rides on exactly the book-layout pages
        // (the pages script does not: the reader owns page breaks there),
        // with its sentences as attributes of its own tag.
        ...(page.bodyHtml.includes(READER_MARKER)
          ? {
              readerScriptHref,
              readerMessages: {
                'reader-previous': String(
                  pageChrome.messages.previousPageLabel,
                ),
                'reader-next': String(pageChrome.messages.nextPageLabel),
                'reader-status':
                  /** @type {(c: string, t: string) => string} */ (
                    pageChrome.messages.pageStatusLabel
                  )('{current}', '{total}'),
                'reader-contents': String(
                  pageChrome.messages.readerContentsLabel,
                ),
                'reader-text-size': String(
                  pageChrome.messages.readerTextSizeLabel,
                ),
                'reader-text-screen': String(
                  pageChrome.messages.readerTextScreenLabel,
                ),
                'reader-screen': String(pageChrome.messages.readerScreenLabel),
                'reader-paper': String(pageChrome.messages.readerPaperLabel),
                'reader-comments': String(
                  pageChrome.messages.readerCommentsLabel,
                ),
                'reader-open': String(pageChrome.messages.bookOpenLabel),
                'reader-again': String(pageChrome.messages.bookReadAgainLabel),
                'reader-back-to': bookText(
                  pageChrome.messages.bookBackToLabel,
                  '{site}',
                ),
                'reader-next-story': bookText(
                  pageChrome.messages.bookNextStoryLabel,
                  '{title}',
                ),
                'reader-the-end': String(pageChrome.messages.bookTheEndLabel),
                'reader-by': bookText(
                  pageChrome.messages.bookByLabel,
                  '{authors}',
                ),
                'reader-minutes': bookText(
                  pageChrome.messages.bookMinutesLeftLabel,
                  '{minutes}',
                ),
                'reader-night': String(pageChrome.messages.bookNightLabel),
                'reader-white': String(pageChrome.messages.bookWhiteLabel),
                'reader-go-to-page': String(
                  pageChrome.messages.bookGoToPageLabel,
                ),
                'reader-pick-page': String(
                  pageChrome.messages.bookPickPageLabel,
                ),
                'reader-close': String(pageChrome.messages.bookCloseLabel),
                'reader-cover': String(pageChrome.messages.bookCoverLabel),
                'reader-conversation': bookText(
                  pageChrome.messages.bookConversationLabel,
                  '{count}',
                ),
              },
            }
          : {}),
        // The library script rides on exactly the library home and listing
        // pages, with its sentences as attributes of its own tag.
        ...(page.bodyHtml.includes(LIBRARY_MARKER)
          ? {
              libraryScriptHref,
              libraryMessages: {
                'library-previous': String(
                  pageChrome.messages.previousPageLabel,
                ),
                'library-next': String(pageChrome.messages.nextPageLabel),
                'library-status':
                  /** @type {(c: string, t: string) => string} */ (
                    pageChrome.messages.pageStatusLabel
                  )('{current}', '{total}'),
                'library-collections': String(
                  pageChrome.messages.libraryCollectionsLabel,
                ),
                'library-view': String(pageChrome.messages.libraryViewLabel),
                'library-show-as': String(
                  pageChrome.messages.libraryShowAsLabel,
                ),
                'library-list': String(pageChrome.messages.libraryListLabel),
                'library-covers': String(
                  pageChrome.messages.libraryCoversLabel,
                ),
                'library-new': String(pageChrome.messages.libraryNewLabel),
                'library-read': String(pageChrome.messages.libraryReadLabel),
                'library-screen': String(pageChrome.messages.readerScreenLabel),
                'library-paper': String(pageChrome.messages.readerPaperLabel),
                'library-white': String(pageChrome.messages.bookWhiteLabel),
                'library-night': String(pageChrome.messages.bookNightLabel),
                'library-search': String(pageChrome.messages.searchButtonLabel),
                'library-subscribe': String(
                  pageChrome.messages.newsletterActionLabel,
                ),
              },
            }
          : {}),
        // The Listen script rides on every page of a live build; its blobs and
        // UI template are at the end of the body.
        ...(listen.live ? { listenScriptHref } : {}),
        consentScriptHref,
        languageScriptHref,
        cspMetaTag,
        scriptLoader: adsOn,
        baseStylesheetHref: baseStylesheetHrefValue,
        // The reader stylesheet rides on exactly the book and library pages.
        ...(page.bodyHtml.includes(READER_MARKER) ||
        page.bodyHtml.includes(LIBRARY_MARKER)
          ? { readerStylesheetHref }
          : {}),
        themeStylesheetLinksHtml,
        composition,
        ...siteHeadData,
        ...colorModeData,
      },
    });
  });

  // One record's page only (`only`): no redirects, notices or site-wide
  // documents; the caller wants that page's complete document and nothing
  // else.
  if (single) {
    if (contentPages.length === 0) {
      throw new RenderOptionsError(
        home
          ? 'no home page was generated'
          : only === undefined
            ? 'no page was generated for the selected page'
            : `no page was generated for content id ${JSON.stringify(only)}`,
      );
    }
    return /** @type {PageDocuments} */ (
      /** @type {unknown} */ ({
        contentPages: contentPages.map((page) => ({
          virtualPath: page.virtualPath,
          permalink: page.permalink,
          content: renderDocument(page.data, page.content),
        })),
        redirectPages: [],
        redirectProjections: [],
        generatedPages,
        interactionBearingPaths,
        takenPermalinks: new Set(contentPages.map((page) => page.permalink)),
        feeds,
        absoluteSiteUrl,
        emailBody,
        portableBody,
        mediaImage,
        aiPolicy,
      })
    );
  }

  // A removed post's old addresses still lead to its notice.
  for (const record of [...validatedInput.content, ...liveSplit.removed]) {
    const joined = joinBasePathAndRoute(
      validatedInput.basePath,
      contentRoute(record.frontmatter),
    );
    for (const sourceRoute of record.frontmatter.redirects ?? []) {
      const joinedSource = joinBasePathAndRoute(
        validatedInput.basePath,
        sourceRoute,
      );
      redirectProjections.push({
        joinedSource,
        joinedTarget: joined,
        publicTarget: joinPublicRoute(
          publicBasePath,
          contentRoute(record.frontmatter),
          routeProfile,
        ),
        filePath: projectRouteToFilePath(joinedSource, routeProfile),
      });
    }
  }

  // A renamed author's old address leads to the current author page.
  for (const redirect of formerAuthorRedirects({
    authors: validatedInput.authors,
    generatedPages,
    takenRoutes: [
      ...validatedInput.content.map((record) =>
        contentRoute(record.frontmatter),
      ),
      ...validatedInput.content.flatMap(
        (record) => record.frontmatter.redirects ?? [],
      ),
    ],
  })) {
    const joinedSource = joinBasePathAndRoute(
      validatedInput.basePath,
      redirect.sourceRoute,
    );
    redirectProjections.push({
      joinedSource,
      joinedTarget: joinBasePathAndRoute(
        validatedInput.basePath,
        redirect.targetRoute,
      ),
      publicTarget: joinPublicRoute(
        publicBasePath,
        redirect.targetRoute,
        routeProfile,
      ),
      filePath: projectRouteToFilePath(joinedSource, routeProfile),
    });
  }

  const redirectPages = redirectProjections.map((projection, index) => ({
    virtualPath: `redirects/${index}.html`,
    content: renderRedirectDocument(projection.publicTarget),
    permalink: projection.filePath,
  }));

  if (contentPages.length === 0 && redirectPages.length === 0) {
    throw new RenderOptionsError(
      'build input selects no publication profile and no content; there is nothing to render',
    );
  }

  /**
   * One generated notice page (the 404, a removed post's route, `/version/`):
   * the site chrome around a single `<main>` section, `noindex, follow`, with
   * no canonical URL or image of its own.
   *
   * @param {object} notice
   * @param {string} notice.virtualPath the page's input path
   * @param {string} notice.permalink its output path
   * @param {string} notice.language its language
   * @param {string | undefined} notice.currentRoute its joined route
   * @param {string} notice.heading its heading (and title before the site name)
   * @param {string} notice.pageKind the `data-gala-page-kind` value
   * @param {(messages: typeof siteMessages) => string} notice.main the
   *   `<main>` inner HTML, given the page language's catalog
   */
  const pushNoticePage = ({
    virtualPath,
    permalink,
    language,
    currentRoute,
    heading,
    pageKind,
    main,
  }) => {
    const chrome = chromeFor(language);
    contentPages.push({
      virtualPath,
      content: renderPageBody({
        messages: chrome.messages,
        headerHtml: headerFor(currentRoute, language),
        footerHtml: footerFor([], language),
        mainHtml: main(chrome.messages),
        consentHtml: chrome.noticeConsentHtml,
        listenHtml: chrome.listen?.pageHtml(undefined) ?? '',
      }),
      permalink,
      data: {
        title: `${heading} | ${siteNameFor(language)}`,
        ogTitle: heading,
        lang: language,
        dir: resolveTextDirection(language),
        pageKind,
        // No `canonicalUrl`/`ogImage`: a notice has no real resource to
        // canonicalize or illustrate.
        robotsContent: withTrainingOptOut('noindex, follow', trainingBlocked),
        siteName: siteNameFor(language),
        ogType: 'website',
        twitterCard: twitterCardType(false),
        atomFeedUrl: feeds.atomSelfUrl,
        rssFeedUrl: feeds.rssSelfUrl,
        languageFeedLinksHtml: languageFeedLinksFor(language),
        hreflangLinksHtml: '',
        appearanceScriptHref: appearanceScriptHrefValue,
        ...(listen.live ? { listenScriptHref } : {}),
        consentScriptHref: analyticsOn ? consentScriptHref : undefined,
        languageScriptHref,
        cspMetaTag,
        scriptLoader: adsOn,
        baseStylesheetHref: baseStylesheetHrefValue,
        themeStylesheetLinksHtml,
        composition,
        ...siteHeadData,
        ...colorModeData,
      },
    });
  };

  // The one ordinary generated `404.html` error page, using the `error`
  // page kind's own pure body function. Pushed after the guard above so the
  // guard's own "is there anything authored to render" check is unaffected
  // by this always-present synthetic page.
  const errorFilePath = errorDocumentPath(validatedInput.basePath);
  // The default language's archive page, when the site has one.
  const archivePage = generatedPages.find(
    (page) => page.kind === 'archive' && page.language === defaultLanguage,
  );
  const errorArchiveRoute = archivePage
    ? joinPublicRoute(publicBasePath, archivePage.route, routeProfile)
    : undefined;
  pushNoticePage({
    virtualPath: 'pages/error-404.html',
    permalink: errorFilePath,
    language: defaultLanguage,
    currentRoute: undefined,
    heading: /** @type {string} */ (siteMessages.errorPageHeading),
    pageKind: 'error',
    main: (messages) =>
      renderErrorPageBody({
        messages,
        homeRoute,
        archiveRoute: errorArchiveRoute,
      }),
  });

  // A removed post's route (and any other address it had) renders a notice,
  // noindex, with no body. A route a live document also takes keeps the live
  // document.
  /** @type {Set<string>} */
  const takenPermalinks = new Set(
    [...contentPages, ...redirectPages].map((page) => page.permalink),
  );
  liveSplit.removed.forEach((record, index) => {
    const { frontmatter } = record;
    const joined = joinBasePathAndRoute(
      validatedInput.basePath,
      contentRoute(frontmatter),
    );
    const permalink = projectRouteToFilePath(joined, routeProfile);
    if (takenPermalinks.has(permalink) || !frontmatter.deleteDate) return;
    takenPermalinks.add(permalink);
    const deleteDate = frontmatter.deleteDate;
    const language = chromeFor(frontmatter.language);
    pushNoticePage({
      virtualPath: `pages/removed-${index}.html`,
      permalink,
      language: frontmatter.language,
      currentRoute: undefined,
      heading: /** @type {string} */ (language.messages.postRemovedHeading),
      pageKind: 'error',
      main: (messages) =>
        renderRemovedPostBody({ messages, deleteDate, homeRoute }),
    });
  });

  // `/version/`: what built the site, for a reader; `/version.json` is the
  // same facts for a program. A live document on the same route keeps it.
  const versionInfo = buildVersionInfo(
    validatedInput,
    TEMPLATE_RENDERER_VERSION,
  );
  const versionPagePath = projectRouteToFilePath(
    joinBasePathAndRoute(validatedInput.basePath, VERSION_PAGE_ROUTE),
    routeProfile,
  );
  if (!takenPermalinks.has(versionPagePath)) {
    pushNoticePage({
      virtualPath: 'pages/version.html',
      permalink: versionPagePath,
      language: defaultLanguage,
      currentRoute: undefined,
      heading: /** @type {string} */ (siteMessages.versionPageHeading),
      pageKind: 'policy',
      main: (messages) => renderVersionBody({ messages, info: versionInfo }),
    });
  }

  return {
    contentPages: contentPages.map((page) => ({
      virtualPath: page.virtualPath,
      permalink: page.permalink,
      content: renderDocument(page.data, page.content),
    })),
    redirectPages,
    redirectProjections,
    generatedPages,
    interactionBearingPaths,
    takenPermalinks,
    feeds,
    absoluteSiteUrl,
    versionInfo,
    errorFilePath,
    emailBody,
    portableBody,
    mediaImage,
    aiPolicy,
  };
}

/**
 * @typedef {object} SiteContext
 * @property {Readonly<Record<string, string | ((...args: string[]) => string)>>} siteMessages the default-language catalog
 * @property {string} publicBasePath the base path emitted URLs carry
 * @property {import('../../../types/index.d.ts').InteractionsModule | undefined} interactionsModule the interactions module
 * @property {boolean} interactionsOn whether the interactions script ships
 * @property {boolean} countsOn whether the counts script ships
 * @property {boolean} followsOn whether the Follow control is on
 * @property {boolean} contactOn whether the contact form is on
 * @property {boolean} audienceOn whether the audience script ships
 * @property {string} audienceApiOrigin the audience API origin
 * @property {string} audienceAppOrigin the audience App origin
 * @property {ReturnType<typeof resolveListen>} listen the Listen decision
 */

/**
 * @typedef {object} PageDocumentsContext
 * @property {(bcp47?: string) => import('./messages-core.js').MessageCatalog} getMessages the chrome-catalog lookup
 * @property {() => import('./policy-defaults.js').SitePolicyDefaults} [loadPolicyDefaults] returns the default Terms and Privacy text, needed when the build input carries no policies
 * @property {import('./route.js').RouteNormalizationProfile} routeProfile the route normalization profile
 * @property {ReturnType<typeof import('./liveness.js').splitLiveContent>} liveSplit the live and removed records
 * @property {ReturnType<typeof import('./media/content-images.js').resolveContentImages>} contentImages the resolved body images
 * @property {ReadonlyMap<string, import('./media/content-files.js').FileReference>} [contentFiles] the resolved file blocks' PDFs (none when absent)
 * @property {ReadonlyMap<string, import('./diagrams.js').PreparedDiagram>} [diagrams] the drawn `mermaid` blocks by source (none when absent: every one stays a code block)
 * @property {(hash: string, mode: 'light' | 'dark', diagram: import('./diagrams.js').PreparedDiagram) => string} [diagramUrl] a diagram image's address (default: the emitted file under the base path; the browser preview passes a `data:` URL)
 * @property {import('./editions.js').EditionResolution} editions the resolved editions
 * @property {import('./translations.js').TranslationResolution} translations the resolved language variants
 * @property {SiteContext} site the site-wide facts
 * @property {{linkTagsHtml: string, composition: import('./template-composition.js').EDITORIAL_COMPOSITION, canvas: {light: string, dark: string} | undefined} | undefined} themeAssets the loaded theme, absent for the default styling
 * @property {{mediaAssets: any[], mediaDimensions: any, mediaVariants: any, urlOf?: (derivativePath: string) => string}} media the media pipeline's results; `urlOf` overrides the emitted URL of a derivative
 * @property {string} [only] a content id: build that record's page only (no
 *   redirects, notices, version page or site-wide documents; the result then
 *   carries `contentPages`, `generatedPages`, `interactionBearingPaths`,
 *   `takenPermalinks`, `feeds`, `absoluteSiteUrl`, `emailBody` and `aiPolicy`)
 * @property {boolean} [home] build the home page (route `/`, page 1 of the
 *   listing) only, with the same result shape as `only`
 * @property {boolean} [profile] build the publication's profile page only (same result shape)
 * @property {'terms' | 'privacy'} [policy] build that policy page only (same result shape)
 * @property {boolean} [contact] build the contact page only (same result shape; the contact form must be on)
 * @property {string} [section] a language segment: build that language section's home only (same result shape)
 * @property {string} [language] with `profile` or `policy`: the language segment the page is built in
 * @property {boolean} [standalone] standalone mode (`options.standalone`)
 * @property {(data: import('./document-shell.js').DocumentShellData, content: string) => string} [renderDocument]
 *   wraps a page's body markup in its document (default: `renderDocumentShell`)
 */

/**
 * @typedef {object} PageDocuments
 * @property {{virtualPath: string, content: string, permalink: string}[]} contentPages every HTML page as a complete document
 * @property {{virtualPath: string, content: string, permalink: string}[]} redirectPages the redirect documents
 * @property {{joinedSource: string, joinedTarget: string, publicTarget: string, filePath: string}[]} redirectProjections where each redirect points
 * @property {import('./page-kinds.js').GeneratedPage[]} generatedPages the generated pages, before the shell
 * @property {Set<string>} interactionBearingPaths output paths of the interaction-bearing routes
 * @property {Set<string>} takenPermalinks output paths the pages and redirects occupy
 * @property {ReturnType<typeof buildFeeds>} feeds the site-wide feeds
 * @property {(route: string) => string} absoluteSiteUrl a route's absolute URL
 * @property {ReturnType<typeof buildVersionInfo>} versionInfo what built the site
 * @property {string} errorFilePath the 404 page's output path
 * @property {(body: string) => string} emailBody a body's email form
 * @property {(body: string, language: string) => string} portableBody a body's form for another website
 * @property {ReturnType<typeof createMediaImage>} mediaImage an image reference's emitted URL and size
 * @property {ReturnType<typeof readAiPolicy>} aiPolicy the author's AI-use choices
 */
