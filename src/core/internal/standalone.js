/**
 * Standalone mode (`options.standalone`): a site whose owner has left
 * Galascribe keeps building as a plain static site. One boolean is resolved
 * from the render options; {@link withoutGalascribe} then returns the build
 * input as if the Galascribe-dependent members were absent, so every later
 * decision (scripts, newsletter, contact form, attribution, policy text, CSP)
 * sees a site that never used Galascribe. The build-input schema and the
 * artifact manifest are untouched.
 *
 * @module
 */

import { RenderOptionsError } from '../errors.js';

/**
 * @param {unknown} options the caller's render options
 * @returns {boolean} whether standalone mode is on (absent means off)
 * @throws {RenderOptionsError} when `options.standalone` is present and not a boolean
 */
export function resolveStandalone(options) {
  if (!options || typeof options !== 'object') return false;
  const value = /** @type {{standalone?: unknown}} */ (options).standalone;
  if (value === undefined) return false;
  if (typeof value !== 'boolean') {
    throw new RenderOptionsError('options.standalone must be a boolean');
  }
  return value;
}

/**
 * @template {import('../../../types/index.d.ts').NormalizedBuildInput} T
 * @param {T} input a validated build input
 * @returns {T} a copy without the interactions module, without a
 *   Galascribe-mode newsletter, without the contact form and without the
 *   footer attribution link
 */
export function withoutGalascribe(input) {
  const modules = { ...input.modules };
  delete modules.interactions;
  const publication = { ...input.publication };
  const newsletter = publication.newsletter;
  delete publication.contactForm;
  delete publication.newsletter;
  return {
    ...input,
    modules,
    publication: {
      ...publication,
      ...(newsletter && newsletter.mode !== 'galascribe' ? { newsletter } : {}),
    },
    appearance: {
      ...input.appearance,
      attribution: {
        ...input.appearance.attribution,
        showMadeWith: false,
      },
    },
  };
}
