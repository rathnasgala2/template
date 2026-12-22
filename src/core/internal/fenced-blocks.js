/**
 * Fenced blocks: the `video`, `bookmark`, `file`, `poll`, `quote`, `mermaid` and `pagebreak` fence info strings.
 *
 * A fenced block's body is `key: value` lines. The markdown pipeline
 * (`content-security.js`) hands each fence here; when the info string names a
 * block and the body is well formed this returns one `<figure>` card (only
 * tags and attributes the render policy admits: `figure[class,
 * data-gala-block, data-gala-video]`, `a[href]`, `img[src, alt]`, `strong`,
 * `small`, `em`), and otherwise `undefined`, which leaves the fence an
 * ordinary code block. A malformed block never breaks the page.
 *
 * Grammar (also in the README, "Fenced blocks"):
 *
 * - one `key: value` per line; the value is the rest of the line, trimmed
 *   (no quoting); blank lines are ignored; a keys is case-insensitive;
 * - a key the block does not know is ignored; a repeated key, a line that is
 *   not `key: value`, a missing required key or an invalid value makes the
 *   block malformed;
 * - a `poll` block's keys are `id`, `question` and `option1` .. `option6`;
 * - a `quote` block's keys are `text`, `name`, `role`, `url` (`https://` only)
 *   and `photo` (a repository image path, like a video's `poster`);
 * - a `mermaid` block's body is free Mermaid text, not `key: value` lines: 1 to
 *   20 000 characters, no control character except a line feed or a tab; its
 *   stored form is the source in a `<pre><code>` inside the figure (the
 *   diagram itself is drawn at render time, `diagrams.js`);
 * - a `steps` block's keys are `title`, `step1` .. `step12` (2 to 12, no gap)
 *   and `detail1` .. `detail12` (each needs its step); a `stats` block's are
 *   `title` and `value1`/`label1` .. `value4`/`label4` (2 to 4 pairs); a
 *   `compare` block's are `title`, `left`, `right` and `left1`/`right1` ..
 *   `left8`/`right8` (1 to 8 pairs); a `cta` block's are `label`, `url` (the
 *   end-of-post action's link rule), `title` and `text`;
 * - a `pagebreak` block's body must be empty (blank lines only); it is the
 *   marker `<figure class="g-pagebreak" data-gala-block="pagebreak"></figure>`
 *   and any other body leaves the fence a code block;
 * - the `callout` is not a fence: it is the alert block quote (`> [!TIP]`),
 *   handled by a markdown-it rule in `content-security.js`;
 * - text values: title up to 200, description up to 500, site up to 100
 *   characters, no control characters.
 *
 * Nothing here is localized: the card's own sentences ("Watch on YouTube",
 * "Download PDF (1.2 MB)") and the file's size come at render time
 * (`content-blocks.js`), because the body is stored once for every language.
 */

import {
  COMPARE_LIMITS,
  CTA_LIMITS,
  FENCED_BLOCKS,
  POLL_LIMITS,
  QUOTE_LIMITS,
  STATS_LIMITS,
  STEPS_LIMITS,
  VIDEO_PROVIDERS,
} from './render-policy-content.js';
import { isPostActionUrl } from './post-action.js';
import { diagramSourceProblem } from './diagrams.js';
import { escapeHtml } from './skeleton.js';

const LINE = /^([A-Za-z][A-Za-z0-9_-]*)[ \t]*:[ \t]*(.*)$/;
// eslint-disable-next-line no-control-regex
const CONTROL = /[\u0000-\u001f\u007f]/;
const IMAGE_PATH = /\.(?:png|jpe?g|webp|avif|gif)$/i;
const PDF_PATH = /\.pdf$/i;

/** The longest value of each text key, in characters. */
const TEXT_LIMITS = Object.freeze({ title: 200, description: 500, site: 100 });

/**
 * Why a canvas block is malformed: `code` is `not-key-value`, `repeated-key`,
 * `missing`, `too-long`, `gap`, `unpaired`, `too-few`, `too-many`,
 * `control-character`, `bad-url`, `not-empty` (a `pagebreak` with a body),
 * `bad-value` (an unknown provider, a
 * malformed video or poll id, a poll id used twice) or `bad-path` (not an
 * admitted repository path); `key` names the key it is about.
 *
 * @typedef {{code: string, key?: string}} CanvasProblem
 */

/**
 * @param {string} code the problem's code
 * @param {string} [key] the key it is about
 * @returns {CanvasProblem} the problem
 */
const problem = (code, key) => (key === undefined ? { code } : { code, key });

/**
 * @param {string} body a fence's text
 * @returns {Map<string, string> | CanvasProblem} the lower-cased keys with
 *   their trimmed values, or the problem when a line is not `key: value` or a
 *   key repeats
 */
function parseKeyValues(body) {
  /** @type {Map<string, string>} */
  const values = new Map();
  for (const raw of body.split('\n')) {
    const line = raw.trim();
    if (line === '') continue;
    const match = LINE.exec(line);
    if (!match) return problem('not-key-value');
    const key = match[1].toLowerCase();
    if (values.has(key)) return problem('repeated-key', key);
    values.set(key, match[2].trim());
  }
  return values;
}

/**
 * A repository-relative file path, by the rule body images use: no scheme, no
 * `//`, no query, fragment or backslash, no empty, `.` or `..` segment (after
 * one leading `/` or `./`).
 *
 * @param {string | undefined} value the candidate path
 * @param {RegExp} extension the extensions the block admits
 * @returns {boolean} whether it is admitted
 */
function validRepositoryPath(value, extension) {
  if (
    value === undefined ||
    value === '' ||
    CONTROL.test(value) ||
    value.startsWith('//') ||
    /^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(value) ||
    /[?#\\]/.test(value) ||
    !extension.test(value)
  ) {
    return false;
  }
  const relative = value.startsWith('/')
    ? value.slice(1)
    : value.startsWith('./')
      ? value.slice(2)
      : value;
  return !relative.split('/').some((s) => ['', '.', '..'].includes(s));
}

/**
 * @param {string | undefined} value the candidate URL
 * @returns {URL | undefined} the parsed `http(s)` URL without credentials
 */
function webUrl(value) {
  if (value === undefined || !/^https?:\/\//i.test(value)) return undefined;
  if (CONTROL.test(value) || /\s/.test(value)) return undefined;
  try {
    const url = new URL(value);
    return url.username === '' && url.password === '' ? url : undefined;
  } catch {
    return undefined;
  }
}

/**
 * @param {Map<string, string>} values the parsed keys
 * @param {{required: readonly string[]}} block the block's catalog entry
 * @returns {CanvasProblem | undefined} `missing` for the first required key
 *   that is absent
 */
function requiredProblem(values, block) {
  const key = block.required.find((name) => !values.has(name));
  return key === undefined ? undefined : problem('missing', key);
}

/**
 * @param {string} key the key
 * @param {string | undefined} value its value (a repository path)
 * @param {RegExp} extension the extensions the block admits
 * @returns {CanvasProblem | undefined} `bad-path` when it is not an admitted
 *   repository path (that it exists in the post's media is a build-time check)
 */
function pathProblem(key, value, extension) {
  return validRepositoryPath(value, extension)
    ? undefined
    : problem('bad-path', key);
}

/**
 * @param {string} key the key
 * @param {string | undefined} value its value (a link)
 * @param {boolean} httpsOnly whether only `https://` is admitted
 * @param {number} [max] the longest address, in characters
 * @returns {{url?: URL, problem?: CanvasProblem}} the parsed address, or why
 *   not: `control-character` or `bad-url`
 */
function linkOf(key, value, httpsOnly, max = Infinity) {
  if (value !== undefined && CONTROL.test(value)) {
    return { problem: problem('control-character', key) };
  }
  const url =
    value === undefined || (httpsOnly && !/^https:\/\//i.test(value))
      ? undefined
      : webUrl(value);
  return url === undefined || (value?.length ?? 0) > max
    ? { problem: problem('bad-url', key) }
    : { url };
}

/**
 * The `<strong>` title and optional `<small>` description every card shares.
 *
 * @param {Map<string, string>} values the parsed keys
 * @returns {string | CanvasProblem} the markup, or why a text value is invalid
 */
function titleAndDescription(values) {
  const title = values.get('title');
  const description = values.get('description');
  const bad =
    textProblem('title', title, TEXT_LIMITS.title) ??
    optionalProblem(values, 'description', TEXT_LIMITS.description);
  if (bad) return bad;
  return (
    `<strong>${escapeHtml(/** @type {string} */ (title))}</strong>` +
    (description === undefined
      ? ''
      : `<small>${escapeHtml(description)}</small>`)
  );
}

/**
 * @param {string} name the block name
 * @param {string} attributes extra figure attributes, with a leading space
 * @param {string} inner the figure's content
 * @returns {string} the figure
 */
function figure(name, attributes, inner) {
  return `<figure class="${FENCED_BLOCKS[name].className}" data-gala-block="${name}"${attributes}>${inner}</figure>\n`;
}

/**
 * @param {Map<string, string>} values the parsed keys
 * @param {(url: string) => string} normalizeLink markdown-it's link encoder
 * @returns {string | CanvasProblem} the `video` block's markup, or why not
 */
function videoBlock(values, normalizeLink) {
  const missing = requiredProblem(values, FENCED_BLOCKS.video);
  if (missing) return missing;
  const provider = VIDEO_PROVIDERS[values.get('provider')?.toLowerCase() ?? ''];
  const id = values.get('id') ?? '';
  const poster = values.get('poster');
  if (!provider) return problem('bad-value', 'provider');
  if (!provider.idPattern.test(id)) return problem('bad-value', 'id');
  const text = titleAndDescription(
    new Map([['title', values.get('title') ?? '']]),
  );
  if (typeof text !== 'string') return text;
  if (poster !== undefined) {
    const bad = pathProblem('poster', poster, IMAGE_PATH);
    if (bad) return bad;
  }
  const providerName = /** @type {string} */ (
    values.get('provider')
  ).toLowerCase();
  const image =
    poster === undefined
      ? ''
      : `<img src="${escapeHtml(normalizeLink(poster))}" alt="">`;
  return figure(
    'video',
    ` data-gala-video="${providerName}:${id}"`,
    `<a href="${escapeHtml(provider.watchUrl(id))}">${image}${text}</a>`,
  );
}

/**
 * @param {Map<string, string>} values the parsed keys
 * @returns {string | CanvasProblem} the `bookmark` block's markup, or why not
 */
function bookmarkBlock(values) {
  const missing = requiredProblem(values, FENCED_BLOCKS.bookmark);
  if (missing) return missing;
  const link = linkOf('url', values.get('url'), false);
  if (link.problem) return link.problem;
  const url = /** @type {URL} */ (link.url);
  const text = titleAndDescription(values);
  if (typeof text !== 'string') return text;
  const site = values.get('site') ?? url.hostname.replace(/^www\./, '');
  const bad = textProblem('site', site, TEXT_LIMITS.site);
  if (bad) return bad;
  return figure(
    'bookmark',
    '',
    `<a href="${escapeHtml(url.href)}">${text}<em>${escapeHtml(site)}</em></a>`,
  );
}

/**
 * @param {Map<string, string>} values the parsed keys
 * @param {(url: string) => string} normalizeLink markdown-it's link encoder
 * @returns {string | CanvasProblem} the `file` block's markup, or why not
 *   (that the PDF is in the post's media is a build-time check, not here)
 */
function fileBlock(values, normalizeLink) {
  const missing = requiredProblem(values, FENCED_BLOCKS.file);
  if (missing) return missing;
  const path = values.get('path');
  const bad = pathProblem('path', path, PDF_PATH);
  if (bad) return bad;
  const text = titleAndDescription(values);
  if (typeof text !== 'string') return text;
  return figure(
    'file',
    '',
    `<a href="${escapeHtml(normalizeLink(/** @type {string} */ (path)))}">${text}</a>`,
  );
}

/**
 * A poll: `id`, `question` and `option1` .. `option6` (two to six, no gap).
 * The figure is the page's no-script form: the question and the options as a
 * plain list, the poll id and each option's index in data attributes. An id
 * is unique within a post: with the render's `env`, the second poll with it
 * stays a code block (the checker has no post, so it cannot say this).
 *
 * @param {Map<string, string>} values the parsed keys
 * @param {(url: string) => string} _normalizeLink unused
 * @param {{galaPollIds?: Set<string>} | undefined} env the render's state
 * @returns {string | CanvasProblem} the `poll` block's markup, or why not
 */
function pollBlock(values, _normalizeLink, env) {
  const missing = requiredProblem(values, FENCED_BLOCKS.poll);
  if (missing) return missing;
  const id = values.get('id') ?? '';
  const question = values.get('question');
  if (!POLL_LIMITS.idPattern.test(id)) return problem('bad-value', 'id');
  const bad = textProblem('question', question, POLL_LIMITS.questionMax);
  if (bad) return bad;
  /** @type {string[]} */
  const options = [];
  for (let n = 1; n <= POLL_LIMITS.optionsMax; n += 1) {
    const value = values.get(`option${n}`);
    if (value === undefined) break;
    const badOption = textProblem(`option${n}`, value, POLL_LIMITS.optionMax);
    if (badOption) return badOption;
    options.push(value);
  }
  // A gap (`option4` without `option3`) or an `option7` is malformed.
  for (const key of values.keys()) {
    const match = /^option(\d+)$/.exec(key);
    if (!match) continue;
    const n = Number(match[1]);
    if (key === `option${n}` && n >= 1 && n <= options.length) continue;
    return n > POLL_LIMITS.optionsMax &&
      options.length === POLL_LIMITS.optionsMax
      ? problem('too-many', key)
      : problem('gap', `option${options.length + 1}`);
  }
  if (options.length < POLL_LIMITS.optionsMin) {
    return problem('too-few', `option${POLL_LIMITS.optionsMin}`);
  }
  // An id is unique within a post: the second poll with it stays a code block.
  const seen = env?.galaPollIds;
  if (seen) {
    if (seen.has(id)) return problem('bad-value', 'id');
    seen.add(id);
  }
  return figure(
    'poll',
    ` data-gala-poll="${id}"`,
    `<figcaption>${escapeHtml(/** @type {string} */ (question))}</figcaption><ul>` +
      options
        .map((o, i) => `<li data-gala-option="${i}">${escapeHtml(o)}</li>`)
        .join('') +
      '</ul>',
  );
}

/**
 * A quote: `text` and `name` (required), `role`, `url` (`https://` only) and
 * `photo` (a repository image path). The caption is the optional photo, the
 * name (a link when `url` is set) and `, role`.
 *
 * @param {Map<string, string>} values the parsed keys
 * @param {(url: string) => string} normalizeLink markdown-it's link encoder
 * @returns {string | CanvasProblem} the `quote` block's markup, or why not
 */
function quoteBlock(values, normalizeLink) {
  const missing = requiredProblem(values, FENCED_BLOCKS.quote);
  if (missing) return missing;
  const text = values.get('text');
  const name = values.get('name');
  const role = values.get('role');
  const url = values.get('url');
  const photo = values.get('photo');
  const bad =
    textProblem('text', text, QUOTE_LIMITS.textMax) ??
    textProblem('name', name, QUOTE_LIMITS.nameMax) ??
    optionalProblem(values, 'role', QUOTE_LIMITS.roleMax) ??
    (photo === undefined ? undefined : pathProblem('photo', photo, IMAGE_PATH));
  if (bad) return bad;
  let href;
  if (url !== undefined) {
    const link = linkOf('url', url, true, QUOTE_LIMITS.urlMax);
    if (link.problem) return link.problem;
    href = /** @type {URL} */ (link.url).href;
  }
  const who = escapeHtml(/** @type {string} */ (name));
  return figure(
    'quote',
    '',
    `<blockquote><p>${escapeHtml(/** @type {string} */ (text))}</p></blockquote>` +
      '<figcaption>' +
      (photo === undefined
        ? ''
        : `<img src="${escapeHtml(normalizeLink(photo))}" alt="">`) +
      (href === undefined ? who : `<a href="${escapeHtml(href)}">${who}</a>`) +
      (role === undefined ? '' : `, ${escapeHtml(role)}`) +
      '</figcaption>',
  );
}

/**
 * A diagram: the body is Mermaid source. Stored as the escaped source in a
 * `<pre><code>`, so a build that cannot draw it still shows the code.
 *
 * @param {string} body the fence's text
 * @returns {string | undefined} the `mermaid` block's markup
 */
function diagramBlock(body) {
  const source = body.replace(/\s+$/, '');
  if (diagramSourceProblem(source) !== undefined) return undefined;
  return figure('mermaid', '', `<pre><code>${escapeHtml(source)}</code></pre>`);
}

/**
 * @param {string} key the key
 * @param {string | undefined} value its value
 * @param {number} limit the most characters
 * @returns {CanvasProblem | undefined} why the value is not 1 to `limit`
 *   characters of text without a control character, if it is not
 */
function textProblem(key, value, limit) {
  if (value === undefined || value === '') return problem('missing', key);
  if (CONTROL.test(value)) return problem('control-character', key);
  if ([...value].length > limit) return problem('too-long', key);
  return undefined;
}

/**
 * @param {Map<string, string>} values the parsed keys
 * @param {string} key an optional text key
 * @param {number} limit the most characters
 * @returns {CanvasProblem | undefined} why the optional value is invalid
 */
function optionalProblem(values, key, limit) {
  return values.has(key) ? textProblem(key, values.get(key), limit) : undefined;
}

/**
 * The numbered values of a key family (`step1`, `step2`, ...), in order.
 * `step01` and `step0` are not family keys (unknown keys are ignored).
 *
 * @param {Map<string, string>} values the parsed keys
 * @param {string} prefix the key family, for example `step`
 * @param {number} max the highest number admitted
 * @param {number} limit the longest value, in characters
 * @returns {string[] | CanvasProblem} the values by number (possibly none), or
 *   the problem: a gap, more than `max`, or an invalid value
 */
function numbered(values, prefix, max, limit) {
  const pattern = new RegExp(`^${prefix}([1-9]\\d*)$`);
  /** @type {string[]} */
  const found = [];
  for (let n = 1; n <= max; n += 1) {
    const value = values.get(`${prefix}${n}`);
    if (value === undefined) break;
    const bad = textProblem(`${prefix}${n}`, value, limit);
    if (bad) return bad;
    found.push(value);
  }
  for (const key of values.keys()) {
    const match = pattern.exec(key);
    if (!match || Number(match[1]) <= found.length) continue;
    return Number(match[1]) > max && found.length === max
      ? problem('too-many', key)
      : problem('gap', `${prefix}${found.length + 1}`);
  }
  return found;
}

/**
 * @param {unknown} value a numbered family or a problem
 * @returns {value is CanvasProblem} whether it is a problem
 */
const isProblem = (value) => !Array.isArray(value);

/**
 * @param {Map<string, string>} values the parsed keys
 * @param {number} limit the longest title
 * @returns {{problem?: CanvasProblem, caption: string}} the optional `title`'s
 *   problem, and its `<figcaption>` (empty without one)
 */
function optionalCaption(values, limit) {
  const bad = optionalProblem(values, 'title', limit);
  if (bad) return { problem: bad, caption: '' };
  const title = values.get('title');
  return {
    caption:
      title === undefined
        ? ''
        : `<figcaption>${escapeHtml(title)}</figcaption>`,
  };
}

/**
 * @param {string[]} first the family that came first (`value`, `left`)
 * @param {string[]} second the family it pairs with
 * @param {string} firstPrefix the first family's key prefix
 * @param {string} secondPrefix the second family's key prefix
 * @returns {CanvasProblem | undefined} the unpaired problem, naming the
 *   missing half, when the two families differ in length
 */
function unpaired(first, second, firstPrefix, secondPrefix) {
  if (first.length === second.length) return undefined;
  return first.length > second.length
    ? problem('unpaired', `${secondPrefix}${second.length + 1}`)
    : problem('unpaired', `${firstPrefix}${first.length + 1}`);
}

/**
 * @param {Map<string, string>} values the parsed keys
 * @returns {string | CanvasProblem} the `steps` block's markup, or why not
 */
function stepsBlock(values) {
  const caption = optionalCaption(values, STEPS_LIMITS.titleMax);
  if (caption.problem) return caption.problem;
  const steps = numbered(
    values,
    'step',
    STEPS_LIMITS.stepsMax,
    STEPS_LIMITS.stepMax,
  );
  if (isProblem(steps)) return steps;
  if (steps.length === 0) return problem('missing', 'step1');
  if (steps.length < STEPS_LIMITS.stepsMin) return problem('too-few', 'step2');
  // A detail is optional for each step; one with no step is malformed.
  /** @type {(string | undefined)[]} */
  const details = [];
  for (const [key, value] of values) {
    const match = /^detail([1-9]\d*)$/.exec(key);
    if (!match) continue;
    const n = Number(match[1]);
    if (n > steps.length) {
      return n > STEPS_LIMITS.stepsMax
        ? problem('too-many', key)
        : problem('unpaired', `step${n}`);
    }
    const bad = textProblem(key, value, STEPS_LIMITS.detailMax);
    if (bad) return bad;
    details[n - 1] = value;
  }
  return figure(
    'steps',
    '',
    `${caption.caption}<ol>` +
      steps
        .map(
          (step, i) =>
            `<li><strong>${escapeHtml(step)}</strong>` +
            (details[i] === undefined
              ? ''
              : `<small>${escapeHtml(details[i])}</small>`) +
            '</li>',
        )
        .join('') +
      '</ol>',
  );
}

/**
 * @param {Map<string, string>} values the parsed keys
 * @returns {string | CanvasProblem} the `stats` block's markup, or why not
 */
function statsBlock(values) {
  const caption = optionalCaption(values, STATS_LIMITS.titleMax);
  if (caption.problem) return caption.problem;
  const stats = numbered(
    values,
    'value',
    STATS_LIMITS.pairsMax,
    STATS_LIMITS.valueMax,
  );
  if (isProblem(stats)) return stats;
  const labels = numbered(
    values,
    'label',
    STATS_LIMITS.pairsMax,
    STATS_LIMITS.labelMax,
  );
  if (isProblem(labels)) return labels;
  const half = unpaired(stats, labels, 'value', 'label');
  if (half) return half;
  if (stats.length === 0) return problem('missing', 'value1');
  if (stats.length < STATS_LIMITS.pairsMin) return problem('too-few', 'value2');
  return figure(
    'stats',
    '',
    `${caption.caption}<ul>` +
      stats
        .map(
          (value, i) =>
            `<li><strong>${escapeHtml(value)}</strong><small>${escapeHtml(labels[i])}</small></li>`,
        )
        .join('') +
      '</ul>',
  );
}

/**
 * @param {Map<string, string>} values the parsed keys
 * @returns {string | CanvasProblem} the `compare` block's markup, or why not
 */
function compareBlock(values) {
  const caption = optionalCaption(values, COMPARE_LIMITS.titleMax);
  if (caption.problem) return caption.problem;
  const left = values.get('left');
  const right = values.get('right');
  const bad =
    textProblem('left', left, COMPARE_LIMITS.headingMax) ??
    textProblem('right', right, COMPARE_LIMITS.headingMax);
  if (bad) return bad;
  const lefts = numbered(
    values,
    'left',
    COMPARE_LIMITS.rowsMax,
    COMPARE_LIMITS.itemMax,
  );
  if (isProblem(lefts)) return lefts;
  const rights = numbered(
    values,
    'right',
    COMPARE_LIMITS.rowsMax,
    COMPARE_LIMITS.itemMax,
  );
  if (isProblem(rights)) return rights;
  const half = unpaired(lefts, rights, 'left', 'right');
  if (half) return half;
  if (lefts.length < COMPARE_LIMITS.rowsMin) return problem('missing', 'left1');
  /**
   * @param {string} heading the card's heading
   * @param {string[]} items the card's rows
   * @returns {string} the card's `li`
   */
  const side = (heading, items) =>
    `<li><strong>${escapeHtml(heading)}</strong><ul>` +
    items.map((item) => `<li>${escapeHtml(item)}</li>`).join('') +
    '</ul></li>';
  return figure(
    'compare',
    '',
    `${caption.caption}<ul>${side(/** @type {string} */ (left), lefts)}${side(/** @type {string} */ (right), rights)}</ul>`,
  );
}

/**
 * @param {Map<string, string>} values the parsed keys
 * @returns {string | CanvasProblem} the `cta` block's markup, or why not
 */
function ctaBlock(values) {
  const label = values.get('label');
  const title = values.get('title');
  const text = values.get('text');
  const url = values.get('url');
  const bad =
    textProblem('label', label, CTA_LIMITS.labelMax) ??
    optionalProblem(values, 'title', CTA_LIMITS.titleMax) ??
    optionalProblem(values, 'text', CTA_LIMITS.textMax);
  if (bad) return bad;
  if (url === undefined || url === '') return problem('missing', 'url');
  if (CONTROL.test(url)) return problem('control-character', 'url');
  if (!isPostActionUrl(url)) return problem('bad-url', 'url');
  return figure(
    'cta',
    '',
    (title === undefined ? '' : `<strong>${escapeHtml(title)}</strong>`) +
      (text === undefined ? '' : `<small>${escapeHtml(text)}</small>`) +
      `<a href="${escapeHtml(url)}">${escapeHtml(/** @type {string} */ (label))}</a>`,
  );
}

/**
 * A page break: the body must be empty (blank lines only). The marker carries
 * nothing; a reader script turns the post into pages at it.
 *
 * @param {string} body the fence's text
 * @returns {string | CanvasProblem} the marker's markup, or `not-empty`
 */
function pagebreakBlock(body) {
  return body.trim() === ''
    ? figure('pagebreak', '', '')
    : problem('not-empty');
}

const CANVAS_BLOCKS = Object.freeze({
  steps: stepsBlock,
  stats: statsBlock,
  compare: compareBlock,
  cta: ctaBlock,
  video: videoBlock,
  bookmark: bookmarkBlock,
  file: fileBlock,
  poll: pollBlock,
  quote: quoteBlock,
});

/**
 * Decide one key-value block: its markup, or the reason it stays a code
 * block. The one place both the renderer and the editor's checker read.
 *
 * @param {string} name the block name
 * @param {string} body the fence's text
 * @param {(url: string) => string} normalizeLink markdown-it's link encoder
 * @param {{galaPollIds?: Set<string>} | undefined} env the render's state
 * @returns {string | CanvasProblem | undefined} the markup, the problem, or
 *   `undefined` when `name` is not a key-value block
 */
function canvasBlock(name, body, normalizeLink, env) {
  // The one block with no `key: value` body: it reads the raw text.
  if (name === 'pagebreak') return pagebreakBlock(body);
  if (!Object.hasOwn(CANVAS_BLOCKS, name)) return undefined;
  const values = parseKeyValues(body);
  if (!(values instanceof Map)) return values;
  const decide = /** @type {Function} */ (
    CANVAS_BLOCKS[/** @type {keyof typeof CANVAS_BLOCKS} */ (name)]
  );
  return decide(values, normalizeLink, env);
}

/**
 * Why a `video`, `bookmark`, `file`, `poll`, `quote`, `steps`, `stats`,
 * `compare`, `cta` or `pagebreak` fence would stay a code block: the renderer's own
 * decision, for an editor to call on every keystroke. Two things it cannot
 * know: a poll id used twice in one post (the second stays a code block), and
 * whether a `file`, `poster` or `photo` path exists in the post's media (a
 * build-time error, not a code block).
 *
 * @param {string} name the fence's first info word
 * @param {string} body the fence's text
 * @returns {CanvasProblem | undefined} `undefined` when the renderer would
 *   draw the block (or `name` is not one of the ten), else `{code, key?}`
 */
export function canvasBlockProblem(name, body) {
  const result = canvasBlock(name, body, (url) => url, undefined);
  return typeof result === 'object' ? result : undefined;
}

/**
 * Render one fence as a block card.
 *
 * @param {string} name the fence's first info word
 * @param {string} body the fence's text
 * @param {(url: string) => string} normalizeLink markdown-it's link encoder,
 *   so a poster or file path is encoded exactly like a Markdown image's
 * @param {{galaPollIds?: Set<string>}} [env] the render's state, which keeps a
 *   post's poll ids unique
 * @returns {string | undefined} the card markup, or `undefined` when the
 *   fence is not a block or is malformed (it then renders as a code block)
 */
export function renderFencedBlock(name, body, normalizeLink, env) {
  if (!Object.hasOwn(FENCED_BLOCKS, name) || name === 'callout') {
    return undefined;
  }
  if (name === 'mermaid') return diagramBlock(body);
  const result = canvasBlock(name, body, normalizeLink, env);
  return typeof result === 'string' ? result : undefined;
}
