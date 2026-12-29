# Changelog

All notable changes to this project are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to
[Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [4.35.0] - 2026-12-29

### Added

- **A site that reads in two languages.** With `publication.translations`
  (schemas 3.82.0) every page of a language shows the site's title and
  description in that language: header, footer, home, page titles, social and
  structured data, and that language's feeds. A region tag falls back to its
  base language (`ta-IN` to `ta`), then to the default.
- Translated About, Terms and Privacy pages at `/<language>/about/`,
  `/<language>/terms/` and `/<language>/privacy/`, with `hreflang` alternates, a
  language switch and sitemap entries. A section's links go to them.
- Preview: `options.language` on `renderProfilePreview` and
  `renderPolicyPreview`, and `policies.translations`.

Default-language pages and sites without translations build as before; only a
default About, Terms or Privacy page that has a translation gains its alternates
and the language switch.

## [4.34.1] - 2026-12-27

### Changed

- **Small tag pages are kept from search engines.** A tag page with fewer than
  three posts is now `noindex, follow` and out of `sitemap.xml`. Readers see no
  difference: the page, its links and the tag list stay.

## [4.34.0] - 2026-12-26

### Added

- **Your posts on your own website.** Every published site now has a read-only
  JSON content API under `/api/v1/`, made of static files: posts in pages of 20,
  each post with its body ready for another site, tags, authors, pages and
  languages. It holds what `posts.json` holds, nothing more. JSON Schemas are in
  `docs/content-api/`; `v1` only gains members. `llms.txt` names its
  `index.json`. No setting and no server. See the README section "JSON content
  API". A site where a document needs one of these paths, or that would pass the
  hosting ceilings, builds without the API and reports a warning.

## [4.33.4] - 2026-12-24

### Added

- **A comment waiting for its check says so.** While the automatic check has not
  cleared a new comment, its author sees it with one quiet line, "Only you can
  see this for now. It will show for everyone after a quick automatic check.",
  and no Reply, Like or Report (Edit and Delete stay). Right after posting the
  notice reads "Comment saved. It will show for everyone after a quick check."
  The line goes away without a reload: the script reads the comments again on a
  slow timer (5 seconds, backing off to 60, for at most 10 minutes, paused while
  the tab is hidden). An own state the script does not know is never drawn as a
  public comment. A site whose API has the check off is unchanged.

## [4.33.3] - 2026-12-24

### Changed

- **Picture-book reader: smooth page turns.** A turn moves the picture and its
  words together (ink and glide turns), and a new press during a turn finishes
  the running turn at once. The reader keeps one state for which scene shows, so
  the book, the library and the panels come and go without the plain page
  showing between them.
- **No accidental text selection** while turning pages by touch or mouse.
- **The page behind follows the scene.** The root background and the browser's
  theme colour take the scene's colour.
- **Keys.** Home, End and the space bar move through the book.
- **Library.** Titles may take two lines; entering a story and returning to the
  library are animated.

## [4.33.2] - 2026-12-24

### Fixed

- **In the picture-book reader, ordinary words never scroll.** When words did
  not fit beside the picture at the chosen text size, a single long sentence (or
  the margin after a list or quote, which the measuring gauge left out) made the
  words box scroll under a fade. A paragraph now divides between sentences and
  then between words, a list or a quote between its items and then inside one,
  inline bold, italic and links survive the cut, and the words that do not fit
  continue on the next page with the same picture. A proof on the real pages
  packs again (a few rounds at most) any page that still overflows, and the book
  is packed again when a font finishes loading. Only a block that cannot be
  divided (a table, code, an embed) still scrolls. A phone on its side (short
  and wide) now uses the picture-beside-words layout, where the words box had
  been left about 40 pixels tall. The focus call in a page turn no longer runs
  inside the App's preview frame.

## [4.33.1] - 2026-12-23

### Fixed

- **The picture-book reader keeps what is open when the book is laid out
  again.** Changing the text size, a resize, a rotation or the fonts arriving no
  longer closes the Aa panel or the Contents dialog or drops focus: the slider
  keeps focus while the size changes, and Contents stays open with its cards
  rebuilt. Only a page turn by the reader closes them.
- After the reader falls back to the plain article, none of its listeners act:
  arrow and PageUp/PageDown keys scroll the page and the address and saved place
  stay. A failure inside a page turn now falls back too, where it left the
  article hidden.
- A words box that scrolls (a table or code block too tall for one page) is
  focusable, labelled, and takes PageDown, PageUp, Space and the up and down
  arrows while it can still move; at its end the keys turn the page.
- An address the book does not know (`#page-abc`, any other anchor) is ignored
  instead of jumping to the cover.
- A failed picture decode is no longer remembered: the scene tries again on its
  next visit.

## [4.33.0] - 2026-12-23

### Added

- **A site can show its pictures in their own colours.** `appearance.mediaColor`
  is `"theme"` (default when absent) or `"original"`. With `"original"` the
  palette sheet sets `--gala-media-filter` and `--gala-media-filter-hover` to
  `none` in all four token blocks (light, system dark and both resolved modes),
  after the theme's tokens, so the Storybook theme's grey is lifted in every
  colour mode; with `"theme"` or no key the sheet is byte-identical to before.
  The App preview shows the same sheet. Library covers in the reader layer now
  follow `var(--gala-media-filter)` instead of a fixed grey (the base layer
  defaults the token to `none`; the Storybook theme sets `grayscale(1)`).
  `npm run reader:check` has a colour scenario for the page picture. Needs
  schemas 3.72.0 for the key.

### Changed

- **The reading view is a picture book.** A post becomes a cover, story scenes
  and an end scene instead of columns of text. Scenes are built from the
  rendered article: an authored page is the content between page-break fences
  (an `h2` also starts one); its first picture is the scene's picture and the
  other blocks are its words, kept as rendered (paragraphs, lists, quotes, code,
  tables, cards, captions); a second picture starts a new scene. Words that do
  not fit continue on following scenes with the same picture (between blocks,
  then between sentences; a block that cannot be split scrolls under a fade
  mask). On a wide screen the whole picture is on the left and its words on the
  right, on a narrow one the picture is above the words; the picture is never
  cropped and the space around it is its own soft reflection, drawn by a WebGL
  backdrop that also turns pages like spreading ink (a colour path when
  `--gala-media-filter` is `none`; plain pictures and instant turns without
  WebGL, after a lost context or with reduced motion). The cover has the title,
  the description, "by", "Open the story" and the lead picture; the end scene
  takes a short last page (closing words, video card) or shows "The end"; the
  video plays in place and loads nothing before the press. A dock shows "Page N
  of M", "About X min left", previous and next and a filmstrip; round buttons
  open Contents, text size and screen (Paper, White, Night, following the system
  until picked) and Night; Comments open a sheet over the book. Addresses are
  `#cover`, `#page-N` (old links still land on a story page) and `#end`. Right
  to left mirrors the arrows, the 22% back zone and the swipe. Bagel Fat One and
  Figtree are vendored beside Literata (Latin and Latin Extended,
  `font-display: swap`, OFL texts, licence inventory); the fonts are not
  preloaded (the book is built by the script after load, and the App preview
  links no font file). The library gets the same screens (Paper, White, Night,
  shared with the book) and brand pill. The turn-hint line, the column
  pagination, its menu and the per-sentence catalogue entries for them
  (`readerSmallerLabel`, `readerLargerLabel`, `readerMoreLabel`,
  `readerBackLabel`, `readerTurnHintLabel`, `readerDarkLabel`) are removed;
  fourteen `book*` sentences are added to every catalogue.
  `npm run reader:check` and `npm run themes:check` take `--shots=<dir>`.
- The schemas pin is 3.72.0 (installed by the lock, peer range unchanged).

## [4.32.1] - 2026-12-23

### Fixed

- **The reading view pages the same in Firefox, Chromium and WebKit.** Firefox
  does not know `break-before: column`, so in the book layout it ignored every
  writer's page break, every `h2` and the end page (a short post read "Page 1 of
  1" and the turn did nothing). The reader script now, only in a browser that
  reports no support for the value (`CSS.supports`), gives each empty break
  marker the height left in its column and puts an empty spacer before each
  heading and the end page; the list of forced elements is pinned to the
  stylesheet by a test. A page break directly before a heading, the end page or
  another page break now forces one break, not two, which also removes the empty
  page it left in Chromium and WebKit. The print view is unchanged.
  `npm run reader:check` measures page counts in three engines.

## [4.32.0] - 2026-12-22

### Added

- **The book article layout (the Reader composition).** `READER_COMPOSITION`
  (`profile: 'reader'`, `articleLayout: 'book'`, `homeLayout: 'library'`,
  `listingLayout: 'library'`) is admitted; a theme that owns it renders articles
  and plain pages as an e-reader's reading view. The `library` home and listing
  render as `chronological` and `dated-rows` until they are built. The schema
  package that admits the composition is 3.69.0; the styling contract, its hooks
  and `catalogDigest` are unchanged (its attribute catalog is built from the
  five compositions it already named).
  - Without a script the page is one clean column: the title, a quiet author (or
    site) line, the post, then the page's other regions and footer; the header
    is reduced to the site name. The first paint of a scripted visit is already
    that column (`@media (scripting: enabled)` hides the header).
  - `assets/gala-reader-v1.js`, linked only on book pages (and not the pages
    script there), pages the post by CSS columns in a fixed-height screen:
    footer line (Page N of M, a percentage), a top line with the way home and a
    Menu button, a menu (site, contents, text size, Paper or Dark through the
    site's own colour mode), tap zones, keys, swipe, `#page-N`, the last page
    remembered, a one-time guide, and an end page with the footnotes, the next
    post, Comments, Subscribe, Terms, Privacy and the way home. Comments and
    Subscribe show the page's own sections with a Back to the story button.
  - Literata 400, 400 italic, 700 and 700 italic (Latin and Latin Extended,
    159,928 bytes of woff2, SIL Open Font License 1.1, from
    `@fontsource/literata` 5.3.1) is vendored under
    `src/core/assets/fonts/literata/` and written, with manifest rows, only for
    such sites.
  - The layouts' styles and Literata's `@font-face` rules are in their own
    stylesheet, `assets/gala-reader-v1.css`, written and linked only on book and
    library pages (and inline in a preview of one); a site of another
    composition has no trace of them, and its base stylesheet is byte-identical
    to 4.31.0's.
  - Seventeen new sentences in every catalog (`reader*Label`, `readerGuide*`).
  - `scripts/scaffold-theme.mjs` knows the `storybook` identity.
  - **The library.** The Reader composition's home page and every post listing
    (tag, series, archive year, author, `/page/N/`) are one screen, with no
    scrolling: the site name and description, Collections and View buttons, the
    shelf's heading and count, five rows (or six covers, three by two) and a
    footer line "‹ Page 1 of 2 ›". A row is a link to the post with a small
    cover (the pipeline's 320 wide file, in grey, or a typeset one), the title,
    the first tag and reading time, and the reader's state on this device: a
    percentage, "Read" at the last page, or "New" for a post of the last 14 days
    never opened. The reading view now stores each post's furthest page
    (`gala:reader:progress:v1:<path>`). The arrows, keys and swipe move one
    screen and, past the first or last, follow the listing's own previous or
    next page. Collections lists every tag and series with its count, then
    Search, About, Subscribe, Terms, Privacy and the site credit; View chooses
    List or Covers and Paper or Dark. Without a script the page is a plain
    scrolling list with the pagination and the footer. The script is
    `assets/gala-library-v1.js` (a second file, linked only on those pages; it
    brings Literata too) with eight more sentences in every catalog. The Listen
    playlist is not on a library home.

## [4.31.0] - 2026-12-22

### Added

- **Page breaks.** A fence with the info word `pagebreak` and an empty body
  marks where a long post turns a page. It is stored as one empty
  `<figure class="g-pagebreak" data-gala-block="pagebreak">`; a fence with any
  body stays a code block, and `canvasBlockProblem` gives the new reason
  `not-empty`. The render policy catalog lists it (the policy identity changes).
  The post stays in one document: feeds and email show the marker as a rule, and
  `llms` text, the search index and reading time are unchanged. A page that
  holds a marker links `assets/gala-pages-v1.js` (written once, in the manifest,
  its sentences as `data-*` attributes of its own tag; the interactive preview
  inlines it too). The script splits the post at the markers into pages, shows
  one, and turns by a Previous and a Next button, the arrow keys, a swipe and
  `#page-N`; a link, a footnote or the contents list that points into a hidden
  page opens it; browser find-in-page reaches hidden pages; printing shows every
  page; a failure leaves the whole post visible. Without the script the marker
  is a quiet rule. The sentences are the existing `previousPageLabel`,
  `nextPageLabel` and `pageStatusLabel`, so no catalog changes. Styling is by
  structure in the base layer; the styling contract is unchanged. The canvas
  specification and the README describe the block.

### Fixed

- **Dependency advisories.** `sanitize-html` 2.18.2 (GHSA-8g6g-w2rq-xcmc),
  `parse5` 8.1.1 (GHSA-wp8c-jm64-5g84) and `domutils` 4.1.0 for every copy, with
  `posthtml-parser` 0.13.2 under Eleventy's `posthtml` (GHSA-42h4-gpjh-8xhf,
  GHSA-67qx-9g9r-35qr, GHSA-qx47-vpjg-465w, GHSA-f3vc-4w2g-4762,
  GHSA-5pwf-qwq7-cwxj, GHSA-pvqx-4ghw-x6gp)). The render policy's recorded
  sanitizer version moves to 2.18.2.

## [4.30.3] - 2026-12-17

### Fixed

- **The 404 page is styled at the hosting origin too.** A site under a path of
  its domain (files at the root) serves one `404.html` for any missing path, at
  the public address and at the hosting origin. Since 4.30.1 it names every
  stylesheet, script and image by its absolute public URL (no relative prefix is
  right at an unknown depth), and its own policy allowed only `'self'`, so at
  the hosting origin the browser blocked all of them and the page showed
  unstyled. That page's policy now also admits the public origin for the four
  kinds of resource it loads (`style-src`, `script-src`, `img-src`, `font-src`,
  and `connect-src` for the search index). No other page's policy changes, and
  sites without a path are byte-identical to before.
- Personal composition (theme Minimal): the "On this page" rail started level
  with the first line of the post, which sits below a tall head (title,
  description, byline, summary), so it began near the bottom of the first
  screen. A post without a cover now places its head in the same grid, and the
  rail starts beside the title and stays sticky down the post. A post with a
  full-width cover keeps the rail beside the body, below the cover. Phones keep
  the in-post fold. The real browser layout check now measures the rail against
  the title and the first paragraph on a post shaped like a real one, at 1280
  and 1600 px.

## [4.30.2] - 2026-12-17

### Fixed

- **The ads script list works at the hosting origin.** A site with ads under a
  path of its domain (files at the root) loads its scripts through a data block
  that the inline loader reads. Its entries stayed root-relative
  (`/blog/assets/…`) and 404ed at the origin. They are now relative to the page,
  and absolute on the public base on the error page, like every other URL. The
  loader and its hash are unchanged; sites without a path are byte-identical to
  before.
- Personal composition (theme Minimal): the "On this page" rail sat in the right
  column since 4.30.1. It is back in the left column, beside the top of the
  post, and stays sticky. Phones keep the in-post fold. In the page it comes
  before the post, as in the Editorial and Developer layouts. The real browser
  layout check now asserts the rail is left of the post, aligned with its top,
  and sticky.

## [4.30.1] - 2026-12-17

### Fixed

- **A site under a path works at its public address and at its origin.** When
  `baseUrl` carries a path and `basePath` is `/` (`https://jo4.io/blog/`, files
  at the artifact root, a proxy maps `/blog` onto them), every same-site URL a
  browser resolves (stylesheets, scripts, images, icon, feed link, page links,
  the search index) is written relative to its page (`./assets/…`,
  `../assets/…`) instead of `/blog/assets/…`, so the same files also work at
  `https://owner.github.io/repo/`. The canonical link, `hreflang` alternates,
  `og:*`, JSON-LD, sitemap, feeds and the error page stay absolute on the public
  base. The search script places each hit under the mount it runs at
  (`data-search-base`). Sites without a path in `baseUrl`, or with a non-root
  `basePath`, are byte-identical to before.
- Personal composition (theme Minimal): the "On this page" rail was drawn in a
  second grid after the post and tags. It now shares the article grid and sits
  beside the top of the post on wide screens; phones keep the in-post fold.

## [4.30.0] - 2026-12-15

### Added

- **Social-only title and description, a share URL and one frame per post
  (schemas 3.64.0).** A post's `social.title` and `social.description` replace
  `seo.title` and the description in `og:title`, `twitter:title`,
  `og:description` and `twitter:description` only; `<title>`, the meta
  description, JSON-LD, feeds, the sitemap, `llms.txt` and the search index do
  not change. `social.shareUrl` is what every share target shares, copy-link and
  native share included (the copy-link button gains `data-share-url` only then);
  the canonical link and `og:url` never use it. A post's `embed` renders one
  `iframe` (`loading="lazy"`,
  `referrerpolicy="strict-origin-when-cross-origin"`,
  `sandbox="allow-scripts allow-same-origin allow-popups"`, its own `width` and
  `height`, `max-width: 100%`) after the body and before the end-of-post action,
  in a `figure[data-gala-embed]` that adds no class to the styling contract,
  only when the origin of `embed.url` (scheme, host and port, compared whole) is
  in `publication.embeds.allowedOrigins`; otherwise nothing renders and the
  manifest carries one `EMBED_ORIGIN_NOT_ALLOWED` warning at the post. The CSP
  `frame-src` of a site with `embeds` gains exactly those origins; a site
  without is byte-identical, and the render policy identity does not change. The
  members are checked here and kept out of the schema validation until the pin
  reaches 3.64.0 (`internal/reader-extras.js`, `internal/forward-compat.js`).
- **Google AdSense auto ads, behind the reader's consent (schemas 3.64.0).**
  `modules.ads.config` (`provider: "google-adsense"`, `publisherId` `ca-pub-`
  and 16 digits) adds the AdSense loader, exactly as Google documents it
  (`async`, `crossorigin="anonymous"`, from `pagead2.googlesyndication.com`), to
  every page except the 404 and the other notice pages. No ad units are placed:
  auto ads place themselves. The loader is added by the consent script only
  after the reader accepts, with the same banner and the same stored choice as
  analytics (one question for both; a site with only ads gets the banner too). A
  declined or undecided reader never loads it, and a Global Privacy Control
  signal counts as a decline. The Privacy page says what loads. The banner
  sentence and the accept label are in the page's language (three new messages
  in every catalog: `consentAcceptAllLabel`, `consentAdsText`,
  `consentAdsAnalyticsText`). The build also writes `ads.txt` at the artifact
  root with `google.com, pub-<digits>, DIRECT, f08c47fec0942fa0`
  (<https://support.google.com/adsense/answer/12171612>). Crawlers read it only
  at the root of the domain, so a site whose base URL has a path gets one
  `ADS_TXT_NOT_AT_DOMAIN_ROOT` warning and the owner must place that line at
  `https://<host>/ads.txt` themselves.
- **A strict Content-Security-Policy for a site with ads, so the ads can show.**
  Google supports only a strict policy for AdSense, because the hosts its ad
  code loads from change over time
  (<https://support.google.com/adsense/answer/16283098>). A static page cannot
  carry a per-reader nonce, so a site with ads uses the hash-based form for
  static pages (<https://web.dev/articles/strict-csp>): `script-src` is the
  SHA-256 of one small inline loader plus `'strict-dynamic'`, with
  `'unsafe-eval'` (in the policy Google documents for AdSense) and the fallbacks
  `https:` and `'unsafe-inline'` that browsers with `'strict-dynamic'` ignore.
  The loader (`internal/ads/script-loader.js`) creates the page's own scripts in
  their order, so the site's features work as before, and the consent script
  adds the AdSense loader after the reader accepts; scripts a trusted script
  creates are trusted. `frame-src` and `connect-src` gain `https:`, `img-src`
  gains `https:` and `data:`, and `style-src-attr 'unsafe-inline'` lets ads set
  style attributes on the elements they place (`style-src` itself stays
  `'self'`). `object-src`, `base-uri` and `default-src` stay `'none'`. A site
  without ads is byte-identical, pages and policy, and the render policy
  identity does not change. Checked by hand in Chromium with a fake publisher id
  (`scripts/manual-ads-csp-check.mjs`): the site's own scripts, theme switch,
  search and diagram viewer work and the AdSense loader and its follow-up
  scripts, frames and requests load with no violation, where the first policy of
  this release blocked ad frames, ad images and ad requests. A real ad being
  served needs a real, approved publisher account and cannot be proven without
  one.

## [4.29.0] - 2026-12-06

### Added

- **A `generator` meta tag on every page.** The head now carries
  `<meta name="generator" content="Eleventy (Galascribe)">`. The renderer is
  built on Eleventy, and Eleventy's community list of sites
  (11ty/11ty-community) and its leaderboards admit a site only when `Eleventy`
  appears in that attribute; a Galascribe site can now be listed there. Exported
  as `GENERATOR_META_CONTENT` from `document-shell.js`.

## [4.28.0] - 2026-12-06

### Added

- **Five canvas blocks.** `steps` (a how-to as a numbered timeline), `stats`
  (two to four headline numbers), `compare` (two options side by side) and `cta`
  (one call to action, its `url` under the end-of-post `link` rule) are new
  fences; `callout` is the GitHub alert block quote (`> [!NOTE]`, `[!TIP]`,
  `[!IMPORTANT]`, `[!WARNING]`, `[!CAUTION]`), drawn with an icon and a label,
  and any quote that does not match the rule stays an ordinary quote. A
  malformed fence stays a code block. The render policy catalog lists them (the
  policy identity changes) and the sanitizer admits `data-gala-callout` on
  `figure` with the five kinds. Five labels (`calloutNoteLabel`,
  `calloutTipLabel`, `calloutImportantLabel`, `calloutWarningLabel`,
  `calloutCautionLabel`) are in every catalog; the translations other than
  English are machine translations. Styling is by structure in the base layer;
  the styling contract is unchanged.

## [4.27.0] - 2026-12-06

### Added

- **Standalone mode.** `renderPublication` takes `options.standalone` (boolean).
  When `true`, the interactions module is treated as absent (no interactions,
  counts, signals or audience script, no origin attributes), a `galascribe`
  newsletter and the contact form are off, the footer attribution link is off,
  the Content-Security-Policy `connect-src` names no Galascribe origin, and the
  policy pages' fixed section becomes a neutral "About this site" section with
  no Galascribe claim, link or support address. Absent or `false` renders
  byte-for-byte as before; a non-boolean throws `RenderOptionsError`.
  `RenderOptions` in `types/index.d.ts` gains `standalone`. The package also
  exports `STANDALONE_RENDER_SUPPORTED` (`true`), so a caller can refuse a
  standalone build on a template without it.
- **Mermaid diagram block.** A fenced block with the info string `mermaid`
  becomes a diagram drawn at build time (`beautiful-mermaid` 1.1.3, pure
  JavaScript, no script for the reader): flowchart, sequence, state, class,
  entity-relationship and `xychart` sources. Each diagram is written as a light
  and a dark SVG at `assets/media/<sha256>/diagram-light.svg` and
  `diagram-dark.svg` (one `image/svg+xml` manifest row each, at most 100 per
  publication), after every `@import` is removed and the font replaced by a
  system stack; an SVG that still holds a script, an external reference or
  anything else the checks name is not used. Anything the renderer cannot draw
  (`gantt`, `pie`, an empty fence, a source over 20 000 characters) stays a code
  block and never fails the build. An `accTitle:` line becomes the alt; a new
  `diagramAlt` message ("Diagram") is in every catalog. Feeds and email carry
  the source as a code block; `llms-full.txt` a fenced `mermaid` block. The
  preview takes an optional `renderDiagram` and otherwise shows the code block.
  The block catalog in `contracts/render-policy.jcs` lists it, so the render
  policy identity changes.
- **Diagram reasons and renderer entry point.**
  `diagnoseDiagram(source, renderDiagram)` and `diagramSourceProblem(source)`
  (from `./preview`, still free of the renderer) say why a `mermaid` block stays
  code: `unsupported-type`, `syntax`, `web-address`, `unsafe-content`,
  `too-large`, `too-long`, `control-character` or `empty`. The Mermaid renderer
  is the third package entry point, `@rathnasgala2/template/diagram-renderer`
  (`renderDiagram`), so the App can load it on demand in a browser. The README
  says plainly what a diagram cannot contain and why (a web address anywhere,
  label text included).
- **Diagram viewer.** A drawn diagram is now two links to its own SVG files (a
  tap works with no script). On a page with a diagram only, the new
  `assets/gala-diagram-v1.js` adds an expand button and opens the diagram in a
  full-viewport native dialog that pans and zooms like a canvas (drag, pinch,
  wheel, Ctrl or Meta wheel, double tap, keys, momentum, reduced-motion safe); a
  wide diagram opens at readable size at its start. Five new messages
  (`diagramOpenLabel`, `diagramCloseLabel`, `diagramZoomInLabel`,
  `diagramZoomOutLabel`, `diagramFitLabel`) are in every catalog; the 57
  non-English translations are machine translations and have not had a
  native-level review. The script creates no new class (its dialog is
  `dialog.g-diagram`, styled by structure), so the published styling contract is
  unchanged.

## [4.26.0] - 2026-12-05

### Added

- **A renamed author's former addresses redirect to the current author page.**
  Each author's optional `formerNames` (earlier display names, newest last, at
  most 20, validated by the schema like every other build-input field) become
  redirect documents at the old `/authors/` slug, the same manifest redirects a
  post's redirects produce, so they are in no sitemap, feed or search index. A
  slug another author or page already has is never redirected. Needs
  `@rathnasgala2/schemas` 3.61.0.
- **Each section heading of a page ends with a small `#` link** to its own
  address, named after the section in the page's language (a new
  `headingLinkLabel` in every catalog). It shows on hover and keyboard focus and
  always on touch screens at 44px. It is added only to the page form of a body,
  so feeds, the email fragment, the search index and the contents list never
  carry it.

### Changed

- On a touch screen the brand link and the header buttons (menu, search,
  appearance) reach 44px like the other stand-alone links; a mouse layout keeps
  its sizes.
- Six translations of the section link label now use the terms their catalogs
  already use (`bn`, `bs`, `is`, `sq`, `he`, `ko`).
- The schemas pin moves to 3.61.0.

### Open points before release

- **`headingLinkLabel` ("Link to this section") is a first translation in every
  catalog.** These languages were not confirmed by a native-level review and
  should be, before or soon after release: `ka` (the word used for "section" may
  read as "department"), `ne`, `mr`, `ta`, `te`, `kn`, `ml`, `hy`, `kk`, `az`,
  `mk`, `uz`.

## [4.25.1] - 2026-12-05

### Fixed

- **Content below the fold keeps its contrast.** The scroll reveal (`g-reveal`)
  started at 15% opacity, so every card, panel, author card and code block a
  reader had not yet scrolled to sat at about 1.3 to 1 against the page;
  Lighthouse's colour-contrast check failed every published site on it. The
  reveal now only moves and scales the content into place.
- **The pager's inactive "Previous" and "Next"** use `--gala-color-text-muted`
  instead of `--gala-color-text-faint` (3.13 to 1 on a light theme).

## [4.25.0] - 2026-12-05

### Changed

- **A post's date is the reader's own calendar day.** Every date the renderer
  prints in a `<time datetime>` carries `data-gala-date`; in the reader's
  browser the site script rewrites it to the reader's local day, in the page
  language and the same shape. The build still writes the UTC day, which is what
  a crawler and a browser without scripts get.
- **A site with no brand mark gets a tab icon.** A small generated SVG of the
  header's initials on a rounded square is written to
  `assets/gala-site-icon-v1.svg` and linked with `rel="icon"`.
- **"Read the post".** The featured card's English button no longer says "Read
  the essay".
- **No bare "0 0".** A post card or header shows a like or comment count only
  once it is 1 or more.
- **Bigger tap targets on a phone.** Breadcrumb links, the Archive link, card
  titles and the search button reach 44 px on a touch screen; a mouse sees no
  change.

### Security

- **Tooling advisories cleared.** The overrides now pin cross-spawn 7.1.2,
  minimatch 11.0.8, tar 8.0.5 and ws 8.23.1, which clears the 28 advisories
  `npm audit` reported against the development tooling on 5 December 2026. No
  rendering dependency moved, so the render policy is unchanged.

## [4.24.0] - 2026-11-30

### Changed

- **Footer credit carries the house line.** The footer credit link now reads
  "Own your audience instead of renting it. Galascribe", and its accessible name
  opens with the same line. The line is English in every chrome language on
  purpose. Sites with the credit switched off
  (`appearance.attribution.showMadeWith: false`) are unchanged.

### Security

- The development-only `glob` override moves from 14.0.3 to 14.0.6
  (GHSA-qxr8-q827-836c). Nothing in the published package changes.

### Internal

- The layout check also measures a 320-pixel-wide phone.

## [4.23.0] - 2026-11-28

### Added

- **Footnotes.** `[^1]` with its definition renders a numbered reference and a
  closing list with back-links (markdown-it-footnote 4.0.0). The render policy
  admits `section.g-footnotes` and the `fn-N` / `fnref-N` ids on `li` / `a`,
  nothing wider, so `contracts/render-policy.jcs` and its identity change:
  bodies rendered under the old policy need re-rendering.
- **"Prefer email? Subscribe" beside Follow.** Where an author Follow control
  shows and the site has a newsletter, a short link next to it goes to the
  sign-up page (nothing when the newsletter is off).

- **Team badge on comments.** A comment whose view says `byTeam: true` (schemas
  3.58.0) shows a small "Team" badge beside the commenter's name at every reply
  level, read aloud as "from this site's team"; removed comments show none. Both
  sentences are in every chrome language.

### Changed

- **"Save for later" is opt-in.** `interactionsConfig.savedPosts` (schemas
  3.58.0, optional boolean) turns on the control beside the share buttons;
  absent or `false` leaves the control out, and a share group with nothing in it
  is not rendered at all. Sites that relied on the control being always there
  set it to `true`. The build now develops and tests against schemas 3.58.0.

### Fixed

- **The 404 page links to all posts.** Beside "Return to the home page" it
  offers "Browse all posts" (the archive) when the site has one, in every chrome
  language. Search stays the header's own button.
- **Footer and byline links are easy to tap.** On a touch screen the footer
  links, the legal links, the byline and author-name links reach 44px high;
  desktop layout and links inside running text are unchanged.

## [4.22.0] - 2026-11-27

### Added

- **IndexNow key file.** Every site serves `<publication id>.txt` under its base
  (the publication id plus a newline, `text/plain; charset=utf-8`), so
  Galascribe can submit changed URLs to the IndexNow search engines after a
  publish. It is a manifest asset, in no sitemap, search index, feed or
  `llms.txt`.

## [4.21.1] - 2026-11-26

### Fixed

- **A button inside the post body keeps its own colours.** The prose link rules
  (colour, underline, `:visited`, `:hover`) no longer match a `g-btn`, so the
  action block's link button and the newsletter panel's Subscribe button read
  with their button text colour instead of the link colour.
- **A quote's caption lines up with its text.** The quote figure now carries the
  quote's inline-start border and padding, so the caption (and the photo) start
  where the quote text starts in every theme; a centred theme centres the
  caption too.

## [4.21.0] - 2026-11-26

### Added

- **An action under each post.** `publication.postAction` (and a post's own
  front-matter `action`, with `kind: "none"` to hide it) puts one action after
  the post's body: `follow` (the Follow control for the first author),
  `newsletter` (the newsletter panel moves into the block and is not repeated at
  the end of the page; `heading` and `text` replace its title and text) or
  `link` (one `g-btn` link to an `https://` URL or a site path). It is off until
  chosen, is an `aside[data-gala-action]` with no new class, appears on articles
  only and not in feeds, `llms.txt`, `llms-full.txt`, the search index or
  per-article Markdown. The newsletter email's full-post fragment ends with the
  `link` kind as a button-style link and carries no other kind. A kind that
  cannot show (follow with follows off or no author, newsletter with none)
  renders nothing and adds a `POST_ACTION_UNAVAILABLE` warning finding to the
  manifest (`policyResult` `pass-with-warnings`). Needs `@rathnasgala2/schemas`
  3.56.0 to validate the members.
- **A public follower count.** With
  `interactions-config.follows.publicCount: true` every Follow control carries
  `data-follow-count-public` and the script also reads the follow state without
  a token to show the API's bucketed `publicFollowers` ("20+ followers", hidden
  at 0). The team still sees the exact count, and a dropped session no longer
  hides the public figure. The interactive preview simulates a "20+" count.
  Needs the API's `publicFollowers` and schemas 3.56.0; a site without the
  setting renders and behaves as before.

- **Quote block.** A fenced block with the info string `quote` (`text`, `name`;
  optional `role`, `url`, `photo`) renders a testimonial as `figure.g-quote`:
  the quote, then the person's name (linked when `url` is set), role and a round
  photo resolved like a video poster. A malformed block stays a code block. No
  structured data is added; feeds, email fragments and `llms-full.txt` carry the
  plain figure (text and a "— name, role" line). The block catalog in
  `contracts/render-policy.jcs` lists it, so the render policy identity changes.
  Base-layer styling only, no new public class.

## [4.20.0] - 2026-11-23

### Added

- **Summary and questions on an article.** An article's optional `summary`
  (plain text, 1 to 500 characters) renders as a "Summary" box under the title
  block, above the body. Its optional `faq` (1 to 20 pairs of `question` and
  `answer`, plain text, line feeds in an answer start a new paragraph) renders
  as a "Questions and answers" section after the body, before the tags and the
  closing blocks, as visible text, and adds a `FAQPage` node to the page's
  JSON-LD whose strings equal the visible ones. An article without either field
  renders byte for byte as before. The summary is not a description fallback and
  is not added to feeds, `llms.txt` or per-article Markdown. Both headings are
  translated in every message catalog. The blocks add no class, so the styling
  contract and every published theme stay valid. Needs `@rathnasgala2/schemas`
  3.55.0 to validate the two fields.

## [4.19.1] - 2026-11-22

### Fixed

- **A podcast cover that cannot be decoded no longer stops the site.** A PNG or
  JPEG cover whose header is fine but whose image data is truncated or corrupt
  made the media pipeline throw and failed the whole build. The build now turns
  the podcast feed off for that run: no `/feed/podcast.xml`, no feed
  `<link rel="alternate">`, no cover asset; the site (Listen included) renders
  byte for byte as with `podcast.enabled: false`. The manifest records one
  warning finding, `PODCAST_COVER_UNUSABLE`, and `policyResult` is
  `pass-with-warnings`. Every other cover failure (missing file, digest
  mismatch, not a PNG or JPEG, not square, outside 1400 to 3000 pixels) still
  fails the build, as does a cover file that another image of the site shares.

## [4.19.0] - 2026-11-22

### Added

- **Poll block.** A fenced `poll` block (`id`, `question`, `option1` to
  `option6`) renders as `figure.g-poll` with the question and the options as a
  plain list (the page without scripts, the feeds and the newsletter email show
  it). With the interactions module on, the interactions script turns the list
  into option buttons, reads the page's polls once
  (`GET .../contents/{contentId}/polls`), and a signed-in reader's click sends
  `PUT .../polls/{pollId}/vote` with `{option}`, then shows each option's
  percentage and the total; the reader may change the vote. A signed-out reader
  is sent to sign in as a like does; a failure leaves the list and is announced.
  The render policy gains the `poll` block, `figure[data-gala-poll]` and
  `li[data-gala-option]`; the base layer styles the poll with tokens; the
  interactive preview simulates the read and the vote; four new sentences are in
  every message catalog.
- **Podcast feed.** With Listen live and `publication.listen.podcast` enabled,
  `/feed/podcast.xml` (RSS 2.0 with the iTunes namespace) lists the published,
  indexable articles that have Listen audio, newest first, and every page links
  it. The cover must be a square PNG or JPEG of 1400 to 3000 pixels, else the
  build fails before anything is written. The member is validated by the
  template and kept out of the schema validation until the pin reaches the
  schemas release that adds it.

## [4.18.0] - 2026-11-17

### Added

- **Language sections are full mirrors of the site.** `/<lang>/` is that
  language's home, built by the same home builder as `/`, and tags, series,
  archive (with years) and author pages are generated under it from that
  language's articles only. Every listing link, breadcrumb, pager, related card
  and the brand on a section page resolves to the section counterpart when it
  exists. Section navigation takes system-route labels from the page language's
  catalog (new `aboutLinkLabel` key) and points at the section pages. The
  language switcher links the same page in the other language. Mirrored listing
  pages carry reciprocal `hreflang` and `x-default`, and the sitemap carries the
  matching alternates. A translation whose `translationOf` is `tags`, `series`,
  `archive`, `authors` or `page` now fails the build
  (`LANGUAGE_SEGMENT_CONFLICT`). On a section-language article, previous/next,
  "Keep reading" and the series box draw from that language's articles only.
- **Remembered language.** On sites with language sections, clicking a language
  chip stores the choice (`gala:language:v1`) and every page then moves to its
  same-origin alternate in that language, keeping search and hash
  (`assets/gala-language-v1.js`, about 1 KB, loop-guarded, inert without
  JavaScript or storage). Sites without translations are byte-for-byte
  unchanged.

### Fixed

- The language switcher and language chips rendered as glued uppercase text
  under every theme. The switcher is now a segmented control with a marked
  current language, and meta-row chips are quiet gapped pills. The header
  switcher hides under 360px; the footer one remains.
- The article share row and section heads wrap instead of forcing the page wider
  than a phone screen (twelve share targets; long translated "more" labels).

## [4.17.0] - 2026-11-07

### Added

- **One sharing list.** The article share group gains a `threads` network
  (`https://www.threads.net/intent/post?text=<title URL>`, Simple Icons mark,
  label "Threads"), placed after Bluesky. When the build input's
  `publication.sharing.reddit.community` is non-empty the Reddit link opens
  `https://www.reddit.com/r/<community>/submit?...`, else the plain submit page;
  when `publication.sharing.x.via` is non-empty the X intent gains
  `&via=<handle>`. A build input with no `sharing` member still renders
  `["copy-link"]`, and a `targets` list is used as given (the toolchain resolves
  it). The `ShareTarget` and `sharing` types carry the new members; the schemas
  pin is unchanged and moves in a later round (schemas 3.44.0).

## [4.16.0] - 2026-11-06

### Added

- **Reading signals for Today.** Article pages of a site with the interactions
  module now also load `assets/gala-signals-v1.js` (`defer`,
  `data-gala-signals-script`, read from
  `src/modules/interactions/browser/gala-signals.js`, a manifest asset beside
  the interactions script). For a reader who holds the site's reader session
  (the same `localStorage` token the interactions and audience scripts keep) it
  batches a view, the deepest scroll reached (25/50/75/100) and the visible
  seconds into `POST <apiOrigin>/v2/reader/signals` with the bearer token: one
  envelope every 15 s while there is something to say and one more (`keepalive`)
  when the page is hidden or left. An address carrying `?gala-item=<id>` adds
  the Today open. A visitor sends nothing; a 401/403/404 (no consent, Today off,
  a lost token) stops the page and keeps the site quiet for an hour. The page
  never shows anything for it.
- The interactive preview inlines the new script like the others
  (`preview-scripts-data.js` regenerated).

### Changed

- The rendered markup differs from 4.15.0 only by the one `<script>` tag on
  article pages with the interactions root. The render policy, its identity,
  `contracts/render-policy.jcs` and the styling contract are unchanged, so
  themes need no rebuild.

## [4.15.0] - 2026-11-04

### Changed

- **No empty box when a post has no cover.** The base stylesheet
  (`assets/gala-base-v1.css`) now hides the cover placeholder
  (`.g-card-placeholder`), collapses the featured hero to one full-width text
  column when its media slot holds only the placeholder, and makes a row card
  single-column when its media is the placeholder. Cards stay compact. The three
  rules use `:has()`; a browser without `:has()` still shows the old box.
- The rendered markup is byte-identical to 4.14.0 (the placeholder elements are
  still emitted; only the stylesheet changed), so site bytes equal 4.14.0 apart
  from the stylesheet and the version string. The article page is unchanged.
- The render policy is unchanged (no sanitizer, Markdown or CSP change), so its
  identity and `contracts/render-policy.jcs` are unchanged. The styling contract
  is unchanged: `catalogDigest` stays
  `sha256:4afdcb555d21fc205ab332a9e8996a09e1eb607053353c399eb070d0f0525f29`, so
  themes need no rebuild.

## [4.14.0] - 2026-11-03

### Added

- **Fenced blocks** (`video`, `bookmark`, `file`): a fenced code block with one
  of those info strings and a well-formed `key: value` body becomes a card; a
  malformed block stays an ordinary code block. `video` (`provider` youtube or
  vimeo, `id`, `title`, optional `poster`) is a link card to the watch page;
  `bookmark` (`url`, `title`, optional `description`, `site`) is a text link
  card; `file` (`path`, `title`, optional `description`) is a PDF download card.
  The grammar is in the README ("Fenced blocks") and in the published render
  policy (`fencedBlocks`). Cards use the new `g-video`, `g-bookmark`, `g-file`,
  `g-block*` and `g-video__frame` classes of the base layer, existing tokens
  only; no token is added to the styling contract, so themes need no change.
- **Click to play.** `assets/gala-video-v1.js`, loaded only on a page that holds
  a video card, swaps the card for one `<iframe>` from `youtube-nocookie.com` or
  `player.vimeo.com` after a tap. The page loads nothing from either provider
  before that.
- **PDF files.** A `file` block's PDF (a `content[].media[]` entry of
  `mediaType` `application/pdf`, at most 10 MiB, `%PDF-` signature) is emitted
  once at `assets/files/<name>.<hash8>.pdf` with one manifest row
  (`application/octet-stream`: the manifest schema pinned here has no PDF
  member). Until schemas 3.32.0 is pinned the template checks the PDF entry
  itself and leaves it out of the schema validation.
- **Galleries.** Two or more adjacent image-only paragraphs are wrapped at
  render time in `<div class="g-gallery" data-count="N">` (a grid; one column
  under 480 px). The stored body, the first-body-image choice, feeds, search
  index and `llms` files are unchanged.
- **Recommendations.** `publication.recommendations` (at most 24 of
  `{url, title, description?, addedOn?}`, validated by the template as well as
  by the schema) renders a "Recommended by <site>" section on the About page and
  publishes `/.well-known/recommendations.json` as a bare array of
  `{url, created_at, updated_at}`.
- **Comment extras** in `gala-interactions.js`: with
  `interactions-config.comments.likes: true`, a Like button per comment that
  carries `likeCount` (signed-in readers; optimistic count;
  `PUT`/`DELETE /v2/public/comments/{id}/like`); a "Pinned" badge and
  pinned-first order for a comment with `pinned: true`; a Newest / Oldest
  control that requests `sort=`. The comments region now carries `data-labels`
  (the sentences above in the page's language) and, with likes on, the section
  carries `data-comment-likes="true"`.
- Twelve message keys in all 58 catalogs (`videoPlayLabel`, `videoOpenOnLabel`,
  `bookmarkReadOnLabel`, `fileDownloadLabel`, `recommendationsHeading`,
  `recommendationVisitLabel`, `commentLikeLabel`, `commentUnlikeLabel`,
  `commentPinnedLabel`, `commentSortLabel`, `commentSortNewestLabel`,
  `commentSortOldestLabel`), translated per language.
- Icons `play`, `file` and `download`.

### Changed

- **The render policy changes, so its identity changes.** The CSP gains
  `frame-src https://player.vimeo.com https://www.youtube-nocookie.com` (in the
  `<meta>` form and the complete header form); `figure` admits `class`,
  `data-gala-block` and `data-gala-video`, each only as part of one block; the
  published contract carries the block grammar. `contracts/render-policy.jcs` is
  regenerated.
- The interactive preview's policy allows frames from the same two hosts
  (previously `frame-src 'none'`), and runs the video script like a built page.
- `pageBody` takes the page's message catalog as an optional second argument.

### Compatibility

Existing content renders identically: a body without a block, a gallery or a
recommendation produces the same page markup as 4.13.1, apart from the CSP
`<meta>` (one new directive) and, on a page with comments on, the new
`data-labels` attribute on the comments region. Because the render-policy
identity changes (CSP, `figure` attributes, the block grammar), every consumer
that checks the identity (`publish-action`, the App's preview, the API) must pin
template 4.14.0 together; a body normalized by 4.13.1 is refused by 4.14.0 until
it is normalized again. Peer range and schemas pin are unchanged (`^3.26.0`);
the members schemas 3.32.0 adds (PDF media entries,
`publication.recommendations`, `comments.likes`) are validated here until that
pin.

## [4.13.1] - 2026-11-02

### Fixed

- The interactive preview no longer makes the page's three public reads on every
  re-render. The frame posts each successful `GET` (200, 64 KB or less) to its
  parent as `{type: 'gala-preview-cache', url, status: 200, body}`, and the new
  `options.preview.interactive.cache` (`{[url]: {status: 200, body}}`, keys
  under `apiOrigin + '/v2/public/'`, bodies at most 64 KB each and 1 MB
  together, else `PreviewInputError`) is served by the frame without touching
  the network. Expiry and eviction stay with the caller. The cache changes the
  data block only; published bytes and the policy are unchanged.
- The preview refuses the addresses the build's schemas refuse: a navigation
  `route` that is not a canonical route, a navigation `url`, social link `uri`
  (other than `mailto:` for type `email`), author link `uri` or link-mode
  newsletter `url` that is not `https://` without credentials (for example
  `javascript:`, `data:`, `file:` or `vbscript:`). `PreviewInputError` names the
  field and the scheme.

## [4.13.0] - 2026-11-02

### Added

- **`renderContentPreview(input, options)`** in
  `@rathnasgala2/template/preview`: one content record of any kind (article,
  page or edition) with its own layout. `renderArticlePreview` is now the same
  function and accepts any kind. Byte-identical to the built page with the
  preview options off.
- **`renderProfilePreview(input, options)`**: the About page at `profile.route`.
- **`renderPolicyPreview(input, { page }, options)`**: `/terms` or `/privacy`
  with the site's own text or the shipped default, and the template-owned
  Galascribe section. The default text is carried in a generated module
  (`scripts/generate-policy-defaults.mjs`).
- **`renderHomePreview(input, { language })`**: a non-default language's section
  home, page 1.
- **`renderContactPreview(input, options)`**: `/contact`, the optional
  `contact.md` intro and the form, only while `publication.contactForm` is
  enabled (`contactForm.intro` is a new optional input field).
- **`options.preview.interactive = { apiOrigin, liveBaseUrl?, scrollY?, viewer? }`**:
  the preview runs the page's own scripts in the App's sandboxed `srcdoc` frame
  (no `allow-same-origin`, no `allow-forms`). The built `assets/gala-*.js`
  scripts are inlined with their exact bytes (generated module
  `preview-scripts-data.js`), a template-owned runtime comes first in `<head>`
  (in-memory storage and cookies; `fetch`, `XMLHttpRequest` and `sendBeacon`
  wrapped so only `GET` of `<apiOrigin>/v2/public/` reads reach the network and
  every other request is simulated with the expected response shape and a
  "Preview only. Nothing was saved." toast; link clicks intercepted, never
  navigating the frame; sign-in, reload and external script injection
  neutralized; Listen audio from `liveBaseUrl`; scroll position posted to the
  parent and restored once; `viewer: 'reader'`, the default, seeds an in-memory
  "Preview reader" session so likes, comments and Follow work, `'visitor'` is
  anonymous and sign-in toasts "Sign-in isn't available in the preview"), and
  the Content-Security-Policy is built by the template with a `script-src` of
  SHA-256 hashes of exactly the inline scripts (no `'unsafe-inline'`,
  `'unsafe-eval'` or `'unsafe-hashes'`). Mutually exclusive with `omitScripts`,
  `inertLinks`, `contentSecurityPolicy` and `inlineStyles: false`.
- Four runtime-only messages (`previewNotSavedLabel`,
  `previewSignInUnavailableLabel`, `previewNotPublishedLabel`,
  `previewAudioUnavailableLabel`) in every locale catalog; they are never
  written into a built page.

Published bytes are unchanged.

## [4.12.0] - 2026-11-01

### Added

- **`renderHomePreview(input, options)`** in `@rathnasgala2/template/preview`,
  returning `{ html, title, route, warnings }`: the complete document of the
  site's home page (route `/`, page 1 of the listing), built by the same page
  assembly `renderPublication` builds it with. The input is the article
  preview's site sections plus `posts`, every post the home page lists (heroes
  resolve through `media`); the same five preview options apply, and with them
  off the document is byte-identical to the built `index.html`
  (`test/preview-parity.test.js`, including the pagination boundary).
  `previewLanguages` accepts either input.

## [4.11.0] - 2026-11-01

### Added

- **`@rathnasgala2/template/preview`**, a browser entry point (types in
  `types/preview.d.ts`). `renderArticlePreview(input, options)` returns
  `{ html, title, route, warnings }`: the complete document of one article page,
  built by the code `renderPublication` builds it with (not a second
  implementation), so with the preview options off it is byte-identical to the
  built page. The input maps to the build-input sections the page reads
  (publication, authors, navigation, appearance, modules, the post as Markdown
  or normalized HTML, the other posts for the pager, keep-reading cards, series
  and tags, `baseUrl`, `basePath`) plus the caller's already-resolved images
  (`media`, by repository path: URL, width, height, optional `srcset` files) and
  an optional theme. No file access, media pipeline, Eleventy or schema
  validator runs, and the import graph is checked to stay browser-safe.
  `options.preview` may change only: inline `<style>` for the stylesheet links
  (no Subresource Integrity), no `<script>` elements, a caller-supplied CSP
  `<meta>`, inert anchors (no `href`, `tabindex="-1"`) and a fixed resolved
  colour mode. The entry also exports `normalizeAuthoredMarkdown`,
  `loadMessagesFor` (one catalog per locale chunk), `previewLanguages`,
  `buildPaletteCss` (byte-identical to the built `gala-palette-*.css`),
  `BASE_LAYER_CSS` and `PreviewInputError`.

### Fixed

- Code inside a Markdown or markup fence now highlights the same in every build.
  Before, nested grammars loaded lazily, so the result depended on which fences
  ran earlier in the process.

### Changed

- **Browser-safe article page path.** No published byte changes. The
  article-page modules no longer import `node:` built-ins, Eleventy or the
  schemas package: SHA-256 is a pure module; the script, policy-text,
  render-policy-identity and Markdown-file readers moved to `*-node.js`
  siblings; fenced code is highlighted by statically imported Prism grammars
  (`prismjs` is now a direct dependency at the version already resolved); chrome
  catalogs can load one locale at a time; the per-page assembly lives in
  `site-render.js` and the outer document in `document-shell.js` (replacing the
  Nunjucks layout; Eleventy only writes files). `buildGeneratedPages` takes the
  message lookup and policy-text loader as options, and an `only` content id.
- The palette sheet derivation (`appearance/palette-derive.js`) no longer needs
  the schema validator; a build still checks the derived values against the
  token grammar. Styling-contract hooks sort without `Buffer`. No published byte
  changes.

## [4.10.0] - 2026-10-31

### Security

- **Render-policy revision.** `markdown-it` moves from 14.3.1 to 14.3.3 and
  `sanitize-html` from 2.17.7 to 2.18.1 (both exact pins). The render-policy
  digest changed with them (`contracts/render-policy.jcs` is regenerated):
  `sha256:9e00501941a2f62e6e2caf085942bd2aa1978275bcb450839a409850257ad9b6`
  becomes
  `sha256:b7f5e893edc9b98e6ce5e98c636e8f28401cc95d917689f59f073cf1e0617826`, so
  every build input's `renderPolicy` must be recomputed against this release.
  `RENDER_POLICY_VERSION` stays `2.0.0`.
- Closes GHSA-r7fv-28h4-cvq7 and GHSA-gfr2-rv44-r23c (markdown-it) and
  GHSA-x3q4-9hxx-gx8m and GHSA-cv27-6wvh-8x7j (sanitize-html). The four
  `audit-allowlist.json` exceptions are removed; the file is empty.
- The dev-tooling overrides `glob` 14.0.3 and `minimatch` 11.0.3 close
  GHSA-3g3m-2fjr-6pw4 and GHSA-g3hv-75wg-m249.
- Rendered output is byte-identical for every Markdown body in the test
  fixtures, every blog post and every theme SVG in the differential corpus. Two
  intended differences exist: a reference-definition label longer than 999 code
  points is no longer a definition (CommonMark limit, markdown-it 14.3.3), and
  `sanitize-html` now discards a `noscript` region to the browser's end of that
  element, so markup after an implied close no longer survives.

## [4.9.0] - 2026-10-30

### Added

- Follower count beside every Follow control, shown only to the site's team. The
  control ships a hidden count (users icon, text, and the hint "Only your site's
  team sees this" as a `title` and as visually hidden text). The audience script
  fills it from the optional `followers` member of the follow answer (GET, PUT
  and DELETE), updates every control for the author, and hides it again for an
  answer without a non-negative integer `followers`. Readers outside the team
  see the page unchanged. Two new strings (`followersCountLabel`,
  `followersTeamHint`) in all 58 chrome locales.

### Fixed

- The follower count is hidden again when the reader session is dropped (a 401
  on a follow read or write), so a signed-out device stops showing it.
- Listen: a page opened on `#listen` moves focus to Play all after the browser's
  own fragment jump, so keyboard and screen-reader users land on the playlist's
  first control.

## [4.8.0] - 2026-10-30

### Added

- Listen, audio versions of posts (schemas 3.26.0). With
  `publication.listen.enabled` and at least one published article carrying
  `listen` (`audio`, `durationSeconds`, `format`), the build is live: each
  published post's audio is copied as-is to
  `assets/listen/<slug>.<first 8 hex of sha256>.<ext>` with a manifest asset row
  (`audio/mpeg` or `audio/mp4`), every HTML page gets a top-bar Listen button (a
  button that opens the player on an article with audio, a link to the home
  playlist elsewhere), the config and message blobs, the UI `<template>` and
  `assets/gala-listen-v1.js`, an article with audio gets its track blob, and the
  home page gets a playlist section (after the intro, before the post list) with
  the tracks newest first. Not live means no audio, no script and the same bytes
  as before.
- The Listen strings in all 58 chrome locales (35 keys, `listen*`).
- `.g-listen*`, `.g-listen-nav*` and `.g-listen-list*` in the base layer: tokens
  only, `z-index: 55`, a bottom sheet at 480px and below, safe-area offsets,
  opacity-only motion under `prefers-reduced-motion`.
- `src/modules/interactions/browser/gala-listen.js`, the Listen browser script,
  emitted as `assets/gala-listen-v1.js` like the audience script.

### Changed

- Requires `@rathnasgala2/schemas` 3.26.0.
- A manifest included source (role `asset`) is listed for each Listen audio file
  the build copies.

## [4.7.0] - 2026-10-29

### Added

- `deleteDate` (schemas 3.25.0): a post whose `deleteDate` has come (UTC day of
  `buildEpoch`) leaves every listing, feed, sitemap, search index, `llms` file
  and `posts.json`; its route renders a noindex removed-post notice in the page
  language. One liveness predicate (`internal/liveness.js`) decides it for the
  whole build; each translation obeys its own date.
- `publication.listing.pageSize` (1 to 50, default 10) sets the page size of
  every listing.
- `publication.aiRights`: `robots.txt` with separate search/answer-bot and
  training-crawler groups (Google-Extended follows either), `noai, noimageai`
  robots meta when training is blocked, `/license.xml` (RSL 1.0), and an "AI
  use" section in `llms.txt`. Without `aiRights`, `robots.txt` is unchanged.
- `<route>index.md` per live indexable article (front matter subset plus the
  author's Markdown as written, read from the repository file and verified by
  its `sourceDigest`), `/posts.json`, `/version.json` and a noindex `/version/`
  page.
- Links in Prism edition pages carry `rel="nofollow"`, merged with existing
  `rel` values.

### Changed

- `llms.txt` lists `posts.json` under "Optional".
- Requires `@rathnasgala2/schemas` 3.25.0.
- Eleventy no longer reads a `---` fence at the start of a generated file as
  page data, so a generated Markdown file keeps its own front matter.

## [4.6.1] - 2026-10-28

### Fixed

- The renderer no longer fails with `entry._pages is not iterable` when the
  process working directory is only a string prefix of the work directory (cwd
  `/x/site`, work `/x/site-work`, which the publish toolchain's `--work` flag
  allows) or is the filesystem root. Eleventy cut such an absolute input path
  against the cwd with a bare `startsWith`, so no template matched its
  dependency-graph node. The adapter now hands Eleventy the input directory
  relative to the cwd; the output bytes are unchanged.

## [4.6.0] - 2026-10-27

### Added

- Share buttons: `publication.sharing.targets` (ordered; `copy-link`, `native`,
  `x`, `bluesky`, `linkedin`, `facebook`, `hacker-news`, `whatsapp`, `telegram`,
  `reddit`, `email`) sets what the article share group holds. Every target but
  `copy-link` and `native` is a plain link on the network's documented share URL
  (new tab, `rel="noopener noreferrer"`, "Share on X" names, title and canonical
  URL encoded) and works with JavaScript off; `native` is shown by the site
  script only where `navigator.share` exists. Bookmark stays last. A site
  without `sharing` (or with `["copy-link"]`) renders the same group as before,
  byte for byte; an empty list leaves Bookmark alone. Brand marks are added to
  the inline icon set (Simple Icons, CC0). `publication.sharing` is validated by
  `@rathnasgala2/schemas` 3.22.0.
- Public counts on post cards, the home cover story and article headers: when
  interactions are on and a `publicCounts` switch is true (and that kind of
  interaction is enabled), each carries an empty, hidden `g-counts` slot (end of
  the card's top row, the cover story's eyebrow row, the article's label row).
  Pages with a slot load the new `assets/gala-counts-v1.js`, which makes one
  batched request per page
  (`GET /v2/public/publications/{id}/interaction-counts?contentIds=`, at most 50
  ids) and fills the slots with the `PublicCount` figures the article already
  shows. No JavaScript, or any failure, leaves the page unchanged; no layout
  shift. A site with both switches off, or without interactions, renders exactly
  as before. `g-counts`/`g-count` are base-layer classes (tokens only), not new
  theme hooks.

- Author Follow control: `interactions-config.follows.enabled` (needs the
  interactions module; reactions and comments may be off) adds a hidden Follow
  control, keyed by the author's stable id, to the article byline, each author
  card and the author page. The new `assets/gala-audience-v1.js` (loaded only by
  pages with an audience element) reveals it, reads the state with `GET` when a
  reader token exists, follows with `PUT` and unfollows with `DELETE`, announces
  results and errors in a polite live region, and without a token starts the
  existing reader connect and resumes the follow after return. The interactions
  script leaves a return whose pending intent is a follow to the audience script
  and shows the reader as signed in on a `gala:reader-session` event. A site
  without `follows` renders the same bytes as before. New base-layer classes
  (`g-follow*`, `g-form*`, `g-field*`, `g-input`, `g-hp`, `g-sr-only`) read
  tokens only and are not published theme hooks. English and Tamil sentences.
  `interactions-config.follows` is validated by `@rathnasgala2/schemas` 3.22.0.

- Galascribe newsletter: `publication.newsletter.mode: "galascribe"` renders the
  newsletter panel with a Subscribe link to the App's
  `/t/newsletter/request/{publicationId}` page (the no-JavaScript path) and a
  hidden signup form (email field, `trap` honeypot, Subscribe) that
  `assets/gala-audience-v1.js` reveals in its place. Submitting posts
  `{email, trap}` to `POST .../newsletter-subscriptions`; every accepted answer
  reads "Check your inbox to confirm", `NEWSLETTER_FULL` and
  `NEWSLETTER_UNAVAILABLE` read "This newsletter isn't taking new subscribers
  right now.", and rate limit, bad address and outage have their own sentences.
  Link mode, with or without `mode: "link"`, is byte-identical. English and
  Tamil sentences.

- Contact page: `publication.contactForm.enabled` emits `/contact/` (page kind
  `policy`, titled "Contact", indexable, in the sitemap, in no feed, search
  index or `llms` file) with the optional `gala/theme-pages/contact.md` body as
  its intro (else a short default), a Contact link after Privacy in the footer's
  legal navigation, and a hidden form that `assets/gala-audience-v1.js` reveals
  (a `<noscript>` note says it needs JavaScript): name, email and message, plus
  Website and Phone per `contactForm.fields`, a `trap` honeypot and the elapsed
  time since page load. Field problems show inline; `CONTACT_FORM_UNAVAILABLE`
  and `RATE_LIMITED` have their own sentences. `/contact` is reserved while the
  form is on (`POLICY_ROUTE_CONFLICT`). The intro's source joins the manifest's
  included sources. English and Tamil sentences.

- Email fragments: with `publication.newsletter` in Galascribe mode and
  `emailContent: "full"`, each published post also gets
  `/_gala/email/<content id>.html`: a `noindex` document holding the post body
  as email-safe HTML (absolute links and images, the largest responsive image,
  `<pre><code>` blocks, inline styles only where a mail client needs them, no
  script, form, class or id). Fragments are in no sitemap, feed, search index or
  `llms` file and are listed in the artifact manifest as `asset` routes. The
  newsletter mode is validated by `@rathnasgala2/schemas` 3.22.0.

### Changed

- The `@rathnasgala2/schemas` peer range is `^3.22.0` and the lock installs
  3.22.0 exactly from the npm registry. 3.22.0 is the release that validates
  `publication.sharing`, the Galascribe newsletter mode and `emailContent`,
  `publication.contactForm`, and `follows` in the interactions config.

### Fixed

- The `email` share target is a `mailto:` link without `target="_blank"` or
  `rel`: opening it in a new tab left a blank tab behind once the mail client
  took over. The network targets are unchanged.

## [4.5.1] - 2026-10-27

### Fixed

- Language labels (chips, switcher, section heading) use the language's own name
  for its primary subtag ("English"), and the full-tag name ("American English")
  only when another language on the site shares that subtag.
- On a site with `translationOf`, a page uses the author's `localized[]` display
  name and biography for its own language (exact tag, else a unique primary
  subtag): byline, author card, footer, JSON-LD and `/<lang>/` cards. Author
  pages and every author link are unchanged. Sites without `translationOf` are
  untouched.

## [4.5.0] - 2026-10-27

### Added

- Language variants: an article may name the article it translates with
  `translationOf: <slug>`. A translation renders at `/<language>/<slug>`;
  listings show one card per group with language chips (`g-chip g-lang-chip`);
  article pages carry the chips and `hreflang` alternates plus `x-default`; each
  non-default language gets a `/<language>/` section, a header and footer
  switcher, and its own Atom and RSS feeds; the sitemap adds `xhtml:link`
  alternates. A slug or route equal to a language segment fails the build
  (`LANGUAGE_SEGMENT_CONFLICT`). Output is byte-identical for publications whose
  default language has no new catalog and that carry no `translationOf`. Needs
  `@rathnasgala2/schemas` 3.21.0 to validate the key.
- A `ta` (Tamil) chrome catalog with every key translated, with Intl dates and
  reading time. On a site with `translationOf`, each page renders its chrome in
  its own language's catalog. A publication whose `defaultLanguage` is `ta` now
  gets Tamil chrome site-wide, because a `ta` catalog exists. The styling
  contract is unchanged (`g-lang-chip` and `g-lang-switch` are not published
  hooks; they only add to the tag-chip classes).

## [4.4.2] - 2026-10-22

### Security

- Dependency refresh: `ip-address` updated to 10.7.4 for GHSA-rxp7-6hxx-x8q5.
  The stale `sprintf-js` audit exception is dropped, and the SBOM and license
  inventory are regenerated. No change to rendered output or the styling
  contract.

## [4.4.1] - 2026-10-22

### Fixed

- Header: one row at every width, in reading order brand, primary navigation,
  actions. The navigation now follows the brand (it no longer floats between the
  brand and the actions), the actions sit at the inline end, a long brand name
  truncates with an ellipsis, the search field collapses to its icon at 1100px
  and below, and the navigation moves into the menu at 960px and below. The
  markup order is the same for every composition profile.
- Footer: the grid has one track per rendered column (one to four), so a site
  with three columns no longer leaves an empty fourth track. The first column is
  wider only when it holds the brand text; an empty profile column takes no
  track.
- Footer: a long publication name no longer widens the footer past the viewport;
  the name truncates inside its column.
- Footer: the divider above the copyright line spans exactly the content box
  instead of overhanging it by the wrap's padding.
- Article: the heading block, byline and body share one left edge at every
  width, with or without the Contents rail.
- A series of one part reads "1 part" (was "1 parts"), and the tags index
  description reads "1 topic". Every count label was checked for the same
  mistake.

### Changed

- The footer credit is a link reading "Galascribe" (opens in a new tab; the
  accessible name is "Galascribe, opens in a new tab"). Its address carries
  `utm_source` (the site's full base URL), `utm_content=footer`,
  `utm_medium=site-promo`, `utm_campaign=implicit` and `utm_term` (the page's
  tags, comma-separated; empty when there are none). It replaces "Made with
  Galascribe". The styling contract is unchanged.

### Added

- `npm run layout:check` builds the test fixture site and measures the layout
  rules above in Chromium at 1440 and 390 pixels, light and dark. It is part of
  `npm run verify` and of CI. Development dependency: `playwright` 1.64.1.

## [4.4.0] - 2026-10-20

### Added

- Legal pages: every site carries `/terms` and `/privacy` (page kind `policy`).
  Each is the site's own text followed by a template-owned "Galascribe" section
  that the author's text never replaces. The pages are indexable and in the
  sitemap, and stay out of the search index, the feeds and
  `llms.txt`/`llms-full.txt`.
- `build-input.policies` (optional; schemas 3.16.0):
  `{terms: {title, body}, privacy: {title, body}}`, each `body` a
  `renderableBody`. The `title` is the page title and its one `<h1>`; the `body`
  is placed the way an article or page body is, with a leading `<h1>` that
  repeats the title dropped. Each body is verified like every other body before
  anything is written (`renderPolicy` identity, `bodyDigest`, re-sanitization
  idempotence; `RenderPolicyViolationError`), and an image in one fails the
  build closed (`MEDIA_REFERENCE_UNRESOLVED`). `policies` is validated in the
  module style (`validatePolicies`, built on `internal/module-shape.js`).
- Default policy text: when `policies` is absent the pages carry the English
  default the schemas package publishes as
  `@rathnasgala2/schemas/site-policy-defaults`
  (`{terms: {title, markdown}, privacy: {title, markdown}}`), rendered through
  this package's own `normalizeAuthoredMarkdown`. The renderer carries no copy
  of the text.
- The Galascribe section, computed from the build input: the site is published
  with Galascribe (Rathnas LLC) and Galascribe's Terms of Service and Privacy
  Policy (`https://app.galascribe.com/terms`, `/privacy`, the App's public
  origin) apply and are incorporated; the text above the section is described as
  the site author's only when `policies` is present, and as Galascribe's
  standard text (which the author can replace in Galascribe) when the shipped
  default renders; with reactions or comments on, that Galascribe provides them
  and processes what readers submit; with `modules.analytics`, the provider,
  that consent is required, the `_ga`/`_ga_*` cookies, the `gala.consent.v1`
  storage key, the "Privacy choices" control and the Global Privacy Control
  behaviour, otherwise that no analytics or advertising trackers load; and
  `support@galascribe.com` for Galascribe questions.
- A legal footer navigation (`nav.g-footer-legal`, `aria-label="Legal"`) with
  Terms, Privacy and, unless `appearance.attribution.showMadeWith` is `false`, a
  "Made with Galascribe" link to galascribe.com carrying a referral `utm_source`
  set to the site's host.
- Reader consent and the first gated tracker. A build input carrying
  `modules.analytics` (schemas 3.16.0: `provider.kind` `google-analytics-4`,
  `measurementId` `G-XXXX`, `consent.policy` `opt-in`) renders a consent banner
  (`aside.g-consent`, hidden until the script reveals it) after the footer of
  every HTML page, a script-revealed "Privacy choices" button in the legal
  footer navigation, and `assets/gala-consent-v1.js` (deferred, with a manifest
  asset row). Nothing from the provider loads until the reader accepts; the
  choice is stored in `localStorage` under `gala.consent.v1` and can be changed
  from the footer; Google consent mode is set to denied by default. Declining
  after the provider loaded revokes `analytics_storage`, removes the `_ga` and
  `_ga_*` cookies (best effort) and reloads the page so no loaded script keeps
  sending; a cancelable `gala:reload` event on `document` precedes the reload.
  `anonymize_ip` is not sent (it does nothing in GA4). The banner takes focus
  when shown and focus returns to "Privacy choices" when it closes. A site
  without the module gets no banner, no consent script and no "Privacy choices"
  button; like every site it still gains the legal footer navigation and the two
  policy pages above, so its output is not byte-identical to 4.3.0's. Everything
  lives under `src/core/internal/analytics/`; no `src/modules/` tree is added.
- Global Privacy Control: when `navigator.globalPrivacyControl === true` and no
  choice is stored, the consent script treats the reader as declined without
  storing anything and does not show the banner on load. Nothing loads, the
  footer's "Privacy choices" button still opens the banner, and `gala:consent`
  is dispatched with `{analytics: false, source: 'gpc'}`. A stored choice
  outranks the signal.
- Provenance: when `policies` is present, each page's Markdown source
  (`policies.terms.body.sourcePath`, `policies.privacy.body.sourcePath`) is an
  `includedSources` row with its digest (role `content`, the manifest enum has
  no policy role), so the source inventory and its digest cover the text that
  shapes the pages. The shipped default text is not a repository file and lists
  no row.
- The shared module-shape helpers (`exactObject`, `boolean`, `origin`) move from
  `interactions.js` to `internal/module-shape.js`, which gains `boundedText`.

### Changed

- The styling contract is now 4.1.0 (template version 4.4.0): it publishes the
  hooks added since 4.0.0, the `g-footer-legal` component hook, the `policy`
  page-kind hook and six `consent` component hooks (`g-consent`,
  `g-consent-text`, `g-consent-actions`, `g-consent-accept`,
  `g-consent-decline`, `g-consent-open`); additive, 225 public hooks. The
  contract digest changes, so themes are rebuilt against it, declare
  `contractVersion` `4.1.0` and `templateRange` `^4.4.0`, and schemas 3.16.0's
  `theme-contract` admits exactly that pairing. The contract's `templateVersion`
  is the template version that introduced it and stays 4.4.0 through patch
  releases until the hook catalog changes again; `scripts/scaffold-theme.mjs`
  writes `templateRange` `^4.4.0` from it, never from the renderer's own
  version, and `test/pinned-versions.test.js` asserts only that `package.json`'s
  version satisfies that range.
- With `modules.analytics` on, the CSP meta adds the provider's sources to
  `script-src`, `connect-src` and `img-src` (sorted bytewise); the baseline, the
  complete policy and `contracts/render-policy.jcs` are unchanged.
- Targets schemas 3.16.0 (peer range `^3.16.0`).
- New build finding `POLICY_ROUTE_CONFLICT`: a document or redirect on `/terms`
  or `/privacy` fails the build closed.
- The "Made with Galascribe" attribution is now a link inside the legal
  navigation rather than a bare `<span>`.

### Fixed

- `TEMPLATE_PACKAGE_VERSION`, the renderer version that theme `templateRange`
  admission checks, had stayed at 4.1.0 since that release; it now equals
  `package.json`'s `version` and `test/pinned-versions.test.js` keeps it so.

## [4.3.0] - 2026-10-13

### Added

- Per-post `seo` fields (schemas 3.12.0 `seo` object in the content front
  matter): `seo.title` replaces the page title in `<title>`, `og:title` and
  `twitter:title` (the `| Publication` suffix is unchanged; JSON-LD `headline`
  stays the real title); `seo.description` replaces the meta, `og:` and
  `twitter:` description and the JSON-LD `description`; `seo.canonicalUrl`
  replaces the canonical link and `og:url` and leaves the page out of the
  sitemap (feeds and `llms.txt` keep the page's own URL); `seo.noindex` emits
  `robots: noindex, follow` and leaves the post out of the sitemap, the feeds,
  `llms.txt`/`llms-full.txt` and the search index while it stays listed on the
  site (cards, archive, tags), unlike `status: unlisted`.
- Site icons and browser colour: when `appearance.brandMark` resolves, every
  page (and `404.html`) gets `<link rel="icon" type=...>` pointing at the mark's
  original derivative, and `<link rel="apple-touch-icon">` when the mark is a
  square PNG or JPEG (an SVG or non-square mark gets the icon link only). Every
  page of every site gets `<meta name="theme-color">` from the resolved palette
  canvas colour (the base layer's default when no theme is supplied), with a
  second one for `prefers-color-scheme: dark` when dark mode is allowed.
- The `Organization` JSON-LD node carries `sameAs` from the publication's
  `socialLinks` URIs (omitted when there are none).
- Requires schemas `^3.12.0` (content `seo` object).
- Author pages carry `lastModified` (so a sitemap `<lastmod>`): the latest
  `updatedAt ?? publishedAt` of the author's published articles.

### Changed

- Under the default `directory-index` route profile every emitted page URL now
  ends with a trailing slash (the site root stays `/`): canonical, `og:url`,
  sitemap `<loc>`, Atom/RSS links and ids, `llms.txt`/`llms-full.txt`, JSON-LD,
  the search index, redirect-document targets and every internal link. This
  matches the directory each page is written to, so hosts no longer 301 the
  slash-less form. `explicit-file` output, fixed files, manifest paths and
  output paths are unchanged. New `publicRouteForm(route, profile)` in
  `internal/route.js`; `joinPublicRoute` takes the profile as a third argument.
- Tag and series routes use the readable segment alone (`/tags/alpha/`) when it
  is non-empty and unique, ignoring case, among the site's tags (respectively
  series); the 10-hex digest suffix is appended only on a collision or when the
  readable part is empty. The decision is made once per build from the whole
  label set. Existing hashed tag and series URLs change and no redirects are
  emitted for them.
- The fallback meta description (a post with no subtitle) skips heading text
  instead of starting with it. A body made only of headings falls back to its
  whole text, then to the publication description, so no page lacks a meta
  description.
- A rendered article drops a leading body `<h1>` whose text equals the title
  (trim, whitespace-collapsed, case-insensitive), because the page head already
  prints the title as the one `<h1>`. This is the page only: feeds, `llms.txt`
  and the search text keep the heading, and an in-body `#id` link to that `<h1>`
  no longer resolves.
- The home `<title>` is the publication name alone when the tagline equals the
  name (same normalisation) instead of repeating it.
- The `#organization`, `#website` and `#blog` JSON-LD ids, and the `url` and
  `publisher` that refer to them, use the public site root including the base
  path; they used the host root when `baseUrl` carried a path.

## [4.2.1] - 2026-10-13

### Changed

- The schemas peer accepts any 3.x from 3.10.0 (`^3.10.0`), so consumers can
  take 3.11.0. The lock still installs 3.10.0 and `schema-pin:check` now
  requires the caret peer.

## [4.2.0] - 2026-10-12

### Added

- A post with no `hero` now shows its first body image where it is summarised.
  Cards (Latest, lists, rows), the home featured hero, `og:image` /
  `twitter:image` and the source inventory use `frontmatter.hero` when present,
  else the first repository-relative `assets/` image of the body, resolved
  through the media pipeline like the prose images (same `sourceDigest`, same
  emitted asset) with the image's own alt text. Remote, `data:` and code-sample
  images are never used. The article page gets no extra cover; the picture is
  already in its prose.

### Changed

- The card placeholder (posts with no image at all) is flat: the theme's
  `color-surface-raised` background and a muted icon, with no gradient.

## [4.1.0] - 2026-10-12

### Added

- The publication palette. Every build that supplies a theme derives the theme's
  palette-driven tokens from `appearance.tokens` (`{}` or absent selects the
  theme's own default palette) with `@rathnasgala2/schemas/palette`, checks
  every derived value against the token grammar and every contrast pair in both
  modes, and writes `assets/gala-palette-<12 hex>.css`: four blocks in
  `@layer gala-tokens`, linked after the theme stylesheets with Subresource
  Integrity and listed in the manifest. No inline style is added.
- "Visitors see" reaches the page. `appearance.colorMode.default` renders as
  `data-gala-color-mode-default` on the root and, when it is `light` or `dark`,
  as the server-resolved mode; the page script uses the reader's stored choice,
  else the author's default, else `system`. When `colorMode.allowed` has one
  mode, no toggle is rendered and `color-scheme` is that mode.
  `data-gala-color-mode-allowed` lists the allowed modes for the script. Both
  attributes are template-internal, not theme hooks.

### Changed

- A theme whose `theme.json` has no `palette` block is refused with
  `THEME_PALETTE_MISSING`, and a malformed block with `THEME_PALETTE_INVALID`;
  there is no fallback path. Palette failures at build time are refused with
  `APPEARANCE_PALETTE_INVALID` or `APPEARANCE_PALETTE_CONTRAST` (the failing
  pair and mode are named).
- Themes declare `templateRange` `^4.1.0`. The styling contract stays `4.0.0`
  and its digest is unchanged.
- The scaffolded theme starts from the reference Default theme's tokens and
  palette bindings, and its `tokens.css` leaves the palette-driven tokens out.
- The schema dependency moves to exact `@rathnasgala2/schemas@3.10.0`.

## [4.0.0] - 2026-10-11

### Added

- Closed Editorial, Newsletter, Visual, Personal, and Developer compositions,
  with purpose-specific Home, Article, Author, listing, header, and footer
  structures for generation-4 theme packages.
- A generation-4 styling contract with the public hooks required by the new
  layouts while retaining every legacy hook used by contract-3 themes.

### Changed

- The renderer and theme admission boundary now require contract `4.0.0`,
  template range `^4.0.0`, and a complete supported composition.
- The schema dependency moves to exact `@rathnasgala2/schemas@3.8.0`.

## [3.2.1] - 2026-10-10

### Fixed

- Interaction buttons (Like, reactions, Reply, Post, Send, Cancel, Edit, Delete,
  Report, Sign in) now have clearly distinct enabled, disabled and working
  states in the base layer: a disabled button is muted with a dashed border and
  `cursor: not-allowed`, a working one keeps its colours and shows a spinner (a
  static ring under reduced motion), and every state change sets `disabled`,
  `aria-disabled` and `aria-busy` together.

## [3.2.0] - 2026-10-09

### Added

- **Content images.** Every `<img>` in a body must name an image file the build
  input inventories for that document (`content[].media[]`); it runs through the
  media pipeline and renders with `srcset` (every output file), a fixed
  `sizes="(max-width: 960px) 100vw, 960px"`, the widest output no wider than 960
  pixels as `src`, `width`/`height`, `loading="lazy"` and `decoding="async"`.
  Feeds carry the same `src` as an absolute URL. An image that names nothing
  inventoried (a remote image included) fails the build with
  `BuildInputValidationError` `MEDIA_REFERENCE_UNRESOLVED` before anything is
  written. Source files are never copied; each inventoried file is an included
  source of the manifest. The front-matter `hero` file goes through the same
  pipeline (content-addressed derivatives) and keeps rendering as the article's
  cover.
- **GIF.** The media pipeline admits GIF (still or animated): a bounded
  structure walk, then the original bytes pass through unmodified.
- **Editions.** A document of `kind: "edition"` (schemas 3.3.0) restates one
  article at another depth and renders beside it at `/<slug>/quick-read`,
  `/standard` or `/deep-dive`: `<link rel="canonical">` names the article, the
  robots directive is `noindex, follow`, and it appears in no listing, feed,
  sitemap, search index or `llms` document. The article and each edition share
  one `<nav aria-label="Editions">` (Original, Quick read, Standard, Deep dive;
  only the kinds that exist, the current page `aria-current="page"`) in the
  `edition-selector` slot at the end of the article head, which is now rendered
  there, only where an edition exists, instead of empty in every footer. An
  edition page adds "Generated edition, reviewed by the author; the original is
  the reference". An edition that names no article of the build, repeats one, or
  takes another document's route fails the build before anything is written
  (`EDITION_ORIGINAL_UNRESOLVED`, `EDITION_DUPLICATE`,
  `EDITION_ROUTE_CONFLICT`). An edition with no `hero` or social image of its
  own uses its article's. No published styling hook changes; the base layer
  gains one rule that keeps the selector inside its column on narrow screens.
- **Comment appeals in the interactions script.** A signed-in reader's thread
  read may carry that reader's own removed or held comments, each with an `own`
  object (`state` `REMOVED` or `HELD`, the `appeal` so far or null,
  `canAppeal`). Such a comment reads "Removed by the site's moderators" (held:
  "Hidden while the moderators review it"), with no author or body and its
  replies kept, and headed by a one-line "Your comment from <relative date>"
  (from its `createdAt`, since no body comes back) so the reader knows which
  comment it is. When `canAppeal` is true an Appeal button opens a note field
  (up to 1,000 characters) and Send posts `{note}` to
  `/v2/public/comments/{commentId}/appeals` with the bearer token. The appeal's
  state reads under the comment: "Appeal sent. The moderators will look again.",
  "Restored after review" or "Kept removed after review". `APPEAL_EXISTS`,
  `APPEAL_NOT_ALLOWED` and `RATE_LIMITED` have their own sentences; an existing
  or disallowed appeal stops the button, a rate limit or network failure keeps
  the note. The existing markup and styling hooks are reused.
- **Footer attribution switch.** `appearance.attribution.showMadeWith: false`
  (schemas 3.3.0) omits the footer's Galascribe attribution line on every page;
  absent or `true` keeps it. Whitelabel is a core appearance setting, not a
  module.

### Fixed

- **Camera-size JPEG photos decode.** The JPEG decoder's memory knob was set to
  the RGBA output ceiling (64 MiB), but it counts the decoder's whole working
  set, so every JPEG above about three to five megapixels (an ordinary phone
  photo included) failed with `MEDIA_RESOURCE_EXCEEDED`. It is now sized for an
  image at the unchanged 16,777,216-pixel ceiling, 32 bytes per pixel (512 MiB);
  a 4032x3024 photo decodes. The pixel ceiling and the decoded-RGBA ceiling are
  unchanged.

### Changed

- **Nothing is written before every media check passes.** The output and work
  directories are created after the media pipeline has validated every image and
  font, so a rejected reference leaves nothing behind.
- **Identical image bytes under two paths are processed once** (outputs are
  content-addressed; a second copy previously produced duplicate asset rows).
- **The footer attribution reads "Made with Galascribe"** (it read "Published
  with the Galascribe template renderer."), matching the switch that shows or
  hides it.
- **Schemas pin 3.3.0** (exact), which admits `content[].media[]`,
  `kind: "edition"` documents with their `edition` object, and
  `appearance.attribution`.
- **Public types** gain `ContentEdition`, `ContentBuildMediaFile`, the `edition`
  kind and `edition` object on a content record's front matter, `media` on a
  content record, and `attribution` on the appearance.

## [3.1.0] - 2026-10-08

### Added

- **Reader interactions module.** When `build-input.modules.interactions` is
  present and valid, article pages carry a server-rendered reactions and
  comments section, the deferred `gala-interactions.js` browser script is
  emitted as a content-hashed asset, and the manifest records the module flags.
  With the module off nothing is rendered or emitted.

### Changed

- **The API origin is always in `connect-src`.** The content security policy now
  always allows `https://api.galascribe.com` (and a configured local API origin
  when the module supplies one) on every HTML route, whether or not the module
  is on.
- **Render-policy digest changes** because the policy text changed; the render
  policy identity of every build input must be recomputed against 3.1.0.
- **Schemas pin 3.1.0** (exact), which admits `modules.interactions`. The
  empty-modules fixture family now rejects `modules.newsletter` and adds a valid
  interactions-module case.
- Strict type checking is enabled for `src/modules`, including the browser
  script.

## [3.0.1] - 2026-10-06

### Changed

- **Schemas pin 3.0.0** (exact, lockfile regenerated from the registry). The
  validated build input now carries `publication.newsletter` and
  `publication.crawlers`; the defensive reads are replaced by typed reads, and
  the newsletter panel and `robots.txt` block mode are tested end to end through
  `renderPublication`.
- **Theme token catalog is the 116-entry contract 3 list.** The scaffold
  (`scripts/scaffold-theme.mjs`) emits it, starting from the `gala-base`
  defaults (with schema-valid font stacks); the theme fixtures and the
  contract-fixture helper validate under schemas 3.0.0.

## [3.0.0] - 2026-10-05

Breaking. No migration shims: the template now owns layout, and themes supply
tokens.

### Changed

- **Styling contract 3.0.0**: `templateVersion` is now `3.0.0` (a theme's
  `templateRange` must admit it); `MAX_PUBLIC_HOOKS` is 256 (178 published); the
  new `g-*` classes (`g-toast`, `g-progress`, the four `g-mode-*` classes) and a
  `script` group (search dialog, code block chrome and `g-kbd`, created at
  runtime by the script) are published; the `label`, `select` and `option` type
  hooks and the `control-appearance-select` id hook are gone (the appearance
  control is a button, id hook `control-appearance-toggle`).
- **`gala-base` owns layout**: the layer is now the full component stylesheet
  ported from the approved design (header, hero, cards and row cards, series,
  newsletter panel, article, prose, code, tags, pager, pagination, listings,
  search dialog, toast, footer, responsive breakpoints at 1100/960/640px,
  scroll-driven header and reading progress under `@supports`, view-timeline
  card reveals that never leave content invisible at rest, reduced-motion
  handling, and `@view-transition { navigation: auto; }` inside
  `prefers-reduced-motion: no-preference`). Every custom property it reads is a
  contract-3 token (`--gala-<token-key>`), enforced by
  `test/base-layer-tokens.test.js`, and the layer carries a default value for
  every token, light and dark, so an unthemed publication is legible.
- **Appearance control** is a hidden icon button (system, light, dark) revealed
  by the script, replacing the `<select>`. With JavaScript off it is not shown
  and the site stays on the server-rendered default palette.
- **New markup**: a `.g-toast` status region on every page (it carries the
  localized strings the script needs as `data-*` attributes) and a `.g-progress`
  bar on articles.
- **One script, more behaviour** (still exactly one `<script src>` per page,
  same asset path): colour-mode toggle with circular-reveal view transition;
  search dialog over `search-index.json` (lazy fetch, `/` and Ctrl/Cmd+K, arrows
  and Enter, results built with `textContent`); code blocks gain a language
  label and Copy button; contents highlighting; share group (copy link, bookmark
  in `localStorage` under `gala:saved:v1`); reading-progress fallback;
  cross-document cover morph (`pageswap`/`pagereveal`). Each is a no-op when its
  markup is absent.
- **CSP**: `connect-src 'none'` became `connect-src 'self'` (for the search
  index). Every other directive is unchanged. The render-policy contract is
  regenerated.

### Added (search and assistant discovery)

- **JSON-LD** on every page (one `application/ld+json` block, `@graph`): home
  `WebSite` + `Blog`, article `BlogPosting` + `BreadcrumbList`, tag, series and
  archive `CollectionPage` + `BreadcrumbList`, author `ProfilePage` with a
  `Person`. Serialized with `<`, `>`, `&`, U+2028 and U+2029 escaped.
  Distinguished from the one executable script by its `type`.
- **`robots.txt`** (output root; AI-crawler blocking from
  `publication.crawlers.ai`, default allow), **`llms.txt`** and
  **`llms-full.txt`**; unlisted content excluded.
- **Article meta**: `article:published_time`, `article:modified_time`,
  `article:author`, `article:tag`, `og:image:width/height/alt`,
  `twitter:image:alt`; every page falls back to the publication default image.
- **Image dimensions**: the media pipeline reports pixel dimensions, and every
  `<img>` carries `width`/`height`; cover and home hero are
  `fetchpriority="high"`, all others `loading="lazy" decoding="async"` (body
  images too, applied at render time).
- **Titles and descriptions**: `<Page> | <Publication>` titles, a bounded home
  title, generated descriptions for tag, series, archive, author and index
  pages.
- **Feeds** carry the full sanitized body (absolute links), author and category.
- **Updated date** shown on an article when `updatedAt` differs from
  `publishedAt`.
- **Home** has a screen-reader-only `h1` naming the publication; the featured
  title is an `h2`.

### Changed (search and assistant discovery)

- **Author URLs** are `/authors/<slug of display name>` (the id on collision),
  replacing `/authors/<id>`.
- **Card links**: the empty overlay anchor is replaced by the title link
  (`g-card-link`), stretched over the card by `::after`; the home hero image is
  no longer a separate link. No hook was added or removed.
- **The site script is minified** (comments, indentation and blank lines
  removed; nothing renamed): 20725 to 16897 bytes.
- `RSS` declares the `content` and `dc` namespaces.

### Notes

- The `@rathnasgala2/schemas` pin is unchanged at 2.11.0; the schema's contract
  3 (token list, `slotHooks.maxItems` 256, publication `newsletter`) is not yet
  published, so `scripts/scaffold-theme.mjs` still writes the 35-token catalog.

## [2.2.0] - 2026-10-04

### Fixed

- A `baseUrl` that carries a path (for example `https://owner.github.io/g9/`, a
  GitHub project site) is now honoured by every emitted URL. Previously the
  renderer treated `baseUrl` as origin-only and emitted root-relative `/about`,
  `/assets/...`, canonical, feed, sitemap and search-index URLs that 404 under a
  sub-path. Route hrefs, theme and base stylesheet links, the appearance
  bootstrap script, canonical/`og:url`, `og:image`, feed, sitemap, search-index
  and redirect-document URLs now carry the `baseUrl` path via
  `derivePublicBasePath` (`internal/route.js`). Output file paths on disk are
  unchanged; origin-only `baseUrl` output is unchanged.

## [2.1.0] - 2026-09-26

### Security

- **TPL-C2**: theme-declared passive assets (`theme.json.assets[]`) are sniffed
  against a closed raster/font/SVG allowlist, budget-capped
  (`budgets.maximumFileBytes`/`maximumTotalBytes`/`maximumFiles`), and verified
  against each row's own declared `sha256`/`byteLength` before being copied into
  a published artifact; the manifest `mediaType` is derived from the sniff
  result, never the declaration. A passive SVG is admitted only after
  `internal/media/theme-svg-sanitizer.js` strips active content (`<script>`,
  event-handler attributes, external `<use href>`, `<foreignObject>`).
- **TPL-H1**: a consumed theme package's `theme.json` is schema-validated
  against `urn:gala:schema:theme-contract:2.0.0` and its digest chain is now
  load-bearing: `contractVersion`, `stylingContractDigest` and `templateRange`
  are checked against this template's own published contract and version, and
  every `assets[]` row's declared `sha256`/`byteLength` is checked against the
  bytes actually read, before any theme file is copied.
- **TPL-H4**: `frame-ancestors 'none'`, which the CSP specification ignores when
  delivered via `<meta http-equiv>`, is split out of the `<meta>`-safe baseline
  into a header-only directive set
  (`contentSecurityPolicyHeaderOnlyDirectives()`), surfaced as a hosting
  requirement rather than emitted where it has no effect.
- **TPL-C1**: the server-rendered `<html>` element now carries
  `data-gala-resolved-color-mode="light"` as the default, so a themed
  publication is fully styled before and without the appearance bootstrap script
  running.

### Fixed

- **TPL-H2**: removed `theme-assets.js`'s own `cssLayers`-projection check
  (`assertCssLayersProjection`/`isOrderedSubsequence`) — its rejection branch
  was unreachable, since `urn:gala:schema:theme-contract:2.0.0`'s `oneOf`
  already closes the `stylesheets`/`cssLayers` pairing to the two admitted
  combinations before this module ever runs. Schema validation
  (`assertThemeContractIntegrity`, TPL-H1) is now the single enforcement point;
  the existing reordered-`cssLayers` rejection test now asserts the
  schema-validation reason code directly.
- **TPL-M4**: added `test/readme-verify-description.test.js`, which parses
  `package.json`'s `verify` script and README.md's `npm run verify` descriptive
  paragraph and asserts every verify-chain gate is named there, in the same
  order, so the two cannot drift apart silently again.
- **TPL-L2**: `.github/workflows/release.yaml`'s version-already-published check
  now only exits 0 (skips) for a `workflow_dispatch` re-run; a `push` run that
  reaches a version already on the registry fails the job instead, so a real
  content change merged with a forgotten version bump reports red rather than
  reporting green while shipping nothing.
- **TPL-M1**: theme stylesheet `<link>` elements carry `integrity="sha256-…"`
  and `crossorigin="anonymous"`, derived from the same bytes the manifest digest
  is computed from, so a mutated published stylesheet is rejected by the
  browser, not only detectable by a later manifest re-verification.
- **TPL-M2**: passive-asset partitioning keys on the theme's own validated
  `stylesheets` list rather than an exact `mediaType === 'text/css'` string
  comparison, so a stylesheet declared with the manifest's own
  `text/css; charset=utf-8` spelling in `assets[]` is not classified as a
  passive asset and copied a second time.
- **TPL-M3**: `renderPrimaryNavigation`'s documentation matches its behaviour:
  it always renders a labelled `<nav>` landmark, including when there are no
  authored items.
- **TPL-H5**: `package.json` `engines` is a supported range
  (`>=24.0.0`/`>=11.0.0`) rather than an exact pin, so installing this package
  under a different Node/npm patch version or `engine-strict=true` no longer
  fails; `devEngines` keeps the exact toolchain pin for this repository's own
  development.
- **TPL-M5**: removed the internal `DEC-###`/`S2-T##`/"brief S2 section N"
  shorthand from source comments and prose across `src/`, `scripts/`,
  `types/index.d.ts` and `README.md` — these referenced orchestration documents
  that do not exist in this public repository and were not resolvable by any
  external reader. Each was either deleted, where the surrounding sentence
  already stood alone, or rewritten as a self-contained descriptive sentence
  carrying the actual rule or rationale, most notably the numeric resource
  ceilings in `internal/media/limits.js`. The initial sweep missed
  `src/core/manifest.js`, `src/core/internal/content-security.js`,
  `src/core/internal/canonical-jcs.js`, `src/core/internal/media/jpeg-codec.js`
  and `README.md` itself; `test/no-internal-identifiers.test.js` now gates every
  file under `src/`, `scripts/`, `types/`, `contracts/`, `docs/` and `README.md`
  against `DEC-\d{3}`/`S2-T\d+` returning (CHANGELOG.md is the one allowed
  exception, as dated history).

### Added

- **TPL-H3 verification**: `test/focus-ring-cascade.test.js` resolves the
  `:focus-visible` cascade for `<select>` and `<a>` under the rendered
  `theme-fixture-full` theme and proves `gala-base`'s `outline-style: solid` is
  the winning declaration for both, including against a synthetic
  higher-specificity theme rule that sets only `outline-color`/ `outline-width`
  — cascade-layer precedence resolves per property, not per rule, so a theme's
  own rule only overrides what it actually declares. No shipped theme repository
  (`theme-default`, `-amaze`, `-flashy`, `-minimal`, `-zebra`) currently
  declares an `outline-*` longhand at all (verified by inspection); this test
  guards the mechanism for if and when one does.
- **Contract 2.1.0**: publishes a closed five-member pseudo-class catalog
  (`:focus-visible`, `:hover`, `:visited`, `:active`, `:disabled`) so a theme
  can style interaction states for the tokens that require them (`color-focus`,
  `color-link-visited`) — **TPL-H2**.
- **TPL-H3/TPL-M7**: a template-owned `gala-base` layer
  (`assets/gala-base-v1.css`) is emitted before any theme stylesheet on every
  page, carrying a normalization reset, the skip-link
  visually-hidden-until-focused pattern, and a real, paintable `:focus-visible`
  ring (`outline-style: solid`, not just colour/width). Cascade-layer precedence
  is declared explicitly by `gala-base`'s own first line
  (`@layer gala-base, gala-tokens, gala-components, gala-utilities, gala-print;`,
  from the exported, frozen `ORDERED_LAYERS`) rather than implied by `<link>`
  emission order.
- **TPL-H6**: the absence of theme iconography is documented as a scoped
  2.0.0/2.1.0 decision in the README's S2-T12 section and in
  `styling-contract.js`'s module documentation, alongside the mechanism (passive
  SVG assets, `::before`/`::after`, package-relative `url()`) that already
  supports it.
- `computeRenderPolicyIdentity` is exported from the package's public entry
  point (`src/core/index.js`), so a consumer can compute/verify the current
  render-policy identity without reaching into `src/core/internal/`.
- **TPL-M6**: a theme-authoring path — `docs/theme-authoring.md` documents how a
  theme is a delta over `gala-base`, the closed token/pseudo-class catalogs,
  passive-asset/SVG admission, the `theme.json` digest chain and
  `templateRange`, and the consume-time/release-time verify gates — plus
  `scripts/scaffold-theme.mjs`, which writes a minimal `theme.json`/
  `tokens.css`/`components.css`/`print.css` skeleton with correct digests that
  already passes schema validation and `loadThemeAssets`.

Recommended release: **2.1.0** (minor) — the pseudo-class catalog and
`gala-base` layer are additive contract surface; every other change in this
round is a bug fix or a hardening change with no removed public surface.

### Changed

- **Contract re-pin: `@rathnasgala2/schemas` moved from the LOCAL-1 local
  tarball to the published registry version, exact pin `2.11.0`** (2026-09-22
  contract re-pin packet). CI was failing with `ENOENT` on
  `local-packages/rathnasgala2-schemas-2.8.0.tgz`, a path that only ever existed
  on the owner's laptop; the package is now public on `registry.npmjs.org`, so
  `package.json` declares `"@rathnasgala2/schemas": "2.11.0"` and
  `package-lock.json` resolves it from the registry with a verified sha512
  integrity hash. `test/schema-consumption.test.js` and
  `CLAUDE.md`/`README.md`'s hardcoded `2.8.0`/tarball-path literals were updated
  in the same commit. Added `npm run schema-pin:check`
  (`scripts/check-no-local-schema-pin.mjs`), wired into `verify`, so a
  `file:.../local-packages/...` specifier can never reappear silently. The four
  roots this renderer validates (`theme-contract`, `build-input`, `lock`,
  `artifact-manifest`) and the `"."` export are unchanged between 2.8.0 and
  2.11.0, for the same reason the 2.7.0-2.8.0 delta below did not touch them.

- THEMES-2.8.0 (2026-09-18): `@rathnasgala2/schemas` pin moved from the packed
  2.6.1 tarball to `rathnasgala2-schemas-2.8.0.tgz` (sha256
  `6352293855cdcff9054d43ced876740644f6b45bc813eda3990b646ec9bef563`, LOCAL-1);
  lockfile integrity, `THIRD_PARTY_LICENSES.json` and `sbom.cdx.json`
  regenerated. The four roots this renderer validates (`theme-contract`,
  `build-input`, `lock`, `artifact-manifest`), the `"."` export and every
  published example/fixture they read are byte-identical between 2.6.1 and
  2.8.0; the 2.7.0-2.8.0 delta lives in the four deployment roots
  (`adapter-capability`, `deployment-intent`, `deployment-observation`,
  `deployment-receipt`: the `generationFence` sentinel and
  `EXPECTED_GENERATION_FENCE_INVALID`, `callClassBinding`, `providerBinding`),
  the OpenAPI bundle and the App catalogs, none of which this repository
  consumes. No renderer source logic changed.

### Fixed

- S2-T12 independent-review finding B1 (security): `internal/theme-assets.js`
  now validates every `theme.json`-declared `stylesheets`/`assets` path before
  opening it — `assertSafeThemeRelativePath` rejects an absolute path, a
  backslash, a non-NFC path, and an empty/`.`/`..` segment;
  `assertContainedThemePath` walks every path component under `themeDirectory`
  with `lstat`, rejecting a symlink at any component, and verifies the fully
  resolved path stays inside `themeDirectory`. A file physically present in the
  theme directory but never declared in `theme.json` is never enumerated and so
  can never be copied. New tests for `../` traversal, an absolute path, a
  backslash-separated path, a symlink escaping the theme directory, and an
  undeclared file never being copied.
- S2-T12 independent-review finding B2 (basePath): every asset class this
  renderer writes — S2-T05 media derivatives, the S2-T07 appearance bootstrap
  script, and S2-T12's own theme CSS/passive assets — now has its physical
  output path and its `manifestAsset.path` `basePath`-joined through
  `internal/route.js`'s `projectFixedAssetPath`, the same join
  `internal/route.js` already used for the generated `404.html`/feeds/
  sitemap/search-index paths. Before this fix only the _href_ was joined; the
  physical file and manifest path stayed at their bare, unprefixed `assets/...`
  location, which 404s under the local-directory adapter (it serves a manifest
  `path` verbatim) for any non-root `basePath` publication. `src/core/index.js`
  computes `joinedMediaAssets`/ `joinedAppearanceScriptPath` for this;
  `internal/theme-assets.js` derives both its `<link href>` and its
  file/manifest path from one shared joined value so they cannot drift apart.
  New non-root, multi-segment `basePath` (`/blog/2024`) test asserting the
  physical file for one asset of each class (theme CSS, media derivative,
  appearance script) actually exists at its joined manifest path.

### Added

- S2-T12 real, closed `contracts/theme-styling-contract.jcs`
  (`templateStylingContract`, DEC-097 section 4), generated deterministically by
  `scripts/generate-contracts.mjs` from the new
  `src/core/internal/appearance/styling-contract.js` — one reviewed source
  module enumerating every hook this renderer actually renders: 28 type-selector
  hooks (landmarks, headings, prose, code, controls), 15 class-selector hooks
  (the base Prism `.token` class plus one `.language-<grammar>` hook per
  admitted highlight grammar), 2 id-selector hooks (`#main-content`, the
  appearance `<select>`), and 19 attribute-value hooks (one per `data-gala-slot`
  value, one per the new `data-gala-page-kind` value) — exactly 64 total,
  DEC-097's own cap. `assertTemplateStylingContractShape` is this repository's
  structural self-validator (no `template-styling-contract` schema ID is
  registered in `@rathnasgala2/schemas@2.0.0` for `validateGalaDocument` to
  check this object against directly). New `data-gala-page-kind` semantic
  attribute on every generated page's `<body>` (`internal/page-kinds.js`'s
  `PAGE_KIND_ATTRIBUTE`/`PAGE_KIND_VALUES`), and a new exported `SLOT_NAMES` in
  `internal/skeleton.js`.
- S2-T12 theme asset integration: `src/core/internal/theme-assets.js` copies a
  selected theme package's stylesheets (and any declared passive assets) into
  `assets/theme/` as ordinary `manifestAsset` rows and renders the ordered
  `<link>` markup in `cssLayers` order (only `print.css` carries
  `media="print"`), given a new optional `options.themeDirectory` on
  `renderPublication`; validates the theme's declared `stylesheets` list against
  the two admitted shapes (with/without `utilities.css`) and that `cssLayers`
  byte-equals the corresponding layer projection, deferring the theme's own
  CSS-content admission grammar to the shared S2-T11 conformance runner. Falls
  back to the pre-existing fixed `assets/theme/print.css` link when no
  `options.themeDirectory` is supplied. Removed
  `src/core/internal/print-stylesheet.js` (superseded by `theme-assets.js`'s
  `defaultThemeStylesheetLinksHtml`, same fixed convention). New minimal in-repo
  fixture theme packages, `test/fixtures/theme-fixture-full/` (with
  `utilities.css` and one passive asset) and
  `test/fixtures/theme-fixture-minimal/` (without), shaped like the S2-T13
  package file set for this renderer's own tests only.
- S2-T12 basePath fix (LOCAL-7 follow-up): the appearance bootstrap script's
  `<script src>` (`internal/appearance/contract.js`'s new
  `appearanceBootstrapScriptHref(basePath)`) and the social-image
  `og:image`/`twitter:image` URL (`internal/seo.js`'s `resolveSocialImageUrl`,
  now taking `basePath`) are both `basePath`-joined through
  `internal/route.js`'s shared `joinBasePathAndRoute`, matching the pre-existing
  print-stylesheet convention. New drift-gate and basePath-fixture tests in
  `test/theme-styling-contract.test.js`, including a dedicated non-root,
  multi-segment `basePath` (`/blog/2024`) case asserting every emitted asset
  reference (media, appearance script, theme CSS, print CSS) is consistently
  joined.
- S2-T08 feeds, sitemap, static search index, SEO/localization metadata,
  `404.html` and print CSS hookup, built on top of S2-T06's page kinds:
  - `src/core/internal/feeds.js`: deterministic Atom 1.0 (`/feed/atom.xml`) and
    RSS 2.0 (`/feed/rss.xml`) documents over the exact same
    reverse-chronological `status: "published"`, `kind: "article"` selection the
    `index` page kind paginates (extracted to the new exported
    `selectPublishedArticles` in `internal/page-kinds.js` so both stay in sync),
    every URL absolute against `buildInput.baseUrl`, bounded to the most recent
    50 items (a documented scoped decision — neither the brief nor DEC-097 fixes
    a feed item count). The Atom feed's own `rel="self"` link is echoed inside
    the RSS channel too, as an `atom:link rel="self"` element (RSS 2.0's own
    de-facto self-discovery convention), per independent-review request.
  - `src/core/internal/sitemap.js`: `/sitemap.xml` (Sitemaps 0.9) over every
    generated page this renderer did not itself mark `noindex`, sorted by each
    entry's own absolute URL (UTF-8 byte order), with `<lastmod>` sourced from
    each page's own authored `publishedAt`/`updatedAt` (never build time) and
    omitted for a page kind with no natural timestamp.
  - `src/core/internal/search-index.js`: `/search-index.json`, a deterministic
    JSON document indexing every published `article`/`page` record (title,
    plain-text excerpt, tags, timestamps, absolute route); its shape is a
    documented scoped decision (neither the brief nor DEC-097 fixes one). No
    runtime search JavaScript accompanies it — the Light/Dark/System appearance
    controller remains the only browser bootstrap in all of S2 (acceptance test
    C).
  - `src/core/internal/seo.js`: resolves each page's own `og:image`/
    `twitter:image` to an absolute content-addressed derivative URL using the
    S2-T05 media pipeline's own finished `assets` list (never the raw source
    path), and the `summary`/`summary_large_image` Twitter Card selection.
  - `src/core/internal/print-stylesheet.js`: the `basePath`-joined
    `<link rel="stylesheet" media="print">` hookup every page's `<head>` now
    carries, at the documented conventional path
    `<basePath>/assets/theme/print.css` — a theme's own compiled `print.css`
    bytes are copied there by a later theme-integration layer, out of this
    renderer's own `build-input:2.0.0` contract (`appearanceNormalized` has no
    stylesheet-path field).
  - `src/core/internal/route.js`: new `errorDocumentPath` (DEC-097's exact
    `404.html`/`<basePath>/404.html` key) and `projectFixedAssetPath` (the
    `explicit-file` projection every fixed-name generated asset — 404, feeds,
    sitemap, search index — uses, independent of the selected
    `routeNormalizationProfile`).
  - `internal/eleventy-render.js`'s shared layout now also emits a viewport
    meta, an optional description/`robots` meta, an optional canonical link,
    `og:*`/`twitter:*` meta tags, the Atom/RSS feed-discovery `<link>`s and the
    print stylesheet link — every value from a per-page Nunjucks data field
    `internal/page-kinds.js`'s `GeneratedPage` now carries (`description`,
    `ogType`, `socialImageRef`, `robotsContent`, `lastModified`), relying on
    Nunjucks' own default `autoescape: true` for HTML-entity escaping (verified:
    no override exists anywhere in this repository or in `@11ty/eleventy`).
  - The generated `404.html` (`internal/page-kinds.js`'s existing
    `renderErrorPageBody`, now actually wired into `renderPublication`),
    carrying the shared header/nav/footer chrome, `robots: noindex, follow` and
    no canonical link.
  - hreflang (documented scope decision, `internal/seo.js`'s module
    documentation): `build-input:2.0.0` has no translation/locale-variant
    linkage between distinct `content[]` records, so no
    `<link rel="alternate" hreflang="...">` is ever emitted in S2 — there is
    nothing declared to alternate to.
  - Redirect documents: unchanged from S2-T03
    (`internal/route.js#renderRedirectDocument`); every authored redirect was
    already an ordinary generated artifact with its manifest status fixed at
    `200`. This task packet's own scope only documents that fact here — see
    `test/seo-feeds-sitemap.test.js`'s module documentation.
  - Every manifest route this task adds carries the schema's exact
    `routeClass`/`mediaType` pair: `error`/`text/html; charset=utf-8` for
    `404.html`; `feed`/`application/atom+xml; charset=utf-8` and
    `feed`/`application/rss+xml; charset=utf-8` for the two feeds;
    `sitemap`/`application/xml; charset=utf-8` for the sitemap;
    `asset`/`application/json; charset=utf-8` for the search index.
  - New unit test `test/route-labels.test.js` (requested by the S2-T06
    reviewer): two labels whose ASCII-stripped prefixes collide (`"Alpha!"` and
    `"Alpha?"`) still produce distinct, stable `routeSegmentForLabel` segments.
  - New acceptance/determinism tests `test/seo-feeds-sitemap.test.js` and
    `test/helpers/xml-well-formed.js` (a dependency-free XML well-formedness
    checker for this repository's own generated feed/sitemap XML — no new pinned
    XML-parser dependency; `parse5` remains an HTML5 parser, not a meaningful
    well-formedness check for XML).
- S2-T07 Light/Dark/System appearance controller
  (`src/core/internal/appearance/`): `contract.js` is the one module every fixed
  `data-` attribute name (`data-gala-publication-root` presence,
  `data-gala-resolved-color-mode` exact-value, the template-internal
  `data-gala-color-mode-selection` bookkeeping attribute), mode value
  (`light`/`dark`/`system`), the versioned local storage key
  (`gala:appearance:color-mode:v1`), the control's `id` and the bootstrap
  script's output path/media type are exported from — the contract S2-T12's
  published theme styling catalog targets. `controller-markup.js` renders a
  native `<select>` bound to a visible `<label>`, message-catalog labels, into
  the header's `header-actions` slot (`internal/skeleton.js`'s
  `renderSlot`/`renderHeader` now accept the slot's inner markup instead of
  always rendering it empty). `bootstrap-script.js` is the one deterministic
  pre-paint bootstrap script this renderer ever emits: a synchronous phase
  (resolves the stored selection, or `system` on any missing/invalid/ unreadable
  value — a `localStorage` failure is always caught, leaving the session usable
  — against `prefers-color-scheme`, falling back to `light` when unavailable,
  and sets both root attributes before `<body>` is even parsed) plus a
  `DOMContentLoaded`-deferred phase (wires the control's `change` event and a
  live `prefers-color-scheme` subscription that only updates the resolved
  attribute while the selection is still exactly `system`, so an explicit choice
  is never overridden). It touches no network, cookie, account/tracking
  identifier or storage key other than its own, and never mutates inline style
  (no hide-until-ready trick). `src/core/index.js` writes the script into the
  candidate output directory and enters it into the manifest as an ordinary
  `manifestAsset` row (`{path, byteLength, sha256}` plus
  `application/javascript; charset=utf-8`), after the routes listing so it is
  never mistaken for an HTML route — this changed `manifest.assets.length` by
  exactly one on every build, so `test/media-pipeline.test.js`'s exact-count
  assertions were updated to match. `src/core/internal/eleventy-render.js`'s
  skeleton layout now also carries the `data-gala-publication-root` attribute on
  `<html>`, a `<meta name="color-scheme" content="light dark">` tag and the one
  `<script src>` reference, all fixed literals, still byte-identical on every
  route; `test/page-kinds.test.js`'s `<html>` structural regex was widened to
  admit the new attribute. With JavaScript disabled the control still renders
  and is fully keyboard-operable; the resolved-mode attribute is simply never
  set, and `<meta name="color-scheme">` alone already carries
  `prefers-color-scheme` through to user-agent styling independent of any
  script. New pinned exact test-only dev dependency `jsdom@30.0.1`
  (`test/appearance-controller.test.js` executes the actual shipped bootstrap
  script bytes in a jsdom window rather than a hand-reimplemented mirror of its
  logic). The per-artifact CSP baseline is unchanged (the bootstrap is an
  external, same-origin file under the existing `script-src 'self'` baseline —
  no inline script, so no hash/nonce/ `unsafe-inline` is ever added).
- S2-T06 core semantic skeleton, page kinds and navigation renderer:
  `src/core/internal/skeleton.js` (skip link, header, primary/footer navigation,
  breadcrumbs, pagination controls, the nine versioned core semantic slots plus
  the collapsed `article-footer-ad` slot, and `renderPageBody`'s one shared
  landmark composition every page kind funnels through),
  `src/core/internal/page-kinds.js` (`profile`, `author`, `article`, `page`,
  `index`, `tag`, `series` and `archive` page-kind assembly, plus the pure
  `renderErrorPageBody` for a future `404.html` caller),
  `src/core/internal/messages.js` (the core chrome message catalog every
  user-visible skeleton/navigation string is looked up from), and
  `src/core/internal/text-direction.js` (deterministic `dir` resolution from a
  BCP-47 language tag; `build-input:2.0.0` carries no separate direction field).
  `internal/route-labels.js` derives a deterministic, collision-free route
  segment for an arbitrary tag/series label. The `skeleton.njk` layout in
  `internal/eleventy-render.js` now sets `dir` and no longer wraps content in
  its own `<main>` (every page kind supplies its own complete landmark
  structure). `renderPublication` renders every generated page kind, still
  through the same S2-T04 output-security pipeline and S2-T03 manifest assembly.
  New dev dependency `parse5@8.0.1`, used only by the new structural
  landmarks/heading-order test.
- S2-T05 media pipeline (`src/core/internal/media/`), run from
  `renderPublication` after the Eleventy route listing: bounded JPEG (via the
  pinned pure-JS `jpeg-js` 0.4.4 decoder/encoder, zero dependencies, no native
  addon or WebAssembly) and PNG (hand-written, Node built-in `zlib`) decode with
  decompression-bomb and dimension/pixel/byte ceilings reused from DEC-097's
  closed binary-asset decoder bounds; bounded WebP/AVIF container and
  declared-dimension validation (documented scope decision: no full entropy
  decode or derivative generation for either format); metadata stripping and
  EXIF-orientation application before every derivative is produced;
  deterministic content-addressed responsive derivatives at fixed widths
  `320/640/960/1280/1920` below the source width; unconditional SVG rejection as
  an image reference (`MEDIA_SVG_REJECTED`); a WOFF2-only, size-bounded font
  policy for `appearance.fontAssets`; and a new `MediaPipelineError` (with a
  stable `reasonCode`) for every fail-closed rejection. New required
  `options.sourceDirectory` on `renderPublication`: the caller-mounted,
  read-only repository source tree `resolvedFile` references point into,
  verified byte-for-byte against `build-input`'s declared `sourceDigest` before
  decode. `src/core/index.js` now passes the pipeline's real `manifestAsset[]`
  rows into `buildArtifactManifest` (previously always `[]`);
  `src/core/manifest.js` itself is unchanged. Unit tests for every codec/probe
  (`test/media-codecs.test.js`) and acceptance tests through `renderPublication`
  (`test/media-pipeline.test.js`), including a two-clean-build byte-equality
  test on generated derivatives, generated from small deterministic in-code
  fixtures (`test/helpers/media-fixtures.js`) since the `@rathnasgala2/schemas`
  S2 fixture corpus carries only placeholder `resolvedFile` digests, never real
  image/font bytes.
- S2-T04 output-security pipeline (`src/core/internal/content-security.js`,
  `src/core/internal/render-policy-content.js`): `contracts/render-policy.jcs`
  is now the real, closed sanitizer/parser catalog (no self-digest) instead of
  S2-T02's scaffold placeholder, generated deterministically by
  `scripts/generate-contracts.mjs` from one shared module also used to build the
  runtime markdown-it/sanitize-html/highlighter configuration, so the published
  contract and the enforced policy cannot drift apart. Every
  `renderableBody.renderPolicy` in a `build-input:2.0.0` instance (publication
  profile, footer card, every content record) is verified to byte-equal
  `SHA256(UTF8("GALA-RENDER-POLICY-V2\0") || <contract file bytes>)` before any
  directory is created or Eleventy ever runs, and a non-empty
  `modules`/`placements` value is independently rejected as a
  belt-and-suspenders check; either failure raises the new
  `RenderPolicyViolationError`, exported from `src/core/index.js`.
- **Division of labour** (DEC-097 section 5; `build-input.schema.json` fixes
  `renderableBody.bodyMediaType` as `const: "text/html"`): a
  `renderableBody.body` inside a validated `build-input:2.0.0` instance is
  already render-policy-conformant HTML, produced once upstream of this renderer
  — never re-parsed as Markdown here.
  `normalizeAuthoredMarkdown(markdownSource) -> { html, bodyDigest }`, exported
  from `src/core/index.js`, is the **public upstream** normalization step a
  `build-input:2.0.0` producer (`publish-kernel`/`publish-action`) runs once per
  authored Markdown source: `markdown-it` 14.3.1 configured exactly
  `{ html: false, linkify: false, typographer: false }`, with a replaced
  `validateLink` admitting only `https`, `http`, `mailto` or a schemeless
  relative path/fragment (rejecting `javascript:`, `data:`, `blob:`, `vbscript:`
  and protocol-relative URLs, including WHATWG-style tab/newline scheme
  obfuscation) and a markdown-it core rule assigning deterministic,
  collision-free heading `id`s. Fenced code passes through an owned highlighter
  over `@11ty/eleventy-plugin-syntaxhighlight` 5.0.2's Prism-backed markdown-it
  highlight function, called only for a closed grammar catalog (`bash`, `css`,
  `diff`, `java`, `javascript`, `json`, `jsx`, `markdown`, `markup`, `python`,
  `sql`, `tsx`, `typescript`, `yaml`); every other fence language falls back to
  markdown-it's own escaped-and-unhighlighted rendering, never reaching the
  upstream plugin's unescaped raw-passthrough branches. The resulting fragment
  is sanitized with `sanitize-html` 2.17.7 against a closed
  tag/attribute/class/scheme allowlist (no `style`, no `on*`, no `srcdoc`, no
  `id` outside generated heading IDs; `nonTextTags` extended so a stripped
  `<script>`/`<style>`/`<iframe>`/`<object>`/`<embed>`/`<svg>`/`<math>`/
  `<template>`'s own text content can never leak; `img[src]` restricted to
  repository-relative paths, `a[href]` to `https`/`http`/`mailto` with
  `rel="noopener noreferrer"` added to every absolute link and no `target` ever
  emitted), followed by a fail-closed residual-active-content scan.
  `renderPublication` itself never calls `normalizeAuthoredMarkdown`; it calls
  the new `assertPolicyConformantHtml(body, bodyDigest, location)` instead,
  which verifies `bodyDigest` byte-equals a fresh `computeBodyDigest(body)`
  (also newly exported) and that re-sanitizing `body` reproduces it
  byte-for-byte (an idempotence check — genuinely conformant output cannot
  change under its own sanitizer allowlist), then inserts the verified `body`
  verbatim.
- Every rendered page now carries the exact per-artifact CSP baseline
  (`default-src 'none'; base-uri 'none'; object-src 'none'; frame-ancestors 'none'; form-action 'none'; script-src 'self'; style-src 'self'; img-src 'self'; font-src 'self'; connect-src 'none'; media-src 'self'; manifest-src 'self'; worker-src 'none'`)
  as a `<meta http-equiv="Content-Security-Policy">` tag in
  `src/core/internal/eleventy-render.js`'s skeleton layout, byte-identical on
  every route.
- New tests: `test/content-security.test.js` covers both public surfaces —
  `normalizeAuthoredMarkdown`'s markdown-it option/adversarial corpus (script
  tags, event handlers, `javascript:`/`data:`/protocol-relative URLs including
  tab-obfuscated schemes, SVG-in-HTML, nested/unbalanced raw markup, a Unicode
  homoglyph URL, the closed highlighter grammar catalog, deterministic heading
  IDs, cross-origin link `rel` handling, `img[src]` scheme restriction) and
  `renderPublication`'s verify-then-insert path (`renderPolicyIdentity`
  computation and mismatch rejection, a `bodyDigest` mismatch negative, a
  non-conformant-HTML-with-matching-digest negative — real `<script>` markup
  that fails the sanitizer-idempotence check even though its digest is
  internally consistent — a realistic multi-element-HTML case proving an
  already-conformant body is inserted as live markup rather than re-escaped, the
  CSP baseline, and a golden byte-exact output test on the package's canonical
  `build-input:2.0.0` fixture, whose plain-text body is now inserted as the bare
  text node it already is, with no markdown-it `<p>` wrapping applied by this
  renderer). `test/contracts-presence.test.js`'s render-policy test now asserts
  the real closed catalog instead of scaffold identification fields.
  `test/helpers/schema-fixtures.js`'s `applyCurrentRenderPolicy` now also
  corrects each fixture's `bodyDigest` to match its own placeholder `body` text,
  so existing S2-T03 fixture-driven tests (which use the upstream schema
  package's placeholder `renderPolicy`/`bodyDigest` digests) continue to
  exercise real rendering under the now-enforced identity and digest checks.
- S2-T03 renderer adapter: `renderPublication(buildInput, options)`, the
  package's only documented entry point, added under `src/core/`. It validates a
  candidate `build-input:2.0.0` document with `@rathnasgala2/schemas`'
  `validateGalaDocument` and fails closed (`BuildInputValidationError`) before
  anything is written; renders the publication profile and every selected
  content record, plus every authored static redirect document, through a fully
  confined, single-pass programmatic Eleventy 3.1.6 build
  (`src/core/internal/eleventy-render.js`, the only module permitted to import
  `@11ty/eleventy`); and assembles, digests (RFC 8785 JCS plus the DEC-097
  section 8 `GALA-*-V2` domain separators) and schema-validates a closed
  `artifact-manifest:2.0.0` instance before returning it.
- Eleventy confinement: `configPath: false` disables `.eleventy.js` discovery
  entirely (proven by `test/eleventy-confinement.test.js` running the confined
  call in a subprocess whose `cwd` holds a decoy config file that throws if
  loaded); every page is supplied as an in-memory virtual template with
  `templateEngineOverride: false` so author body content is never interpreted as
  Nunjucks/Liquid syntax; only one full `.write()` build pass runs, never
  `.watch()` or an incremental build; and the adapter touches no filesystem path
  outside the caller-declared output/work directories.
- `src/core/manifest.js` documents and implements the manifest fields this
  renderer can and cannot derive from `build-input` alone: routes, assets,
  redirects, `includedSources` (via `src/core/internal/source-inventory.js`) and
  every renderer-computed digest are derived from `build-input`; `builder`,
  `sourceIdentity.repository`, `workflowIdentity`, `buildToolVersions` and
  `excludedInputs` are accepted from an explicit, validated `options.provenance`
  bundle supplied by the caller (`publish-kernel`/`publish-action`, S2-T15
  through S2-T20), never fabricated.
- Acceptance tests using the `@rathnasgala2/schemas` S2 fixture corpus
  (`test/renderer-fail-closed.test.js`, `test/renderer-manifest.test.js`) and a
  two-clean-build byte-equality plus digest-equality test on the package's
  canonical `build-input:2.0.0` fixture (`test/renderer-determinism.test.js`);
  the full hostile-environment determinism harness is S2-T09's deliverable.
- Fixed the carried-over `sbom:generate`/`sbom:check` non-determinism: the new
  `scripts/sbom-normalize.mjs` and `scripts/apply-sbom-normalization.mjs`
  replace `cyclonedx-npm`'s fresh random `serialNumber` and wall-clock
  `metadata.timestamp` with values derived only from the described package's own
  identity, so `sbom.cdx.json` no longer changes on every generation of an
  unchanged dependency graph; `scripts/check-sbom-current.mjs` now regenerates
  and normalizes into a temporary file and byte-compares it against the
  committed file, an honest drift check rather than a bare presence check.
- S2-T02 repository scaffold: `@rathnasgala2/template@2.0.0` package metadata
  with exact pins (Node 24.18.0, npm 11.16.0, Eleventy 3.1.6, markdown-it
  14.3.1, sanitize-html 2.17.7, `@11ty/eleventy-plugin-syntaxhighlight` 5.0.2)
  and an npm lockfile v3.
- `src/core/` established as the only admitted source root, with an automated
  module-tree absence gate (`test/module-tree-absence.test.js` plus a
  dependency-cruiser `only-src-core-is-a-source-root` rule) enforcing that no
  `src/modules/` tree, module package or module runtime is ever added.
- `contracts/render-policy.jcs` and `contracts/theme-styling-contract.jcs`
  scaffold placeholders, emitted and drift-checked as compact RFC 8785 JCS by
  `scripts/generate-contracts.mjs`; their exact published content lands in
  S2-T04 and S2-T12 respectively.
- Quality gate tooling: Prettier, ESLint flat config with `eslint-plugin-jsdoc`,
  `tsc --checkJs --noEmit` against a hand-maintained `types/index.d.ts`,
  dependency-cruiser architecture/boundary checks, `jscpd` duplication scanning,
  the Node native test runner, a license-inventory script and a
  `cyclonedx-npm`-backed SBOM script, wired together as `npm run verify`.
- `@rathnasgala2/schemas@2.0.0` consumed from the LOCAL-1 packed tarball, with
  version and integrity pinned in `package-lock.json`.
- `CLAUDE.md`, README and this changelog, following `orchestration/WORKSPACE.md`
  sections 6 and 13.
