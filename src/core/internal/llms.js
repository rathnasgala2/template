/**
 * `llms.txt` and `llms-full.txt` generation (the llmstxt.org format): a
 * Markdown index of the publication for language-model assistants, and one
 * plain-text file carrying every article in full.
 *
 * Only `status: "published"` content is listed. Unlisted content is
 * reachable by direct link and marked `noindex`; it is never advertised
 * here either.
 */

import { replaceCallouts } from './content-blocks.js';
import { derivePublicBasePath, joinPublicRoute } from './route.js';
import { deriveSeriesSegments } from './route-labels.js';
import { compareUtf8Bytes } from './source-inventory.js';
import {
  contentLastModified,
  contentRoute,
  isSeoNoindex,
  selectPublishedArticles,
} from './page-kinds.js';

/** @type {Readonly<Record<string, string>>} */
const NAMED_ENTITIES = Object.freeze({
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' ',
  hellip: '…',
  mdash: '—',
  ndash: '–',
  lsquo: '‘',
  rsquo: '’',
  ldquo: '“',
  rdquo: '”',
});

/**
 * Convert a sanitized HTML fragment to readable plain text. Tags are removed
 * first and entities decoded afterwards, so escaped markup in the source
 * stays literal text and can never be turned back into a tag.
 *
 * @param {string} html a render-policy-conformant HTML fragment
 * @returns {string} plain text with paragraph breaks, `#` headings and `-`
 *   list items
 */
export function htmlToText(html) {
  return decodeEntities(toRawText(html));
}

/**
 * @param {string} figure a stored figure
 * @returns {string[]} its inner text values, each tag-free, in order, for the
 *   `strong` / `small` / list-item pairs a block stores
 */
const texts = (figure) =>
  [...figure.matchAll(/<(?:strong|small|figcaption|li)\b[^>]*>([^<]*)</g)].map(
    (m) => m[1],
  );

/**
 * Plain-text forms of the canvas blocks (before entity decoding).
 *
 * @param {string} html a sanitized fragment
 * @returns {string} the fragment with its `callout`, `steps`, `stats`,
 *   `compare` and `cta` blocks written as the Markdown a writer would write
 */
function canvasBlocksToText(html) {
  return replaceCallouts(html, (kind, inner) => {
    const body = toRawText(inner)
      .trim()
      .replace(/\n{3,}/g, '\n\n');
    const quoted = body
      .split('\n')
      .map((line) => (line === '' ? '>' : `> ${line}`))
      .join('\n');
    return `\n\n> [!${kind.toUpperCase()}]\n${quoted}\n\n`;
  })
    .replace(
      /<figure class="g-steps"[^>]*>([\s\S]*?)<\/figure\s*>/gi,
      (_figure, inner) => {
        const title = /^<figcaption>([^<]*)<\/figcaption>/.exec(inner)?.[1];
        const items = [...inner.matchAll(/<li>([\s\S]*?)<\/li>/g)].map(
          (m, i) => {
            const [step, detail] = texts(m[1]);
            return `${i + 1}. **${step}**${detail === undefined ? '' : `: ${detail}`}`;
          },
        );
        return `\n\n${title === undefined ? '' : `${title}\n\n`}${items.join('\n')}\n\n`;
      },
    )
    .replace(
      /<figure class="g-stats"[^>]*>([\s\S]*?)<\/figure\s*>/gi,
      (_figure, inner) => {
        const title = /^<figcaption>([^<]*)<\/figcaption>/.exec(inner)?.[1];
        const items = [...inner.matchAll(/<li>([\s\S]*?)<\/li>/g)].map((m) => {
          const [value, label] = texts(m[1]);
          return `- **${value}**: ${label}`;
        });
        return `\n\n${title === undefined ? '' : `${title}\n\n`}${items.join('\n')}\n\n`;
      },
    )
    .replace(
      /<figure class="g-compare"[^>]*>([\s\S]*?)<\/figure\s*>/gi,
      (_figure, inner) => {
        const title = /^<figcaption>([^<]*)<\/figcaption>/.exec(inner)?.[1];
        const sides = [
          ...inner.matchAll(
            /<li><strong>([^<]*)<\/strong><ul>([\s\S]*?)<\/ul><\/li>/g,
          ),
        ].map((m) => ({
          heading: m[1],
          items: [...m[2].matchAll(/<li>([^<]*)<\/li>/g)].map((x) => x[1]),
        }));
        if (sides.length !== 2) return '';
        const cell = (/** @type {string} */ text) => text.replace(/\|/g, '\\|');
        const rows = sides[0].items.map(
          (left, i) => `| ${cell(left)} | ${cell(sides[1].items[i] ?? '')} |`,
        );
        return (
          `\n\n${title === undefined ? '' : `${title}\n\n`}` +
          `| ${cell(sides[0].heading)} | ${cell(sides[1].heading)} |\n| --- | --- |\n${rows.join('\n')}\n\n`
        );
      },
    )
    .replace(
      /<figure class="g-cta"[^>]*>(?:<strong>([^<]*)<\/strong>)?(?:<small>([^<]*)<\/small>)?<a href="([^"]*)"[^>]*>([^<]*)<\/a><\/figure\s*>/gi,
      (_figure, title, text, href, label) =>
        `\n\n${[
          title === undefined ? '' : `**${title}**`,
          text ?? '',
          `[${label}](${href})`,
        ]
          .filter((part) => part !== '')
          .join(' ')}\n\n`,
    );
}

/**
 * @param {string} html a render-policy-conformant HTML fragment
 * @returns {string} the text, tags removed, entities still encoded
 */
function toRawText(html) {
  const stripped = canvasBlocksToText(html)
    .replace(/<(script|style)\b[\s\S]*?<\/\1\s*>/gi, '')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<figure class="g-quote"[^>]*>[\s\S]*?<\/figure\s*>/gi, (figure) =>
      figure.replace(/<figcaption\b[^>]*>/i, '<figcaption>— '),
    )
    .replace(
      /<figure class="g-diagram"[^>]*><pre><code>([\s\S]*?)<\/code><\/pre><\/figure\s*>/gi,
      (_figure, source) => `\n\n\`\`\`mermaid\n${source}\n\`\`\`\n\n`,
    )
    .replace(
      /<h([1-6])\b[^>]*>/gi,
      (_match, level) => `\n\n${'#'.repeat(Number(level))} `,
    )
    .replace(/<li\b[^>]*>/gi, '\n- ')
    .replace(
      /<\/(?:p|div|h[1-6]|pre|blockquote|ul|ol|table|tr|figure|section)\s*>/gi,
      '\n\n',
    )
    .replace(/<[^>]*>/g, '');
  return stripped;
}

/**
 * @param {string} stripped text with encoded entities
 * @returns {string} the decoded, whitespace-tidied text
 */
function decodeEntities(stripped) {
  return stripped
    .replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (match, body) => {
      if (body[0] === '#') {
        const code =
          body[1] === 'x' || body[1] === 'X'
            ? Number.parseInt(body.slice(2), 16)
            : Number.parseInt(body.slice(1), 10);
        return Number.isInteger(code) && code > 0 && code <= 0x10ffff
          ? String.fromCodePoint(code)
          : '';
      }
      return NAMED_ENTITIES[body.toLowerCase()] ?? match;
    })
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/**
 * Build both documents.
 *
 * @param {import('../../../types/index.d.ts').NormalizedBuildInput} validatedInput
 * @param {object} urls absolute URLs of the sibling documents
 * @param {string} urls.rss
 * @param {string} urls.atom
 * @param {string} urls.sitemap
 * @param {string} urls.searchIndex
 * @param {string} urls.full this file's `llms-full.txt` sibling
 * @param {(bcp47?: string) => import('./messages-core.js').MessageCatalog} urls.getMessages
 *   the chrome-catalog lookup
 * @param {string} urls.posts the absolute `posts.json` URL
 * @param {string} [urls.api] the absolute JSON content API index URL; absent
 *   when this build has no API
 * @param {string} [urls.license] the absolute `license.xml` URL; present
 *   exactly when the publication set `aiRights`
 * @param {import('./route.js').RouteNormalizationProfile} urls.routeProfile
 *   the route normalization profile deciding each page link's public form
 * @returns {{llmsTxt: string, llmsFullTxt: string}} the exact UTF-8 texts
 */
export function buildLlmsDocuments(validatedInput, urls) {
  const { publication, authors, content, basePath, baseUrl } = validatedInput;
  const messages = urls.getMessages(publication.defaultLanguage);
  const authorsById = new Map(authors.map((author) => [author.id, author]));
  /**
   * @param {string} route an un-joined route
   * @returns {string} the absolute URL
   */
  const absoluteUrl = (route) =>
    new URL(
      joinPublicRoute(
        derivePublicBasePath(baseUrl, basePath),
        route,
        urls.routeProfile,
      ),
      baseUrl,
    ).toString();
  const oneLine = (/** @type {string} */ value) =>
    value.replace(/\s+/g, ' ').trim();

  const articles = selectPublishedArticles(content).filter(
    (record) => !isSeoNoindex(record.frontmatter),
  );
  const seriesSegments = deriveSeriesSegments(content);
  const pages = content
    .filter(
      (record) =>
        record.frontmatter.kind === 'page' &&
        record.frontmatter.status === 'published' &&
        !isSeoNoindex(record.frontmatter),
    )
    .sort((a, b) =>
      compareUtf8Bytes(
        contentRoute(a.frontmatter),
        contentRoute(b.frontmatter),
      ),
    );

  /**
   * @param {{title: string, url: string, description?: string}} item
   * @returns {string} one list line
   */
  const link = ({ title, url, description }) =>
    `- [${oneLine(title).replace(/[[\]]/g, '')}](${url})` +
    (description ? `: ${oneLine(description)}` : '');

  /** @type {Map<string, number>} */
  const seriesCounts = new Map();
  for (const record of [...articles, ...pages]) {
    const series = record.frontmatter.series;
    if (series) seriesCounts.set(series, (seriesCounts.get(series) ?? 0) + 1);
  }

  const authorNames = authors.map((author) => author.displayName);
  const intro =
    `${articles.length === 1 ? '1 article' : `${articles.length} articles`}` +
    (authorNames.length > 0 ? ` by ${authorNames.join(', ')}` : '') +
    `. Each article is a standalone page; the full text of every article is in llms-full.txt.`;

  /** @type {string[]} */
  const lines = [
    `# ${oneLine(publication.title)}`,
    '',
    `> ${oneLine(publication.description)}`,
    '',
    intro,
    '',
    '## Articles',
    '',
    ...articles.map((record) =>
      link({
        title: record.frontmatter.title,
        url: absoluteUrl(contentRoute(record.frontmatter)),
        description: record.frontmatter.description,
      }),
    ),
  ];
  if (pages.length > 0) {
    lines.push(
      '',
      '## Pages',
      '',
      ...pages.map((record) =>
        link({
          title: record.frontmatter.title,
          url: absoluteUrl(contentRoute(record.frontmatter)),
          description: record.frontmatter.description,
        }),
      ),
    );
  }
  if (seriesCounts.size > 0) {
    lines.push(
      '',
      '## Series',
      '',
      ...[...seriesCounts.keys()].sort().map((name) =>
        link({
          title: name,
          url: absoluteUrl(`/series/${seriesSegments.get(name)}`),
          description:
            /** @type {(c: string, n: string, p: string) => string} */ (
              messages.seriesPageDescription
            )(String(seriesCounts.get(name)), name, publication.title),
        }),
      ),
    );
  }
  const rights = publication.aiRights;
  if (rights) {
    const verdict = (/** @type {string} */ choice) =>
      choice === 'allow' ? 'allowed' : 'not allowed';
    lines.push(
      '',
      '## AI use',
      '',
      `- AI search and answer bots: ${verdict(rights.search)}`,
      `- Model training: ${verdict(rights.training)}`,
      ...(urls.license
        ? [
            link({
              title: 'Licence terms (RSL)',
              url: urls.license,
            }),
          ]
        : []),
      ...(rights.licenseUrl
        ? [
            link({
              title: 'Licensing the writing',
              url: rights.licenseUrl,
            }),
          ]
        : []),
    );
  }
  lines.push(
    '',
    '## Optional',
    '',
    ...(articles.length > 0
      ? [
          link({
            title: 'Archive',
            url: absoluteUrl('/archive'),
            description: 'Every article by year',
          }),
        ]
      : []),
    link({
      title: 'Full text of every article',
      url: urls.full,
      description: 'Plain text',
    }),
    link({ title: 'RSS feed', url: urls.rss }),
    link({ title: 'Atom feed', url: urls.atom }),
    link({ title: 'Sitemap', url: urls.sitemap }),
    link({
      title: 'Search index',
      url: urls.searchIndex,
      description: 'JSON',
    }),
    link({
      title: 'Posts as JSON',
      url: urls.posts,
      description: 'Every published article',
    }),
    ...(urls.api
      ? [
          link({
            title: 'Content API',
            url: urls.api,
            description: 'Posts, tags, authors and pages as paged JSON',
          }),
        ]
      : []),
  );

  const fullSections = articles.map((record) => {
    const { frontmatter } = record;
    const names = frontmatter.authorIds
      .map((id) => authorsById.get(id)?.displayName)
      .filter(Boolean);
    return [
      `# ${oneLine(frontmatter.title)}`,
      '',
      `URL: ${absoluteUrl(contentRoute(frontmatter))}`,
      `Published: ${frontmatter.publishedAt}`,
      ...(frontmatter.updatedAt
        ? [`Updated: ${contentLastModified(frontmatter)}`]
        : []),
      ...(names.length > 0 ? [`Author: ${names.join(', ')}`] : []),
      ...(frontmatter.tags.length > 0
        ? [`Tags: ${frontmatter.tags.join(', ')}`]
        : []),
      ...(frontmatter.description
        ? ['', `> ${oneLine(frontmatter.description)}`]
        : []),
      '',
      htmlToText(record.body),
    ].join('\n');
  });
  const llmsFullTxt =
    [
      `# ${oneLine(publication.title)}`,
      '',
      `> ${oneLine(publication.description)}`,
      ...fullSections.flatMap((section) => ['', '---', '', section]),
    ].join('\n') + '\n';

  return { llmsTxt: `${lines.join('\n')}\n`, llmsFullTxt };
}
