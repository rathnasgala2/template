/**
 * The click-to-play video script, emitted by the renderer as
 * `assets/gala-video-v1.js` on pages that carry a video card. A same-origin
 * external file (CSP `script-src 'self'`), loaded with `defer`. Plain ES2020,
 * no dependencies, one IIFE.
 *
 * A video card is a server-rendered link to the provider's watch page
 * (`figure[data-gala-video="<provider>:<id>"]`), so the page reads and works
 * without this script and no third party is contacted until a reader taps.
 * On a plain tap the card is replaced by one `<iframe>` from
 * `https://www.youtube-nocookie.com/embed/<id>` or
 * `https://player.vimeo.com/video/<id>` (the two hosts the page's CSP
 * `frame-src` admits). A modified click (new tab, new window, download) and a
 * value that is not a well-formed provider reference keep the link.
 *
 * Security: the frame address is built here from a provider-and-id pair that
 * is checked against a fixed pattern per provider; page text never becomes
 * markup, only `textContent` and attributes.
 */

(function () {
  'use strict';

  /** @type {Record<string, {id: RegExp, embed: string}>} */
  const PROVIDERS = {
    youtube: {
      id: /^[A-Za-z0-9_-]{11}$/,
      embed: 'https://www.youtube-nocookie.com/embed/',
    },
    vimeo: {
      id: /^[0-9]{1,12}$/,
      embed: 'https://player.vimeo.com/video/',
    },
  };

  /**
   * @param {string} reference `<provider>:<id>`
   * @returns {string | null} the embed address, or `null` when malformed
   */
  function embedAddress(reference) {
    const at = reference.indexOf(':');
    if (at < 1) return null;
    const provider = Object.prototype.hasOwnProperty.call(
      PROVIDERS,
      reference.slice(0, at),
    )
      ? PROVIDERS[reference.slice(0, at)]
      : null;
    const id = reference.slice(at + 1);
    if (!provider || !provider.id.test(id)) return null;
    return provider.embed + id + '?autoplay=1';
  }

  /**
   * @param {HTMLElement} card the `figure`
   * @param {string} address the embed address
   */
  function play(card, address) {
    const title = card.querySelector('.g-block__title');
    let label = '';
    if (title) {
      // The title without its screen-reader prefix ("Play video").
      title.childNodes.forEach(function (node) {
        const element = /** @type {Element} */ (node);
        if (!(element.classList && element.classList.contains('g-sr'))) {
          label += node.textContent || '';
        }
      });
    }
    label = label.trim();
    const frame = document.createElement('iframe');
    frame.setAttribute('src', address);
    frame.setAttribute('title', label || 'Video');
    frame.setAttribute('loading', 'lazy');
    frame.setAttribute('referrerpolicy', 'strict-origin-when-cross-origin');
    frame.setAttribute('allowfullscreen', '');
    frame.setAttribute('allow', 'autoplay; fullscreen');
    // The card keeps its shape: the player takes the poster's place and the
    // title and the "Watch on ..." link stay where they were, so the text
    // never jumps. The link is a plain link beside the player, not around it.
    const meta = card.querySelector('.g-block__meta');
    const anchor = card.querySelector('a');
    const href = anchor ? anchor.getAttribute('href') : null;
    const box = document.createElement('div');
    box.className = 'g-block__media g-video__frame';
    box.appendChild(frame);
    const text = document.createElement('div');
    text.className = 'g-block__text';
    const heading = document.createElement('strong');
    heading.className = 'g-block__title';
    heading.textContent = label;
    text.appendChild(heading);
    if (meta && href) {
      const watch = document.createElement('a');
      watch.className = 'g-block__meta';
      watch.setAttribute('href', href);
      watch.setAttribute('rel', 'noopener noreferrer');
      watch.textContent = (meta.textContent || '').trim();
      text.appendChild(watch);
    }
    const shell = document.createElement('div');
    shell.className =
      'g-block g-block--video' +
      (anchor && anchor.classList.contains('g-block--noposter')
        ? ' g-block--noposter'
        : '');
    shell.appendChild(box);
    shell.appendChild(text);
    while (card.firstChild) card.removeChild(card.firstChild);
    card.appendChild(shell);
    frame.focus();
  }

  document.addEventListener('click', function (event) {
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    ) {
      return;
    }
    const target = /** @type {Element | null} */ (event.target);
    const link = target && target.closest ? target.closest('a') : null;
    const card = link ? link.closest('figure[data-gala-video]') : null;
    if (!card || card.querySelector('iframe')) return;
    const address = embedAddress(card.getAttribute('data-gala-video') || '');
    if (!address) return;
    event.preventDefault();
    play(/** @type {HTMLElement} */ (card), address);
  });
})();
