/* Piece gallery: the five sets in 3D, with a button that puts the chosen one on the board. */
import { on } from '../core/util.js';
import { t } from '../core/i18n.js';
import { icon } from '../ui/icons.js';
import { mountGallery } from '../ui/gallery-ui.js';
import { GALLERY_SETS } from '../data/cast.js';

export function mount(app, root, params) {
  const lang = app.lang;
  const mine = app.store.settings.pieceSet;
  const set = GALLERY_SETS.includes(params) ? params : 'landmarks';
  root.classList.add('gallery-screen');
  root.innerHTML = '<div class="gallery-full"></div>';
  const g = mountGallery(root.firstElementChild, { lang, set, foot: `<button type="button" class="pg-link" data-use></button>`, onChange: () => label() });
  const btn = root.querySelector('[data-use]');
  const label = () => { const on_ = g.state.set === app.store.settings.pieceSet; btn.innerHTML = on_ ? `${icon('check', 16)}${t('gal_used')}` : t('gal_use'); btn.disabled = on_; };
  if (mine === 'mascot') app.store.set('pieceSet', 'royal');
  label();
  on(root, 'click', '[data-use]', () => { app.store.set('pieceSet', g.state.set); app.sound.play('tap'); label(); app.toast(t('set_' + g.state.set), 'crown'); });
  return { destroy() { g.destroy(); } };
}
