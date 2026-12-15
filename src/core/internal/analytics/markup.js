/**
 * Server-rendered consent markup: the banner `<aside>`, the footer "Privacy
 * choices" button and the analytics paragraph of the policy pages' Galascribe
 * section. The browser script
 * (`consent-script.js`) reveals and drives them; with JavaScript off the
 * banner stays hidden and nothing from the provider ever loads.
 */

import { escapeHtml } from '../skeleton.js';
import { joinPublicRoute } from '../route.js';
import { adsProvider } from '../ads/providers.js';
import { analyticsProvider } from './providers.js';

/**
 * @param {import('../../../../types/index.d.ts').AnalyticsModule} module
 * @returns {Readonly<import('./providers.js').AnalyticsProvider>} the provider
 */
function providerOf(module) {
  const provider = analyticsProvider(module.config.provider.kind);
  if (provider === undefined) {
    throw new Error(
      `unknown analytics provider ${module.config.provider.kind}`,
    );
  }
  return provider;
}

/**
 * @param {import('../ads/module.js').AdsModule} module
 * @returns {Readonly<import('../ads/providers.js').AdsProvider>} the provider
 */
function adsProviderOf(module) {
  const provider = adsProvider(module.config.provider);
  if (provider === undefined) {
    throw new Error(`unknown ads provider ${module.config.provider}`);
  }
  return provider;
}

/**
 * @param {object} input render input
 * @param {import('../../../../types/index.d.ts').AnalyticsModule | undefined} input.module
 *   the validated analytics module, when it is on
 * @param {import('../ads/module.js').AdsModule} [input.ads] the validated ads
 *   module, when it is on: the same banner and the same choice cover both
 * @param {Readonly<Record<string, string | ((...args: string[]) => string)>>} input.messages
 *   the chrome message catalog
 * @param {string} input.publicBasePath the public base path
 * @param {import('../route.js').RouteNormalizationProfile} input.routeProfile
 * @returns {string} the banner `<aside>`
 */
export function renderConsentBanner({
  module,
  ads,
  messages,
  publicBasePath,
  routeProfile,
}) {
  const text = (/** @type {string} */ key) =>
    escapeHtml(/** @type {string} */ (messages[key]));
  const privacyHref = escapeHtml(
    joinPublicRoute(publicBasePath, '/privacy', routeProfile),
  );
  const bannerText = ads
    ? adsBannerText(module, ads)
    : /** @type {(name: string) => string} */ (messages.consentText)(
        providerOf(/** @type {any} */ (module)).name,
      );
  return (
    `<aside class="g-consent" data-gala-consent` +
    (module
      ? ` data-provider-kind="${escapeHtml(module.config.provider.kind)}" ` +
        `data-measurement-id="${escapeHtml(module.config.provider.measurementId)}"`
      : '') +
    (ads
      ? ` data-ads-provider="${escapeHtml(ads.config.provider)}" ` +
        `data-ads-publisher-id="${escapeHtml(ads.config.publisherId)}"`
      : '') +
    ` data-privacy-href="${privacyHref}" ` +
    `tabindex="-1" hidden aria-label="${text('consentRegionLabel')}">` +
    `<p class="g-consent-text">${escapeHtml(bannerText)}</p>` +
    `<div class="g-consent-actions">` +
    `<button type="button" class="g-consent-accept">${ads ? 'Accept' : text('consentAcceptLabel')}</button>` +
    `<button type="button" class="g-consent-decline">${text('consentDeclineLabel')}</button>` +
    `<a href="${privacyHref}">${text('privacyLinkLabel')}</a>` +
    `</div></aside>`
  );
}

/**
 * The banner sentence of a site with ads: English only (the catalogs hold one
 * sentence about analytics; a translated one for ads is a later change).
 *
 * @param {import('../../../../types/index.d.ts').AnalyticsModule | undefined} module
 * @param {import('../ads/module.js').AdsModule} ads
 * @returns {string} the sentence
 */
function adsBannerText(module, ads) {
  const names = [
    ...(module ? [providerOf(module).name] : []),
    adsProviderOf(ads).name,
  ].join(', ');
  return (
    `This site would like to use ${names} to show ads` +
    (module ? ' and to understand readership' : '') +
    '. Nothing is loaded until you accept, and you can change your choice any ' +
    'time from the footer.'
  );
}

/**
 * @param {Readonly<Record<string, string | ((...args: string[]) => string)>>} messages
 *   the chrome message catalog
 * @returns {string} the script-revealed footer list item
 */
export function renderConsentOpenItem(messages) {
  return `<li><button type="button" class="g-consent-open" hidden>${escapeHtml(/** @type {string} */ (messages.consentOpenLabel))}</button></li>`;
}

/**
 * @param {import('../../../../types/index.d.ts').AnalyticsModule} module
 *   the validated module
 * @returns {string} the trusted analytics paragraph of the Galascribe section
 */
export function renderAnalyticsPrivacyParagraph(module) {
  const provider = providerOf(module);
  return (
    `<p>With your consent this site uses ${escapeHtml(provider.name)} to understand how it is read. ` +
    `Nothing is loaded before you accept. After you accept, Google Analytics sets <code>_ga</code> and <code>_ga_*</code> cookies. ` +
    `Your choice itself is kept in <code>localStorage</code> under <code>gala.consent.v1</code>; ` +
    `change it any time with "Privacy choices" in the footer. ` +
    `Declining removes those cookies and stops the script on the next page load. ` +
    `If your browser sends the Global Privacy Control signal and you have made no choice, this site treats it as a decline and does not show the banner. ` +
    `See <a href="${escapeHtml(provider.privacyPolicyUrl)}" rel="noopener">${escapeHtml(provider.privacyPolicyLabel)}</a>.</p>`
  );
}

/**
 * @param {import('../ads/module.js').AdsModule} module the validated ads module
 * @returns {string} the trusted ads paragraph of the Galascribe section
 */
export function renderAdsPrivacyParagraph(module) {
  const provider = adsProviderOf(module);
  return (
    `<p>With your consent this site shows ads served by ${escapeHtml(provider.name)}. ` +
    `Nothing from Google is loaded before you accept. After you accept, Google may set cookies and use your browser's storage to choose and measure ads. ` +
    `Your choice itself is kept in <code>localStorage</code> under <code>gala.consent.v1</code>; ` +
    `change it any time with "Privacy choices" in the footer. ` +
    `Declining stops the ads script on the next page load. ` +
    `If your browser sends the Global Privacy Control signal and you have made no choice, this site treats it as a decline and does not show the banner. ` +
    `See <a href="${escapeHtml(provider.privacyPolicyUrl)}" rel="noopener">${escapeHtml(provider.privacyPolicyLabel)}</a>.</p>`
  );
}
