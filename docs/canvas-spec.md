# Galascribe canvas, version 1

Status: Galascribe canvas, version 1.

This specification is published under CC BY 4.0; anyone may implement it with
credit to Galascribe.

## What it is

A Galascribe post is one Markdown file. A canvas block is a fenced code block
whose first info word names the block, or, for the callout, a block quote in the
alert form GitHub uses. The renderer turns each well-formed block into a static,
styled part of the page. No block runs author code and no block needs a script
to be read.

Four rules hold for every block:

1. **A wrong block never breaks a page.** A block the renderer does not know, or
   one that is malformed, is shown as an ordinary code block. A block quote that
   does not match the callout rule stays an ordinary block quote.
2. **The body is `key: value` lines** (the `mermaid` block's body is Mermaid
   source, the `pagebreak` body is empty; the callout is a block quote). The
   value is the rest of the line, trimmed, with no quoting. Blank lines are
   ignored. Keys are case-insensitive. An unknown key is ignored.
3. **A block is malformed** when a non-blank line is not `key: value`, a key
   repeats, a required key is missing or empty, a numbered list has a gap, or a
   value breaks its limit or holds a control character.
4. **Values are plain text.** No Markdown, no HTML and no line breaks inside a
   value. Lists use numbered keys with no gaps (`option1`, `option2`, ...).

Images and files are paths in the writer's repository (for example
`images/team.jpg`), never web addresses. Links are `https://` addresses; a call
to action may also point to a path on the same site.

## The blocks

### video

Keys: `provider` (`youtube` or `vimeo`), `id`, `title` (up to 200 characters);
optional `poster` (an image path). Plays only after the reader taps it.

````markdown
```video
provider: youtube
id: dQw4w9WgXcQ
title: Why we rebuilt it
```
````

### bookmark

Keys: `url` (`http` or `https`), `title` (up to 200); optional `description` (up
to 500) and `site` (up to 100).

````markdown
```bookmark
url: https://example.com/essay
title: A good essay
description: What it argues, in a sentence.
```
````

### file

Keys: `path` (ends in `.pdf`, at most 10 MiB), `title` (up to 200); optional
`description` (up to 500). The reader sees a download card with the file size.

````markdown
```file
path: files/pricing.pdf
title: Pricing sheet
```
````

### poll

Keys: `id` (lower-case letters, digits and hyphens, up to 31 characters, unique
in the post), `question` (up to 200), `option1` to `option6` (two to six, each
up to 80, no gaps).

````markdown
```poll
id: send-day
question: Which day should the newsletter go out?
option1: Monday
option2: Friday
```
````

### quote

Keys: `text` (up to 600), `name` (up to 80); optional `role` (up to 80), `url`
(`https://` only) and `photo` (an image path).

````markdown
```quote
text: We moved our newsletter in an afternoon.
name: Jane Example
role: Founder, Example Co
```
````

### mermaid

The body is a Mermaid diagram of 1 to 20 000 characters. It is drawn when the
site is built and shipped as an image, in a light and a dark version. Supported
types: flowchart (`graph`), sequence, state, class, entity-relationship and
`xychart`. An `accTitle: ...` line gives the image its description for screen
readers.

````markdown
```mermaid
graph LR
  accTitle: How a post reaches a reader
  Draft --> Review --> Published
```
````

What a diagram cannot contain, and why. A diagram that breaks one of these stays
a code block, and the site still builds:

- **A web address anywhere, label text included.** The diagram is an image file
  that readers' browsers open, and the build refuses any file that could make a
  browser fetch from or link to another site. It cannot tell a harmless address
  in a label from a live one, so it refuses both. Write the address in the
  paragraph beside the diagram.
- **An unsupported type.** `gantt`, `pie`, `mindmap` and `gitGraph` are not
  drawn.
- **More than 20 000 characters**, a control character other than a line feed or
  a tab, or no text at all.
- **A drawing that holds anything active** (a script, an embedded page, an event
  attribute, an outside image) or is larger than 512 KB.
- **More than 100 diagrams in one site.** The first 100 are drawn.

### pagebreak

A page break splits a long post into pages that a reader turns, like an
e-reader. The body must be empty (blank lines are allowed).

````markdown
```pagebreak

```
````

The whole post stays in one document: search engines, feeds, email and readers
without scripts get all of it. With no script a page break is a quiet horizontal
rule, and in a feed or an email it is a rule. With the site's script the reader
sees one page at a time, with a "Previous", a "Page 2 of 5" and a "Next"
control, the arrow keys, a swipe and a link to `#page-2` for each page. Links to
a heading, a footnote or the contents list open the page that holds them, and
the browser's find-in-page reaches every page. A fence with any text in its body
is not a page break and stays a code block, and so does a page break in a
renderer older than 4.31.0. A page break inside a list or a quote is only a
rule. Leading, trailing and repeated page breaks make no empty page.

### callout

There is no `callout` fence. Write the alert block quote:

```markdown
> [!TIP] Send the newsletter on the same day every week. A second paragraph, a
> **bold** word or a [link](https://example.com) all work.
```

A block quote, not inside another quote, whose first line is exactly `[!NOTE]`,
`[!TIP]`, `[!IMPORTANT]`, `[!WARNING]` or `[!CAUTION]` (any case, nothing else
on that line) and that has content after it is a callout. The marker line is
removed and the rest, with all its ordinary Markdown, is the body. Anything else
stays an ordinary block quote: an unknown word, a marker with nothing after it,
a marker that is not first, or text after the marker on its line. The reader
sees an icon and the kind's name in their language, so meaning never rests on
colour.

### steps

A how-to as a numbered timeline. Keys: `step1` to `step12` (two to twelve, no
gaps, each 1 to 120 characters); optional `detail1` to `detail12` (each 1 to
400; a detail needs its step) and `title` (1 to 120).

````markdown
```steps
title: Move your newsletter in an afternoon
step1: Export your subscribers
detail1: Download the CSV file from your current tool.
step2: Import them
step3: Send a test issue
```
````

### stats

Two to four headline numbers. Keys: `value1` + `label1` to `value4` + `label4`
(two to four pairs, no gaps, both of a pair required; a value is 1 to 12
characters, a label 1 to 80); optional `title` (1 to 120).

````markdown
```stats
value1: 42%
label1: of readers reply to the first email
value2: 3 min
label2: to publish a post
```
````

### compare

Two options side by side. Keys: `left` and `right` (headings, 1 to 40);
`left1` + `right1` to `left8` + `right8` (one to eight pairs, no gaps, both of a
pair required, each 1 to 160); optional `title` (1 to 120).

````markdown
```compare
title: Renting an audience or owning it
left: Rented platform
right: Your own site
left1: The platform owns the reader list
right1: You own the list and can export it
```
````

### cta

One call to action. Keys: `label` (1 to 40) and `url`; optional `title` (1
to 120) and `text` (1 to 240). The `url` is an absolute `https://` address
without credentials, or a path on the same site that starts with one `/`; at
most 2048 characters, no spaces.

````markdown
```cta
title: Own your audience
text: Start a site your readers can follow without an algorithm in between.
label: Start free
url: https://galascribe.com
```
````

## The prompt a writer gives their AI

> Write this post as Galascribe Markdown. Use ordinary Markdown for text. Where
> a richer element helps, use one of these. A fenced code block whose info word
> is `video`, `bookmark`, `file`, `poll`, `quote`, `steps`, `stats`, `compare`,
> `cta`, `mermaid` or `pagebreak`. Except for `mermaid` (whose body is Mermaid
> source) and `pagebreak` (whose body is empty), the body is `key: value` lines,
> one per line, plain text only, no quotes, no Markdown inside values, numbered
> keys with no gaps. For a highlighted note, use a block quote that starts with
> `> [!NOTE]`, `> [!TIP]`, `> [!IMPORTANT]`, `> [!WARNING]` or `> [!CAUTION]` on
> its own line. Use only the keys and limits in the block list. Do not write
> HTML. Do not invent block names. Image and file values are paths in my
> repository; ask me for them instead of making up web addresses. A `cta` url is
> an `https://` address or a path on my site.

## Versions

| Version | Renderer                  | Blocks                  |
| ------- | ------------------------- | ----------------------- |
| 1       | renderer 4.28.0 and later | the eleven blocks above |
| 1       | renderer 4.31.0 and later | and `pagebreak`         |
