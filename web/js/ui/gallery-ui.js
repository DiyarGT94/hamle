/* Tabs, colour switch and caption around the 3D piece gallery. */
import { GALLERY_SETS, SET_TEXT } from '../data/cast.js';

const STUFF = {
  statue: { en: ['Marble', 'Bronze'], tr: ['Mermer', 'Bronz'] },
  royal: { en: ['Gold', 'Obsidian'], tr: ['Altın', 'Obsidyen'] },
  classic: { en: ['Boxwood', 'Ebony'], tr: ['Şimşir', 'Abanoz'] }
};
const UI = {
  en: { sets: 'Piece sets', color: 'Colour', hint: 'Drag to turn the pieces, tap one to lift it.', no3d: 'This browser cannot draw 3D graphics, so the pieces stay hidden here.' },
  tr: { sets: 'Taş takımları', color: 'Renk', hint: 'Taşları döndürmek için sürükle, kaldırmak için dokun.', no3d: 'Bu tarayıcı 3B çizemiyor, bu yüzden taşlar burada görünmüyor.' }
};

export function mountGallery(root, { lang = 'en', set = 'landmarks', color = 'w', onChange = null, foot = '' } = {}) {
  if (!GALLERY_SETS.includes(set)) set = 'landmarks';
  const T = UI[lang];
  root.classList.add('pg');
  root.innerHTML = `
    <div class="pg-bar">
      <div class="pg-tabs" role="tablist" aria-label="${T.sets}">${GALLERY_SETS.map((k) => `<button type="button" role="tab" data-set="${k}" aria-selected="${k === set}">${SET_TEXT[k][lang][0]}</button>`).join('')}</div>
      <div class="pg-colors" role="group" aria-label="${T.color}"><button type="button" data-c="w"></button><button type="button" data-c="b"></button></div>
    </div>
    <div class="pg-view"></div>
    <div class="pg-foot"><p class="pg-cap" aria-live="polite"></p>${foot}</div>`;
  const view = root.querySelector('.pg-view'), cap = root.querySelector('.pg-cap');
  let g = null, dead = false;
  const paint = () => {
    root.querySelectorAll('[data-set]').forEach((b) => { b.setAttribute('aria-selected', b.dataset.set === set); b.tabIndex = b.dataset.set === set ? 0 : -1; });
    const names = STUFF[set] || STUFF.statue;
    root.querySelectorAll('[data-c]').forEach((b) => { b.textContent = names[lang][b.dataset.c === 'w' ? 0 : 1]; b.setAttribute('aria-pressed', b.dataset.c === color); });
  };
  const caption = (p) => { cap.innerHTML = p ? `<b>${p.name}</b><span>${p.name === p.role ? p.note : `${p.role} · ${p.note}`}</span>` : `<b>${SET_TEXT[set][lang][1]}</b><span>${T.hint}</span>`; };
  const choose = (k, move) => {
    if (k === set) return;
    set = k; paint(); caption(null); if (g) g.setSet(k); if (onChange) onChange({ set, color });
    const b = root.querySelector(`[data-set="${k}"]`); if (move) b.focus();
    b.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' });
  };
  root.querySelector('.pg-tabs').addEventListener('click', (e) => { const b = e.target.closest('[data-set]'); if (b) choose(b.dataset.set); });
  root.querySelector('.pg-tabs').addEventListener('keydown', (e) => {
    const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!d) return;
    e.preventDefault(); choose(GALLERY_SETS[(GALLERY_SETS.indexOf(set) + d + GALLERY_SETS.length) % GALLERY_SETS.length], true);
  });
  root.querySelector('.pg-colors').addEventListener('click', (e) => { const b = e.target.closest('[data-c]'); if (b && b.dataset.c !== color) { color = b.dataset.c; paint(); if (g) g.setColor(color); if (onChange) onChange({ set, color }); } });
  paint(); caption(null);
  import('../three/gallery.js').then((m) => { if (!dead) g = m.createGallery(view, { set, color, lang, onFocus: caption }); })
    .catch((e) => { console.warn(e); view.innerHTML = `<p class="pg-none">${T.no3d}</p>`; });
  return { get state() { return { set, color }; }, destroy() { dead = true; if (g) g.destroy(); root.innerHTML = ''; root.classList.remove('pg'); } };
}
