/**
 * Reader interactions, render side: validation of `build-input.modules.interactions`,
 * the server-rendered `<section class="g-interactions">` page contract the
 * browser script (`src/modules/interactions/browser/gala-interactions.js`)
 * enhances, and the script asset itself. The template renders markup only;
 * every request, token and comment lives in the browser script and the API.
 */

import { RenderPolicyViolationError } from '../errors.js';
import { boolean, exactObject, origin } from './module-shape.js';
import { escapeHtml } from './skeleton.js';
import { icon } from './icons.js';

/** @type {string} the emitted script's output-relative path */
export const INTERACTIONS_SCRIPT_PATH = 'assets/gala-interactions-v1.js';

/** @type {string} */
export const INTERACTIONS_SCRIPT_MEDIA_TYPE =
  'application/javascript; charset=utf-8';

/** @type {string} the counts script's output-relative path */
export const COUNTS_SCRIPT_PATH = 'assets/gala-counts-v1.js';

/** @type {string} */
export const COUNTS_SCRIPT_MEDIA_TYPE = INTERACTIONS_SCRIPT_MEDIA_TYPE;

/** @type {string} the reading-signals script's output-relative path (Today) */
export const SIGNALS_SCRIPT_PATH = 'assets/gala-signals-v1.js';

/** @type {string} */
export const SIGNALS_SCRIPT_MEDIA_TYPE = INTERACTIONS_SCRIPT_MEDIA_TYPE;

/** @type {string} */
const CONFIG_SCHEMA_ID = 'urn:gala:schema:interactions-config:2.0.0';

/** The approved reaction emoji (design section 3). */
export const APPROVED_REACTION_EMOJI = Object.freeze([
  '\u{1F44D}',
  '❤️',
  '\u{1F4A1}',
  '\u{1F389}',
  '\u{1F602}',
  '\u{1F92F}',
  '\u{1F64F}',
  '\u{1F525}',
  '\u{1F44F}',
  '\u{1F62E}',
  '\u{1F622}',
  '\u{1F914}',
  '✨',
  '\u{1F680}',
  '\u{1F4AF}',
  '\u{1F440}',
]);

/**
 * Validate `build-input.modules.interactions` (design sections 3 and 4).
 * `placements` stays empty and no other module is admitted; both are checked
 * by the caller.
 *
 * @param {unknown} candidate the module selection value
 * @returns {import('../../../types/index.d.ts').InteractionsModule} the
 *   validated, frozen-shape module
 */
export function validateInteractionsModule(candidate) {
  const where = 'build-input.modules.interactions';
  const module = exactObject(
    candidate,
    ['config', 'apiOrigin', 'appOrigin'],
    where,
  );
  const apiOrigin = origin(module.apiOrigin, `${where}.apiOrigin`);
  const appOrigin = origin(module.appOrigin, `${where}.appOrigin`);
  // `follows` (schemas 3.22.0) and `savedPosts` (schemas 3.58.0) are the
  // optional members.
  const hasFollows =
    typeof module.config === 'object' &&
    module.config !== null &&
    'follows' in module.config;
  const hasSavedPosts =
    typeof module.config === 'object' &&
    module.config !== null &&
    'savedPosts' in module.config;
  const config = exactObject(
    module.config,
    [
      'schemaId',
      'schemaVersion',
      'reactions',
      'comments',
      'publicCounts',
      ...(hasFollows ? ['follows'] : []),
      ...(hasSavedPosts ? ['savedPosts'] : []),
    ],
    `${where}.config`,
  );
  if (
    config.schemaId !== CONFIG_SCHEMA_ID ||
    config.schemaVersion !== '2.0.0'
  ) {
    throw new RenderPolicyViolationError(
      `${where}.config.schemaId must be ${CONFIG_SCHEMA_ID} with schemaVersion 2.0.0`,
    );
  }
  const reactions = exactObject(
    config.reactions,
    ['enabled', 'definitions'],
    `${where}.config.reactions`,
  );
  boolean(reactions.enabled, `${where}.config.reactions.enabled`);
  const definitions = reactions.definitions;
  if (!Array.isArray(definitions) || definitions.length > 16) {
    throw new RenderPolicyViolationError(
      `${where}.config.reactions.definitions must be an array of at most 16`,
    );
  }
  const keys = new Set();
  const orders = new Set();
  definitions.forEach((definition, index) => {
    const at = `${where}.config.reactions.definitions[${index}]`;
    const item = exactObject(
      definition,
      ['key', 'label', 'visual', 'order', 'enabled'],
      at,
    );
    if (
      typeof item.key !== 'string' ||
      !/^[a-z][a-z0-9-]{1,31}$/.test(item.key) ||
      item.key === 'like'
    ) {
      throw new RenderPolicyViolationError(
        `${at}.key must match ^[a-z][a-z0-9-]{1,31}$ and must not be "like"`,
      );
    }
    if (keys.has(item.key)) {
      throw new RenderPolicyViolationError(`${at}.key is duplicated`);
    }
    keys.add(item.key);
    if (
      typeof item.label !== 'string' ||
      [...item.label].length < 1 ||
      [...item.label].length > 32
    ) {
      throw new RenderPolicyViolationError(
        `${at}.label must be 1 to 32 characters`,
      );
    }
    const visual = exactObject(item.visual, ['kind', 'token'], `${at}.visual`);
    if (
      visual.kind !== 'emoji' ||
      !APPROVED_REACTION_EMOJI.includes(/** @type {string} */ (visual.token))
    ) {
      throw new RenderPolicyViolationError(
        `${at}.visual must be an emoji from the approved list`,
      );
    }
    if (
      !Number.isInteger(item.order) ||
      /** @type {number} */ (item.order) < 1 ||
      /** @type {number} */ (item.order) > 16
    ) {
      throw new RenderPolicyViolationError(
        `${at}.order must be an integer from 1 to 16`,
      );
    }
    if (orders.has(item.order)) {
      throw new RenderPolicyViolationError(`${at}.order is duplicated`);
    }
    orders.add(item.order);
    boolean(item.enabled, `${at}.enabled`);
  });
  // `likes` (schemas 3.32.0) is the one optional member; absent means off.
  const hasLikes =
    typeof config.comments === 'object' &&
    config.comments !== null &&
    'likes' in config.comments;
  const comments = exactObject(
    config.comments,
    ['enabled', 'allowReplies', 'maxDepth', ...(hasLikes ? ['likes'] : [])],
    `${where}.config.comments`,
  );
  if (hasLikes) boolean(comments.likes, `${where}.config.comments.likes`);
  boolean(comments.enabled, `${where}.config.comments.enabled`);
  boolean(comments.allowReplies, `${where}.config.comments.allowReplies`);
  if (
    !Number.isInteger(comments.maxDepth) ||
    /** @type {number} */ (comments.maxDepth) < 1 ||
    /** @type {number} */ (comments.maxDepth) > 4
  ) {
    throw new RenderPolicyViolationError(
      `${where}.config.comments.maxDepth must be an integer from 1 to 4`,
    );
  }
  const counts = exactObject(
    config.publicCounts,
    ['reactions', 'comments'],
    `${where}.config.publicCounts`,
  );
  boolean(counts.reactions, `${where}.config.publicCounts.reactions`);
  boolean(counts.comments, `${where}.config.publicCounts.comments`);
  if (hasFollows) {
    // `publicCount` (schemas 3.56.0) is the one optional member.
    const hasPublicCount =
      typeof config.follows === 'object' &&
      config.follows !== null &&
      'publicCount' in config.follows;
    const follows = exactObject(
      config.follows,
      ['enabled', ...(hasPublicCount ? ['publicCount'] : [])],
      `${where}.config.follows`,
    );
    boolean(follows.enabled, `${where}.config.follows.enabled`);
    if (hasPublicCount) {
      boolean(follows.publicCount, `${where}.config.follows.publicCount`);
    }
  }
  if (hasSavedPosts) boolean(config.savedPosts, `${where}.config.savedPosts`);
  return /** @type {import('../../../types/index.d.ts').InteractionsModule} */ (
    /** @type {unknown} */ ({ config, apiOrigin, appOrigin })
  );
}

/**
 * Whether the module puts anything on article pages: it is present and at
 * least one of reactions and comments is enabled.
 *
 * @param {import('../../../types/index.d.ts').InteractionsModule | undefined} module
 *   the validated module, if any
 * @returns {boolean} whether article routes are interaction-bearing
 */
export function interactionsActive(module) {
  return (
    module !== undefined &&
    (module.config.reactions.enabled || module.config.comments.enabled)
  );
}

/**
 * Which public counts the site shows on post cards and article headers: a
 * kind is shown only when the site has that kind of interaction on and the
 * author's matching `publicCounts` switch is true. The same switches decide
 * the counts the article's own interactions section shows.
 *
 * @param {import('../../../types/index.d.ts').InteractionsModule | undefined} module
 *   the validated module, if any
 * @returns {{reactions: boolean, comments: boolean} | undefined} the kinds to
 *   show, or `undefined` when there are none (the page carries no count slot,
 *   no counts script and makes no counts request)
 */
export function countKinds(module) {
  if (!module || !interactionsActive(module)) return undefined;
  const { config } = module;
  const reactions = config.reactions.enabled && config.publicCounts.reactions;
  const comments = config.comments.enabled && config.publicCounts.comments;
  return reactions || comments ? { reactions, comments } : undefined;
}

/**
 * One post's count slot: empty and `hidden` (so it takes no space and shows
 * no placeholder) until the counts script fills it from the page's single
 * batched request. Without JavaScript it stays hidden. Each kind's slot
 * carries its own icon; the script sets the figure and the accessible name.
 *
 * @param {object} input
 * @param {{reactions: boolean, comments: boolean}} input.kinds from {@link countKinds}
 * @param {string} input.contentId the post's front matter id
 * @returns {string} the slot markup
 */
export function renderCountSlot({ kinds, contentId }) {
  const one = (/** @type {string} */ kind, /** @type {string} */ iconName) =>
    `<span class="g-count" data-gala-count-kind="${kind}" hidden>${icon(iconName)}<span data-gala-count-value></span></span>`;
  return (
    `<span class="g-counts" data-gala-counts data-content-id="${escapeHtml(contentId)}" hidden>` +
    (kinds.reactions ? one('reactions', 'heart') : '') +
    (kinds.comments ? one('comments', 'comment') : '') +
    `</span>`
  );
}

/** The exact opening of a count slot, to find the pages that carry one. */
export const COUNT_SLOT_MARKER = '<span class="g-counts" data-gala-counts ';

/**
 * The sentences the comment script needs beyond the server-rendered markup,
 * in the page's language (the script falls back to English for a missing one).
 *
 * @param {Readonly<Record<string, string | ((...args: string[]) => string)>>} messages
 *   the chrome message catalog
 * @returns {Record<string, string>} the labels by the script's own names
 */
function commentLabels(messages) {
  const names = {
    like: 'commentLikeLabel',
    unlike: 'commentUnlikeLabel',
    pinned: 'commentPinnedLabel',
    team: 'commentTeamLabel',
    teamReading: 'commentTeamReadingLabel',
    sort: 'commentSortLabel',
    newest: 'commentSortNewestLabel',
    oldest: 'commentSortOldestLabel',
  };
  return Object.fromEntries(
    Object.entries(names).map(([name, key]) => [name, String(messages[key])]),
  );
}

/**
 * The sentences the poll code needs, in the page's language. The total's
 * count is left as `{n}` for the script to fill in.
 *
 * @param {Readonly<Record<string, string | ((...args: string[]) => string)>>} messages
 *   the chrome message catalog
 * @returns {Record<string, string>} the labels by the script's own names
 */
function pollLabels(messages) {
  const total = /** @type {(n: string) => string} */ (messages.pollTotalLabel);
  return {
    total: total('{n}'),
    yourVote: String(messages.pollYourVoteLabel),
    changeHint: String(messages.pollChangeHintLabel),
    saved: String(messages.pollSavedLabel),
  };
}

/**
 * Render the `<section class="g-interactions">` for one article.
 *
 * @param {object} input render input
 * @param {import('../../../types/index.d.ts').InteractionsModule} input.module
 *   the validated module
 * @param {Readonly<Record<string, string | ((...args: string[]) => string)>>} input.messages
 *   the chrome message catalog
 * @param {string} input.publicationId the build input's publication id
 * @param {string} input.contentId the article's front matter id
 * @param {string} input.canonicalUrl the absolute canonical article URL
 * @returns {string} the section markup (empty when nothing is enabled)
 */
export function renderInteractionsSection({
  module,
  messages,
  publicationId,
  contentId,
  canonicalUrl,
}) {
  if (!interactionsActive(module)) return '';
  const { config } = module;
  const text = (/** @type {string} */ key) =>
    escapeHtml(/** @type {string} */ (messages[key]));
  const reactionButtons = config.reactions.enabled
    ? `<button type="button" class="g-reaction" data-reaction-key="like" aria-pressed="false" disabled>` +
      `<span class="g-reaction__icon" aria-hidden="true">${icon('heart')}</span>` +
      `<span class="g-reaction__label">${text('likeLabel')}</span>` +
      `<span class="g-reaction__count" data-gala-count></span></button>` +
      [...config.reactions.definitions]
        .filter((definition) => definition.enabled)
        .sort((a, b) => a.order - b.order)
        .map(
          (definition) =>
            `<button type="button" class="g-reaction" data-reaction-key="${escapeHtml(definition.key)}" aria-pressed="false" disabled>` +
            `<span class="g-reaction__icon" aria-hidden="true">${escapeHtml(definition.visual.token)}</span>` +
            `<span class="g-reaction__label">${escapeHtml(definition.label)}</span>` +
            `<span class="g-reaction__count" data-gala-count></span></button>`,
        )
        .join('')
    : '';
  const reactions = config.reactions.enabled
    ? `<div class="g-reactions" data-gala-reactions role="group" aria-label="${text('reactionsGroupLabel')}">${reactionButtons}</div>`
    : '';
  const comments = config.comments.enabled
    ? `<div class="g-comments" data-gala-comments data-labels="${escapeHtml(JSON.stringify(commentLabels(messages)))}">` +
      `<h3 class="g-comments__title">${text('commentsHeading')} <span class="g-comments__count" data-gala-comment-count></span></h3>` +
      `<p class="g-interactions__notice" data-gala-static-notice>${text('interactionsNeedScriptNotice')}</p>` +
      `<div class="g-composer-slot" data-gala-composer-slot></div>` +
      `<ol class="g-comment-list" data-gala-comment-list></ol>` +
      `<button type="button" class="g-comments__more" data-gala-more hidden>${text('showMoreCommentsLabel')}</button>` +
      `</div>`
    : '';
  const flag = (/** @type {boolean} */ value) => (value ? 'true' : 'false');
  const staticNoticeForReactionsOnly =
    !config.comments.enabled && config.reactions.enabled
      ? `<p class="g-interactions__notice" data-gala-static-notice>${text('interactionsNeedScriptNotice')}</p>`
      : '';
  return (
    `<section class="g-interactions" id="comments" aria-labelledby="g-interactions-title" data-gala-interactions ` +
    `data-api-origin="${escapeHtml(module.apiOrigin)}" data-app-origin="${escapeHtml(module.appOrigin)}" ` +
    `data-publication-id="${escapeHtml(publicationId)}" data-content-id="${escapeHtml(contentId)}" ` +
    `data-canonical-url="${escapeHtml(canonicalUrl)}" ` +
    `data-poll-labels="${escapeHtml(JSON.stringify(pollLabels(messages)))}" ` +
    `data-reactions-enabled="${flag(config.reactions.enabled)}" data-comments-enabled="${flag(config.comments.enabled)}" ` +
    `data-count-reactions="${flag(config.publicCounts.reactions)}" data-count-comments="${flag(config.publicCounts.comments)}" ` +
    `data-allow-replies="${flag(config.comments.allowReplies)}" data-max-depth="${config.comments.maxDepth}"` +
    `${config.comments.likes === true ? ' data-comment-likes="true"' : ''}>` +
    `<h2 id="g-interactions-title" class="g-interactions__title">${text('interactionsHeading')}</h2>` +
    reactions +
    staticNoticeForReactionsOnly +
    comments +
    `<div class="g-interactions__status" role="status" aria-live="polite" data-gala-status></div>` +
    `</section>`
  );
}
