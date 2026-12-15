/**
 * The closed ads provider catalog, keyed by `provider`. Everything the
 * renderer needs to know about an ads provider lives here: the origin its
 * loader script comes from (added to the page's Content-Security-Policy only
 * when the ads module is on), the loader URL and the ads.txt line.
 * The browser script (`analytics/consent-script.js`) keeps its own small
 * loader table; a second provider is one entry in each.
 *
 * Sources Google documents (read 2026-12-15):
 * - The loader is the auto-ads code Google gives every publisher:
 *   `<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-..."
 *   crossorigin="anonymous"></script>`
 *   (https://support.google.com/adsense/answer/9274019).
 * - The ads.txt line `google.com, pub-0000000000000000, DIRECT, f08c47fec0942fa0`,
 *   served from the root directory of the domain
 *   (https://support.google.com/adsense/answer/12171612).
 * - Content Security Policy: Google documents NO domain list for AdSense.
 *   "Because the domains that the AdSense ad code uses change over time, we
 *   only support strict CSP", a per-page random nonce plus `'strict-dynamic'`
 *   (https://support.google.com/adsense/answer/16283098). A static site
 *   cannot serve a per-reader nonce, so the only source added here is the
 *   one origin Google's own ad code names, the loader's. What auto ads can
 *   then do is stated in the CHANGELOG.
 */

/**
 * @typedef {object} AdsProvider
 * @property {string} name the human name shown to readers
 * @property {string} privacyPolicyUrl the provider's own privacy policy
 * @property {string} privacyPolicyLabel the link text for that policy
 * @property {readonly string[]} scriptSources CSP `script-src` sources
 * @property {(publisherId: string) => string} loaderUrl the script URL
 * @property {(publisherId: string) => string} adsTxtLine the ads.txt line
 */

/** @type {Readonly<Record<string, Readonly<AdsProvider>>>} */
export const ADS_PROVIDERS = Object.freeze({
  'google-adsense': Object.freeze({
    name: 'Google AdSense (Google LLC)',
    privacyPolicyUrl: 'https://policies.google.com/technologies/ads',
    privacyPolicyLabel: "Google's advertising policy",
    scriptSources: Object.freeze(['https://pagead2.googlesyndication.com']),
    loaderUrl: (/** @type {string} */ publisherId) =>
      'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=' +
      encodeURIComponent(publisherId),
    adsTxtLine: (/** @type {string} */ publisherId) =>
      `google.com, ${publisherId.replace(/^ca-/, '')}, DIRECT, f08c47fec0942fa0`,
  }),
});

/**
 * @param {string} kind a provider kind
 * @returns {Readonly<AdsProvider> | undefined} its catalog entry
 */
export function adsProvider(kind) {
  return Object.hasOwn(ADS_PROVIDERS, kind) ? ADS_PROVIDERS[kind] : undefined;
}

/** @type {import('../../manifest.js').ManifestFinding} the warning for a site served under a path */
export const ADS_TXT_NOT_AT_DOMAIN_ROOT_FINDING = Object.freeze({
  code: 'ADS_TXT_NOT_AT_DOMAIN_ROOT',
  severity: /** @type {const} */ ('warning'),
  pointer: '/modules/ads',
  messageKey: 'ads-txt-not-at-domain-root',
});
