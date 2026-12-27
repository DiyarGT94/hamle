/* Studio: customise pieces, board, frame, camera, sound, theme, language and engine — with a live 3D stage that never scrolls away. */
import { esc, on } from '../core/util.js';
import { t } from '../core/i18n.js';
import { icon } from '../ui/icons.js';
import { BoardView } from '../ui/boardview.js';
import { createArena, toolsHTML, bindTools } from '../ui/arena.js';
import { THEME_KEYS, boardSurfaceCanvas } from '../ui/textures.js';
import { spriteRegistry } from '../ui/board2d.js';
import { START_FEN } from '../chess/pgn.js';
import { Chess } from '../../vendor/chess.min.js';

export const SETS = ['classic', 'royal', 'soldiers', 'landmarks', 'animals'];
const FRAMES = ['kutahya', 'iznik', 'wood', 'none'];
export const CAMS = ['top', 'diagonal', 'corner', 'side', 'player'];
const swatchCache = {};

function swatchURL(key, settings) {
  const ck = key === 'custom' ? key + settings.customLight + settings.customDark : key;
  if (swatchCache[ck]) return swatchCache[ck];
  try { const c = boardSurfaceCanvas(key, settings, 128); swatchCache[ck] = c.toDataURL('image/jpeg', 0.85); } catch (e) { swatchCache[ck] = ''; }
  return swatchCache[ck];
}

export function mount(app, root) {
  const lang = app.lang;
  const s = () => app.store.settings;
  const A = createArena(app, root, {
    tabs: [
      { key: 'pieces', label: t('pieces'), icon: 'crown' },
      { key: 'board', label: t('board'), icon: 'grid' },
      { key: 'view', label: t('view'), icon: 'camera' },
      { key: 'general', label: lang === 'tr' ? 'Genel' : 'General', icon: 'gear' }
    ],
    evalBar: false, bars: false, panelW: 420
  });
  A.setTitle(t('studio_title'));
  A.el.querySelector('[data-tools]').innerHTML = toolsHTML(app);
  const board = new BoardView(app, A.stageEl, { orientation: 'w', interactive: true, movable: 'both', onMove: (m) => demoMove(m) });
  bindTools(app, A.el, { flip: () => board.setOrientation(board.opts.orientation === 'w' ? 'b' : 'w') });
  let fen = START_FEN;
  board.setPosition(fen, { animate: false });

  function demoMove(m) {
    const c = new Chess(fen); let mv; try { mv = c.move(m); } catch (e) { return false; }
    if (!mv) return false;
    fen = c.fen();
    board.setPosition(fen, { lastMove: { from: mv.from, to: mv.to }, animate: true });
    app.sound.forMove(mv);
    return true;
  }

  const thumb = (set) => {
    const pick = { classic: 'wN', royal: 'wK', soldiers: 'wN', landmarks: 'wR', animals: 'wK' }[set] || 'wN';
    if (spriteRegistry[set] && spriteRegistry[set][pick]) return spriteRegistry[set][pick];
    return set === 'classic' ? 'assets/pieces/cburnett/wN.svg' : '';
  };

  const render = () => {
    const S = s();
    A.pane('pieces').innerHTML = `
      <div class="opt-group"><h4>${icon('palette', 16)}${t('studio_title')}</h4><p class="muted" style="font-size:13.5px;margin-top:-6px">${t('studio_sub')}</p></div>
      <div class="opt-group"><h4>${icon('crown', 16)}${t('pieces')}</h4><div class="set-grid">${SETS.map((k) => `<button class="set-opt ${S.pieceSet === k ? 'on' : ''}" data-set="${k}"><div class="thumb">${thumb(k) ? `<img src="${thumb(k)}" alt="">` : `<span class="skeleton" style="width:44px;height:44px;border-radius:12px"></span>`}</div><b>${t('set_' + k)}</b><span>${t('set_' + k + '_d')}</span></button>`).join('')}</div>
        <a class="btn btn-block gal-link" href="#/gallery/${S.pieceSet}">${icon('cube', 17)}${t('gal_open')}</a></div>`;
    A.pane('board').innerHTML = `
      <div class="opt-group"><h4>${icon('grid', 16)}${t('board')}</h4><div class="swatches">${THEME_KEYS.map((k) => `<button class="swatch ${S.boardTheme === k ? 'on' : ''}" data-theme="${k}"><span class="sw" style="background-image:url('${swatchURL(k, S)}')"></span>${t('b_' + k)}</button>`).join('')}</div>
        ${S.boardTheme === 'custom' ? `<div class="opt-row" style="margin-top:10px"><span>${t('light_sq')}</span><input type="color" id="cl" value="${S.customLight}"></div><div class="opt-row"><span>${t('dark_sq')}</span><input type="color" id="cd" value="${S.customDark}"></div>` : ''}</div>
      <div class="opt-group"><h4>${icon('sparkle', 16)}${t('frame')}</h4><div class="seg" style="flex-wrap:wrap">${FRAMES.map((k) => `<button data-frame="${k}" class="${S.frame === k ? 'on' : ''}">${t('fr_' + k)}</button>`).join('')}</div></div>
      <div class="opt-group"><div class="opt-row"><span>${t('coords')}</span><button class="switch ${S.coords ? 'on' : ''}" data-tog="coords"></button></div></div>`;
    A.pane('view').innerHTML = `
      <div class="opt-group"><h4>${icon('cube', 16)}${t('view')}</h4>
        <div class="opt-row"><span>${lang === 'tr' ? 'Tahta görünümü' : 'Board view'}</span><div class="seg"><button data-render="3d" class="${S.render === '3d' ? 'on' : ''}">3D</button><button data-render="2d" class="${S.render === '2d' ? 'on' : ''}">2D</button></div></div>
        <div class="opt-row"><span>${t('shadows')}</span><button class="switch ${S.shadows ? 'on' : ''}" data-tog="shadows"></button></div>
        <div class="opt-row"><span>${t('quality')}</span><div class="seg"><button data-q="high" class="${S.quality === 'high' ? 'on' : ''}">${t('high')}</button><button data-q="low" class="${S.quality === 'low' ? 'on' : ''}">${t('low')}</button></div></div>
        <div class="opt-row"><span>${t('anim_speed')}</span><input type="range" min="0.5" max="2" step="0.25" value="${S.animSpeed}" id="as" style="max-width:150px"></div></div>
      <div class="opt-group"><h4>${icon('camera', 16)}${t('camera')}</h4><div class="seg" style="flex-wrap:wrap">${CAMS.map((k) => `<button data-cam="${k}" class="${S.camera === k ? 'on' : ''}">${t('cam_' + k)}</button>`).join('')}</div>
        <div class="opt-row" style="margin-top:8px"><span>${t('auto_rotate')}</span><button class="switch ${S.autoRotate ? 'on' : ''}" data-tog="autoRotate"></button></div>
        <p class="muted" style="font-size:12.5px;margin-top:6px">${lang === 'tr' ? 'Tahtayı sürükleyerek döndürebilir, iki parmakla yakınlaştırabilirsin. Sağ üstteki eksen göstergesine dokununca o eksenden bakarsın.' : 'Drag to orbit, pinch or scroll to zoom. Tap an axis of the gizmo (top right) to look along it.'}</p></div>`;
    A.pane('general').innerHTML = `
      <div class="opt-group"><h4>${icon('sound', 16)}${t('sound')}</h4>
        <div class="opt-row"><span>${t('sound')}</span><button class="switch ${S.sound ? 'on' : ''}" data-tog="sound"></button></div>
        <div class="opt-row"><span>${t('volume')}</span><input type="range" min="0" max="1" step="0.05" value="${S.volume}" id="vol" style="max-width:150px"><button class="btn btn-sm" data-tst>${icon('playf', 14)}${t('test_sound')}</button></div></div>
      <div class="opt-group"><h4>${icon('moon', 16)}${t('theme')} · ${icon('globe', 16)}${t('language')}</h4>
        <div class="opt-row"><span>${t('theme')}</span><div class="seg"><button data-th="light" class="${S.theme === 'light' ? 'on' : ''}">${icon('sun', 15)}</button><button data-th="dark" class="${S.theme === 'dark' ? 'on' : ''}">${icon('moon', 15)}</button><button data-th="system" class="${S.theme === 'system' ? 'on' : ''}">${t('system')}</button></div></div>
        <div class="opt-row"><span>${t('language')}</span><div class="seg"><button data-lang="tr" class="${lang === 'tr' ? 'on' : ''}">Türkçe</button><button data-lang="en" class="${lang === 'en' ? 'on' : ''}">English</button></div></div></div>
      <div class="opt-group"><h4>${icon('bot', 16)}${t('engine')}</h4>
        <div class="opt-row"><span>${t('depth')}</span><div class="seg"><button data-depth="fast" class="${S.depth === 'fast' ? 'on' : ''}">${t('fast')}</button><button data-depth="standard" class="${S.depth === 'standard' ? 'on' : ''}">${t('standard')}</button><button data-depth="deep" class="${S.depth === 'deep' ? 'on' : ''}">${t('deep')}</button></div></div>
        <div class="opt-row"><span>${t('engine_info')}</span><span class="chip ${app.engine.status === 'ready' ? 'ok' : ''}">${esc(app.engine.name || t('engine_loading'))}</span></div></div>`;
  };
  render();
  for (const k of SETS) app.ensureSprites(k).then(() => render()).catch(() => {});

  const P = A.panel;
  const set = (k, v) => { app.store.set(k, v); render(); };
  on(P, 'click', '[data-set]', (e, b) => { set('pieceSet', b.dataset.set); app.sound.play('tap'); });
  on(P, 'click', '[data-theme]', (e, b) => { set('boardTheme', b.dataset.theme); app.sound.play('tap'); });
  on(P, 'click', '[data-frame]', (e, b) => set('frame', b.dataset.frame));
  on(P, 'click', '[data-cam]', (e, b) => set('camera', b.dataset.cam));
  on(P, 'click', '[data-render]', (e, b) => { set('render', b.dataset.render); A.el.querySelector('[data-tools]').innerHTML = toolsHTML(app); });
  on(P, 'click', '[data-q]', (e, b) => set('quality', b.dataset.q));
  on(P, 'click', '[data-th]', (e, b) => set('theme', b.dataset.th));
  on(P, 'click', '[data-lang]', (e, b) => { app.store.set('lang', b.dataset.lang); });
  on(P, 'click', '[data-depth]', (e, b) => set('depth', b.dataset.depth));
  on(P, 'click', '[data-tog]', (e, b) => set(b.dataset.tog, !s()[b.dataset.tog]));
  on(P, 'click', '[data-tst]', () => { app.sound.play('move'); setTimeout(() => app.sound.play('capture'), 350); setTimeout(() => app.sound.play('check'), 750); });
  on(P, 'input', '#vol', (e, el) => { app.store.set('volume', +el.value); });
  on(P, 'change', '#as', (e, el) => set('animSpeed', +el.value));
  on(P, 'input', '#cl', (e, el) => { app.store.set('customLight', el.value); });
  on(P, 'input', '#cd', (e, el) => { app.store.set('customDark', el.value); });
  on(P, 'change', '#cl, #cd', () => render());
  const unsub = app.store.on((ev) => { if (ev.type === 'settings' && ev.key === 'render') { const tl = A.el.querySelector('[data-tools]'); if (tl) tl.innerHTML = toolsHTML(app); } });
  return { destroy() { unsub(); board.destroy(); A.destroy(); } };
}
