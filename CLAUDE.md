# Repository instructions

## Purpose

Own the deterministic Eleventy-backed static publication renderer that turns a
validated `build-input:2.0.0` instance into a candidate output directory plus an
`artifact-manifest:2.0.0` instance. Never own deployment, provider credentials,
theme presentation bytes, or any `interactions` / `newsletter` / `prism` module
boundary (document 32 section 3.1; brief S2 section 1). Whitelabel is not a
module: the footer's credit link (it carries the line "Own your audience instead
of renting it.", then "Galascribe") is a core appearance switch,
`appearance.attribution.showMadeWith` (absent or `true` shows it, `false` omits
it), read in `src/core/index.js` and applied by `renderFooter`. Editions
(`kind: "edition"` documents) are a core content kind too, not a Prism module:
`internal/editions.js` places them beside their article and the page kinds
render them; nothing here generates one.

## Commands

Use Node.js 24.18.0 and npm 11.16.0 (`.nvmrc` and `.node-version` pin the same
version). Run `npm install`, then `npm run verify` before review. Use
`npm run format` only to apply formatting, `npm run contracts:generate` only
when a later task changes a contract's published content, and
`npm run licenses:generate` / `npm run sbom:generate` after a dependency change.

## Architecture boundaries

`src/core/` and `src/modules/interactions/` are the only source roots.
`src/core` never imports from `src/modules`; the interactions browser script is
emitted as data (read from disk). No other module tree, import edge or
registration stub is added. `.dependency-cruiser.cjs`'s
`only-core-and-interactions-are-source-roots` and `core-never-imports-modules`
rules, ESLint's `no-restricted-imports` on `src/core`, and
`test/module-tree-absence.test.js` enforce this; either failing blocks merge.
Eleventy 3.1.6 (added in S2-T03) must stay fully confined behind the renderer
adapter: no Eleventy object, plug-in API, config object or Nunjucks environment
may cross the adapter boundary in either direction.

## Journey documents

One document per user journey, end to end (App, API, workers, the person's
repository, this template and the published site), lives in the App repository
at `../app/docs/journeys/`, indexed by goal and by route in
`../app/docs/journeys/README.md`. The reader-side journeys
(`reader-site-experience`, `reader-follows-and-feed`,
`reader-comments-and-moderation`, `reader-subscribes-newsletter`,
`audience-manage`) describe this repository's pages and scripts.

- Before changing what a published page shows or what a reader script does, read
  the journeys that name it and each one's "Connections to other journeys".
- A change here that alters what a reader or a writer sees (a sentence, a state
  of a reader script, when a post is shown or hidden, a consent or legal piece)
  updates the journey document in the App repository as part of the same piece
  of work. The App's tests cannot see this repository, so nothing fails if the
  document is left stale.
- A defect found while reading goes under that document's "Known open gaps"; a
  gap fixed here is removed from the list.

## What never goes here

Do not add any `src/modules/` tree other than `interactions`, provider adapters,
deployment or publish-kernel logic (owned by `publish`), theme presentation
CSS/assets (owned by `theme-*`), schema authoring (owned by `schema`), a `bin`
named `gala`, or any `interactions`/`whitelabel`/`newsletter`/`prism` module
boundary (the attribution switch above stays a core appearance setting). Reader
consent and analytics are a core privacy setting in the same way:
`build-input.modules.analytics` is handled under `src/core/internal/analytics/`
(banner, footer button, consent script, provider CSP sources, the analytics
paragraph of the policy pages' Galascribe section), never in a new
`src/modules/` tree. The Terms and Privacy pages
(`src/core/internal/policy-pages.js`) are core for the same reason: the site's
own text plus a template-owned, non-editable Galascribe section. Authored policy
Markdown sources are manifest `includedSources` rows
(`internal/source-inventory.js`, role `content`); the shipped default text is
not a repository file and lists none.

## Contract sources and generation commands

This source develops and tests against `@rathnasgala2/schemas@3.72.0` (installed
exactly by the lock, from the npm registry); the published peer range is
`^3.26.0`. Template 4.4.0 publishes styling contract 4.1.0
(`TEMPLATE_STYLING_CONTRACT_VERSION`; its `templateVersion` is 4.4.0, and
schemas 3.16.0's `theme-contract` admits it with `templateRange` `^4.4.0`).
`TEMPLATE_STYLING_CONTRACT_TEMPLATE_VERSION` is the template version that
introduced the current contract: it stays 4.4.0 through patch releases until the
hook catalog changes again, the scaffold and test fixtures write `templateRange`
as `^` that value (never `^` the renderer's own version), and
`test/pinned-versions.test.js` asserts only that `package.json`'s version
satisfies it. It owns two of its own published contracts,
`contracts/render-policy.jcs` and `contracts/theme-styling-contract.jcs`,
emitted as compact RFC 8785 JCS by `npm run contracts:generate` and
drift-checked by `npm run contracts:check`. `contracts/render-policy.jcs` is
S2-T04's real, closed sanitizer/parser catalog, generated from
`src/core/internal/render-policy-content.js` (the single source of truth both
the published contract and the runtime output-security pipeline in
`src/core/internal/content-security.js` read from);
`contracts/theme-styling-contract.jcs` is S2-T12's real, closed
`templateStylingContract` catalog (DEC-097 section 4), generated from
`src/core/internal/appearance/styling-contract.js` — one reviewed source module
enumerating every hook this renderer actually renders (landmarks,
prose/code/control type selectors, the base Prism `.token`/`.language-*` class
hooks, the `#main-content`/appearance-toggle id hooks, and one attribute-value
hook per `data-gala-slot`/`data-gala-page-kind` value, and (contract 3.0.0) one
`ui-*` hook per `g-*` component class in `COMPONENT_CLASS_GROUPS`), capped at
256 `publicThemeSlotHooks`. `test/theme-styling-contract.test.js` drift-checks
the published contract against a rich rendered-HTML fixture in both directions
(every hook actually rendered; every rendered hook-like construct published) and
validates `theme-contract:2.0.0` fixtures for both palettes with
`@rathnasgala2/schemas`' own exported `validateGalaDocument`. Classes only the
site script creates (search dialog, code block chrome) live in the `script`
group of `COMPONENT_CLASS_GROUPS`; the drift test checks them against the script
source. The `gala-base` layer owns layout and component CSS and reads only
contract-3 tokens (`test/base-layer-tokens.test.js`).
`src/core/internal/theme-assets.js` is the optional theme-asset copy/link
integration layer (`options.themeDirectory` on `renderPublication`); see the
README's S2-T12 section for the full division of labour with S2-T11's
theme-release conformance runner and S2-T13's real theme CSS. Every
`theme.json`-declared path it reads is untrusted input, validated with
`assertSafeThemeRelativePath`/`assertContainedThemePath` (no `..`, no absolute
path, no backslash, NFC-normalized, no symlink component, and the fully resolved
path must stay inside `themeDirectory`) before the file is ever opened —
independent-review finding B1. Every asset class this renderer writes (media
derivatives, the appearance bootstrap script, theme CSS/passive assets) has its
physical output path and its `manifestAsset.path` `basePath`-joined through
`internal/route.js`'s `projectFixedAssetPath`, matching the href it also emits —
independent-review finding B2; a mismatch here is a real 404 under the
local-directory adapter, not just a cosmetic href bug, since that adapter serves
a manifest `path` verbatim.

**Division of labour (`renderableBody.body` is already HTML, never re-parsed):**
per DEC-097 section 5 and `build-input.schema.json`'s
`renderableBody.bodyMediaType: const "text/html"`, a `renderableBody.body`
inside a validated `build-input:2.0.0` instance is already the render policy's
markdown-it/sanitize-html/highlighter output, produced once upstream by
`publish-kernel`/`publish-action`. `normalizeAuthoredMarkdown` (exported from
`src/core/index.js`) is that upstream normalization step; `renderPublication`
itself never calls it on, and never runs markdown-it on, a `body` it receives —
it only verifies `bodyDigest` and re-sanitization idempotence
(`assertPolicyConformantHtml` in `src/core/internal/content-security.js`) before
inserting the body verbatim. That includes `build-input.policies` bodies, which
are verified exactly like content bodies. The one exception is the shipped
default policy text: when `policies` is absent, `internal/policy-pages.js`
renders `@rathnasgala2/schemas/site-policy-defaults` (Markdown source, not a
received body) with `normalizeAuthoredMarkdown`. Do not add any other
markdown-it call inside the `renderPublication` code path; that would
double-escape every already-rendered tag.

**Content images:** every body `<img src>` must resolve, by the one rule in
`src/core/internal/media/content-images.js`, to an image entry in its document's
`content[].media[]`; `renderPublication` resolves them all before anything is
written (`BuildInputValidationError`, `MEDIA_REFERENCE_UNRESOLVED` otherwise),
adds them to the media pipeline's references, and replaces each `<img>` with
markup naming only pipeline output (`components.js` `createContentImage`). Never
copy a source file into the output; never let an unresolved `<img>` reach a
page.

**Editions:** a `kind: "edition"` record renders at `/<edition.of>/quick-read`,
`/standard` or `/deep-dive`, canonical to its article, `noindex, follow`, with
`data-gala-page-kind="article"` (the published page-kind hooks do not change).
It is in no listing, feed, sitemap, search index or `llms` document, and it
carries no interactions. The article and each edition share one
`<nav aria-label="Editions">` in the `edition-selector` slot at the end of the
article head, styled only through hooks the base layer already owns. An edition
that names no article of the build, repeats one, or takes another document's
route fails the build before anything is written (`resolveEditions`). Staleness
is decided upstream: never compare digests here.

**Fenced blocks and files:** the `video`, `bookmark`, `file`, `poll`, `quote`,
`steps`, `stats`, `compare`, `cta` and `mermaid` fences, and the `callout` (an
alert block quote, `> [!TIP]`, wrapped by a markdown-it core rule in
`content-security.js`, not a fence) (`internal/fenced-blocks.js`, catalog in
`render-policy-content.js`) emit only allow-listed tags and the `figure`
attributes the policy names; the language-specific card
(`internal/content-blocks.js`) is drawn at render time, never stored. A `file`
block's PDF resolves like a body image (`media/content-files.js`) and is emitted
content-hashed (`media/files.js`). A drawn `mermaid` diagram is two links to its
own SVG files; the viewer (`gala-diagram.js`, linked only on pages with a drawn
diagram, sentences as `data-*` attributes of its own tag) opens it in a native
dialog. No third-party script ever runs and a frame appears only after a tap
(`gala-video.js`; CSP `frame-src` names the two video hosts, plus a
publication's `embeds.allowedOrigins` when it has them). Every member a schemas
release added (PDF `media[]` entries, `publication.recommendations`,
`comments.likes`, `publication.listen.podcast`, post `social` and `embed`,
`publication.embeds`, `modules.ads`) is defined by the pinned schemas 3.72.0 and
validated by the schema itself; `internal/forward-compat.js` is gone. The
template checks only what the schema leaves to its consumers (a recommendation's
address is unique and its day is a real one, `readRecommendations`; a frame's
origin is on the allowlist, `embedAllowed`; the podcast cover's pixels). When a
newer schemas release adds a member this renderer reads before the pin reaches
it, strip it for the schema validation in one named step and delete that step
when the pin moves.

## Interactive preview

`options.preview.interactive` (`internal/interactive-preview.js`) is the one
preview option that runs scripts. It is built for the App's sandboxed `srcdoc`
frame (`allow-scripts allow-popups allow-popups-to-escape-sandbox`, no
`allow-same-origin`, no `allow-forms`; the App adds `allow="clipboard-write"`)
and must stay safe there: the page's scripts are inlined with the exact built
bytes (`internal/preview-scripts-data.js` is generated by
`scripts/generate-preview-scripts.mjs` and drift-checked in
`test/preview-interactive.test.js`), the template-owned runtime
(`internal/preview-runtime-source.js`) is inlined first in `<head>`, and the CSP
is built here with a `script-src` of SHA-256 hashes of exactly those scripts.
Never add `'unsafe-inline'`, `'unsafe-eval'` or `'unsafe-hashes'`, never let the
runtime send anything but a `GET` of `<apiOrigin>/v2/public/` read paths to the
network (every other request is simulated), and never serialize the runtime-only
`preview*Label` messages into a built page. A change to a browser script changes
its inline text: regenerate with
`node scripts/generate-preview-scripts.mjs && npx prettier --write src/core/internal/preview-scripts-data.js`.
The interactive parity (the page equals the build once only the scripts, the
runtime and its data, the CSP, the inline styles and the colour mode are
removed) is asserted for every page of every fixture in
`test/preview-parity.test.js`.

## How to run locally

Activate Node 24.18.0, run `npm install`, then `npm run verify`. This repository
has no service or external runtime dependency; the execution phase added by
S2-T03 onward has no ambient network, credentials or wall-clock dependence by
design.

## Review checklist

Confirm: exact dependency pins (Eleventy 3.1.6, markdown-it 14.3.3,
sanitize-html 2.18.1, syntaxhighlight 5.0.2, `prismjs` 1.30.0, `jpeg-js` 0.4.4,
`beautiful-mermaid` 1.1.3) unchanged from `test/pinned-versions.test.js`;
lockfile v3; `src/core/` remains the only source root; no `bin` named `gala`; no
default export other than the three documented entry points (`.`, the browser
`./preview`, and the browser-loadable `./diagram-renderer`, the Mermaid renderer
the App loads on demand, never reached from `./preview`); the `./preview` import
graph still reaches no Node-only module (`test/browser-safe-imports.test.js`,
the `preview-entry-*` dependency-cruiser rules) and every preview renderer still
equals the built page (every content kind, home, language section home, profile,
Contact, Terms and Privacy: `test/preview-parity.test.js`; the shipped policy
text in `policy-defaults-data.js` is regenerated with
`scripts/generate-policy-defaults.mjs`); `contracts/*.jcs` still canonical;
`renderPublication`'s required `options.sourceDirectory` (S2-T05: the
caller-mounted, read-only repository source tree `build-input`'s `resolvedFile`
references point into, distinct from `outputDirectory`/`workDirectory`) is still
asserted and wired through to the media pipeline; every emitted asset reference
(media, appearance script, theme CSS, print CSS) is `basePath`-joined (S2-T12);
the optional `options.themeDirectory` stays additive (every pre-S2-T12 render
path is unaffected when it is absent); and every gate in `npm run verify`
passing before approval.
