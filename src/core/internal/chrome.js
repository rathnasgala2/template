/**
 * Site chrome: the one `<header>` and the one `<footer>` landmark every page
 * is composed with (see `internal/skeleton.js`'s landmark contract). Markup
 * mirrors the approved design reference and reads completely with JavaScript
 * off; the optional site script only reveals the search button (rendered
 * `hidden`) and enhances the rest.
 */

import { escapeHtml, renderNavItem, renderSlot } from './skeleton.js';
import { joinPublicRoute } from './route.js';
import { icon } from './icons.js';
import { monogram, renderImage } from './components.js';
import { renderConsentOpenItem } from './analytics/markup.js';
import { CONTACT_ROUTE } from './audience.js';

/**
 * The house line carried by the footer credit link. English in every chrome
 * language on purpose: it is a brand line, like the name, and is never
 * translated.
 */
export const CHANT = 'Own your audience instead of renting it.';

/**
 * The footer's Galascribe link: the site's full base URL as `utm_source` and
 * the page's own tags (comma-separated, each percent-encoded) as `utm_term`,
 * so Galascribe can see which site and which subject a visit came from.
 *
 * @param {string} baseUrl the build input's `baseUrl` (an https URL)
 * @param {readonly string[]} [tags] the page's tags (none when absent)
 * @returns {string} the unescaped `https://galascribe.com/` URL
 */
export function madeWithGalascribeHref(baseUrl, tags = []) {
  const source = encodeURIComponent(baseUrl);
  const term = tags.map((tag) => encodeURIComponent(tag)).join(',');
  return `https://galascribe.com/?utm_source=${source}&utm_content=footer&utm_medium=site-promo&utm_campaign=implicit&utm_term=${term}`;
}

/** @type {Readonly<Record<string, string>>} */
const SOCIAL_ICONS = Object.freeze({
  email: 'mail',
  github: 'code',
  website: 'link',
});

/**
 * @param {string} name publication title
 * @param {{url: string, width?: number, height?: number} | undefined} mark
 *   the brand mark image, if any
 * @returns {string} the brand mark element
 */
function renderMark(name, mark) {
  return (
    `<span class="g-mark" aria-hidden="true">` +
    (mark
      ? renderImage({ image: mark, alt: '', eager: true })
      : escapeHtml(monogram(name))) +
    `</span>`
  );
}

/**
 * Render the one `<header>` landmark.
 *
 * @param {object} options rendering options
 * @param {string} options.homeRoute the publication's own home route
 * @param {string} options.publicationName the validated publication title
 * @param {string} options.tagline the publication description
 * @param {{url: string, width?: number, height?: number} | undefined} options.brandMark
 *   the appearance brand mark image; the monogram is used when absent
 * @param {string} options.navHtml the already-rendered primary navigation
 * @param {readonly import('../../../types/index.d.ts').NavigationItem[]} options.navItems
 *   the same items, rendered again as the mobile menu's link list
 * @param {string | undefined} options.currentRoute the page's joined route
 * @param {string} options.urlPrefix the `baseUrl` path prefix
 * @param {import('./route.js').RouteNormalizationProfile} [options.routeProfile]
 *   the route normalization profile (default `directory-index`)
 * @param {string} options.searchIndexHref the static search index URL, read
 *   by the site script
 * @param {string} [options.appearanceControlHtml] the already-rendered
 *   appearance control, inserted into the `header-actions` slot
 * @param {string} [options.languageSwitcherHtml] the already-rendered language
 *   switcher, shown before the appearance control (empty on a one-language site)
 * @param {string} [options.listenNavHtml] the already-rendered Listen button
 *   (`internal/listen.js`), shown after the search button; empty unless Listen
 *   is live
 * @param {Readonly<Record<string, string | ((...args: string[]) => string)>>} options.messages
 * @param {string} options.headerLayout the admitted composition's header layout
 * @returns {string} the rendered header
 */
export function renderHeader({
  homeRoute,
  publicationName,
  tagline,
  brandMark,
  navHtml,
  navItems,
  currentRoute,
  urlPrefix,
  routeProfile = 'directory-index',
  searchIndexHref,
  appearanceControlHtml,
  languageSwitcherHtml = '',
  listenNavHtml = '',
  messages,
  headerLayout,
}) {
  const label = (/** @type {string} */ key) =>
    escapeHtml(/** @type {string} */ (messages[key]));
  const menu =
    navItems.length > 0
      ? `<details class="g-menu"><summary>${icon('menu')}<span class="g-sr">${label('menuSummaryLabel')}</span></summary>` +
        `<ul>${navItems.map((item) => renderNavItem(item, currentRoute, urlPrefix, routeProfile)).join('')}</ul></details>`
      : '';
  const brand =
    `<a class="g-brand" href="${escapeHtml(homeRoute)}" title="${escapeHtml(publicationName)}">${renderMark(publicationName, brandMark)}` +
    `<span class="g-brand-text"><span class="g-brand-name">${escapeHtml(publicationName)}</span>` +
    `<span class="g-brand-tag">${escapeHtml(tagline)}</span></span></a>`;
  const actions =
    `<div class="g-actions">` +
    `<button class="g-search-btn" type="button" hidden data-action="search" data-search-index="${escapeHtml(searchIndexHref)}" aria-label="${label('searchButtonAriaLabel')}">` +
    `${icon('search')}<span>${label('searchButtonLabel')}</span></button>` +
    listenNavHtml +
    languageSwitcherHtml +
    renderSlot('header-actions', { html: appearanceControlHtml }) +
    menu +
    `</div>`;
  // One reading order for every composition: brand, primary navigation,
  // actions. The visual order is the same (the actions sit at the inline end).
  const content = brand + navHtml + actions;
  return `<header class="g-header" data-gala-header-layout="${escapeHtml(headerLayout)}"><div class="g-wrap g-header-row">${content}</div></header>`;
}

/**
 * @param {readonly unknown[]} socialLinks `publication.socialLinks`
 * @param {string} rssHref the RSS feed URL
 * @param {Readonly<Record<string, string | ((...args: string[]) => string)>>} messages
 * @returns {string} the `<ul>` of icon links
 */
function renderSocialLinks(socialLinks, rssHref, messages) {
  const items = socialLinks.flatMap((entry) => {
    const link = /** @type {Record<string, unknown>} */ (entry);
    if (typeof link?.uri !== 'string') return [];
    const type = typeof link.type === 'string' ? link.type : 'other';
    const text = typeof link.label === 'string' ? link.label : type;
    return [
      { href: link.uri, text, iconName: SOCIAL_ICONS[type] ?? 'upright' },
    ];
  });
  items.push({
    href: rssHref,
    text: /** @type {string} */ (messages.rssFeedLabel),
    iconName: 'rss',
  });
  return (
    `<ul class="g-social">` +
    items
      .map(
        (item) =>
          `<li><a class="g-icon-btn" href="${escapeHtml(item.href)}" aria-label="${escapeHtml(item.text)}" title="${escapeHtml(item.text)}">${icon(item.iconName)}</a></li>`,
      )
      .join('') +
    `</ul>`
  );
}

/**
 * Render the one `<footer>` landmark.
 *
 * @param {object} options rendering options
 * @param {string} options.homeRoute the publication's own home route
 * @param {string} options.publicationName the validated publication title
 * @param {string} options.description the publication description
 * @param {{url: string, width?: number, height?: number} | undefined} options.brandMark the brand mark image
 * @param {readonly unknown[]} options.socialLinks `publication.socialLinks`
 * @param {string} options.rssHref the RSS feed URL
 * @param {readonly import('../../../types/index.d.ts').NavigationItem[]} options.primaryItems
 *   the primary navigation items, repeated as the "Explore" column
 * @param {readonly import('../../../types/index.d.ts').NavigationItem[]} options.footerItems
 *   `navigationNormalized.footerItems`
 * @param {string} options.urlPrefix the `baseUrl` path prefix
 * @param {import('./route.js').RouteNormalizationProfile} [options.routeProfile]
 *   the route normalization profile (default `directory-index`)
 * @param {string} options.authorHtml the already-rendered author mini
 *   profile (may be empty)
 * @param {string} options.footerProfileHtml the already-rendered footer card
 *   body (may be empty)
 * @param {string | undefined} options.copyrightText the copyright line
 * @param {boolean} options.showAttribution whether the Galascribe
 *   attribution line renders: the build input's
 *   `appearance.attribution.showMadeWith`, shown when absent
 * @param {Readonly<Record<string, string | ((...args: string[]) => string)>>} options.messages
 * @param {string} options.profile the admitted composition profile
 * @param {string} options.footerLayout the admitted composition's footer layout
 * @param {string} options.publicBasePath the public base path
 *   (`route.js#derivePublicBasePath`) the generated legal pages sit under
 * @param {string} options.baseUrl the build input's `baseUrl` (https URL), whose
 *   the Galascribe link names as its `utm_source`
 * @param {readonly string[]} [options.pageTags] the page's tags, the link's
 *   `utm_term` (none when absent)
 * @param {string} [options.languageSwitcherHtml] the already-rendered language
 *   switcher, shown in the base row (empty on a one-language site)
 * @param {boolean} [options.consentOn] whether the analytics module is on, which
 *   adds the script-revealed "Privacy choices" item to the legal navigation
 * @param {string} [options.termsRoute] the Terms page of this language
 * @param {string} [options.privacyRoute] the Privacy page of this language
 * @param {boolean} [options.contactOn] whether the site's contact form is on,
 *   which adds a Contact link after Privacy in the legal navigation
 * @returns {string} the rendered footer
 */
export function renderFooter({
  homeRoute,
  publicationName,
  description,
  brandMark,
  socialLinks,
  rssHref,
  primaryItems,
  footerItems,
  urlPrefix,
  routeProfile = 'directory-index',
  authorHtml,
  footerProfileHtml,
  copyrightText,
  showAttribution,
  messages,
  profile,
  footerLayout,
  baseUrl,
  pageTags = [],
  publicBasePath,
  consentOn = false,
  contactOn = false,
  termsRoute = '/terms',
  privacyRoute = '/privacy',
  languageSwitcherHtml = '',
}) {
  const label = (/** @type {string} */ key) =>
    escapeHtml(/** @type {string} */ (messages[key]));
  /**
   * @param {string} labelKey
   * @param {readonly import('../../../types/index.d.ts').NavigationItem[]} items
   * @returns {string}
   */
  const column = (labelKey, items) =>
    items.length === 0
      ? ''
      : `<nav class="g-footer-col" aria-label="${label(labelKey)}"><p class="g-label">${label(labelKey)}</p>` +
        `<ul>${items.map((item) => renderNavItem(item, undefined, urlPrefix, routeProfile)).join('')}</ul></nav>`;
  const brand =
    `<div class="g-footer-brand">` +
    `<a class="g-brand" href="${escapeHtml(homeRoute)}">${renderMark(publicationName, brandMark)}` +
    `<span class="g-brand-name">${escapeHtml(publicationName)}</span></a>` +
    `<p class="g-footer-about">${escapeHtml(description)}</p>` +
    renderSocialLinks(socialLinks, rssHref, messages) +
    `</div>`;
  const primary = column('exploreColumnLabel', primaryItems);
  const secondary = column('footerNavigationLabel', footerItems);
  const profileCard =
    `<div class="g-footer-col">` +
    renderSlot('footer-profile', { html: authorHtml + footerProfileHtml }) +
    `</div>`;
  const legalItem = (/** @type {string} */ route, /** @type {string} */ key) =>
    `<li><a href="${escapeHtml(joinPublicRoute(publicBasePath, route, routeProfile))}">${label(key)}</a></li>`;
  const legalItems =
    legalItem(termsRoute, 'termsLinkLabel') +
    legalItem(privacyRoute, 'privacyLinkLabel') +
    (contactOn ? legalItem(CONTACT_ROUTE, 'contactLinkLabel') : '') +
    (showAttribution
      ? `<li><a href="${escapeHtml(madeWithGalascribeHref(baseUrl, pageTags))}" target="_blank" rel="noopener" aria-label="${escapeHtml(CHANT)} ${label('footerAttributionAriaLabel')}"><span lang="en">${escapeHtml(CHANT)}</span> ${label('footerAttributionLabel')}</a></li>`
      : '') +
    (consentOn ? renderConsentOpenItem(messages) : '');
  const grid =
    profile === 'newsletter'
      ? brand + profileCard + primary + secondary
      : profile === 'visual'
        ? brand + primary + profileCard + secondary
        : profile === 'personal'
          ? profileCard + brand + primary + secondary
          : profile === 'developer'
            ? primary + secondary + brand + profileCard
            : brand + primary + secondary + profileCard;
  return (
    `<footer class="g-footer" data-gala-footer-layout="${escapeHtml(footerLayout)}"><div class="g-wrap g-footer-grid">${grid}</div>` +
    renderSlot('footer-auxiliary') +
    renderSlot('account-intent') +
    renderSlot('conversation') +
    renderSlot('newsletter') +
    `<div class="g-wrap g-footer-base">` +
    (copyrightText ? `<span>${escapeHtml(copyrightText)}</span>` : '') +
    languageSwitcherHtml +
    `<nav class="g-footer-legal" aria-label="${label('footerLegalLabel')}"><ul>` +
    legalItems +
    `</ul></nav></div></footer>`
  );
}
