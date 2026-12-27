/* Home: hero, PGN paste box with peeking mascots, progress, recent games. */
import { h, esc, debounce, fmtDate } from '../core/util.js';
import { t } from '../core/i18n.js';
import { icon } from '../ui/icons.js';
import { mascotSVG } from '../ui/mascots.js';
import { spriteRegistry } from '../ui/board2d.js';
import { ciniFrameSVG, ciniBandSVG, svgURI } from '../ui/cini.js';
import { parseGame, gameTitle, timeControlLabel } from '../chess/pgn.js';
import { SAMPLES } from '../data/samples.js';
import { levelOf, levelRange } from '../core/store.js';
import { ORDER, ROLE, CAST, SET_TEXT } from '../data/cast.js';

const START = 'rnbqkbnrpppppppp' + ' '.repeat(32) + 'PPPPPPPPRNBQKBNR';

function fadeBoard() {
  let pcs = '';
  for (let i = 0; i < 64; i++) {
    const ch = START[i]; if (ch === ' ') continue;
    const code = (ch === ch.toUpperCase() ? 'w' : 'b') + ch.toUpperCase();
    pcs += `<img src="assets/pieces/cburnett/${code}.svg" style="position:absolute;left:${(i % 8) * 12.5}%;top:${Math.floor(i / 8) * 12.5}%;width:12.5%;height:12.5%;opacity:.9" alt="">`;
  }
  return `<div class="home-bg"><div class="fade-board"><div class="frame-layer" style="background-image:${svgURI(ciniFrameSVG(1180, 1180, 38))}"></div><div class="sq-layer">${pcs}</div></div></div>`;
}

export function mount(app, root) {
  const lang = app.lang;
  const p = app.store.progress;
  const lvl = levelOf(p.xp); const [lo, hi] = levelRange(p.xp);
  const lvlPct = Math.round(((p.xp - lo) / Math.max(1, hi - lo)) * 100);
  const goalPct = Math.min(100, Math.round((p.todayXp / (p.dailyGoal || 50)) * 100));
  const peekOrder = [['r', 'w'], ['n', 'w'], ['p', 'b'], ['q', 'w'], ['k', 'b'], ['b', 'w']];
  const pset = app.store.settings.pieceSet === 'classic' ? 'royal' : app.store.settings.pieceSet;
  const pieceSrc = (ty, c) => { const code = c + ty.toUpperCase(); const sp = spriteRegistry[pset]; return sp && sp[code] ? sp[code] : `assets/pieces/cburnett/${code}.svg`; };

  root.innerHTML = `
  <div class="home">
    ${fadeBoard()}
    <div class="page">
      <section class="hero">
        <div class="kicker">${t('hero_kicker')}</div>
        <h1 class="h1">${t('hero_title')}</h1>
        <p class="lead">${t('hero_sub')}</p>
      </section>
      <section class="paste-wrap" id="pw">
        <div class="peekers">${peekOrder.map(([ty, c]) => `<div class="peeker" data-k="${ty}${c}"><img src="${pieceSrc(ty, c)}" alt="" draggable="false"></div>`).join('')}</div>
        <div class="card paste-card">
          <div class="paste-head">${icon('paste', 22)}<div class="h3">${t('paste_title')}</div><span class="muted" style="font-size:13px">${t('paste_hint')}</span></div>
          <div class="paste-area"><textarea id="pgn" spellcheck="false" autocomplete="off" placeholder='${lang === 'tr' ? '[White "Sen"]\n[Black "Rakip"]' : '[White "You"]\n[Black "Opponent"]'}\n\n1. e4 c5 2. Nc3 e6 3. g3 d5 ...'></textarea></div>
          <div class="paste-status" id="pst"><span class="faint">${t('pgn_empty')}</span></div>
          <div class="paste-actions">
            <button class="btn btn-primary btn-lg" id="go">${icon('sparkle', 20)}${t('btn_analyze')}</button>
            <button class="btn" id="clip">${icon('paste', 18)}${t('btn_paste')}</button>
            <button class="btn btn-ghost" id="smp">${icon('book', 18)}${t('btn_sample')}</button>
          </div>
          <div class="samples hidden" id="samples" style="margin-top:14px">${SAMPLES.map((s) => { const g = parseGame(s.pgn); const ti = gameTitle(g); return `<button class="sample" data-sample="${s.id}"><b>${esc(s.title[lang])}</b><span>${esc(ti.white)} – ${esc(ti.black)} · ${ti.result}</span></button>`; }).join('')}</div>
        </div>
      </section>

      <div class="features">
        <div class="feature"><div class="fi" style="background:var(--brand)">${icon('bulb', 20)}</div><h4>${t('f1_t')}</h4><p>${t('f1_d')}</p></div>
        <div class="feature"><div class="fi" style="background:var(--tq)">${icon('layers', 20)}</div><h4>${t('f2_t')}</h4><p>${t('f2_d')}</p></div>
        <div class="feature"><div class="fi" style="background:var(--coral)">${icon('bot', 20)}</div><h4>${t('f3_t')}</h4><p>${t('f3_d')}</p></div>
        <div class="feature"><div class="fi" style="background:var(--gold)">${icon('target', 20)}</div><h4>${t('f4_t')}</h4><p>${t('f4_d')}</p></div>
      </div>

      <section class="cast">
        <div class="cast-head"><h3>${t('gal_title')}</h3><p>${t('gal_sub')}</p><a class="btn" href="#/gallery">${icon('cube', 18)}${t('gal_open')}</a></div>
        ${['landmarks', 'soldiers'].map((k) => `<a class="cast-row" href="#/gallery/${k}" data-cast="${k}" aria-label="${SET_TEXT[k][lang][0]}">${ORDER.map((c) => `<span><i data-cp="${c.toUpperCase()}"></i><b>${CAST[k][c][lang]}</b><small>${ROLE[c][lang]}</small></span>`).join('')}</a>`).join('')}
      </section>

      <div class="section-title"><h3>${t('recent')}</h3><a href="#/profile" class="muted" style="font-size:14px;font-weight:600">${t('see_all')}</a></div>
      <div class="home-grid">
        <div class="card"><div class="game-list" id="games"></div></div>
        <div class="card progress-card">
          <div class="row"><div class="ring" style="--p:${lvlPct}"><div>${lvl}</div></div><div><div class="h3">${t('level', { n: lvl })}</div><div class="muted" style="font-size:13.5px">${p.xp} XP · ${hi - p.xp} → ${lvl + 1}</div></div></div>
          <div class="divider" style="margin:2px 0"></div>
          <div class="row"><span style="color:#FF8A1F">${icon('flame', 26)}</span><div><b>${t('streak', { n: p.streak || 0 })}</b></div></div>
          <div><div class="row" style="justify-content:space-between;font-size:13.5px;font-weight:650"><span>${t('daily_goal')}</span><span class="muted">${p.todayXp}/${p.dailyGoal} XP</span></div><div class="lprog" style="margin-top:8px;height:12px"><div style="width:${goalPct}%;background:var(--gold)"></div></div></div>
          <div class="cini-rule" style="background-image:${svgURI(ciniBandSVG())}"></div>
        </div>
      </div>
      <div class="fairplay">${icon('info', 15)}${t('fair_play')}</div>
      <div class="gt94-foot"><span data-gt94></span></div>
    </div>
  </div>`;

  if (window.GT94Link) window.GT94Link();   // the way back to the project page and the source code
  const ta = root.querySelector('#pgn');
  const pst = root.querySelector('#pst');
  const pw = root.querySelector('#pw');
  const peekers = root.querySelectorAll('.peeker');
  let parsed = null;

  const setMood = (mood) => { pw.classList.toggle('worried', mood === 'worried'); pw.classList.toggle('happy', mood === 'happy'); };
  // epic 3D-rendered pieces replace the flat images once they are ready
  if (app.has3d()) app.ensureSprites(pset).then(() => peekers.forEach((pk, i) => { const [ty, c] = peekOrder[i]; const img = pk.querySelector('img'); if (img) img.src = pieceSrc(ty, c); })).catch(() => {});

  // the two figure sets are rendered from the 3D models, one set after the other
  let gone = false;
  if (app.has3d()) (async () => {
    for (const k of ['landmarks', 'soldiers']) {
      if (gone) return;
      const sp = await app.ensureSprites(k).catch(() => null); if (!sp || gone) return;
      root.querySelectorAll(`[data-cast="${k}"] [data-cp]`).forEach((el, i) => { el.innerHTML = `<img src="${sp['w' + el.dataset.cp]}" alt="" draggable="false" style="animation-delay:${i * 60}ms">`; });
    }
  })();

  const check = () => {
    const txt = ta.value.trim();
    if (!txt) { parsed = null; pst.innerHTML = `<span class="faint">${t('pgn_empty')}</span>`; setMood('calm'); return; }
    parsed = parseGame(txt);
    if (parsed.isPosition) { pst.innerHTML = `<span class="chip ok">${icon('check', 15)}${t('pgn_position')}</span>`; setMood('happy'); return; }
    if (parsed.moves.length) {
      const ti = gameTitle(parsed);
      const tc = timeControlLabel(ti.timeControl, lang);
      pst.innerHTML = `<span class="chip ok">${icon('check', 15)}${esc(t('pgn_ok', { w: ti.white, b: ti.black, n: Math.ceil(parsed.moves.length / 2) }))}</span>${tc ? `<span class="chip">${esc(tc)}</span>` : ''}<span class="chip">${esc(ti.result)}</span>` + (parsed.error === 'illegal' ? `<span class="chip gold">${esc(t('pgn_illegal', { ply: parsed.errorPly, mv: parsed.errorMove }))}</span>` : '');
      setMood('happy');
      pw.classList.remove('excited'); void pw.offsetWidth; pw.classList.add('excited');
      app.sound.play('tap');
    } else {
      pst.innerHTML = `<span class="chip bad">${icon('x', 15)}${t(parsed.error === 'badfen' ? 'pgn_badfen' : 'pgn_nomoves')}</span>`;
      setMood('worried');
    }
  };
  const dcheck = debounce(check, 220);
  ta.addEventListener('input', dcheck);
  ta.addEventListener('focus', () => pw.classList.add('focused'));
  ta.addEventListener('blur', () => pw.classList.remove('focused'));

  const go = () => {
    if (!parsed) check();
    if (!parsed || (!parsed.moves.length && !parsed.isPosition)) { app.toast(t('pgn_nomoves'), 'info'); ta.focus(); return; }
    app.pending = { game: parsed, pgn: ta.value };
    app.nav('review');
  };
  root.querySelector('#go').onclick = go;
  ta.addEventListener('keydown', (e) => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) go(); });
  root.querySelector('#clip').onclick = async () => {
    try { const txt = await navigator.clipboard.readText(); if (txt) { ta.value = txt; check(); } } catch (e) { app.toast(t('toast_clip_denied'), 'info'); ta.focus(); }
  };
  root.querySelector('#smp').onclick = () => root.querySelector('#samples').classList.toggle('hidden');
  root.querySelectorAll('[data-sample]').forEach((b) => b.onclick = () => {
    const s = SAMPLES.find((x) => x.id === b.dataset.sample);
    ta.value = s.pgn; check();
    if (s.you) app.store.addMyName(s.you);
    setTimeout(() => app.nav('review/' + s.id), 350);
  });

  // recent games
  const list = root.querySelector('#games');
  const games = app.store.library.slice(0, 6);
  if (!games.length) list.innerHTML = `<div class="empty">${mascotSVG('n', { mood: 'calm', size: 70 })}<p style="margin-top:8px">${t('empty_library')}</p></div>`;
  else list.innerHTML = games.map((g) => {
    const res = g.you ? (g.result === '1/2-1/2' ? 'draw' : (g.result === '1-0') === (g.you === 'w') ? 'win' : 'loss') : 'draw';
    const lab = res === 'win' ? (lang === 'tr' ? 'G' : 'W') : res === 'loss' ? (lang === 'tr' ? 'M' : 'L') : '½';
    const acc = g.you ? g.acc && g.acc[g.you] : null;
    return `<div class="game-row" data-id="${g.id}"><div class="res ${res}">${lab}</div><div style="min-width:0"><div class="names">${esc(g.white)} – ${esc(g.black)}</div><div class="meta">${esc(g.opening || '')} ${g.date ? '· ' + fmtDate(g.date, lang) : ''}</div></div><span class="acc-pill">${acc != null ? acc.toFixed(1) : '—'}</span>${icon('next', 18)}</div>`;
  }).join('');
  list.querySelectorAll('.game-row').forEach((r) => r.onclick = () => app.nav('review/' + r.dataset.id));

  // the pieces lean towards the pointer
  let raf = 0;
  const mv = (e) => { if (raf) return; raf = requestAnimationFrame(() => { raf = 0; peekers.forEach((pk) => { const r = pk.getBoundingClientRect(); const dx = (e.clientX - (r.left + r.width / 2)) / 600; pk.style.setProperty('--tilt', `${Math.max(-7, Math.min(7, dx * 9)).toFixed(2)}deg`); }); }); };
  document.addEventListener('pointermove', mv);
  return { destroy() { gone = true; document.removeEventListener("pointermove", mv); } };
}
