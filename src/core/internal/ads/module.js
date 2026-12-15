/**
 * Ads, render side: validation of `build-input.modules.ads` (schemas 3.64.0).
 * The renderer is released before the schema is pinned, and the closed
 * `modules` object rejects what it does not know, so the member is checked
 * here and left out of the schema validation (`internal/forward-compat.js`).
 * Absent means no ads: the build is byte-identical to one without this file.
 */

import { RenderPolicyViolationError } from '../../errors.js';
import { exactObject } from '../module-shape.js';
import { adsProvider } from './providers.js';

/** @type {string} */
const CONFIG_SCHEMA_ID = 'urn:gala:schema:ads-config:2.0.0';
const PUBLISHER_ID = /^ca-pub-[0-9]{16}$/;

/**
 * @typedef {object} AdsModule
 * @property {{schemaId: string, schemaVersion: string, provider: string, publisherId: string}} config
 */

/**
 * Validate `build-input.modules.ads`.
 *
 * @param {unknown} candidate the module selection value
 * @returns {AdsModule} the validated module
 */
export function validateAdsModule(candidate) {
  const where = 'build-input.modules.ads';
  const module = exactObject(candidate, ['config'], where);
  const config = exactObject(
    module.config,
    ['schemaId', 'schemaVersion', 'provider', 'publisherId'],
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
  if (
    typeof config.provider !== 'string' ||
    adsProvider(config.provider) === undefined
  ) {
    throw new RenderPolicyViolationError(
      `${where}.config.provider must be google-adsense`,
    );
  }
  if (
    typeof config.publisherId !== 'string' ||
    !PUBLISHER_ID.test(config.publisherId)
  ) {
    throw new RenderPolicyViolationError(
      `${where}.config.publisherId must match ${PUBLISHER_ID.source}`,
    );
  }
  return /** @type {AdsModule} */ (/** @type {unknown} */ ({ config }));
}
