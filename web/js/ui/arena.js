/*
 * Arena — the board-first layout shared by Review, Play and Studio.
 *
 * Wide screens: [eval | board] with player bars, and a panel of the same
 * height on the right. Phones/portrait: the board is pinned at the top and
 * the panel below it is a pager — swipe sideways between pages (coach,
 * moves, endings …); each page scrolls on its own, the board never moves.
 */
import { h, esc } from '../core/util.js';
import { t } from '../core/i18n.js';
import { icon } from './icons.js';

/**
 * @param {object} o
 *   tabs:     [{key, label, icon}]   panel pages
 *   evalBar:  boolean
 *   bars:     boolean (player bars)
 *   title:    string (mobile header)
 *   foot:     html for the panel footer (graph, navbar)
 *   panelW:   px
 */
export function createArena(app, root, o = {}) {
  const tabs = o.tabs || [];
  root.classList.add('fixed');
  root.classList.remove('scroll');
  root.innerHTML = `<div class="arena${o.bars === false ? ' nobars' : ''}">
    <div class="mhead"><button class="icon-btn" data-ar="back" aria-label="${t('back')}">${icon('prev', 22)}</button><div class="title"></div><div class="tools" data-tools></div></div>
    <section class="barea ${o.evalBar === false ? 'noeval' : ''}">
      ${o.bars === false ? '' : '<div class="pbar" data-bar="top"></div>'}
      <div class="brow">${o.evalBar === false ? '' : '<div class="evalbar"><span class="lbl top"></span><div class="fill"></div><span class="lbl bot"></span></div>'}<div class="bhost"><div class="stage"></div></div></div>
      ${o.bars === false ? '' : '<div class="pbar" data-bar="bottom"></div>'}
    </section>
    <aside class="panel card">
      ${tabs.length > 1 ? `<div class="ptabs">${tabs.map((tb) => `<button data-tab="${tb.key}">${tb.icon ? icon(tb.icon, 15) : ''}<span>${esc(tb.label)}</span></button>`).join('')}</div><div class="pdots">${tabs.map(() => '<i></i>').join('')}</div>` : ''}
      <div class="pager">${tabs.map((tb) => `<div class="pane" data-pane="${tb.key}"></div>`).join('') || '<div class="pane" data-pane="main"></div>'}</div>
      ${o.foot ? `<div class="pfoot">${o.foot}</div>` : ''}
    </aside>
  </div>`;
  const el = root.querySelector('.arena');
  const A = {
    el,
    stageEl: el.querySelector('.bhost .stage'),
    panel: el.querySelector('.panel'),
    pager: el.querySelector('.pager'),
    top: el.querySelector('[data-bar=top]'),
    bottom: el.querySelector('[data-bar=bottom]'),
    evalbar: el.querySelector('.evalbar'),
    mode: null,
    current: tabs[0] ? tabs[0].key : 'main',
    onTab: null,
    pane(k) { return el.querySelector(`[data-pane="${k}"]`); },
    setTitle(s) { el.querySelector('.mhead .title').textContent = s || ''; },
    show(k, smooth = true) {
      const p = this.pane(k); if (!p) return;
      this.current = k;
      this.pager.scrollTo({ left: p.offsetLeft, behavior: smooth ? 'smooth' : 'auto' });
      markTabs();
      if (this.onTab) this.onTab(k);
    },
    setEval(win, label) {
      if (!this.evalbar) return;
      this.evalbar.querySelector('.fill').style.height = (Math.max(0, Math.min(1, win)) * 100).toFixed(1) + '%';
      const white = win >= 0.5;
      this.evalbar.querySelector('.lbl.top').textContent = white ? '' : String(label || '').replace('−', '');
      this.evalbar.querySelector('.lbl.bot').textContent = white ? String(label || '').replace('+', '') : '';
    },
    flipEval(b) { if (this.evalbar) this.evalbar.classList.toggle('flipped', !!b); },
    layout,
    destroy() { ro.disconnect(); app.setImmersive(false); window.removeEventListener('resize', layout); }
  };

  function markTabs() {
    el.querySelectorAll('.ptabs button').forEach((b) => b.classList.toggle('on', b.dataset.tab === A.current));
    const i = tabs.findIndex((tb) => tb.key === A.current);
    el.querySelectorAll('.pdots i').forEach((d, j) => d.classList.toggle('on', j === i));
  }

  // tabs → pages; swipe → tabs
  el.querySelectorAll('.ptabs button').forEach((b) => { b.onclick = () => A.show(b.dataset.tab); });
  let st = null;
  A.pager.addEventListener('scroll', () => {
    clearTimeout(st);
    st = setTimeout(() => {
      const w = A.pager.clientWidth || 1;
      const i = Math.round(A.pager.scrollLeft / w);
      const k = tabs[i] ? tabs[i].key : A.current;
      if (k !== A.current) { A.current = k; markTabs(); if (A.onTab) A.onTab(k); }
    }, 90);
  }, { passive: true });
  el.querySelector('[data-ar=back]').onclick = () => (o.onBack ? o.onBack() : history.length > 1 ? history.back() : app.nav(''));

  // ---------------------------------------------------------------- sizing
  function layout() {
    const W = root.clientWidth, H = root.clientHeight;
    if (!W || !H) return;
    const stack = W < 760 || W < H * 0.98;
    if (stack !== (A.mode === 'stack')) { el.classList.toggle('stack', stack); A.mode = stack ? 'stack' : 'side'; app.setImmersive(stack && window.innerWidth <= 900); }
    const cs = getComputedStyle(el);
    const evw = o.evalBar === false ? 0 : parseFloat(cs.getPropertyValue('--evw')) || 20;
    const barh = o.bars === false ? 0 : parseFloat(cs.getPropertyValue('--barh')) || 40;
    let bsz;
    if (stack) {
      const head = el.querySelector('.mhead').offsetHeight || 46;
      const minPanel = Math.max(230, H * 0.34);
      bsz = Math.min(W - evw - (evw ? 8 : 0) - 12, H - head - 2 * barh - 6 - minPanel);
    } else {
      const panelW = Math.round(Math.max(320, Math.min(o.panelW || 420, W * 0.32)));
      el.style.setProperty('--panel-w', panelW + 'px');
      bsz = Math.min(H - 32 - 2 * barh - 12, W - 36 - 18 - panelW - evw - (evw ? 8 : 0));
    }
    bsz = Math.max(220, Math.floor(bsz / 8) * 8);
    el.style.setProperty('--bsz', bsz + 'px');
    A.bsz = bsz;
  }
  const ro = new ResizeObserver(layout);
  ro.observe(root);
  window.addEventListener('resize', layout);
  layout();
  markTabs();
  return A;
}

/** 2D/3D + flip (+ extra) buttons, used in the top player bar and in the mobile header. */
export function toolsHTML(app, extra = '') {
  const is3d = app.store.settings.render === '3d' && app.has3d();
  return `<button data-tool="2d" class="${is3d ? '' : 'on'}" title="2D">2D</button><button data-tool="3d" class="${is3d ? 'on' : ''}" title="3D" ${app.has3d() ? '' : 'disabled'}>3D</button><button data-tool="flip" title="${t('flip')}">${icon('flip', 17)}</button>${extra}`;
}
export function bindTools(app, scope, handlers = {}) {
  scope.addEventListener('click', (e) => {
    const b = e.target.closest('[data-tool]'); if (!b) return;
    const k = b.dataset.tool;
    if (k === '2d' || k === '3d') {
      app.store.set('render', k);
      scope.querySelectorAll('[data-tool="2d"],[data-tool="3d"]').forEach((x) => x.classList.toggle('on', x.dataset.tool === k));
    } else if (handlers[k]) handlers[k](b);
  });
}

/** Player bar contents. */
export function playerBarHTML({ name, elo, color, you, caps = [], capColor, adv = 0, acc = null, right = '', medal = '' }) {
  return `<span class="medal">${medal}</span><span class="pn">${esc(name || '')}</span>${elo ? `<span class="pe">${esc(elo)}</span>` : ''}${you ? `<span class="chip brand you-chip">${t('you')}</span>` : ''}<span class="caps">${caps.map((p) => `<img src="assets/pieces/cburnett/${capColor}${p.toUpperCase()}.svg" alt="">`).join('')}</span>${adv > 0 ? `<span class="mat">+${adv}</span>` : ''}<span class="right">${acc != null ? `<span class="acc-badge">${(+acc).toFixed(1)}%</span>` : ''}${right}</span>`;
}
