/**
 * The one inline script of a site with ads, and the data block it reads.
 *
 * Why it exists: Google supports only a strict Content-Security-Policy for
 * AdSense, because the hosts the ad code loads from change over time
 * (https://support.google.com/adsense/answer/16283098). A strict policy trusts
 * scripts by hash or nonce plus `'strict-dynamic'`, and under
 * `'strict-dynamic'` the host list and `'self'` are ignored and a
 * parser-inserted `<script src>` without a matching hash is blocked. A static
 * page cannot carry a per-reader nonce, so it uses the hash-based form for
 * static pages (https://web.dev/articles/strict-csp, "Hash-based strict CSP"
 * and "Load sourced scripts dynamically"): the page has one small inline
 * script, whose hash is in the policy, and that script creates the page's own
 * script elements with `async = false`, which keeps their order. Scripts a
 * trusted script creates are trusted, and that includes the AdSense loader the
 * consent script adds after the reader accepts.
 *
 * The list of scripts is a JSON data block, not code, so it needs no hash and
 * the loader's bytes are the same on every page of every site: one hash for
 * the whole policy. A script with `defer` waits for the parser to finish
 * (the browser's own `defer` does the same); a script without it starts at
 * once, as a blocking `<script src>` in the head does.
 *
 * A site without ads never reaches this file: its pages keep their
 * `<script src>` tags.
 */

import { sha256Base64 } from '../sha256.js';
import { serializeJsonLd } from '../structured-data.js';

/** Marks the data block the loader reads. */
export const SCRIPT_LIST_ATTRIBUTE = 'data-gala-scripts';

/**
 * @typedef {object} ScriptEntry
 * @property {string} src the script's address
 * @property {boolean} defer whether it waits for the parser
 * @property {readonly (readonly [string, string | null])[]} attrs its other
 *   attributes, in order (a `null` value is a bare attribute)
 */

/**
 * The exact inline bytes: what sits between `<script>` and `</script>`. Plain
 * ES5, no template literals, so the hash never changes by accident.
 *
 * @type {string}
 */
export const SCRIPT_LOADER_SOURCE =
  "(function(){var d=document,n=d.querySelector('script[" +
  SCRIPT_LIST_ATTRIBUTE +
  "]'),l;" +
  'try{l=JSON.parse(n.textContent)}catch(e){return}' +
  'function a(i){var s=d.createElement("script");s.async=false;s.src=i.s;' +
  'Object.keys(i.a).forEach(function(k){s.setAttribute(k,i.a[k])});' +
  'd.head.appendChild(s)}' +
  'var w=[];l.forEach(function(i){if(i.d)w.push(i);else a(i)});' +
  'function r(){w.forEach(a)}' +
  "if(w.length){if(d.readyState==='loading')d.addEventListener('DOMContentLoaded',r);else r()}" +
  '})();';

/**
 * The CSP source expression for the loader.
 *
 * @type {string}
 */
export const SCRIPT_LOADER_HASH_SOURCE = `'sha256-${sha256Base64(new TextEncoder().encode(SCRIPT_LOADER_SOURCE))}'`;

/**
 * @param {readonly ScriptEntry[]} entries the page's scripts, in order
 * @returns {string} the data block and the loader, to replace the page's
 *   `<script src>` tags
 */
export function renderScriptLoader(entries) {
  const list = entries.map((entry) => ({
    s: entry.src,
    d: entry.defer ? 1 : 0,
    a: Object.fromEntries(
      entry.attrs.map(([name, value]) => [name, value ?? '']),
    ),
  }));
  return (
    `<script type="application/json" ${SCRIPT_LIST_ATTRIBUTE}>${serializeJsonLd(list)}</script>` +
    `<script>${SCRIPT_LOADER_SOURCE}</script>`
  );
}

/**
 * Turn a page's loader back into the `<script src>` tags it stands for. The
 * browser preview inlines those tags itself.
 *
 * @param {string} html a rendered page
 * @returns {string} the page, unchanged when it has no loader
 */
export function expandScriptLoader(html) {
  const block = new RegExp(
    `<script type="application/json" ${SCRIPT_LIST_ATTRIBUTE}>([^<]*)</script>` +
      `<script>${SCRIPT_LOADER_SOURCE.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}</script>`,
  );
  const match = block.exec(html);
  if (!match) return html;
  const list =
    /** @type {{s: string, d: number, a: Record<string, string>}[]} */ (
      JSON.parse(match[1])
    );
  const tag = (/** @type {typeof list[number]} */ item) =>
    `<script src="${escapeAttribute(item.s)}"${item.d ? ' defer' : ''}${Object.entries(
      item.a,
    )
      .map(([name, value]) =>
        value === '' ? ` ${name}` : ` ${name}="${escapeAttribute(value)}"`,
      )
      .join('')}></script>`;
  const tags =
    list
      .filter((item) => !item.d)
      .map(tag)
      .join('') +
    list
      .filter((item) => item.d)
      .map(tag)
      .join('');
  return html.replace(block, () => tags);
}

/**
 * @param {string} value an attribute value
 * @returns {string} the value escaped for a double-quoted attribute
 */
function escapeAttribute(value) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}
