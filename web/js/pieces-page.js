/*
 * The piece gallery on its own, light enough to be used in another page:
 *  - pieces.html fills the window with it; options: ?set=soldiers&color=b&lang=tr
 *  - any other page can load dist/pieces.js and call HamlePieces.mount(element, options)
 */
import { mountGallery } from './ui/gallery-ui.js';
window.HamlePieces = { mount: mountGallery };

const page = document.querySelector('[data-hamle-pieces]');
if (page) {
  const q = new URLSearchParams(location.search);
  const lang = q.get('lang') === 'tr' || (!q.get('lang') && /^tr/i.test(navigator.language || '')) ? 'tr' : 'en';
  document.documentElement.lang = lang;
  mountGallery(page, { lang, set: q.get('set') || 'landmarks', color: q.get('color') === 'b' ? 'b' : 'w', foot: `<span class="pg-links"><span data-gt94></span><a class="pg-link" href="./">${lang === 'tr' ? 'Hamle’yi aç' : 'Open Hamle'}</a></span>` });
  if (window.GT94Link) window.GT94Link();
}
