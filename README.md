# `@rathnasgala2/template`

**Part of [Galascribe](https://galascribe.com)**, blog publishing software and a
Markdown publishing platform for a site you own: you write in an editor, every
post is a Markdown file in your own GitHub repository, and the site is published
to GitHub Pages on your own domain, with scheduled posts, RSS feeds, six
built-in themes and search. This repository is the static site renderer that
turns those Markdown files into the published site.
[What Galascribe does](https://app.galascribe.com/features) ·
[Markdown publishing platform](https://app.galascribe.com/markdown-publishing-platform)

The deterministic Eleventy-backed static publication renderer for Galascribe's
portable author repository format. It is one of the three author-facing S2
artifacts, alongside one `@rathnasgala2/theme-*` package and
`@rathnasgala2/publish-action`.

This package is JavaScript ESM on Node 24, authored without TypeScript sources:
every export carries JSDoc types, checked by `tsc --checkJs --noEmit` against a
hand-maintained `.d.ts` surface.

## Status

This repository's scaffold (exact pins, `src/core/`-only layout, module-tree
absence gate, quality-gate tooling) plus its renderer adapter:
`renderPublication(buildInput, options)`, exported from `src/core/index.js`, is
the package's one documented entry point. It:

1. validates a candidate `urn:gala:schema:build-input:2.0.0` document with
   `@rathnasgala2/schemas`' `validateGalaDocument` and fails closed
   (`BuildInputValidationError`, before anything is written) on an invalid one;
2. renders the publication profile (when selected) and every selected content
   record, plus every authored static redirect document, as complete documents
   (`src/core/internal/site-render.js` assembles the pages and
   `src/core/internal/document-shell.js` wraps each in its `<head>` and
   `<body>`), then writes them through a single confined, single-pass
   programmatic Eleventy 3.1.6 build behind
   `src/core/internal/eleventy-render.js` — the only module in this repository
   permitted to import `@11ty/eleventy`, so no Eleventy object, plug-in API or
   config object ever crosses back out of it; and
3. assembles, digests and schema-validates a closed
   `urn:gala:schema:artifact-manifest:2.0.0` instance describing the candidate
   output directory.

The media pipeline lives under `src/core/internal/media/`, run from
`renderPublication` after the Eleventy route listing so its output is never
mistaken for an HTML route:

- **Bounded decode.** JPEG (via the pinned pure-JS `jpeg-js` decoder, no native
  addon or WebAssembly) and PNG (hand-written, using Node's built-in `zlib` with
  a decompression-bomb-bounded inflate) are fully decoded to RGBA8; WebP, AVIF
  and GIF get bounded container/declared-dimension validation without a full
  entropy decode, and their original bytes pass through unmodified (a documented
  scope decision — see `webp-probe.js`/`avif-probe.js`/ `gif-probe.js`; an
  animated GIF keeps its animation). Every format shares one set of resource
  ceilings in `limits.js` (raster dimension, pixel count, decoded-buffer and
  source-byte caps reused from the theme package's own closed binary-asset
  decoder bounds, plus this renderer's own documented per-publication ceilings).
- **Metadata strip, orientation.** PNG/JPEG derivatives are always re-encoded
  from decoded pixels, never byte-copied, so no ancillary/EXIF metadata survives
  into a derivative; JPEG's EXIF `Orientation` tag is read and applied
  (rotate/flip) before any derivative is produced.
- **Deterministic responsive derivatives.** Content-addressed
  `assets/media/<sourceDigest>/{original,<width>w}.<ext>` files at fixed widths
  `320/640/960/1280/1920` (below the source width), re-encoded with fixed,
  pinned encoder settings so two clean builds of the same source produce
  byte-identical derivative files.
- **SVG rejection.** Any byte sequence recognized as SVG/XML is rejected
  unconditionally as an image reference (`MEDIA_SVG_REJECTED`) — SVG is never
  processed as author media.
- **Font policy.** `appearance.fontAssets` entries must be bounded WOFF2 (exact
  signature, a fixed 4,194,304-byte font cap); a remote font reference cannot
  enter `build-input` in the first place (`resolvedFile` is always a
  repository-relative path), so "no remote font is ever retrieved" holds
  structurally.
- **Fail-closed errors.** Every rejection — oversize, decompression bomb, digest
  mismatch, SVG, unrecognized format, invalid font — is a `MediaPipelineError`
  with a stable `reasonCode`, thrown before anything is written.

`options.sourceDirectory` is the caller-mounted, read-only repository source
tree `build-input`'s `resolvedFile` references point into; every referenced
file's bytes are read from there and verified against `build-input`'s declared
`sourceDigest` before being decoded.

### Content images

Every `<img>` in a rendered body must name an image file `build-input`
inventories for that document in `content[].media[]` (an entry whose `mediaType`
is `image/png`, `image/jpeg`, `image/webp`, `image/avif` or `image/gif`). The
`src` is resolved by one rule (`src/core/internal/media/content-images.js`): it
is entity-decoded; a scheme, a protocol-relative `//`, a query or a fragment
never resolves; one leading `/` or `./` is dropped (paths are
repository-root-relative); the rest is percent-decoded and NFC-normalized; an
empty, `.` or `..` segment never resolves; the result must equal an inventoried
`path`. The publication profile and the footer card (checked only when enabled,
since only then is it rendered) have no inventory, so an image there never
resolves.

An image that resolves to nothing (a remote image included: the render policy
already strips its `src`) fails the build with `BuildInputValidationError`, one
`MEDIA_REFERENCE_UNRESOLVED` diagnostic per image (`instancePointer` names the
body, `reference` the `src`), before anything is written. An inventoried file
the media pipeline rejects fails with that `MediaPipelineError` reason code,
also before anything is written.

A resolved image runs through the media pipeline and renders as
`<img src srcset sizes="(max-width: 960px) 100vw, 960px" alt width height loading="lazy" decoding="async">`:
`srcset` names every output file in ascending width (PNG/JPEG: each fixed
derivative width below the source plus the re-encoded original; GIF, WebP and
AVIF: the original only), and `src` is the widest of them no wider than 960
pixels, or the original when none is. `alt` is the authored text. The feeds
carry the same `src` as an absolute URL, without `srcset`. Only pipeline output
is written: the source file is never copied, and identical bytes under two paths
are processed and written once. Images use the base layer's existing `img`
rules; no class is added. The front-matter `hero` renders as the article's cover
`<figure>` above the body (`role: "decorative"` renders `alt=""`).

### Footnotes

`markdown-it-footnote` 4.0.0 turns `[^1]` and its definition into a numbered
reference (`<sup><a href="#fn-1" id="fnref-1">[1]</a></sup>`) and one closing
`<section class="g-footnotes"><ol><li id="fn-1">...` list whose notes end in a
back-link. The renderer rules are replaced in `internal/content-security.js`, so
the only markup that reaches the sanitizer is that: `section` (class
`g-footnotes` only), and an `id` on `a` (`fnref-N`) and `li` (`fn-N`) that match
those patterns. Ids are numbered in order of first use, so they are unique in a
post. A reference with no definition stays literal text. Feeds make the links
absolute; the email fragment drops the ids and classes; the base layer styles
the list from existing tokens and adds no public class.

### Fenced blocks: video, bookmark, file, poll, quote, steps, stats, compare, cta, mermaid, pagebreak and callout

A fenced code block whose info string is `video`, `bookmark`, `file`, `poll`,
`quote`, `steps`, `stats`, `compare`, `cta`, `mermaid` or `pagebreak` is a card,
a diagram or a page break instead of code (the `callout` is a block quote, not a
fence: see below). This is the authoring contract the App editor writes and
reads back; the blocks are part of the render policy (`fencedBlocks` in
`contracts/render-policy.jcs`), so a change to the grammar changes the policy
identity.

Grammar. The body is `key: value` lines. The value is the rest of the line,
trimmed (no quoting); blank lines are ignored; keys are case-insensitive; a key
the block does not know is ignored. A block is **malformed**, and renders as an
ordinary code block (never an error), when a non-blank line is not `key: value`,
a key repeats, a required key is missing or empty, or a value is invalid. Text
limits, in characters and without control characters: `title` 200, `description`
500, `site` 100.

````markdown
```video
provider: youtube
id: dQw4w9WgXcQ
title: Why we rebuilt it
poster: assets/why-we-rebuilt-it.jpg
```

```bookmark
url: https://example.com/essay
title: A good essay
description: What it argues, in a sentence.
site: Example
```

```file
path: docs/annual-report.pdf
title: Annual report 2026
description: The full report.
```
````

| Block      | Required                  | Optional              | Notes                                                                                                                                                              |
| ---------- | ------------------------- | --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `video`    | `provider`, `id`, `title` | `poster`              | `provider` is `youtube` (`id`: 11 characters of `A-Za-z0-9_-`) or `vimeo` (`id`: 1 to 12 digits). `poster` is a repository image path, resolved like a body image. |
| `bookmark` | `url`, `title`            | `description`, `site` | `url` is `http` or `https` without credentials. `site` defaults to the hostname without `www.`. No image: images come only from the repository (`img-src 'self'`). |
| `file`     | `path`, `title`           | `description`         | `path` is a repository path ending in `.pdf` (PDF only), resolved like a body image against the document's `media[]`.                                              |

**Polls.** A `poll` block asks one question with two to six options:

````markdown
```poll
id: best-day
question: Which day should the newsletter go out?
option1: Monday
option2: Friday
option3: Sunday
```
````

Keys: `id` (`^[a-z0-9][a-z0-9-]{0,30}$`, unique within the post: a second poll
with the same id is an ordinary code block), `question` (1 to 200 characters),
`option1` and `option2` (required), `option3` to `option6` (optional, no gaps;
`option7` or a gap makes the block malformed), each option 1 to 80 characters.
The stored and page form is the same, with no script needed:
`<figure class="g-poll" data-gala-block="poll" data-gala-poll="<id>"><figcaption>question</figcaption><ul><li data-gala-option="0">option</li>...</ul></figure>`.
The sanitizer keeps `data-gala-poll` only as a valid id and a list item's
`data-gala-option` only as `0` to `5`. With the interactions module on, the
interactions script reads the page's polls once
(`GET /v2/public/publications/{publicationId}/contents/{contentId}/polls`,
answering `{polls: [{pollId, total, options: [{index, count}], myOption?}]}`),
turns each list into option buttons, and a signed-in reader's click sends
`PUT .../polls/{pollId}/vote` with `{option}`; the percentages and the total
then show, and the reader may vote again to change it. A signed-out reader is
sent to sign in as a like does; every failure leaves the list and is announced
in the live region. The reader-visible sentences are in every message catalog
(`pollTotalLabel`, `pollYourVoteLabel`, `pollChangeHintLabel`,
`pollSavedLabel`). The interactive preview simulates the read and the vote.

**Quotes.** A `quote` block is a testimonial: the words, then who said them:

````markdown
```quote
text: The words the person said, on one line.
name: Their real name
role: Founder, Example Co
url: https://example.com
photo: images/people/jane.jpg
```
````

Keys: `text` (1 to 600 characters) and `name` (1 to 80) are required; `role` (1
to 80), `url` (`https://` only, no credentials, at most 2048 characters) and
`photo` (a repository image path, resolved and inventoried exactly like a
video's `poster`) are optional. Any other value makes the block malformed (a
code block). It works in posts and pages, with no script. Stored and page form
(escaped throughout, no class added to the public styling contract):
`<figure class="g-quote" data-gala-block="quote"><blockquote><p>text</p></blockquote><figcaption>[<img src alt="">]<a href>name</a>, role</figcaption></figure>`
(the name is plain text without a `url`; no `role` means no comma). The
sanitizer needs no new attribute. The block adds no structured data (no
`Review`, `AggregateRating` or `Quotation`); feeds and email fragments carry the
same figure, and `llms-full.txt` shows the text and a line `— name, role`.

**Checking a fence in an editor.** `canvasBlockProblem(name, body)` (from the
browser-safe `./preview` entry, with `CALLOUT_KINDS`, the limits constants,
`isPostActionUrl` and `calloutMarker`) is the renderer's own decision for a
`video`, `bookmark`, `file`, `poll`, `quote`, `steps`, `stats`, `compare`, `cta`
or `pagebreak` fence: `undefined` when it would be drawn, else `{code, key?}`
with `code` one of `not-key-value`, `repeated-key`, `missing`, `too-long`,
`gap`, `unpaired`, `too-few`, `too-many`, `control-character`, `bad-url`,
`not-empty` (a `pagebreak` with a body), `bad-value` (an unknown video provider,
a malformed video or poll id) or `bad-path` (not an admitted repository path).
It cannot know two things: a poll id used twice in one post (the second stays a
code block) and whether a `file`, `poster` or `photo` path exists in the post's
media (a build-time error, not a code block).

**Page breaks.** A `pagebreak` block, whose body must be empty, marks where a
long post turns a page. It is stored as
`<figure class="g-pagebreak" data-gala-block="pagebreak"></figure>` and stays in
the page's one document (search, feeds, email, `llms` text and reading time read
the same post; feeds and email show it as `<hr>`). With no script it is a rule
drawn by the base layer. A page that holds the marker links
`assets/gala-pages-v1.js` (written once, a manifest row, `data-pages-previous`,
`data-pages-next` and `data-pages-status` on its tag, the status sentence with
`{current}` and `{total}`; the sentences are the existing `previousPageLabel`,
`nextPageLabel` and `pageStatusLabel`): it splits the top-level children of the
post at the markers into `div.g-page`, shows one, and adds a `div.g-pagenav`
with two `g-btn` buttons and a status. Keys, swipe, `#page-N`, links into a
hidden page, `hidden="until-found"` and printing every page are in the script's
header. The styling contract is unchanged (`g-pagebreak`, `g-page` and
`g-pagenav` are structure-only).

**The book layout.** A site whose theme owns the `reader` composition
(`theme-storybook`) renders every article and plain page with
`articleLayout: 'book'`: `<article data-gala-article-layout="book">` holds the
title, a quiet author line (`p.g-dek`, the site name when there is no author)
and the post alone in `div.g-prose`; every other region (tags, the end-of-post
action, the author card, interactions, series box, pager) follows it in
`div.g-article-foot`. Without a script that is one scrolling column and the
header is the site name. A page rendered this way links
`assets/gala-reader-v1.js` (written once, a manifest row, its sentences as
`data-reader-*` attributes of its own tag; the pages script is not linked there)
and the font files under `assets/fonts/` (Literata for the text, Figtree for the
interface, Bagel Fat One for the display headings; Latin and Latin Extended,
`font-display: swap`, one `unicode-range` per subset, rules in
`assets/gala-reader-v1.css`; no font comes from another origin). The script
turns the document into a picture book and leaves the article where it is
(hidden): a dark cover, story scenes (the whole picture beside or above its
words, the rest of the space its own soft reflection), and a dark end scene. An
authored page is the content between page-break fences (an `h2` also starts
one); its first picture is the scene's picture and its other blocks, kept as
rendered, are the words; a second picture starts a new scene. One text scale
holds for the whole book: the largest at which every authored page that can stay
on one scene does; the words of a page too long for any allowed scale go on
following scenes with the same picture at that same scale (between blocks, then
between sentences, then between words, a list or a quote between its items and
then inside one; ordinary words never scroll, only code, tables and embeds do,
in their own scene). A short last page (at most two short paragraphs) or one
with a video card becomes the end scene; the video loads in place after a press.
Which scene shows is one state: the current scene and, while a page turns, the
one leaving; every other scene is hidden and inert, and an input during a turn
ends that turn at once and starts the next. A turn between two pictures is the
ink (both scenes are wiped along its front, so the two pages' words never lie on
each other); one picture on both sides glides to its new place while the words
change. The backdrop and the ink are WebGL; without it (or with a lost context)
the same turns run on the plain pictures, and with reduced motion pages turn at
once. Presses that follow each other fast never select text; the story's words
can still be selected by a slow press or a drag. Addresses are `#cover`,
`#page-N` and `#end`. Paper, White and Night are kept in `gala:reader:screen:v1`
(shared with the library) and follow the system until picked. Comments open a
sheet over the book. Any failure puts the post back and leaves the no-script
page. The styling contract is unchanged: the reader's classes are structure-only
and styled in `assets/gala-reader-v1.css` (an `@layer gala-base` block, written
and linked only on book and library pages, so a site of another composition has
no trace of the reader layouts). A scripted visit never paints the plain page
first: the reader and library script tags carry `blocking="render"`, and
`@media (scripting: enabled)` keeps the plain page hidden until the script has
run (it comes after three seconds if the script never does). Between the library
and a book the stylesheet opts in to cross-document view transitions
(`@view-transition { navigation: auto; }`): the old page gives way in a quarter
of a second, then the book arrives on its own ground once its fonts and first
picture are there. The page behind the book and every `theme-color` follow the
scene's colour.

**The library.** On a `reader` site, the home page and every post listing
(`homeLayout` and `listingLayout: 'library'`) render
`<section class="g-library" data-gala-library>`: the site name (`h1` on the home
page) and description, the shelf's heading with its count, `ol.g-shelf` with one
row per post of that HTML page (cover, title, first tag and reading time, the
publication date in `data-published`), the listing's own pagination, and
`nav.g-library-links` with every tag and series and its count. Without a script
that is a plain list, with the site's own header and footer. A page that holds
it links `assets/gala-library-v1.js` (written once, a manifest row, its
sentences as `data-library-*` attributes; Literata is written for these pages
too). The script builds one screen with no scrolling: five rows or six covers
(the choice is kept in `gala:library:view:v1`), paged by buttons, keys and
swipe, following the listing's previous and next pages past the ends; the state
column reads `gala:reader:progress:v1:<post path>`, which the reading view
writes. Collections and View are panels; Paper, White and Night are the book's
screens (`gala:reader:screen:v1`, Night is the site's dark mode). The footer
reads "Page N of M" for the screens of this HTML page; the arrows stay on where
a neighbouring listing page exists.

**Steps.** A `steps` block is a how-to as a numbered timeline:

````markdown
```steps
title: Move your newsletter in an afternoon
step1: Export your subscribers
detail1: Download the CSV file from your current tool.
step2: Import them
step3: Send a test issue
```
````

Keys: `step1` .. `step12` (2 to 12, no gaps, each 1 to 120 characters), optional
`detail1` .. `detail12` (each 1 to 400; a step may have none, a detail without
its step is malformed) and `title` (1 to 120). Stored and page form (identical;
the numerals are CSS counters, no numbers in the markup):
`<figure class="g-steps" data-gala-block="steps"><figcaption>title</figcaption><ol><li><strong>step</strong><small>detail</small></li></ol></figure>`.
`llms-full.txt` shows the title, then `1. **step**: detail` lines.

**Stats.** A `stats` block is two to four headline numbers:

````markdown
```stats
value1: 42%
label1: of readers reply to the first email
value2: 3 min
label2: to publish a post
```
````

Keys: `value1` + `label1` .. `value4` + `label4` (2 to 4 pairs, no gaps, both of
a pair required; value 1 to 12 characters, label 1 to 80) and optional `title`
(1 to 120). Form:
`<figure class="g-stats" data-gala-block="stats"><figcaption>title</figcaption><ul><li><strong>42%</strong><small>label</small></li></ul></figure>`.
The grid has as many columns as there are pairs (3 pairs drop to one column
under about 480 px, 4 pairs to two by two under about 640 px), so no row ends
with a single orphan. `llms-full.txt` shows `- **42%**: label` lines.

**Compare.** A `compare` block is two options side by side:

````markdown
```compare
title: Renting an audience or owning it
left: Rented platform
right: Your own site
left1: The platform owns the reader list
right1: You own the list and can export it
left2: Rules change without notice
right2: Your domain, your rules
```
````

Keys: `left` and `right` (headings, 1 to 40), `left1` + `right1` .. `left8` +
`right8` (1 to 8 pairs, no gaps, both of a pair required, each 1 to 160) and
optional `title` (1 to 120). Form:
`<figure class="g-compare" data-gala-block="compare"><figcaption>title</figcaption><ul><li><strong>left heading</strong><ul><li>item</li></ul></li><li><strong>right heading</strong><ul><li>item</li></ul></li></ul></figure>`.
Two equal cards side by side from about 560 px up, stacked below; the second
card carries the accent border; rows share a height across the cards where the
browser has subgrid. `llms-full.txt` shows a two-column Markdown table.

**Call to action.** A `cta` block is one button inside a post:

````markdown
```cta
title: Own your audience
text: Start a site your readers can follow without an algorithm in between.
label: Start free
url: https://galascribe.com
```
````

Keys: `label` (1 to 40) and `url` are required; `title` (1 to 120) and `text` (1
to 240) are optional. `url` follows the end-of-post action's `link` rule exactly
(`isPostActionUrl` in `internal/post-action.js`): an absolute `https://` URL
without credentials, or a site path starting with one `/`, at most 2048
characters, no whitespace. Stored form:
`<figure class="g-cta" data-gala-block="cta"><strong>title</strong><small>text</small><a href>label</a></figure>`.
The page form gives the link `class="g-btn"` and an arrow, `rel="noopener"` for
an `https://` address and the base path for a site path, on a centred quiet
panel. Email and feeds carry a button-style link; `llms-full.txt` shows
`**title** text [label](url)`.

**Callouts.** There is no `callout` fence. A callout is the alert block quote
that GitHub and AI assistants already write:

```markdown
> [!TIP] Send the newsletter on the same day every week. A second paragraph, a
> **bold** word or a [link](https://example.com) all work.
```

A block quote (not inside another quote) whose first paragraph's first line is
exactly `[!NOTE]`, `[!TIP]`, `[!IMPORTANT]`, `[!WARNING]` or `[!CAUTION]` (any
case, nothing else on that line) and that has content after the marker is a
callout; the marker line is removed and the rest of the quote, with its ordinary
Markdown, is the body. Anything else stays an ordinary block quote with its text
unchanged: an unknown word, a marker with no content after it, a marker that is
not first, text after the marker on its line, a quote nested inside another.
Stored form:
`<figure class="g-callout" data-gala-block="callout" data-gala-callout="tip"><blockquote>...</blockquote></figure>`
(`data-gala-callout` is admitted on `figure` only with one of the five kinds and
the callout class and block name). Page form: `role="note"`, named by its label,
a header line with the kind's icon and label (`calloutNoteLabel`,
`calloutTipLabel`, `calloutImportantLabel`, `calloutWarningLabel`,
`calloutCautionLabel`, in every catalog) and the body; each kind has its own
accent from existing tokens, and the icon and label always show. Feeds and email
carry the stored figure with the label as a bold first line; `llms-full.txt`
shows the original `> [!TIP]` form. All five blocks add no class or token to the
styling contract and mirror in right-to-left pages.

**Diagrams.** A `mermaid` block is a diagram, drawn when the site is built:

````markdown
```mermaid
accTitle: How a post is published
graph TD
  A[Write] --> B{Ready?}
  B -->|yes| C[Publish]
```
````

The body is Mermaid source, not `key: value` lines: 1 to 20 000 characters, no
control character other than a line feed or a tab (anything else is a code
block). Supported diagram types: flowchart / `graph`, sequence, state, class,
entity-relationship and `xychart`. `gantt`, `pie`, `mindmap`, `gitGraph`, an
empty diagram and any source the renderer rejects stay an ordinary code block; a
diagram never fails the build. An optional `accTitle: text` line (Mermaid's own
accessibility syntax) becomes the image's `alt`; otherwise the alt is the page
language's word for "Diagram" (`diagramAlt`). `accTitle` and `accDescr` lines
are removed before drawing. The drawing is `beautiful-mermaid` 1.1.3, pure
JavaScript, run in the build with no network; no script reaches the reader. Each
SVG is cleaned (every `@import` rule removed, the font replaced by a system
stack) and rejected when it still holds a script, `foreignObject`, event
attribute, `javascript:`, `<image>`, an external `url(...)`/`href` or any
`http(s)` address other than the SVG namespace, or exceeds 512 KB. Each diagram
is written twice, light and dark, at `assets/media/<sha256>/diagram-light.svg`
and `diagram-dark.svg` (media type `image/svg+xml`, one manifest row each, under
the base path). At most 100 distinct diagrams are drawn per publication, in
sorted order; later ones stay code blocks. Stored form:
`<figure class="g-diagram" data-gala-block="mermaid"><pre><code>escaped source</code></pre></figure>`
(the stored body never needs the renderer). Page form: the same figure holding
two `<img>` wrapped each in a link to its own SVG file (`loading="lazy"`,
`decoding="async"`, the SVG's own width and height), the first shown in the
light colour mode and the second in the dark mode by the base layer; with no
script a tap opens the SVG file, where the browser's own zoom works. A source
with no drawing is a plain `<pre><code>`. On a page with a drawn diagram only,
the site also links `assets/gala-diagram-v1.js` (its sentences are `data-*`
attributes of its own tag): it adds an expand button (44 by 44 px) to each
figure and makes a tap open the diagram in a full-viewport native `<dialog>`
that shows the same SVG file on a stage that pans and zooms like a canvas (drag
or one finger pans, two fingers pinch, the wheel pans, Ctrl or Meta with the
wheel zooms about the cursor, double tap or click zooms, `+` `-` `0` and the
arrow keys work, Escape closes and focus returns to the diagram). A wide diagram
opens at natural size at its start instead of squeezed to fit. Movement is one
CSS transform written in an animation-frame loop; under
`prefers-reduced-motion: reduce` nothing glides or eases. The script creates no
class of its own: its dialog is `dialog.g-diagram` and the base layer styles its
parts by structure only (the styling contract is unchanged). Feeds and email
fragments carry the source as a code block, the search index its text, and
`llms-full.txt` a fenced ` ```mermaid ` block. The browser preview draws a
diagram only when given `options.renderDiagram(source, {mode})` (shown from a
`data:image/svg+xml` URL; the preview's `img-src` must admit `data:`), and shows
the code block otherwise. The renderer is the package's third entry point,
`@rathnasgala2/template/diagram-renderer` (`renderDiagram`), which a browser
caller loads on demand and hands to the preview and to
`diagnoseDiagram(source, renderDiagram)` (from `./preview`, which never imports
the renderer). That function says `{ok: true}` or `{ok: false, reason}` with
`reason` one of `unsupported-type`, `syntax`, `web-address`, `unsafe-content` or
`too-large`; `diagramSourceProblem(source)` says `too-long`, `control-character`
or `empty`.

**What a diagram cannot contain, and why.** A diagram that breaks one of these
stays a code block, and the build carries on:

- **A web address anywhere in the diagram, label text included** (`http://`,
  `https://`, or a style or label that makes the image load one). A diagram is
  shipped as an image file that readers' browsers open, and the build refuses
  any diagram file that could make a browser fetch from or link to another site
  (tracking, or a disguised link). It cannot tell a harmless address written in
  a label from a live one, so it refuses both. Write the address in the
  paragraph beside the diagram instead.
- **An unsupported type**: only flowchart / `graph`, sequence, state, class,
  entity-relationship and `xychart` are drawn; `gantt`, `pie`, `mindmap` and
  `gitGraph` are not.
- **More than 20 000 characters**, or a control character other than a line feed
  or a tab, or no text at all.
- **More than 100 diagrams in one site**: the first 100 (in sorted order) are
  drawn, the rest stay code.

Stored form (the body is language-neutral policy output): one
`<figure class="g-video|g-bookmark|g-file" data-gala-block="video|bookmark|file">`
(a video also carries `data-gala-video="<provider>:<id>"`) holding one `<a>`
with `<strong>` (title), optional `<small>` (description) and, for a bookmark,
`<em>` (site); a video's poster is an `<img src alt="">` inside the link. The
sanitizer keeps `figure`'s `class`, `data-gala-block` and `data-gala-video` only
when they form one block (a known class, the matching block name, a well-formed
video reference); otherwise it removes them all.

Page form (render time, in the page's language; `internal/content-blocks.js`):
each card is one link (`g-block`), with the icon set the template already owns.
A video is a poster (or a plain play card), a play button, the title and "Watch
on YouTube" as the no-JavaScript link to the provider's watch page. A bookmark
shows title, description and "Read on <site>", with the anchor rules every
absolute link gets (`rel="noopener noreferrer"`, no `target`). A file shows its
title, description and "Download PDF (1.2 MB)". Feeds and email fragments carry
the stored card with the file link pointed at the emitted file.

**Files.** A `file` block's path must name a `content[].media[]` entry of
`mediaType` `application/pdf` (declared `byteLength` 1 to 10 MiB, `sourceDigest`
`sha256:…`) of the same document; otherwise the build fails with a
`MEDIA_REFERENCE_UNRESOLVED` diagnostic before anything is written. Each
referenced file is checked against its declared digest and length, must start
with `%PDF-`, and is copied as-is, once, to
`assets/files/<name>.<first 8 hex of sha256>.pdf` (`media/files.js`, as Listen
audio is) with one manifest asset row. The row's media type is
`application/octet-stream`. The PDF entry in `build-input` is defined and
validated by the schema (3.32.0 on).

**Click to play.** A page that holds a video card loads
`assets/gala-video-v1.js` (`defer`, same origin). A plain tap replaces the card
with one `<iframe>` from `https://www.youtube-nocookie.com/embed/<id>` or
`https://player.vimeo.com/video/<id>` (`loading="lazy"`,
`referrerpolicy="strict-origin-when-cross-origin"`, `allowfullscreen`, a `title`
from the card). Until then the page loads nothing from either provider. The CSP
carries `frame-src https://player.vimeo.com https://www.youtube-nocookie.com` in
both forms (the `<meta>` and the complete header string); nothing else may be
framed, and no third-party script ever runs.

### Galleries

Two or more adjacent image-only paragraphs in a post (Markdown: one image per
paragraph, or several images in one paragraph) are wrapped, when the page is
rendered, in `<div class="g-gallery" data-count="N">` (N is the number of
images): a grid of two columns for two or three images, three for more, one
under 480 pixels. The stored body, the first-body-image choice, the feeds, the
search index and the `llms` files do not see the wrapper.

### Recommendations

`publication.recommendations` (schemas 3.32.0; at most 24 items of
`{url, title, description?, addedOn?}`) renders a "Recommended by <site>"
section of cards at the end of the About page (the publication profile page; a
site with no profile page shows none) and publishes
`/.well-known/recommendations.json` (joined with `basePath` like every fixed
output) as Ghost does: a bare JSON array of `{url, created_at, updated_at}`,
both timestamps being `addedOn` at midnight UTC or else the build time. The
template validates the member itself (https addresses without credentials,
unique, a title of 1 to 120 characters, a description of up to 300, a real
`YYYY-MM-DD` day) and fails the build on anything else; with none, there is no
section and no file.

### Comment likes, pinned comments and sort

With `interactions-config.comments.likes: true` the section carries
`data-comment-likes="true"` and a signed-in reader can like a comment
(`PUT`/`DELETE /v2/public/comments/{id}/like`, optimistic count, reverted on
refusal; a signed-out reader is sent to sign in, as for reactions). The button
appears only on a comment that carries `likeCount`. A comment with
`pinned: true` shows a "Pinned" badge and is drawn first; one with
`byTeam: true` (schemas 3.58.0) shows a "Team" badge beside the name, read as
"from this site's team"; a Newest / Oldest control above the list (shown when
there is more than one comment) re-requests the comments with
`sort=newest|oldest`. The comments region carries the sentences these need in
the page's language as `data-labels`. Absent fields mean the older API: no
button, no badge, and a sort request an older API ignores.

### Language variants

An `article` may name the article it translates with the optional front-matter
key `translationOf: <slug>` (schemas 3.21.0). The group is that article plus
every published document naming its slug; its primary is the member in the
publication's default language, otherwise the published root, otherwise the
earliest published member. A language is its whole BCP-47 tag, lower-cased,
everywhere: `ta` and `ta-IN` are different languages with their own sections,
and `en` on an `en-US` site is a non-default language. Two members of a group in
one language fail the build (`LANGUAGE_VARIANT_DUPLICATE`). A group is listed
under every tag, series and author any member carries. A `translationOf` that
names no article of the build renders as a standalone article. A site with no
`translationOf` renders exactly as before.

- **Route.** A translation renders at `/<language>/<translationOf>` (language
  lower-cased); everything else keeps `route` or `/<slug>`. An article whose
  slug, route or redirect equal to a language segment in use (`/ta`) or under it
  (`/ta/...`) fails the build (`LANGUAGE_SEGMENT_CONFLICT`). Alternates skip
  `seo.noindex` members, so every emitted one is reciprocal.
- **Listings** (home, archive, tags, series, authors, keep-reading) show one
  card per group, by its primary, with one `g-chip g-lang-chip` per variant (its
  language's own name; the current one is a marked span). The article page shows
  the same chips in the meta row. A group whose primary is unpublished shows its
  earliest published variant.
- **Sections are full mirrors.** Each non-default language with a published
  article gets a mirror of the site under `/<lang>/`, built by the same builders
  as the default language's pages from that language's own articles only (one
  card per article, no grouping), in that language's chrome catalog: `/<lang>/`
  is that language's home (featured story, tag pills, latest cards, series card,
  the theme's `data-gala-home-layout`; `/<lang>/page/N` continue it),
  `/<lang>/tags` and `/<lang>/tags/<tag>`, `/<lang>/series` and
  `/<lang>/series/<name>`, `/<lang>/archive` and `/<lang>/archive/<year>`
  (paginated as the default's), and `/<lang>/authors/<slug>` (the author as the
  language shows them). A tag, series or year with no article in the language,
  and an author with none, gets no page. A translation whose `translationOf` is
  `tags`, `series`, `archive`, `authors` or `page` fails the build, as its route
  would take a mirrored page.
- **Links stay in the language.** On every page of a section language (its
  listings and its article pages) one resolver, `route(language, defaultRoute)`
  from `internal/listing-model.js`, maps a link to a listing to the section
  counterpart when that page exists, else leaves the default-language route: the
  brand, breadcrumbs, tag links and pills, "Archive", series and author links,
  pagination, prev/next, related cards and the footer. An article's prev/next,
  related cards and series box come from the page's own language. Navigation
  (header, mobile menu, footer): an internal item naming `/`, `/archive`,
  `/tags`, `/series`, `/authors` or `/about` takes its label from the page
  language's catalog (`homeLinkLabel`, `archiveSectionLabel`,
  `tagsSectionLabel`, `seriesSectionLabel`, `authorsSectionLabel`,
  `aboutLinkLabel`) and its route from the resolver; other and external items,
  and every item on a default-language page, keep the author's label and route.
- **Switcher and hreflang.** The compact switcher (header and footer) links each
  language chip to the same page in that language when it exists (a paginated
  page maps to page 1 of the counterpart), else to that language's home; an
  article page links its variants. Each mirrored listing page is self-canonical,
  carries `<html lang>` of its language and, with its twins, reciprocal
  `<link rel="alternate" hreflang>` for every language where it exists plus
  `x-default` (the default-language page, when it exists). Paginated pages carry
  none. The publication title and tagline stay as authored in every language.
- **Feeds and sitemap.** The default feeds list a group once; each non-default
  language has `/feed/<lang>/atom.xml` and `/feed/<lang>/rss.xml`, advertised
  with `hreflang`. The sitemap adds `xhtml:link` alternates for group members
  and for mirrored listing pages.
- **Chrome language.** On a site with `translationOf`, a page whose own language
  has a message catalog (`en`, `ta`) renders its chrome, dates and reading time
  in it; other languages keep the site's catalog. A site without `translationOf`
  uses its default language's catalog on every page (so a `ta` default language
  gets Tamil chrome).
- **Remembered language.** A site with a language section also ships
  `assets/gala-language-v1.js` (under 1 KB, no dependencies). Clicking a
  language chip stores its `lang` in `localStorage` (`gala:language:v1`); on
  every page the script, running in `<head>` after the hreflang alternates,
  replaces the location with the same-origin alternate in the stored language
  (search and hash kept, a `sessionStorage` marker prevents loops). Visiting a
  page never writes the preference; without JavaScript or storage nothing
  changes. Sites without translations do not get the file.

### A translated site

`publication.translations` (`{language, title, description}`, schemas 3.82.0)
names the site in other languages. A page uses the entry of its own language
tag, else of its base language (`ta-IN` to `ta`), else the site's own title and
description. The default language never reads it. The site-wide documents (main
feeds, search index, `llms` files, content API index, podcast) keep the default.

Translated pages exist only inside a language section, which needs a
`translationOf` variant and a published article in the language. A translated
file for any other language is ignored.

- About: a `content` record with `sourcePath`
  `gala/theme-pages/about.<language>.md`, served at `/<segment>/about/` in the
  section's language, whatever its own slug or route.
- Terms and Privacy: `policies.translations[]`, served at `/<segment>/terms/`
  and `/<segment>/privacy/`. Without a `title` the page takes the language's own
  "Terms" or "Privacy". It needs `publication.json` `policies`, because
  `build-input.policies` requires both default pages.

A translation serves the section of its own tag, else the first region section
of its base language; other region sections of that language link to it. A
section without a translation links to the default page. The template-owned
Galascribe section stays English.

### Editions

A document of `kind: "edition"` restates one article at another depth. Its front
matter's `edition` object names the article (`of`, the article's slug) and the
depth (`kind`: `QUICK_READ`, `STANDARD` or `DEEP_DIVE`), and `build-input`
carries it as an ordinary `content[]` record. Whether an edition is current is
decided before the build input exists, so an edition that arrives is rendered as
given. An edition is a content kind, not a module: the renderer runs no
generation and has no Prism runtime.

- **Routes.** `/<slug>/quick-read`, `/<slug>/standard` and `/<slug>/deep-dive`,
  where `<slug>` is `edition.of` (written as `…/index.html` like every route).
  The page's `data-gala-page-kind` is `article`, so the published page-kind
  hooks do not change. Reactions and comments stay on the article; an edition
  page carries none.
- **The article stays the reference.** `<link rel="canonical">` and `og:url`
  name the article, the robots directive is `noindex, follow`, and the
  structured data is a `WebPage` with a breadcrumb back to the article.
- **Never listed.** An edition is in no index, tag, series, archive or author
  listing, feed, `sitemap.xml`, `search-index.json`, `llms.txt` or
  `llms-full.txt`, and it does not move the footer's copyright year.
- **Selector.** The article and each of its editions carry one
  `<nav aria-label="Editions">` of links, in the `edition-selector` slot at the
  end of the article head: Original, Quick read, Standard, Deep dive in that
  order, only the kinds that exist, the page being read marked
  `aria-current="page"`. An `unlisted` edition is not listed, except on its own
  page. An edition page adds the line "Generated edition, reviewed by the
  author; the original is the reference". The links are plain anchors; nothing
  needs JavaScript. The strings come from the message catalog, and the markup
  reuses the base layer's `g-pills`, `g-pill` and `g-label` hooks, so the
  published theme styling contract does not change.
- **Cover.** An edition with no `hero` or social image of its own uses its
  article's.
- **Fails closed.** Before anything is written, `BuildInputValidationError`
  carries one diagnostic per edition that cannot be placed:
  `EDITION_ORIGINAL_UNRESOLVED` (`edition.of` names no article of the build),
  `EDITION_DUPLICATE` (two editions of one article at one depth) and
  `EDITION_ROUTE_CONFLICT` (the route is already another document's route or
  redirect).

The complete output-security pipeline (`src/core/internal/content-security.js`)
sits on top of that adapter. **Division of labour** (normalization replaces an
authored body path with a `renderableBody` carrying "the deterministic policy
output/digest"; `build-input.schema.json` fixes `renderableBody.bodyMediaType`
as `const: "text/html"`): a `renderableBody.body` inside a validated
`build-input:2.0.0` instance is **already** render-policy-conformant HTML,
produced once upstream of this renderer. This package therefore exposes two
distinct public entry points:

- **`normalizeAuthoredMarkdown(markdownSource) -> { html, bodyDigest }`**
  (exported from `src/core/index.js`) is the pipeline an upstream
  `build-input:2.0.0` producer (`publish-kernel`/`publish-action`) runs exactly
  once per authored Markdown source: `markdown-it` 14.3.3 configured exactly
  `{ html: false, linkify: false, typographer: false }`, with a closed
  URL-scheme allowlist (`https`, `http`, `mailto`, or a schemeless relative
  path/fragment — rejecting `javascript:`, `data:`, `blob:`, `vbscript:` and
  protocol-relative URLs, including WHATWG-style tab/newline scheme obfuscation)
  and deterministic, collision-free heading `id`s; fenced code through an owned
  highlighter over `@11ty/eleventy-plugin-syntaxhighlight` 5.0.2 (only a closed
  grammar catalog — `bash`, `css`, `diff`, `java`, `javascript`, `json`, `jsx`,
  `markdown`, `markup`, `python`, `sql`, `tsx`, `typescript`, `yaml` — is ever
  highlighted; every other fence language falls back to escaped, unhighlighted
  code); then `sanitize-html` 2.18.1 against a closed tag/attribute/class/scheme
  allowlist (no `style`, no `on*`, no `srcdoc`, no `id` outside generated
  heading IDs and footnote anchors, no script/style/iframe/object/embed/
  svg/math/template content) and a fail-closed residual-active-content scan.
- **`renderPublication`** (the renderer itself) never runs Markdown parsing on a
  `renderableBody.body` it receives — re-parsing already-rendered HTML under
  `html:false` would double-escape every tag (`<p>` becoming `&lt;p&gt;`).
  Instead it verifies, before any directory is created: every
  `renderableBody.renderPolicy` (publication profile, footer card, the policy
  pages, every content record) byte-equals
  `SHA256(UTF8("GALA-RENDER-POLICY-V2\0") || <contract file bytes>)`; every
  `bodyDigest` byte-equals a plain SHA-256 of its `body` bytes; and
  re-sanitizing `body` reproduces it byte-for-byte (an idempotence check —
  genuinely policy-conformant output cannot change under its own sanitizer). Any
  mismatch, or a non-empty `modules`/`placements` value, fails closed with
  `RenderPolicyViolationError` before anything is written. A verified body is
  then inserted into the page verbatim. The one Markdown the renderer renders
  itself is the shipped default policy text (see Policy pages): Markdown source
  from the schemas package, not a received body.

`contracts/render-policy.jcs` is the real, closed sanitizer/parser catalog
(name, version, CSP baseline, markdown-it options, sanitizer allowlist,
highlighter grammar/token-class catalog) both surfaces above read from,
generated deterministically by `scripts/generate-contracts.mjs` from
`src/core/internal/render-policy-content.js` — the single source of truth, so
the published contract and the enforced policy cannot drift apart. Every
rendered page also carries the meta-safe CSP baseline as a
`<meta http-equiv="Content-Security-Policy">` tag (byte-identical on every
route, since S2 materializes no module package/configuration/output/runtime).

**TPL-H4 fix — meta vs. header-only directives.** The CSP specification
explicitly ignores `frame-ancestors` (and `report-uri`/`sandbox`, neither used
here) when a policy is delivered via `<meta http-equiv>`; the `<meta>` tag above
therefore never includes `frame-ancestors`, and
`contentSecurityPolicyHeaderOnlyDirectives()` (`internal/content-security.js`)
returns the one directive that is not: `frame-ancestors 'none'`. Clickjacking
protection for a published artifact is a **hosting-layer requirement**: the
adapter/deployment serving this artifact must add
`Content-Security-Policy: frame-ancestors 'none'` (or an equivalent
`X-Frame-Options` header) as a real HTTP response header. This cannot yet be
carried in `artifact-manifest:2.0.0`'s own `declarativeHeaders` field, which
`@rathnasgala2/schemas` currently fixes to `const: []`; surfacing it there is a
schema-repo change, out of this repository's scope.

`img[src]` is restricted to repository-relative paths only in this pipeline;
full manifest-coverage verification of media references is the media pipeline's
job (immediately above). A handful of manifest fields (`builder`,
`sourceIdentity.repository`, `workflowIdentity`, `buildToolVersions`,
`excludedInputs`) describe facts `build-input` does not itself carry;
`renderPublication` accepts them as an explicit `options.provenance` bundle
rather than fabricating them — see `src/core/manifest.js`'s module
documentation. `contracts/theme-styling-contract.jcs` is the real, closed
`templateStylingContract` catalog (see the theme styling contract section
below).

The core semantic skeleton, page kinds and navigation renderer sit on top of the
output-security pipeline every generated page still passes through:

- **`src/core/internal/skeleton.js`** renders the one landmark contract every
  page kind shares, through its one `renderPageBody` composition: a skip link
  (the first focusable element, targeting `#main-content`), one `<header>` (home
  link with the validated publication name, plus the always-present
  `header-actions` slot), one primary `<nav>` from `navigationNormalized.items`,
  one `<main id="main-content">` (an optional breadcrumb `<nav>` before the
  page's own single `<h1>`), and one `<footer>` (publication name, footer
  navigation, the `footer-profile` slot, the remaining footer slots
  (`footer-auxiliary`, `account-intent`, `conversation`, `newsletter`), and the
  "Legal" navigation: Terms, Privacy and the credit link (the line "Own your
  audience instead of renting it." then "Galascribe"), which
  `appearance.attribution.showMadeWith: false` omits; Terms and Privacy always
  render). Core owns nine versioned semantic slots (`header-actions`,
  `article-preamble`, `article-end`, `footer-profile`, `footer-auxiliary`,
  `account-intent`, `conversation`, `newsletter`, `edition-selector`) plus the
  collapsed `article-footer-ad` slot: every slot is one
  `data-gala-slot="<name>"` attribute on an otherwise empty, non-landmark
  `<div>`, and the collapsed slot additionally carries `hidden`. This renderer
  has no module system, so every slot except `footer-profile` (which always
  wraps the publication's own footer card), `header-actions` (the appearance
  control, core content rather than a module) and `edition-selector` (see
  Editions) renders empty. `edition-selector` is rendered by the article page
  kind at the end of the article head, only where there is an edition to offer,
  not in the footer. This module also renders breadcrumbs and deterministic
  pagination controls (`rel="prev"`/`rel="next"`, an `aria-current="page"`
  status).
- **`src/core/internal/page-kinds.js`** builds every generated page kind from a
  validated `build-input:2.0.0`: `profile` (the optional publication profile),
  `author` (one page per `build-input.authors` entry, at `/authors/<id>`),
  `article`/`page` (one page per `content[]` record, at its own route; a
  `kind: "edition"` record renders beside its article, see Editions), `index` (a
  paginated reverse-chronological listing of every `status: "published"`,
  `kind: "article"` record — an `unlisted` record is reachable only by its own
  direct route, never through a generated listing), `tag`/`series` (one listing
  page per distinct authored value, plus a `/tags`/`/series` root page linking
  to each), and `archive` (one listing page per UTC calendar year, plus a
  `/archive` root page), and `policy` (the `/terms` and `/privacy` pages: the
  site's own text, then the Galascribe section; in the sitemap but not the
  search index, feeds or `llms` documents; a document or redirect on either
  route fails with `POLICY_ROUTE_CONFLICT`). The `error` page kind
  (`renderErrorPageBody`) is exported as a pure function for the `404.html`
  caller (see below), not wired into any generated route here. The listing page
  size is `publication.listing.pageSize` (1 to 50, default 10; see "Listing page
  size"); the sort tie-break and the tag/series/archive root pages are
  documented scoped decisions this renderer's own governing brief does not fix
  verbatim.
- **`src/core/internal/messages.js`** is the message catalog every user-visible
  chrome string above is looked up from (never an inline literal), keyed by
  BCP-47 tag with a fixed `en` fallback — the only catalog S2 authors;
  additional locales are future work that changes no call site.
- **`src/core/internal/text-direction.js`** derives a page's `dir` attribute
  from its own BCP-47 language tag (`build-input:2.0.0` carries no separate
  direction field) against a closed right-to-left primary-language-subtag table
  — the same approach `Intl.Locale`'s `textInfo.direction` uses, reimplemented
  as a small static table to add no runtime dependency.
- **`src/core/internal/route-labels.js`** derives a deterministic,
  collision-free route segment for an arbitrary tag/series label (a
  `plainLabel`, not a route-safe `slug`): the ASCII-readable prefix alone when
  it is non-empty and unique (case-insensitive) among the site's labels of that
  kind, else the prefix plus a content-hash suffix, so two distinct Unicode
  labels can never collide on the same generated route. The choice is made once
  per build from the whole label set (`deriveTagSegments`,
  `deriveSeriesSegments`).

Chrome text is resolved once, in the publication's own `defaultLanguage`, for
every page (a scoped decision: navigation/footer text does not flip language
page to page); each page's own `<html lang>`/`dir` still reflects that
individual page's own content language.

The site script and appearance controller (`src/core/internal/appearance/`) are
the only browser script this renderer emits ("Module absence and CSP equality").
Every page is fully readable with JavaScript off; the script only enhances:

- **`contract.js`** is the one module every other appearance-related file
  imports every name/value from: the two fixed root attributes
  (`data-gala-publication-root` presence, `data-gala-resolved-color-mode`
  exact-value `"light"`/`"dark"`), the template-internal
  `data-gala-color-mode-selection` bookkeeping attribute, the three canonical
  mode values (`light`/`dark`/`system`), the versioned local storage key
  (`gala:appearance:color-mode:v1`), the toggle button's `id`, the script's
  fixed output path/media type and the `color-scheme` meta content.
- **`controller-markup.js`** renders one icon `<button>` (hidden until the
  script reveals it) in the header's `header-actions` slot. Its accessible name
  carries the current mode and the three localized labels travel as
  `data-label-*` attributes; which of the three mode icons shows is pure CSS off
  the root selection attribute.
- **`bootstrap-script.js`** is the exact deterministic script (every literal
  from `contract.js`). Phase 1 runs synchronously the instant this blocking,
  non-`defer`/non-`async`/non-`module` `<script src>` executes in `<head>`: it
  reads the stored selection (falling back to `system`; a `localStorage` failure
  is always caught), resolves it against `prefers-color-scheme` and applies both
  root attributes, subscribes to live system changes (applied only while the
  selection is `system`) and registers the `pageswap`/`pagereveal` listeners
  that name the cover image `gala-cover` so it morphs between a card and its
  article. Phase 2 (`DOMContentLoaded`) runs independent, each-in-its-own-try
  enhancements, every one a no-op when its markup is absent: the colour-mode
  toggle (system, light, dark; a circular reveal through a same-document view
  transition unless reduced motion is requested), the search dialog (lazy
  `fetch` of the `data-search-index` URL, `/` and Ctrl/Cmd+K, arrow keys and
  Enter), code blocks (language label and Copy button, select-text fallback),
  contents highlighting (`IntersectionObserver` on `data-toc`), the share group
  (copy link, the native share sheet where `navigator.share` exists, and, only
  when `interactionsConfig.savedPosts` is `true`, bookmark stored under
  `gala:saved:v1`) and a reading-progress fallback where scroll-driven
  animations are unsupported. It never mutates `document.documentElement.style`,
  uses no cookie and no account identifier, and builds all DOM text with
  `textContent`/`setAttribute`, never HTML from fetched data. Localized strings
  are rendered by the server as `data-*` attributes on the `.g-toast` element.
- The CSP is `connect-src 'self'` (so the script can read the static search
  index) and otherwise unchanged and strict. When
  `build-input.modules.analytics` is present the one analytics provider's
  catalog sources (`internal/analytics/providers.js`) are added to `script-src`,
  `connect-src` and `img-src` of that build's CSP meta tag only.
- `src/core/index.js` writes the script into the candidate output directory and
  enters it into the manifest as an ordinary `manifestAsset` row
  (`{path, byteLength, sha256}` plus its fixed
  `application/javascript; charset=utf-8` media type), after the Eleventy route
  listing, so it is never mistaken for an HTML route.
  `src/core/internal/document-shell.js` carries the `data-gala-publication-root`
  attribute, the `<meta name="color-scheme" content="light dark">` tag and the
  one `<script src>` reference, so every route's `<head>` is still
  byte-identical.
- With JavaScript disabled the toggle, search button and share group stay hidden
  (they would do nothing; a share group with link targets, see Share buttons,
  stays visible, with its script-only buttons hidden), the contents list, menu
  and links are plain anchors and `<details>`, and the resolved root attribute
  is server-rendered as the fixed `light` default, so a no-JS reader, an
  archival crawler, or a load where the script fails still gets a fully themed
  page. `<meta name="color-scheme">` carries `prefers-color-scheme` through to
  user-agent styling independent of any script.

**Authoring a theme:** see [`docs/theme-authoring.md`](docs/theme-authoring.md)
for the full guide — how a theme is a delta over the template-owned `gala-base`
layer, the closed token catalog, the closed five-member pseudo-class catalog,
passive-asset/SVG admission, the `theme.json` digest chain, and `templateRange`.
Run `node scripts/scaffold-theme.mjs <directory>` to write a minimal,
already-conformant theme package skeleton rather than hand-typing one.

The theme styling contract replaces `contracts/theme-styling-contract.jcs`'s
original scaffold placeholder with the real, closed `templateStylingContract`
catalog this renderer's own internal styling decision defines, and wires the
selected theme package's stylesheets into every generated page:

- **`src/core/internal/appearance/styling-contract.js`** is the one reviewed
  source module `scripts/generate-contracts.mjs` emits the contract from: the
  ordered five-layer catalog (`gala-base`/`gala-tokens`/`gala-components`/
  `gala-utilities`/`gala-print` — `gala-base` is the template's own layer,
  carrying the reset/type-scale/focus-ring defaults documented below
  `internal/appearance/base-layer.js`, always ordered first so a theme's own
  layers can override it), the publication-root/ resolved-palette selectors, the
  closed type/class/id/attribute leaf catalogs, a closed five-member
  pseudo-class catalog (`hover`, `focus-visible`, `active`, `visited`,
  `disabled`; see that module's own documentation for why each is admitted and
  why the token catalog's `color-focus`/`color-link-visited` had no reachable
  application before it), and up to 256 `publicThemeSlotHooks` (contract 3.0.0;
  exactly 225 today, contract 4.1.0) — one per catalog leaf, so every leaf a
  theme could validly select is a named, documented hook and no catalog member
  is orphaned. Every leaf is drawn from what this renderer actually renders: 30
  type-selector hooks (every landmark/prose/code/control element
  `internal/skeleton.js`, `internal/page-kinds.js` and the markdown-it
  CommonMark pipeline can produce), 138 class-selector hooks (123 `g-*`
  component classes, grouped by component in `COMPONENT_CLASS_GROUPS`, plus the
  base Prism `.token` class and one `.language-<grammar>` hook per admitted
  highlight grammar, 14 today — fine-grained per-token-kind classes are a
  documented scope exclusion), 2 id-selector hooks (`#main-content`, the
  appearance toggle button's fixed id) and 55 attribute-value hooks (one per
  value of each `data-gala-*` attribute the markup sets: slot, page kind, the
  article/author/footer/header/home/ listing layouts, density, media ratio and
  profile). `catalogDigest` is
  `SHA256(UTF8("GALA-TEMPLATE-STYLING-CONTRACT-V2\0") || JCS(...))`, matching
  the same domain-separated digest construction and the digest profile
  `@rathnasgala2/schemas`' own internal `templateStylingContract` profile uses
  (that function is not exported through the package's public API, so this
  module reimplements the same domain-separated formula rather than importing
  it). `assertTemplateStylingContractShape` is this repository's own structural
  self-validator (root/palette attribute rows, fixed layer/selector/composition
  constants, hook count/uniqueness bound, `catalogDigest` recomputation); no
  `urn:gala:schema:template-styling-contract` schema ID is registered in
  `@rathnasgala2/schemas@2.0.0` for `validateGalaDocument` to check this object
  against directly.
- **`data-gala-page-kind`** (`internal/page-kinds.js`) is a new template-owned
  semantic attribute on every generated page's `<body>`, one exact value per
  `PAGE_KIND_VALUES` entry (`archive`/`article`/`author`/`error`/`index`/
  `page`/`profile`/`series`/`tag`), so a theme can vary presentation by page
  kind without promoting a private selector.
- **`test/theme-styling-contract.test.js`** is the drift gate: it renders a rich
  fixture whose one extra article exercises every markdown-derived hook (every
  heading level, every admitted highlight grammar, lists, blockquote, emphasis,
  a link and an image) and asserts, in both directions, that every published
  hook is actually rendered and every rendered hook-like construct
  (`data-gala-*` attribute, `<pre>`/`<code>` class, or element tag inside
  `<body>`) is published. It also validates two `theme-contract:2.0.0` fixtures
  — one light-dominant, one dark-dominant palette — with
  `@rathnasgala2/schemas`' own exported `validateGalaDocument`.
- **`src/core/internal/theme-assets.js`** is the optional theme-asset
  integration layer: given `options.themeDirectory` (an extracted theme package
  directory, shaped exactly like the theme package's own file set —
  `theme.json`, `tokens.css`, `components.css`, an optional `utilities.css`,
  `print.css`, `package.json`, `LICENSE`, `README.md`, `assets/*`), it copies
  the declared stylesheets and any declared non-CSS passive assets into
  `assets/theme/`, enters each as an ordinary `{path, byteLength, sha256}`
  `manifestAsset` row, and renders the ordered `<link>` markup every generated
  page's `<head>` inserts (`print.css` alone carries `media="print"`). It
  validates the theme's own declared `stylesheets` list against the two admitted
  shapes (with or without `utilities.css`) and that `cssLayers` byte-equals the
  corresponding layer projection, but does **not** re-implement the full CSS
  Syntax Module admission grammar — that is the shared `theme-release.yml`
  conformance runner's job, run once per theme release, never per publication
  build. `renderPublication` falls back to the pre-existing fixed
  `assets/theme/print.css` link when no `options.themeDirectory` is supplied
  (every caller that predates theme integration, and this repository's own tests
  that do not exercise it). Minimal in-repo fixture theme packages for both
  stylesheet-list shapes live under `test/fixtures/theme-fixture-full/` and
  `test/fixtures/theme-fixture-minimal/` — deliberately not real, conformant
  theme CSS (authoring one is a theme package's own task); they exist only to
  exercise the copy/link/manifest mechanism.

Hardening at consume time (a theme package is lower-trust supply-chain input
than the repository owner's own authored content, so it is held to at least the
same bar): `theme.json` is schema-validated against
`urn:gala:schema:theme-contract:2.0.0` before anything else, and its
`contractVersion`/`stylingContractDigest`/ `templateRange` are checked against
this renderer's own published styling contract and version
(`internal/semver-range.js`: a deliberately closed exact-version/caret-range
subset). Every declared file's `byteLength`/ `sha256` is verified against the
bytes actually read, and `theme.json.budgets` is enforced. Every passive asset's
bytes are sniffed (never trusted from the declared `mediaType`) against a closed
allowlist: raster formats are admitted directly, and SVG is admitted only after
`internal/media/theme-svg-sanitizer.js`'s closed grammar rejects any
`<script>`/event-handler/external-reference construct outright. **Iconography is
in scope and expected** (TPL-H6 decision): this sanitizer is what makes a
theme-declared SVG icon mark safe to publish.

- **Publication palette and "Visitors see" (4.1.0).** Every build with a theme
  derives the theme's palette-driven tokens from `appearance.tokens` (`{}` is
  the theme's default palette) with `@rathnasgala2/schemas/palette`, checks the
  derived values and every contrast pair in both modes (a failure refuses the
  build with `APPEARANCE_PALETTE_CONTRAST`, naming the pair and mode), and
  writes `assets/gala-palette-<12 hex of sha256>.css`, linked last with SRI and
  listed in the manifest. A theme without a `palette` block is refused
  (`THEME_PALETTE_MISSING`; malformed: `THEME_PALETTE_INVALID`).
  `appearance.colorMode` reaches the page as `data-gala-color-mode-default` and
  `data-gala-color-mode-allowed` on the root; a `light`/`dark` default is the
  server-resolved mode, and a single allowed mode renders no toggle and sets
  `color-scheme` to it.
- **`baseUrl` path prefix (2.2.0).** `buildInput.baseUrl` may carry a path (a
  GitHub project site, `https://owner.github.io/g9/`); it is not origin-only.
  `internal/route.js#derivePublicBasePath(baseUrl, basePath)` joins that path
  with `basePath` into the one public base path every emitted URL uses (route
  and asset hrefs, the appearance script, stylesheet links, canonical/`og:url`,
  feed, sitemap and search-index URLs). Output file paths still use `basePath`
  alone, because the artifact is deployed at the hosting site root.
- **Document-relative URLs for a site under a path.** When `baseUrl` carries a
  path and `basePath` is `/` (`internal/site-relative-urls.js`,
  `usesSiteRelativeUrls`), a pass after rendering rewrites every same-site URL a
  browser resolves (`href`, `src`, `srcset`, `poster`, `data-search-index`,
  `data-privacy-href`, CSS `url()` in `style`, a meta refresh) to a URL relative
  to its page, so the same files work at the public path and at the hosting
  origin. Canonical and `hreflang` links, and every URL on `404.html` (served at
  any depth), become absolute on the public base; absolute public URLs (`og:*`,
  JSON-LD, sitemap, feeds, share) are untouched. No `<base>` element is used.
  Other sites render as before.
- **Public URL form (trailing slash).** Under the default `directory-index`
  route profile every emitted page URL ends with exactly one `/` (`/about/`,
  `/archive/2026/`; the site root stays `/`), because each page is written as a
  directory (`about/index.html`) and a host would otherwise 301 the slash-less
  form. This covers canonical, `og:url`, sitemap `<loc>`, Atom/RSS links and
  ids, `llms.txt`/`llms-full.txt`, JSON-LD, the search index, redirect-document
  targets and every internal `href`. Under `explicit-file` routes are emitted
  unchanged. Fixed files (`/sitemap.xml`, `/feed/rss.xml`, anything under
  `/assets/` or with a file extension) never change, and manifest and output
  paths are unaffected. One helper owns the rule:
  `internal/route.js#publicRouteForm(route, profile)`, applied by
  `joinPublicRoute(publicBasePath, route, profile)` for every emitter.
- **basePath fix (LOCAL-7 follow-up; independent-review finding B2).** Before
  theme integration existed, the appearance bootstrap script's `<script src>`
  and the social-image `og:image`/`twitter:image` URL were both root-absolute,
  unprefixed by the publication's own `basePath` — a non-root `basePath`
  publication would 404 them. `internal/appearance/contract.js`'s new
  `appearanceBootstrapScriptHref(basePath)` and `internal/seo.js`'s
  `resolveSocialImageUrl` (now taking `basePath`) both join through
  `internal/route.js`'s shared `joinBasePathAndRoute`/`projectFixedAssetPath`,
  exactly like the pre-existing print-stylesheet convention (now folded into
  `internal/theme-assets.js`) already did for _hrefs_. Independent review
  (finding B2) found that this was only half the fix: the _physical files_ this
  renderer writes for every asset class — theme CSS/passive assets, every media
  derivative, and the appearance bootstrap script — were still written, and
  entered into the manifest, at their bare **unprefixed** paths. Since the
  local-directory adapter serves a `manifestAsset.path` verbatim, a non-root
  `basePath` publication's `<link>`/`<script src>`/`og:image` href would point
  at `<basePath>/assets/...` while the actual file sat at the unprefixed
  `assets/...` — a 404 in practice, not just a theoretical href mismatch.
  `src/core/index.js` now joins `basePath` into the physical destination path
  and the `manifestAsset.path` for media derivatives (`joinedMediaAssets`,
  computed with the same `projectFixedAssetPath` every other fixed-name
  generated asset already uses) and the appearance bootstrap script
  (`joinedAppearanceScriptPath`); `internal/theme-assets.js` computes its joined
  output path once per file and derives both the `<link href>` and the
  file/manifest path from that exact same value, so they cannot drift apart.
  `test/theme-styling-contract.test.js` carries a dedicated non-root,
  multi-segment `basePath` (`/blog/2024`) fixture test asserting every one of
  these hrefs (media, appearance script, theme CSS, print CSS) is consistently
  joined **and** that the physical file for one asset of each class actually
  exists at that exact joined path.

- **Theme-asset path containment (independent-review finding B1).** A theme
  package's `theme.json` `stylesheets`/`assets` paths are untrusted input from
  the selected theme package, not fixed literals. `internal/theme-assets.js`'s
  `assertSafeThemeRelativePath` rejects an absolute path, a backslash, a non-NFC
  path, and any empty/`.`/`..` segment, before the file is ever opened;
  `assertContainedThemePath` then walks every path component under
  `themeDirectory` with `lstat`, rejecting a symlink at any component (so a
  symlink planted inside the theme directory cannot be used to escape it), and
  verifies the fully resolved path still starts inside the resolved
  `themeDirectory`. Only paths this module reads directly off `theme.json`'s own
  declared arrays are ever opened or copied, so a file physically present in
  `themeDirectory` but never declared there can never be copied into the
  candidate output directory. `test/theme-styling-contract.test.js` has
  dedicated path-containment tests for `../` traversal, an absolute path, a
  backslash-separated path, a symlink escaping the theme directory, and an
  undeclared file never being copied.

### Standalone mode (`options.standalone`)

`renderPublication(buildInput, { ..., standalone: true })` builds the same
repository as a plain static site with every Galascribe-dependent feature off,
whatever the build input still says (for a site whose owner has left
Galascribe). The interactions module is treated as absent (no reactions,
comments, counts, reading signals, follows, saved posts or poll voting, none of
the `gala-interactions`, `gala-counts`, `gala-signals` and `gala-audience`
scripts, no `data-api-origin` / `data-app-origin`; a `poll` block renders as a
plain list); a `galascribe` newsletter is treated as none (a `link` newsletter
is unchanged); the contact form is off; the footer "made with Galascribe" link
is off; the Content-Security-Policy `connect-src` names no Galascribe origin
(analytics provider sources stay); and the fixed section of the Terms and
Privacy pages becomes a neutral "About this site" section (the analytics
paragraph or the no-trackers sentence, and "Questions about this site go to its
author.") with no Galascribe claim, link or support address. Analytics and the
consent banner, listen, video, search, feeds, sitemap, llms files, themes and
sharing buttons are unchanged. The build-input schema and the manifest shape do
not change. The package exports `STANDALONE_RENDER_SUPPORTED` (`true`); a
template that predates the option ignores it, so a caller must refuse a
standalone build when that export is missing. Absent or `false` is byte-for-byte
the normal render; a value that is not a boolean throws `RenderOptionsError`.

### Listing page size

`publication.listing.pageSize` (schemas 3.25.0, integer 1 to 50) is the number
of posts on each page of every listing: the home page's older posts, each year's
archive, and each language section. Absent means 10 (`LISTING_PAGE_SIZE`). The
home page's featured post and latest cards come before the paginated list and do
not count against it.

### Removing a post (`deleteDate`)

A post's `deleteDate` (`YYYY-MM-DD`, schemas 3.25.0, a day like `publishAfter`)
takes it off the site. `internal/liveness.js` holds the one predicate: a
document is live unless its `deleteDate` is on or before the UTC day of the
build input's `buildEpoch`. It runs once, before rendering, so a removed post
reaches no listing, feed, sitemap, search index, `llms` file, `posts.json`,
related, series, tag, author or language section. Its route (and any redirect
that pointed at it) renders a notice instead: "This post was removed", the
removal date, a link home, in the page's language, `noindex, follow`, no title
and no body. A live document on the same route wins over the notice. The removal
day is read in UTC because the publication's staggered-release timezone is a
platform setting the build input does not carry; the platform republishes at the
start of that day in the author's timezone. An edition of a removed article is
dropped with it. Each translation obeys its own `deleteDate`: removing the
default-language article leaves its translations on the site (the removed
article simply stops being a member of the group), and removing one translation
leaves the others.

### AI rights

`publication.aiRights` (schemas 3.25.0: `search`, `training`, each `allow` or
`block`, and an optional `licenseUrl`) wins over `publication.crawlers.ai`. With
neither set the output is unchanged; with only `crawlers.ai` it is the old
single switch, byte for byte. With `aiRights`:

- `robots.txt` lists, per blocked class, one group of user agents with
  `Disallow: /`. Search and answer bots (`search`): OAI-SearchBot, ChatGPT-User,
  Claude-SearchBot, Claude-User, PerplexityBot, Perplexity-User. Training
  crawlers (`training`): GPTBot, ClaudeBot, anthropic-ai, Applebot-Extended,
  CCBot, Bytespider, Meta-ExternalAgent, Amazonbot, cohere-ai. Google-Extended
  covers both Gemini training and answer grounding, so it is blocked when either
  class is (the rule Galascribe v1 used). A `License:` line names
  `/license.xml`.
- `training: "block"` adds `noai, noimageai` to the `robots` meta of every HTML
  page, merged with the directives already there.
- `/license.xml` is the terms in Really Simple Licensing 1.0 shape: `search` is
  always permitted; `ai-input` and `ai-index` follow `search`; `ai-train`
  follows `training`; `licenseUrl` becomes a `payment type="purchase"` custom
  link.
- `llms.txt` gains an "AI use" section stating both choices and linking the
  license file and `licenseUrl`.

### Per-article Markdown, `posts.json`, `version.json`

- **`<route>index.md`** (for example `/first-article/index.md`; `<route>.md`
  under the `explicit-file` route profile) for every live, indexable article: a
  small front matter (`title`, `date`, `updated`, `language`, `tags`,
  `canonical`) then the author's Markdown body as written. The build input
  carries each body as rendered HTML, so the Markdown is read from the
  repository file (`sourcePath` under `options.sourceDirectory`, the tree the
  media pipeline already reads) and used only if its bytes hash to the record's
  `sourceDigest`. A missing or changed file means no `index.md` for that
  article, never a wrong one. The manifest records the file as
  `text/plain; charset=utf-8`: its media-type list has no `text/markdown`.
- **`/posts.json`**: `{schemaVersion, generatedAt, posts[]}`, newest first; each
  post has `slug`, `title`, `url`, `markdownUrl` (when it has an `index.md`),
  `date`, `updated`, `language`, `translationOf` (translations only), `tags` and
  `summary` (the description, else an excerpt). Articles with `seo.noindex` are
  left out, as in `llms.txt`. It is listed in `llms.txt`.
- **`/version.json`** and the noindex **`/version/`** page: template, schemas,
  theme and publish-toolchain package versions, source commit and build time,
  taken from the build input; a value the build input does not carry is omitted.

### JSON content API (`/api/v1/`)

Every site publishes its content as static JSON files, so another website can
show the posts in its own design. There is no setting and no server: the files
are part of the artifact and GitHub Pages serves them with
`Access-Control-Allow-Origin: *`. Paths are under the site's address.

| File                                        | Holds                                                                                                  |
| ------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| `/api/v1/index.json`                        | the site, totals, links to everything below, feeds, `interactions {enabled, apiUrl}`                   |
| `/api/v1/posts/page/1.json`, `2.json`       | posts, newest first, 20 a page, the order of `posts.json`; page 1 exists with no posts                 |
| `/api/v1/posts/<name>.json`                 | one post: the listing item plus `contentHtml`, `headings`, `canonicalUrl`, `seo`, `series`, neighbours |
| `/api/v1/tags.json`                         | every tag with its count                                                                               |
| `/api/v1/tags/<slug>/page/N.json`           | a tag's posts, in the same page shape                                                                  |
| `/api/v1/authors.json`                      | every author with a post                                                                               |
| `/api/v1/authors/<slug>/page/N.json`        | an author's posts                                                                                      |
| `/api/v1/languages/<tag>/posts/page/N.json` | one language's posts, only when the posts have more than one language (`<tag>` in lower case)          |
| `/api/v1/pages.json`                        | the About page and the live, indexable pages                                                           |
| `/api/v1/pages/<slug>.json`                 | one page with its `contentHtml`                                                                        |

Follow the URLs the files give (`apiUrl`, `first`, `next`); do not build them.

```js
const index = await (
  await fetch('https://example.com/api/v1/index.json')
).json();
const page = await (await fetch(index.links.posts)).json();
const post = await (await fetch(page.items[0].apiUrl)).json();
article.innerHTML = post.contentHtml;
```

**What is in it.** Exactly what `posts.json` holds: live, published, indexable
posts. A draft, a scheduled or archived post, an unlisted or `seo.noindex` one
and one past its `deleteDate` are in no file, count, tag or author, and a post
that stops being live leaves every file at the next publish. A copy your site
keeps does not change by itself.

**File names.** A post is `<slug>.json`. A translation is
`<translationOf>.<language>.json` (`hello.ta-in.json`), as it is served at
`/ta-in/hello/`. If two documents want one name, the one published first keeps
it and each later one gets `.<id>` added. Tag and author slugs are the ones in
the site's own addresses.

**`previous` and `next`** are the newer and the older post in the same language,
as on the post page.

**`contentHtml`** is the post body as the page shows it, sanitized, with no
script, and every address absolute. A link to a footnote or heading inside the
body stays `#id`, so it works where you show it. Pictures carry `width`,
`height`, `srcset` and `sizes`, so style them
(`img { max-width: 100%; height: auto }`) and replace `sizes` if your column is
not 960px. The post's title, cover picture, summary box, FAQ, embedded frame and
end-of-post action are not part of the body.

Without this site's CSS and scripts the blocks look like this (the
`data-gala-block` attribute and class names stay, for your own styling):

| Block     | What a page shows                                                                                  |
| --------- | -------------------------------------------------------------------------------------------------- |
| video     | the poster picture, if the post gave one, and the title, linking to YouTube or Vimeo; no player    |
| bookmark  | a link over the title, description and site name, one per line                                     |
| file      | a link to the PDF over its title and description                                                   |
| poll      | the question and the options as a list; no voting and no results                                   |
| quote     | a block quote, then the photo at its full width (size it), the name and the role                   |
| steps     | a numbered list, each step with its detail on the next line                                        |
| stats     | a bulleted list, each value with its label on the next line                                        |
| compare   | two bulleted items, each a heading with its own list; not side by side                             |
| cta       | title, text and a plain link                                                                       |
| mermaid   | the light-mode picture linking to itself (dark: `data-gala-dark-src`); else the source as code     |
| pagebreak | a horizontal rule; the whole post is one page                                                      |
| callout   | a block quote that starts with its label in bold ("Note", "Tip"); no icon or colour                |
| code      | `<pre><code>`, with `language-*` and `token` classes where highlighted; no colours without a theme |
| gallery   | the pictures one under another                                                                     |
| footnotes | a list at the end with links both ways                                                             |

**Comments, likes and share.** These stay on the Galascribe platform, unchanged.

- Share: link to the item's `url` (or `seo`/`canonicalUrl` from its detail file)
  with your own share buttons.
- To comment or react: link to `url + '#comments'`. A reader signs in there.
  Another website cannot sign a reader in: the sign-in returns only to the
  blog's own address.
- To show counts or comments: when `interactions.enabled`, the endpoints the
  blog's own pages read allow any origin without sign-in. Under
  `interactions.apiUrl`, with `site.id` and the post's `id`:
  `GET /v2/public/publications/{siteId}/interaction-counts?contentIds={id},{id}`
  (up to 50), `.../contents/{id}/interactions` and `.../contents/{id}/comments`.
  They are the platform's API, not part of the `v1` files, and may be rate
  limited; treat a failure as "nothing to show".

**Schemas and versions.** [`docs/content-api/`](docs/content-api/) holds a JSON
Schema for each file type. `v1` only ever gains members: ignore members you do
not know. A change that removes or renames one is a new `/api/v2/`.

**When a site has no API.** The build still succeeds and reports a warning:
`CONTENT_API_ROUTE_CONFLICT` when a document or redirect needs one of these
paths (for example the route `/api/v1/index.json`; a post with the slug `api` is
fine), or `CONTENT_API_TOO_LARGE` when the files would take the site past
100,000 files or 1 GiB.

The API is in no sitemap, feed or search index; `llms.txt` names its
`index.json`.

### IndexNow key file

Every site serves `<publication id>.txt` under its base (next to `sitemap.xml`,
for example `/<id>.txt`, or `/<repo>/<id>.txt` on a project site), holding the
publication id and one newline as `text/plain; charset=utf-8`. It is the key
file for IndexNow, the protocol Bing, Yandex and other engines use to learn
which URLs changed. The key is public by design and is the publication id; the
file is an asset in the artifact manifest and is in no sitemap, search index,
feed or `llms.txt`. Unlike `robots.txt` it is not hoisted to the host root, as a
key under a path only proves that path. Galascribe submits the changed URLs
after a publish. Previews do not draw it (it is not a page). A publication id
that is not 8 to 128 letters, digits or dashes fails the build.

### Prism edition links

Every `<a href>` in an edition page's body gets `rel="nofollow"`, merged with
any `rel` values already present (`nofollowLinks` in `internal/editions.js`).

### Media pipeline scope decisions (documented, not silently assumed)

Neither this renderer's own governing brief nor its internal styling decision
fixes exact derivative widths, output formats/quality, or a per-publication
media byte/count ceiling for _author_ media (those numeric bounds are stated
only for the closed `gala-theme-binary-assets-v2` _theme passive-asset_
profile). This renderer therefore documents its own choices in
`src/core/internal/media/limits.js` rather than inventing undocumented magic
numbers:

- decode/resource ceilings reuse the theme binary-asset profile's numbers
  (dimension, pixel-count, decoded-buffer, source-byte caps), since the
  decode-bomb risk they defend against is identical regardless of asset class;
  the JPEG decoder's own memory knob counts its whole working set (coefficient
  and line buffers as well as the RGBA output), so it is sized for an image at
  the pixel ceiling at 32 bytes per pixel (512 MiB) rather than to the RGBA
  output alone, which rejected every JPEG above about three to five megapixels;
- responsive derivative widths (`320/640/960/1280/1920`), JPEG derivative
  quality (`82`), and the per-publication image/font count and aggregate byte
  ceilings are this renderer's own conservative choices;
- WebP and AVIF get bounded container/dimension validation but no full
  VP8/VP8L/AV1 entropy decode or derivative generation — hand-authoring an
  independently verifiable decoder for either format was judged out of
  proportion to this task, and is flagged as a follow-up rather than attempted
  partially;
- GIF gets a bounded block-structure walk (signature, logical screen and every
  frame within the dimension ceilings, every sub-block chain inside the file, at
  least one image, the trailer as the last byte) and passes through unmodified:
  this renderer carries no GIF encoder, so an animation is never resized, and
  any comment or application extension is served as authored.

Every remaining "Required generated output" from this renderer's own governing
brief sits on top of the page kinds above:

- **Feeds** (`src/core/internal/feeds.js`): deterministic Atom 1.0
  (`/feed/atom.xml`) and RSS 2.0 (`/feed/rss.xml`) documents over the exact
  reverse-chronological `status: "published"`, `kind: "article"` selection
  `internal/page-kinds.js`'s `index` page kind paginates (the shared
  `selectPublishedArticles` export; editions are never in it), every item URL
  absolute against `buildInput.baseUrl`, bounded to the most recent 50 entries
  (documented scoped decision — neither the brief nor this renderer's own
  styling decision fixes a feed item count).
- **Sitemap** (`src/core/internal/sitemap.js`): `/sitemap.xml` over every page
  `internal/page-kinds.js` generated that this renderer did not itself mark
  `noindex` (unlisted content, editions and tag pages with fewer than three
  posts), deterministically sorted by each entry's own absolute URL, with
  `<lastmod>` sourced from each page's own authored `publishedAt`/`updatedAt` —
  never build time.
- **Static search index** (`src/core/internal/search-index.js`):
  `/search-index.json`, a deterministic JSON document indexing every published
  `article`/`page` record's title, description, a bounded plain-text excerpt,
  tags and timestamps. Its shape is a documented scoped decision (neither the
  brief nor this renderer's own styling decision fixes one). **No runtime search
  JavaScript accompanies it** — the Light/Dark/System appearance controller
  remains the only browser bootstrap this renderer ever emits (acceptance test
  C).
- **SEO/Open-Graph/Twitter/localization metadata**: every generated page's
  `<head>` now carries a viewport meta, an optional description, an optional
  `robots` directive (`noindex, follow` for `status: "unlisted"` content, for
  editions and for the generated `404.html`), a canonical link, `og:*`/
  `twitter:*` meta tags (image resolved to an absolute content-addressed media
  derivative URL via `internal/seo.js`, never the raw source path) and the
  Atom/RSS feed-discovery `<link>`s. A post's optional `seo` object overrides
  the head (`seo.title`, `seo.description`, `seo.canonicalUrl`; `seo.noindex`
  adds `noindex, follow` and drops the post from the sitemap, feeds, `llms.txt`
  and the search index while keeping it listed), a site with an
  `appearance.brandMark` also gets `rel="icon"` and `apple-touch-icon`, and
  every page gets `theme-color` (the canvas colour, plus a dark-scheme variant).
  **hreflang** follows language variants (see "Language variants"): a page of a
  translation group carries `<link rel="alternate" hreflang="...">` for every
  member plus `x-default` for the primary; a page outside any group carries
  none.
- **Search and assistant discovery** (3.0.0, unpublished). Every page carries
  one `<script type="application/ld+json">` data block
  (`internal/ structured-data.js`: `WebSite` + `Blog` on the home page,
  `BlogPosting` + `BreadcrumbList` on articles, `CollectionPage` on tag, series
  and archive pages, `ProfilePage` on authors; no `SearchAction`, because the
  site search has no results URL). It is data, never executed, so "exactly one
  executable script per page" still holds. Article pages add
  `article:published_time`, `article:modified_time`, `article:author`,
  `article:tag`, and every `og:image` carries width, height and alt. `<title>`
  is `<Page> | <Publication>` (home: `<Publication> – <tagline>`, at most 60
  characters; the tagline is dropped when it repeats the name); every indexable
  page has a meta description (the subtitle, else the body's opening prose with
  heading text skipped, else the whole body text, else the publication
  description). A leading body `<h1>` equal to the title is dropped from the
  rendered article, since the head prints the title. Every `<img>` has `width`
  and `height` from the media pipeline; the article cover and the home hero are
  `fetchpriority="high"`, all other images `loading="lazy" decoding="async"`.
  Feeds carry the full sanitized body (`content:encoded` in RSS,
  `<content type="html">` in Atom; each image as its absolute media-derivative
  URL), authors and categories. Author pages live at `/authors/<name-slug>` (the
  id when two names collide).
- **`robots.txt`, `llms.txt`, `llms-full.txt`** (`internal/robots.js`,
  `internal/llms.js`). `robots.txt` allows all crawlers and names the absolute
  sitemap; `publication.crawlers.ai: "block"` (validated by the build-input
  schema, absent means allow) adds `Disallow: /` groups for the 15 known AI
  crawlers; `publication.aiRights` is the finer control (see "AI rights"). It is
  always written at the output root: **only a robots.txt at the host root is
  honoured by crawlers**, so a site served from a path (for example a GitHub
  project site) must have the same file at its host root. `llms.txt` follows
  llmstxt.org (`# title`, `> description`, `## Articles`, `## Series`,
  `## Optional`, which also lists `posts.json`); `llms-full.txt` is every
  published article as plain text. Unlisted content and editions are excluded
  from both.
- **`404.html`**: the `error` page kind's pure `renderErrorPageBody`, now
  actually wired into `renderPublication` at the fixed `errorDocumentKey`
  (`internal/route.js#errorDocumentPath`) — `404.html` at the root, or
  `<basePath>/404.html` otherwise.
- **Redirect documents**: unchanged from the renderer adapter
  (`internal/route.js#renderRedirectDocument`) — every authored redirect was
  already an ordinary generated artifact with manifest status fixed at `200`;
  this is documenting that fact here, not re-implementing it.
- **Print CSS hookup** (`src/core/internal/print-stylesheet.js`): every page's
  `<head>` carries a `<link rel="stylesheet" media="print">` at the documented
  conventional path `<basePath>/assets/theme/print.css`. A selected theme's own
  compiled `print.css` bytes land there through a later theme-integration layer,
  outside this renderer's own `build-input:2.0.0` contract —
  `appearanceNormalized` carries only the theme's package identity, never a
  stylesheet path.

Every route this task adds carries the schema's exact `routeClass`/ `mediaType`
pair (`error`, `feed` ×2, `sitemap`, `asset`), classified in `src/core/index.js`
by the route's own fixed output path.

## Prerequisites

- Node.js >= 24.0.0 (this repository's own development/CI toolchain is Node.js
  24.18.0)
- npm >= 11.0.0 (this repository's own development/CI toolchain is npm 11.16.0)

`package.json`'s published `engines` field declares the supported _range_
(TPL-H5 fix: an exact pin published in the tarball rejects every consumer not on
that precise patch version, including under a consumer's own `engine-strict`
setting). This repository's own exact toolchain is pinned separately in
`devEngines` (evaluated only for this project root, never for a consumer) and in
`.nvmrc`/`.node-version`.

## Commands

```sh
npm install
npm run verify
```

`npm run verify` (this description is kept in sync with `package.json`'s own
`verify` script string by `test/readme-verify-description.test.js`, not
hand-maintained) runs, in order: Prettier format check, ESLint,
`tsc --checkJs --noEmit`, the dependency-cruiser
architecture/module-tree-absence gate, `jscpd` duplication scan, the
`contracts/*.jcs` canonical-form check, the no-local-schema-pin check, the
`node --test`, the Chromium layout check (`layout:check`), the license inventory
check, the SBOM currency check (`sbom:check` compares `sbom.cdx.json` against
the current lockfile — it is not a presence check), the workflow-pin check, and
`npm audit --audit-level=high`.

Individual gates:

```sh
npm run format          # apply Prettier
npm run format:check    # CI check
npm run lint            # ESLint flat config
npm run typecheck       # tsc --checkJs --noEmit against types/index.d.ts
npm run architecture    # dependency-cruiser: core never imports src/modules, no circular deps
npm run duplication     # jscpd, 3% / 50 tokens
npm run contracts:generate  # (re)write contracts/*.jcs from their reviewed source modules
npm run contracts:check     # fail if committed contracts drifted
npm run schema-pin:check    # require the exact registry @rathnasgala2/schemas release
npm test                # node --test
npm run licenses:generate   # (re)write THIRD_PARTY_LICENSES.json
npm run licenses:check      # fail if it drifted from package-lock.json
npm run sbom:generate       # cyclonedx-npm -> sbom.cdx.json
npm run sbom:check          # fail if sbom.cdx.json is stale against package-lock.json
npm run workflows:check     # fail if a GitHub Actions ref is not SHA-pinned
npm run workflows:drift     # fail if workflow files diverge from their own baseline
npm run audit               # npm audit --audit-level=high
```

Source development does not require a sibling schema checkout. The lockfile pins
a `@rathnasgala2/schemas` release installed from the npm registry (3.16.0; see
"Consuming `@rathnasgala2/schemas`") and carries its registry integrity. The
exact peer is the public consumer contract.

## Package layout

```text
src/core/                                # the renderer
src/modules/interactions/browser/        # the reader-interactions browser script (emitted as data)
contracts/render-policy.jcs              # normalized-body policy identity (real content)
contracts/theme-styling-contract.jcs     # published styling catalog (real and closed)
```

`src/core/` and `src/modules/interactions/` are the only source roots, and
`src/core` never imports from `src/modules`: the interactions browser script is
read from disk and emitted as `assets/gala-interactions-v1.js` when
`build-input.modules.interactions` is present (with `assets/gala-signals-v1.js`,
the Today reading-signals script that rides on the same article pages; and, when
its `publicCounts` show reaction or comment counts, `assets/gala-counts-v1.js`;
see Counts on cards and article headers; and, for the audience features,
`assets/gala-audience-v1.js`; see Audience features; and, when Listen is live,
`assets/gala-listen-v1.js`, read from
`src/modules/interactions/browser/gala-listen.js`; see Listen).
`test/module-tree-absence.test.js`, `.dependency-cruiser.cjs` and the ESLint
`no-restricted-imports` rule enforce this. `newsletter` and `prism` have no
module directory, package, configuration schema, stub, output or runtime code in
this MVP. Reader consent and analytics are not a module either: they are a core
privacy setting. `build-input.modules.analytics` (schemas 3.16.0, Google
Analytics 4 with an opt-in policy) adds, under `src/core/internal/analytics/`, a
consent banner after the footer of every HTML page, a "Privacy choices" button
in the footer legal navigation, `assets/gala-consent-v1.js` (deferred; no eval,
no cookie; the choice is kept in `localStorage` as `gala.consent.v1`), the
provider's CSP sources and the analytics paragraph of the policy pages'
Galascribe section. Nothing from the provider loads before the reader accepts,
and a site without the module has none of these (it still carries the legal
footer navigation and the two policy pages). A browser that sends the Global
Privacy Control signal (`navigator.globalPrivacyControl === true`) with no
stored choice is treated as declining, without storing anything and without the
banner on load; the footer's "Privacy choices" button still opens it, and
`gala:consent` carries `{analytics: false, source: 'gpc'}`. Whitelabel is not a
module either: the footer's credit link (the line "Own your audience instead of
renting it." then "Galascribe") is a core appearance switch,
`build-input.appearance.attribution` (`showMadeWith: false` omits the line;
absent or `true` shows it). Nor are editions: they are a rendered content kind
(see Editions).

## Picture colour

`build-input.appearance.mediaColor` (schemas 3.72.0) is `"theme"` (the default
when the key is absent: the theme's own treatment, grey for the Storybook theme)
or `"original"` (pictures keep their own colours). With `"original"` the palette
sheet (`assets/gala-palette-*.css`, linked after the theme's tokens) also sets
`--gala-media-filter: none` and `--gala-media-filter-hover: none` in its four
blocks (light, `prefers-color-scheme: dark`, and the two resolved modes), so it
wins in every colour mode; any other value leaves the sheet byte-identical. The
reader layer's library covers read the same token, and no renderer rule puts a
filter on an ancestor of a picture. The App preview takes the key through the
same code.

## Share buttons

`publication.sharing.targets` (schemas 3.22.0) is the ordered list of buttons in
the article's share group: `copy-link`, `native`, `x`, `bluesky`, `linkedin`,
`facebook`, `hacker-news`, `whatsapp`, `telegram`, `reddit`, `email`. Absent
means `["copy-link"]` (the group is byte-identical to the one sites had before
the setting existed); an empty list leaves Bookmark alone. Bookmark is always
last.

- Every target except `copy-link` and `native` is a plain `<a>` on the network's
  documented share URL (`internal/share.js` cites each source), with the post
  title and canonical URL encoded, `target="_blank"`,
  `rel="noopener noreferrer"` and an accessible name such as "Share on X"; the
  `email` target is a `mailto:` link and carries neither attribute (a new tab
  for it is left blank once the mail client opens). It works with JavaScript
  off, so a group with a link target is visible without the script and only its
  script-dependent buttons (copy link, native, Bookmark) carry `hidden`.
- `native` is hidden until the site script finds `navigator.share`.
- The brand marks are monochrome Simple Icons paths (CC0) in the inline icon
  set.
- Only the already-published `g-share` and `g-icon-btn` hooks are used, so no
  theme change is needed.

## Counts on cards and article headers

When interactions are on and a `publicCounts` switch is true (and that kind of
interaction is enabled), each post card, the home cover story and the article
header carry an empty, `hidden` count slot
(`<span class="g-counts" data-gala-counts data-content-id="…" hidden>`, one
`g-count` part per shown kind), at the end of the card's top row, the cover
story's eyebrow row and the article's label row (each already a line tall, so
filling a slot moves nothing). The pages that carry a slot load
`assets/gala-counts-v1.js` (deferred; its `data-api-origin` and
`data-publication-id` come from its own tag), which makes one request for the
page,
`GET {api}/v2/public/publications/{publicationId}/interaction-counts?contentIds=…`
(at most 50 ids per request), and fills each slot with the `PublicCount`
`display` text and `label` accessible name, the same figures the article's own
interactions section shows. A `null` count shows nothing. Slots stay hidden and
take no space until filled, and with JavaScript off or on any failure the page
is unchanged. The classes (`g-counts`, `g-count`) are owned by the base layer
and read tokens only, like the `g-reaction` family; they are not published theme
hooks.

## Audience features

Three opt-in features share one browser script, `assets/gala-audience-v1.js`
(deferred, `src/modules/interactions/browser/gala-audience.js`). A page loads it
exactly when its body carries an element marked
`data-gala-audience="follow" | "newsletter" | "contact"`; the script reads the
API origin, App origin, publication id and return address from its own tag and
its run-time sentences, in the page's language, from a
`<script type="application/json" data-gala-audience-messages>` block. The
origins come from `build-input.modules.interactions` when it is present (the
local stack names its own) and are otherwise the production API and App. A site
that turns none of them on renders the bytes it rendered before and loads
nothing. `@rathnasgala2/schemas` 3.22.0 validates the keys they read.

### Author Follow control

`interactions-config.follows.enabled` (with the interactions module present;
reactions and comments may both be off) puts a Follow control, keyed by the
author's stable id, on the article head's byline, on each author card and on the
author page. Editions, listings and the home cover story carry none. It ships
`hidden` and the script reveals it:

- **States** are `data-state` `idle` (Follow), `following` (Following and an
  Unfollow button) and `pending` (`aria-busy`, buttons `aria-disabled`, the half
  in view stays). Results and errors are announced in the control's
  `role="status"` live region; an error also sets `data-error`.
- **Reading:** with a reader token, one `GET .../authors/{authorId}/follow` per
  distinct author sets every control for that author; without a token nothing is
  requested, except for the public count below. An author the API does not know
  hides its controls.
- **Follower count:** the team sees the exact `followers` the API sends it. With
  `interactions-config.follows.publicCount: true` (default off; needs
  `follows.enabled`; schemas 3.56.0) every control carries
  `data-follow-count-public`, and the script also reads the follow state
  anonymously (no Authorization header) to show the API's bucketed
  `publicFollowers` (`lowerBound`, `display`, `label`): exact from 1 to 9, then
  "10+", "20+" and so on, shown as "20+ followers" in the page's language and
  hidden at 0. A signed-in team member still sees the exact number, and a
  dropped session brings the public figure back instead of hiding it. The public
  count carries no "only your team sees this" hint.
- **Following** is `PUT`, **Unfollow** `DELETE`, both with the bearer token.
  `FOLLOWS_DISABLED`, `AUTHOR_NOT_FOUND`/`PUBLICATION_NOT_LIVE`, `RATE_LIMITED`,
  a network failure and anything else each have their own sentence; a rejected
  token (401, `READER_TOKEN_SCOPE`) is dropped.
- **Without a token** the click starts the reader connect (OAuth code with PKCE,
  the same `gala.reader.*` storage keys as the interactions script) with the
  intent `{kind: "follow", authorId}`; on return the script exchanges the code,
  scrubs the fragment and applies the follow. The interactions script leaves a
  return with that intent to this script, and this script leaves every other
  intent to it; after a sign-in this script sends a `gala:reader-session` event
  so the interactions section shows the reader too.

The classes (`g-follow`, `g-follow-btn`, `g-follow-on`, `g-follow-state`,
`g-follow-undo`, `g-follow-status`) are owned by the base layer and read tokens
only, like `g-counts`; `g-btn` is the published hook.

### End-of-post action

One action under each article, never a row of buttons. It is off until chosen: a
site with no setting renders exactly what it rendered before. The site's choice
is `publication.postAction` in `gala/publication.json`; a post's own
front-matter `action` replaces it, and `action: {kind: "none"}` hides it on that
post (schemas 3.56.0; the build input carries both as authored). Three kinds:

- `{kind: "follow", heading?, text?}`: the Follow control for the post's first
  author, headed "Follow {author name}" (the Follow control's own accessible
  label, in the page's language) unless `heading` says otherwise.
- `{kind: "newsletter", heading?, text?}`: the newsletter panel moves here and
  is not repeated at the end of that page; `heading` and `text` replace the
  panel's title and text. The home page and listings keep their panel.
- `{kind: "link", heading?, text?, label, url}`: one `g-btn` link. `url` is an
  absolute `https://` URL (rendered with `rel="noopener"`) or a site path
  starting with a single `/` (rendered as the page links the site, base path
  included).

The block is an `aside` with `data-gala-action="follow|newsletter|link"`, inside
the article's prose after the questions section (or the body) and before the
tags; `heading` is its `h2` (`id="g-post-action-title"`, or the panel's
`newsletter-title`). It adds no class, so the styling contract and every
published theme stay valid; the base layer styles it by attribute. A `follow`
block stays hidden until the script shows the control. It is not on pages,
editions, the home page or listings, and is site chrome: not in feeds,
`llms.txt`, `llms-full.txt`, the search index or per-article Markdown. The
newsletter email carries only the `link` kind, as a button-style link at the end
of the full-post fragment.

A kind that cannot show (follow with follows off or a post with no author,
newsletter with no `publication.newsletter`) renders nothing and does not fail
the build: the manifest carries one `POST_ACTION_UNAVAILABLE` warning finding
per setting that chose it (pointer `/publication/postAction`, or the post's
`/content/<index>/frontmatter/action`; message key `post-action-unavailable`)
and `policyResult` is `pass-with-warnings`. The interactive preview shows the
block like the published page and simulates a public follower count of "20+".

### Galascribe newsletter

`publication.newsletter` is either link mode (today's `{url, title, text}`, with
an optional `"mode": "link"`; the panel is byte-identical to what it always was)
or Galascribe mode,
`{"mode": "galascribe", title, text, emailContent, replyToOwner}`. Galascribe
mode keeps the panel's copy and changes what is beside it
(`data-gala-audience="newsletter"` on the `g-newsletter` section):

- **Without JavaScript** a Subscribe link (`g-btn`) to the App's
  `{appOrigin}/t/newsletter/request/{publicationId}` page, where the App origin
  is the interactions module's (the local stack) or
  `https://app.galascribe.com`.
- **With the script** the link is hidden and a form (`g-form g-newsletter-form`,
  hidden until then) takes its place: an email field with a screen-reader-only
  label, a honeypot input named `trap` (the API's field; off-screen in a `g-hp`
  wrapper, `aria-hidden`, `tabindex="-1"`, never `display: none`), a Subscribe
  button and a polite status line.
- **Submitting** posts `{email, trap}` to `POST .../newsletter-subscriptions`
  with no credential. Every accepted answer, honeypot hits included, reads
  "Check your inbox to confirm" (so the form never tells a known address from an
  unknown one). `NEWSLETTER_FULL` and `NEWSLETTER_UNAVAILABLE` read "This
  newsletter isn't taking new subscribers right now."; `RATE_LIMITED`, a
  rejected address (`400`), a network failure and anything else have their own
  sentences. An empty or malformed address is stopped before the request.
  `data-state` on the form is `sent` or `error`.

The panel appears where it always did (the home page and article pages). On a
site with language variants the Galascribe-mode panel on an article is in the
article's language, like the sentences the script announces.

### Contact page

`publication.contactForm` (`{enabled, fields: {website, phone}}`, plus the
optional rendered body of `gala/theme-pages/contact.md` as `intro`) adds, only
while `enabled` is true:

- `/contact/`, a system page like the policy pages: page kind `policy` (no new
  hook value), titled "Contact", `index, follow`, in the sitemap like About, in
  no feed, search index or `llms` file. Its intro is the authored body (verified
  like every other body; its source is a manifest included source, role
  `content`) or, when the file is absent, "Have a question or something to say?
  Send a message and the author will reply by email." The route is reserved: a
  document or redirect on `/contact` fails the build closed with
  `POLICY_ROUTE_CONFLICT`.
- The form (`g-form g-contact-form`, hidden until the script runs, with a
  `<noscript>` note that it needs JavaScript): name, email and message always,
  Website and Phone when `fields` asks, each with a label, the API's length
  limit and an inline `g-field-error` slot linked by `aria-describedby`; a
  honeypot named `trap` (see the newsletter); Send message; a polite status
  line. Every submit is a `fetch`; the CSP keeps `form-action 'none'`.
- A Contact link after Privacy in the footer's legal navigation.

On Send the script checks the required fields and the address in the browser
(errors beside the fields, the first focused, nothing sent), then posts
`{name, email, message, trap, elapsedMs, website?, phone?}` to
`POST .../contact-messages`; `elapsedMs` is whole milliseconds since the page
loaded (`performance.now()`, at most 24 hours), and `website`/`phone` are sent
only when the form has them and they are filled. 202 reads "Thanks, your message
was sent." and clears the form (the API answers a honeypot hit or a too-fast
submit the same way). `CONTACT_FORM_UNAVAILABLE` reads "This form isn't
accepting messages right now."; `RATE_LIMITED` "Too many messages from here. Try
again later."; a `400` marks the fields named by its `errors[].pointer` (a
`/message` pointer reads "Your message can have at most two links."). The API,
not the template, limits the form to the Pro and Business plans.

### Email fragments

When the newsletter is in Galascribe mode with `emailContent: "full"`, the build
also writes one email-safe HTML document per published post (every language, no
edition, no unlisted post, no page) at `/_gala/email/<content id>.html`, where
`<content id>` is the post's front-matter `id`. The API fetches it after the
generation is certified live and puts it in the newsletter email.
`emailContent: "card"` needs none, and neither does link mode.

- The document is `<!doctype html>`, an `<html lang dir>`, a `<head>` of
  charset, `<meta name="robots" content="noindex">` and the post title, and a
  `<body>` of one `<div data-gala-email-body lang dir>` holding the body. No
  theme, stylesheet link, site script or CSP tag.
- The body is the post's sanitized HTML (so no script, form, iframe or event
  attribute), with a leading heading that repeats the title dropped; every link
  and image address absolute against the post's own URL (relative and fragment
  links as the site resolves them); every image its largest responsive
  derivative, with its size and
  `style="display:block;max-width:100%;height:auto;border:0"`; `class`, `id` and
  `<span>` wrappers removed (code blocks stay `<pre><code>` text); and an inline
  `style` only on `pre`, `code`, `blockquote`, `table`, `th`, `td`, `hr` and
  `figure`. Rewriting is tag by tag, so text, including code samples that show
  markup, is untouched.
- When the post's end-of-post action is the `link` kind, the body is followed by
  one paragraph holding that link as an inline-styled button (site paths made
  absolute); the `follow` and `newsletter` kinds are not mailed.
- A fragment is not a page: it is in no sitemap, feed, search index or `llms`
  file, and the manifest lists it like other outputs (`routeClass: "asset"`,
  `text/html; charset=utf-8`). A site on a host that skips underscore folders
  must serve `_gala/` (for GitHub Pages, publish with `.nojekyll`).

## Listen

Listen puts an audio version beside a post: a small invitation on the post, a
"Listen" button in the top bar, and a playlist on the home page. It is opt-in
twice. `publication.listen.enabled` (schemas 3.26.0) turns it on for the site,
and a published article carries `listen` (`audio`, `durationSeconds` 1 to 10800,
`format` of `conversation`, `narration`, `debate` or `skit`). Listen is **live**
for a build when both hold: the site has it on and at least one published
article has audio. A build that is not live renders the bytes it rendered
before, emits no audio and loads no script. An unlisted post's audio is never
emitted, and a post whose `deleteDate` has come leaves the playlist with the
post.

Build input (what the publish toolchain's intake hands the renderer):
`publication.listen` is `{ "enabled": boolean }`; a content record's
`frontmatter.listen` is
`{ audio: { sourcePath, mediaType, bytes, sha256 }, durationSeconds, format }`
with `mediaType` `audio/mpeg` or `audio/mp4`. The renderer reads
`audio.sourcePath` from `options.sourceDirectory`, fails closed
(`MEDIA_SOURCE_DIGEST_MISMATCH`, `MEDIA_FORMAT_INVALID`,
`MEDIA_RESOURCE_EXCEEDED`) before anything is written if the bytes do not match
`bytes` and `sha256` or exceed 25 MiB per file or 512 MiB in all, and copies
each file once, as-is (no transcoding), to
`assets/listen/<slug>.<first 8 hex of sha256>.<ext>` (`.mp3` or `.m4a`) with a
manifest asset row of its media type (`immutable`). The source file is also a
manifest included source (role `asset`).

A live build gives every HTML page the script
(`<script src=".../assets/gala-listen-v1.js" defer data-gala-listen-script>`),
the top-bar button, two JSON blobs and the UI `<template>`; an article page with
audio also gets its track, and the home page gets the playlist. The script finds
everything by `data-gala-listen-*` attributes:

- the top-bar button sits in the header actions after the search button: on an
  article with audio a `<button data-gala-listen-open="current">` that opens the
  player on this post; everywhere else an
  `<a data-gala-listen-open="playlist" href="{base}#listen">` that works without
  JavaScript. The label shows from 600px wide; below that the icon shows alone
  and the label is visually hidden, not removed;
- `<script type="application/json" data-gala-listen-config>`: `siteTitle`,
  `playlistUrl` (an absolute path) and `artwork` (the brand mark as an absolute
  URL, else `null`);
- `<script type="application/json" data-gala-listen-messages>`: the page
  language's strings as one flat object keyed `nav.label`, `invite.title`,
  `player.pause`, `list.summary`, `duration.minutes`, and so on; a string that
  takes arguments carries `{minutes}`, `{index}`, `{count}`, `{rate}`,
  `{elapsed}`, `{total}`, `{title}`, `{duration}` or `{hours}` for the script to
  fill (catalog keys are the `listen*` entries of `internal/messages/en.js`;
  minutes shown are `max(1, round(seconds / 60))`);
- `<script type="application/json" data-gala-listen-current>` (article pages
  with audio only): one track,
  `{ id, slug, title, url, audio, durationSeconds, format, publishedAt }`, `url`
  and `audio` absolute paths;
- `<template data-gala-listen-ui>`: the invitation and the player, cloned by the
  script;
- the home page's `<section id="listen" data-gala-listen-list>`, placed after
  the intro and before the post list, with the controls and per-row play buttons
  `hidden` (a plain list of links without JavaScript) and the tracks, newest
  first, in `<script type="application/json" data-gala-listen-tracks>`.

The base layer owns the CSS (`.g-listen*`, `.g-listen-nav*`, `.g-listen-list*`):
tokens only, `z-index: 55` (below the consent banner and the toast at 60), a
full-width bottom sheet at 480px and below, safe-area offsets, and opacity-only
motion under `prefers-reduced-motion`. The classes are template-owned feature
chrome like the Follow control's: they are not part of the published styling
contract. Playback is the shipped script's alone; the renderer makes no request.

### Podcast feed

With Listen live and `publication.listen.podcast` enabled, the build also writes
`/feed/podcast.xml`: RSS 2.0 with the iTunes namespace, one item per published,
indexable article that has Listen audio (newest first, at most 50; unlisted and
`seo.noindex` posts stay out, as in the other feeds). It is absent when the
podcast is off, Listen is off or no such article exists, and every page links it
with `<link rel="alternate" type="application/rss+xml">`.

The member, `publication.listen.podcast`, is
`{enabled, category, explicit, cover, description?, ownerEmail?}`. This renderer
reads it; the pinned schema validates its shape, so an invalid member fails the
build input's schema validation (category up to 60 characters, description up to
600). `category` is the Apple Podcasts category name, `cover` a repository image
reference (`{path, sourceDigest}`) the media pipeline processes like the other
site images, `description` defaults to the site description, and `ownerEmail`
(optional; Spotify and Amazon Music verify ownership with the address in the
feed) is written as `itunes:owner` only when given.

Channel: `title`, `link`, `description`, `language`, `atom:link rel="self"`,
`itunes:author`, `itunes:category`, `itunes:explicit`, `itunes:image` (and the
RSS `image`), optional `itunes:owner`. Item: `title`, `link`, `guid` (the post
URL, a permalink), `pubDate`, `description`, `enclosure` (the emitted audio's
absolute URL, its byte length and type: `audio/mpeg`, or `audio/x-m4a` for an
`audio/mp4` file), `itunes:duration` (seconds). The cover is held to Apple's
show-cover rule before anything is written: a PNG or JPEG, square, 1400 to 3000
pixels (`MEDIA_FORMAT_INVALID` otherwise). The feed uses the media pipeline's
full-size file, `assets/media/<digest>/original.<png|jpg>`. A cover that passes
those checks at the header but cannot be decoded or processed (truncated or
corrupt image data) does not fail the build: the feed is left out for that run
(no feed file, no feed `<link>`, no cover asset), the site renders as with the
podcast off, and the manifest carries one `PODCAST_COVER_UNUSABLE` warning
finding with `policyResult` `pass-with-warnings`. The template cannot tell
whether a PNG has an alpha channel, which Apple asks covers not to have.

## Browser page previews

`@rathnasgala2/template/preview` renders the real page of a draft in a browser
(types: `types/preview.d.ts`). Each renderer runs the same page assembly as
`renderPublication` for one page (`site-render.js#buildPageDocuments` with a
one-page selector), from an in-memory input and the caller's already-resolved
images; no file, media pipeline, Eleventy or schema validator is involved. With
`options.preview` unset the document is byte-identical to the built page, for
every renderer below (`test/preview-parity.test.js`, which lists the route kinds
it covers). `options.preview` may only inline the stylesheets, drop scripts, set
the CSP `<meta>`, make anchors inert, fix the resolved colour mode, or turn on
the interactive mode below.

| Renderer                                      | Page                                                                                                           | Input beyond the site sections                                                                                           |
| --------------------------------------------- | -------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| `renderContentPreview(input, options)`        | one content record of any kind: article, page or edition, each with its own layout                             | `post` (front matter plus `markdown` or `bodyHtml`), `siblings` (an edition needs its original)                          |
| `renderArticlePreview`                        | the same function, kept as an alias                                                                            | as above                                                                                                                 |
| `renderHomePreview(input, options)`           | the home page `/`, page 1 of the listing                                                                       | `posts`: every post the home lists                                                                                       |
| `renderHomePreview(input, { language, ... })` | that non-default language's section home, page 1, at `/<segment>` (for example `/ta`)                          | `posts`, with the variants (`translationOf`) that make the section                                                       |
| `renderProfilePreview(input, options)`        | the About page at `profile.route`                                                                              | `profile: {route, body}`; optional `posts`                                                                               |
| `renderPolicyPreview(input, {page}, options)` | `/terms` or `/privacy`, the template-owned Galascribe section included                                         | optional `policies: {terms, privacy}` (each `{title, body}`); absent, the shipped default text renders; optional `posts` |
| `renderContactPreview(input, options)`        | `/contact`: the optional `contact.md` intro and the form, only while `publication.contactForm.enabled` is true | `publication.contactForm: {enabled, fields, intro?}` (`intro` is a `{markdown}` or `{html}` body); optional `posts`      |

The site sections every input takes are the publication, authors, navigation,
appearance, modules, `baseUrl`, `basePath`, `buildEpoch`, `theme` and `media`. A
`body` is `{markdown}` (normalized with the build's own render policy) or
`{html}`. The featured post, latest cards and first page of older posts on a
home follow the build's rules, including `publication.listing.pageSize`. A
language that has no section home (no published article in it, or a site with no
`translationOf` variant) throws `PreviewInputError`. The shipped Terms and
Privacy text is carried in `src/core/internal/policy-defaults-data.js`,
generated by `scripts/generate-policy-defaults.mjs` from the schemas package;
`test/policy-defaults-data.test.js` fails if it drifts.

```js
import {
  loadMessagesFor,
  previewLanguages,
  renderContentPreview,
} from '@rathnasgala2/template/preview';

const getMessages = await loadMessagesFor(previewLanguages(input));
const { html } = renderContentPreview(input, {
  getMessages,
  preview: {
    inlineStyles: true,
    omitScripts: true,
    inertLinks: true,
    colorMode: 'light',
  },
});
```

### Interactive preview

`options.preview.interactive = {apiOrigin, liveBaseUrl?, scrollY?, viewer?, cache?}`
makes the preview behave like the real page: likes, comments, Follow, the
newsletter and contact forms, Listen, the theme switch, search, code copy and
the consent banner run the build's own scripts. It excludes `omitScripts`,
`inertLinks`, `contentSecurityPolicy` and `inlineStyles: false`
(`PreviewInputError`): the template builds the policy itself, because it knows
the hashes.

**The frame contract.** Render the `html` into
`<iframe sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox" allow="clipboard-write" srcdoc=...>`:
no `allow-same-origin` (the frame has an opaque origin) and no `allow-forms`.
`allow="clipboard-write"` is what lets code Copy and Copy link write the
clipboard; without it they show their "blocked" sentence.

**What the document is.** The built page with only these differences (the
normalizer in `test/preview-parity.test.js` removes exactly them and nothing
else): every `<script src="assets/gala-*.js">` is an inline script whose text is
the built asset's exact bytes (`src/core/internal/preview-scripts-data.js`,
generated by `scripts/generate-preview-scripts.mjs`; the appearance bootstrap
stays blocking in `<head>`, the deferred ones go to the end of `<body>` in the
same order); a JSON data block and the template-owned runtime
(`preview-runtime-source.js`) come first in `<head>`, before every other script;
the stylesheets are inline; the CSP `<meta>` is the preview policy; and the
resolved colour mode is fixed when `colorMode` is set. Published bytes are
unchanged.

**The runtime.**

- Storage: in-memory `localStorage`, `sessionStorage` and `document.cookie` (the
  opaque origin would make the real ones throw). A "Preview reader" session is
  seeded (`viewer: 'reader'`, the default) so likes, comments and Follow work;
  Sign out shows the anonymous page. With `viewer: 'visitor'` no session is
  seeded: the page is anonymous, and a like or Follow starts sign-in, which
  toasts "Sign-in isn't available in the preview".
- Network: `fetch`, `XMLHttpRequest` and `navigator.sendBeacon` are wrapped.
  Only a `GET` of `<apiOrigin>/v2/public/` read paths reaches the network
  (`credentials: 'omit'`, no `Authorization` header; the reader's own follow
  state is simulated, not fetched). The search index request is answered from an
  index built from the input's posts with the build's own search-index code.
  Everything else is simulated with the shape the calling script expects
  (reaction toggles, comment post/edit/delete, report and appeal, follow and
  unfollow, newsletter subscribe, contact message, sign-out) and shows the toast
  "Preview only. Nothing was saved." (localized).
- Read cache: every successful (200) real `GET` of 64 KB or less is posted to
  the parent as `{type: 'gala-preview-cache', url, status: 200, body}`
  (`targetOrigin` `'*'`; check `event.source`). Pass the entries back as
  `interactive.cache` (`{[url]: {status: 200, body}}`) on the next render and
  the frame answers those `GET`s itself, with no request (a re-render otherwise
  makes 3 per mount). Keys must start with `<apiOrigin>/v2/public/`, `status` is
  `200`, each `body` is at most 64 KB and the bodies at most 1 MB together
  (`PreviewInputError`). Expiry and eviction are the caller's; the template only
  serves what it is given. The cache changes the data block only.
- Links keep their built `href`s and clicks are intercepted in the capture phase
  (the frame never navigates): a same-document fragment scrolls in place; a link
  under `baseUrl` opens `liveBaseUrl` plus the path in a new tab
  (`window.open(url, '_blank', 'noopener')`), or toasts "This page isn't
  published yet" without one; an external `http(s)` or `mailto:` link opens in a
  new tab. Sign-in (`gala:navigate`) toasts "Sign-in isn't available in the
  preview". Submit buttons fire the page's own `submit` handlers (the frame has
  no `allow-forms`); nothing is ever submitted.
- Listen audio resolves against `liveBaseUrl`; with none, or when it fails to
  load, the player shows "Audio plays once this post is published".
- Analytics consent: the banner works and its choice is kept in memory; a
  third-party script is never injected (the `src` of a script element cannot be
  set) and a decline does not reload.
- Scroll: the frame posts `{type: 'gala-preview-scroll', y}` to its parent
  (about every 100 ms, `targetOrigin` `'*'`; the parent must check
  `event.source` is its frame). `scrollY` is restored once, after fonts and
  images settle.

**The policy.** `default-src 'none'; script-src 'sha256-…'` (exactly the inline
scripts, the runtime included; no `'unsafe-inline'`, no `'unsafe-eval'`, no
`'unsafe-hashes'`);
`style-src 'unsafe-inline'; img-src data:; media-src data: <liveOrigin>; connect-src <apiOrigin>; font-src data:; frame-src https://player.vimeo.com https://www.youtube-nocookie.com; form-action 'none'; base-uri 'none'`.
Inline event-handler attributes cannot run, and the sanitizer strips them from
bodies anyway. Images must be `data:` URLs (`media[...].url`); `blob:` and
remote image URLs are blocked. A frame loads only from the two video hosts the
built page's policy admits, and only after a tap on a video card. The preview's
media map holds images only, so a `file` card previews with its authored path
and no size.

**Addresses.** The preview refuses what the build's schemas refuse
(`PreviewInputError`, naming the field): a navigation `route` must be a
canonical route (`/…`, no query or fragment, no `//`); a navigation `url` must
be `https://` without credentials; a social link or author link `uri` must be
`mailto:` for type `email` and `https://` without credentials otherwise (at most
2048 characters); so must a link-mode `newsletter.url`. `javascript:`, `data:`,
`file:` and `vbscript:` addresses never reach an `href`; the message reads
`navigation.items[2].url uses an address the site can't publish (javascript:)`.

## Policy pages

Every site carries two legal pages, `/terms` and `/privacy` (page kind
`policy`). Each is the site's own text followed by the template-owned
"Galascribe" section. They are indexable, in the sitemap, and never in the
search index, the feeds or the `llms` documents.

- **The site's own text** is `build-input.policies` when present (schemas
  3.16.0): `{terms: {title, body}, privacy: {title, body}}`, each `body` a
  `renderableBody` produced upstream. The `title` is the page title and its one
  `<h1>`, and the `body` is placed as an article or page body is, with a leading
  `<h1>` that repeats the title dropped. It is verified like every other body
  before anything is written: its `renderPolicy` must equal the published
  identity, its `bodyDigest` the digest of its bytes, and re-sanitizing it must
  reproduce it (`RenderPolicyViolationError` otherwise). An image in a policy
  body never resolves (`MEDIA_REFERENCE_UNRESOLVED`). When `policies` is absent
  the text is the English default the schemas package publishes as
  `@rathnasgala2/schemas/site-policy-defaults`
  (`{terms: {title, markdown}, privacy: {title, markdown}}`), rendered through
  this package's own `normalizeAuthoredMarkdown`. The renderer carries no copy
  of that text.
- **The Galascribe section** is hardcoded English and the author's text never
  replaces it. Every fact in it comes from the build input: that the site is
  published with Galascribe (Rathnas LLC) and that Galascribe's Terms of Service
  and Privacy Policy (`https://app.galascribe.com/terms`, `/privacy`, the App's
  public origin) apply and are incorporated; the text above the section is
  described as the site author's when `policies` is present and as Galascribe's
  standard text (which the author can replace in Galascribe) when the shipped
  default renders; with reactions or comments on, that Galascribe provides them,
  processes what readers submit and keeps a reader session in browser storage;
  with `modules.analytics`, the provider, that consent is required, the `_ga`
  and `_ga_*` cookies, the `gala.consent.v1` storage key, the "Privacy choices"
  footer control and the Global Privacy Control behaviour, otherwise that no
  analytics or advertising trackers load; and the contact for Galascribe,
  `support@galascribe.com`.

A content record or redirect that uses either route (compared without a trailing
slash and ignoring letter case) fails the build closed with
`POLICY_ROUTE_CONFLICT`; rename or move the document.

## Consuming `@rathnasgala2/schemas`

This source develops and tests against `@rathnasgala2/schemas@3.72.0` (the lock)
and supports a `^3.26.0` peer range (any 3.x from 3.26.0; 3.26.0 adds
`publication.listen` and a post's `listen` member; 3.25.0 adds `deleteDate`,
`publication.listing`, `publication.aiRights` and `publication.performance`;
3.22.0 adds `publication.sharing`, the Galascribe newsletter mode with
`emailContent`, `publication.contactForm`, and `follows` in the interactions
config; 3.21.0 adds `translationOf`; 3.16.0 adds `modules.analytics`,
`build-input.policies` and the `site-policy-defaults` export, and its
`theme-contract` admits styling contract 4.1.0); the lock installs 3.72.0
exactly from the npm registry, with its registry integrity. The 2.8.0->2.11.0
convergence changes none of the four roots this renderer validates, for the same
reason the 2.7.0-2.8.0 delta below did not. Only the `"."` export
(`validateGalaDocument`, `GALA_SCHEMA_IDS`) and, since 4.4.0, the
`./site-policy-defaults` export (the default policy text) are consumed; the
2.6.0 `./runtime-origins` narrow export and every other addition through 2.6.1
(new OpenAPI operations, App route/catalog copy, the
`PrincipalSummary`/`AuthenticatorSummary`/keyset field additions) are
App/API-surface changes this renderer does not read. The `"."` export's 2.2.2
browser-safety refactor (Node builtins replaced with browser-safe equivalents
behind the same public API) is byte-identical in behaviour for a Node consumer
such as this one. The 2.7.0-2.8.0 delta (the `generationFence` sentinel,
`callClassBinding` and `providerBinding` in the four deployment roots, the
receipt-exchange discriminators, the `201` repository-binding response, the
review/deployment reads and the App route catalog moves) changes none of the
four roots this renderer validates -- `theme-contract`, `build-input`, `lock`
and `artifact-manifest` are byte-identical from 2.6.1 to 2.8.0.

## Governing documents

The internal specifications this package is built against live outside this
repository and have no public URL, so they are named here as plain text rather
than as dead links:

- Slice brief S2: author-owned publication, section 3 (`@rathnasgala2/template`)
  (internal)
- The internal decision record establishing JavaScript ESM for public packages
  (internal)
- WORKSPACE.md, sections 4-8 and 13 (internal)
