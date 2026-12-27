/* Profile: statistics, accuracy trend, habits, opponents, badges, library, data. */
import { h, esc, on, fmtDate } from '../core/util.js';
import { t } from '../core/i18n.js';
import { icon } from '../ui/icons.js';
import { mascotSVG } from '../ui/mascots.js';
import { levelOf, levelRange } from '../core/store.js';
import { ciniBandSVG, svgURI } from '../ui/cini.js';

const BADGES = [
  ['first_review', 'sparkle', '#1F56C3'], ['five_reviews', 'chart', '#14A39A'], ['brilliant', 'star', '#1BAFA0'], ['streak3', 'flame', '#FF8A1F'],
  ['streak7', 'flame', '#E5533D'], ['lesson', 'graduation', '#7A4AC0'], ['perfect', 'trophy', '#D9A62B'], ['clone', 'bot', '#E5533D'], ['retry', 'undo', '#2FA84F']
];
const HABIT = {
  king_walk: ['crown', { tr: 'Şahı erken yürütme', en: 'Early king walks' }, 'king-safety'],
  hanging_piece: ['target', { tr: 'Korumasız taş bırakma', en: 'Leaving pieces loose' }, 'hanging-pieces'],
  ignored_threat: ['eye', { tr: 'Tehdidi görmeme', en: 'Missing threats' }, 'hanging-pieces'],
  allowed_mate: ['trophy', { tr: 'Mat tehdidine izin verme', en: 'Allowing mates' }, 'mating-patterns'],
  missed_mate: ['trophy', { tr: 'Matı kaçırma', en: 'Missing mates' }, 'mating-patterns'],
  allowed_fork: ['swords', { tr: 'Çatala düşme', en: 'Walking into forks' }, 'forks-pins'],
  missed_fork: ['swords', { tr: 'Çatalı kaçırma', en: 'Missing forks' }, 'forks-pins'],
  missed_material: ['target', { tr: 'Bedava materyali kaçırma', en: 'Missing free material' }, 'hanging-pieces'],
  flank_pawns: ['book', { tr: 'Açılışta kenar piyonları', en: 'Edge pawns in the opening' }, 'opening-principles'],
  early_queen: ['book', { tr: 'Erken vezir', en: 'Early queen' }, 'opening-principles'],
  slow_development: ['book', { tr: 'Yavaş gelişim', en: 'Slow development' }, 'opening-principles']
};

export function mount(app, root) {
  const lang = app.lang;
  const render = () => {
    const lib = app.store.library;
    const p = app.store.progress;
    const mine = lib.filter((g) => g.you && g.acc && g.acc[g.you] != null);
    const accs = mine.map((g) => g.acc[g.you]);
    const avg = accs.length ? (accs.reduce((s, x) => s + x, 0) / accs.length).toFixed(1) : '—';
    const best = accs.length ? Math.max(...accs).toFixed(1) : '—';
    const wins = mine.filter((g) => g.result !== '1/2-1/2' && (g.result === '1-0') === (g.you === 'w')).length;
    const tags = {};
    for (const g of mine) for (const [k, v] of Object.entries(g.tags || {})) tags[k] = (tags[k] || 0) + v;
    const habits = Object.entries(tags).filter(([k]) => HABIT[k]).sort((a, b) => b[1] - a[1]).slice(0, 5);
    const opps = {};
    for (const g of mine) { const name = g.you === 'w' ? g.black : g.white; const k = name.toLowerCase(); (opps[k] = opps[k] || { name, n: 0, w: 0, l: 0 }).n++; const won = g.result !== '1/2-1/2' && (g.result === '1-0') === (g.you === 'w'); if (won) opps[k].w++; else if (g.result !== '1/2-1/2') opps[k].l++; }
    const lvl = levelOf(p.xp); const [lo, hi] = levelRange(p.xp);
    const trend = mine.slice(0, 20).reverse();
    const W = 600, H = 140;
    const pts = trend.map((g, i) => [trend.length > 1 ? (i / (trend.length - 1)) * W : W / 2, H - (g.acc[g.you] / 100) * H]);
    const trendSVG = pts.length ? `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" style="width:100%;height:140px;display:block"><defs><linearGradient id="tg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1F56C3" stop-opacity=".25"/><stop offset="1" stop-color="#1F56C3" stop-opacity="0"/></linearGradient></defs>${[25, 50, 75].map((y) => `<line x1="0" x2="${W}" y1="${H - y / 100 * H}" y2="${H - y / 100 * H}" stroke="currentColor" stroke-opacity=".08"/>`).join('')}${pts.length > 1 ? `<path d="M${pts.map((q) => q.join(' ')).join(' L')} L${W} ${H} L0 ${H}Z" fill="url(#tg)"/><path d="M${pts.map((q) => q.join(' ')).join(' L')}" fill="none" stroke="#1F56C3" stroke-width="3" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>` : ''}${pts.map((q) => `<circle cx="${q[0]}" cy="${q[1]}" r="4.5" fill="#fff" stroke="#1F56C3" stroke-width="2.5" vector-effect="non-scaling-stroke"/>`).join('')}</svg>` : `<div class="empty">${t('no_data')}</div>`;
    const me = app.store.settings.myNames[0] || (lang === 'tr' ? 'Oyuncu' : 'Player');

    root.innerHTML = `<div class="page">
      <div class="card card-pad" style="display:flex;gap:20px;align-items:center;flex-wrap:wrap;background:linear-gradient(135deg,var(--brand-soft),var(--tq-soft))">
        ${mascotSVG('n', { mood: 'happy', size: 96 })}
        <div style="flex:1;min-width:200px"><div class="kicker">${t('profile_title')}</div><h1 class="h2" style="margin:4px 0">${esc(me)}</h1><div class="row" style="flex-wrap:wrap"><span class="chip brand">${icon('star', 15)}${t('level', { n: lvl })}</span><span class="chip gold">${icon('bolt', 15)}${p.xp} XP</span><span class="chip" style="color:#FF8A1F">${icon('flame', 15)}${t('streak', { n: p.streak || 0 })}</span></div>
        <div class="lprog" style="margin-top:12px;height:10px;max-width:420px"><div style="width:${Math.round(((p.xp - lo) / Math.max(1, hi - lo)) * 100)}%;background:var(--brand)"></div></div></div>
      </div>
      <div class="cini-rule" style="margin:18px 0 0;background-image:${svgURI(ciniBandSVG())}"></div>
      <div class="section-title"><h3>${t('stats')}</h3></div>
      <div class="stat-grid">
        <div class="card stat"><div class="v">${lib.length}</div><div class="k">${t('games_analysed')}</div></div>
        <div class="card stat"><div class="v">${avg}${avg !== '—' ? '<small style="font-size:16px">%</small>' : ''}</div><div class="k">${t('avg_accuracy')}</div></div>
        <div class="card stat"><div class="v">${best}${best !== '—' ? '<small style="font-size:16px">%</small>' : ''}</div><div class="k">${lang === 'tr' ? 'En iyi doğruluk' : 'Best accuracy'}</div></div>
        <div class="card stat"><div class="v">${wins}/${mine.length}</div><div class="k">${lang === 'tr' ? 'Galibiyet' : 'Wins'}</div></div>
      </div>
      <div class="section-title"><h3>${t('accuracy_trend')}</h3></div>
      <div class="card card-pad" style="color:var(--text)">${trendSVG}</div>
      <div class="section-title"><h3>${t('habits')}</h3></div>
      <div class="card card-pad">${habits.length ? habits.map(([k, v]) => `<div class="lesson-card"><div class="li">${icon(HABIT[k][0], 18)}</div><div style="flex:1"><b>${esc(HABIT[k][1][lang])}</b><p>${v}× · <a href="#/train">${t('open_lesson')} →</a></p></div></div>`).join('') : `<div class="empty">${t('no_data')}</div>`}</div>
      <div class="section-title"><h3>${t('your_opponents')}</h3></div>
      <div class="opp-list">${Object.values(opps).length ? Object.values(opps).map((o) => `<div class="card card-pad" style="display:flex;gap:12px;align-items:center">${mascotSVG('k', { color: 'b', size: 40 })}<div style="flex:1;min-width:0"><b>${esc(o.name)}</b><div class="muted" style="font-size:13px">${o.n} · ${o.w}${lang === 'tr' ? 'G' : 'W'} ${o.l}${lang === 'tr' ? 'M' : 'L'}</div></div><a class="btn btn-sm btn-coral" href="#/play/${encodeURIComponent(JSON.stringify({ opp: o.name }))}">${icon('bot', 16)}</a></div>`).join('') : `<div class="card empty">${t('no_data')}</div>`}</div>
      <div class="section-title"><h3>${t('badges')}</h3></div>
      <div class="badges">${BADGES.map(([id, ic, col]) => `<div class="badge-item ${p.badges[id] ? '' : 'locked'}"><div class="medal" style="background:${col}">${icon(ic, 26)}</div>${t('badge_' + id)}</div>`).join('')}</div>
      <div class="section-title"><h3>${t('library')}</h3><span class="muted">${lib.length}</span></div>
      <div class="card"><div class="game-list">${lib.length ? lib.map((g) => { const acc = g.you && g.acc ? g.acc[g.you] : null; return `<div class="game-row" data-open="${g.id}"><div class="res ${g.you ? (g.result === '1/2-1/2' ? 'draw' : (g.result === '1-0') === (g.you === 'w') ? 'win' : 'loss') : 'draw'}">${esc(g.result === '1/2-1/2' ? '½' : g.result.replace('-', ':'))}</div><div style="min-width:0"><div class="names">${esc(g.white)} – ${esc(g.black)}</div><div class="meta">${esc(g.opening || '')} ${g.date ? '· ' + fmtDate(g.date, lang) : ''}</div></div><span class="acc-pill">${acc != null ? acc.toFixed(1) : '—'}</span><button class="icon-btn" data-del="${g.id}" title="${t('delete')}">${icon('trash', 18)}</button></div>`; }).join('') : `<div class="empty">${t('empty_library')}</div>`}</div></div>
      <div class="section-title"><h3>${t('usernames')}</h3></div>
      <div class="card card-pad"><p class="muted" style="margin-bottom:10px">${t('usernames_d')}</p><div class="row" style="flex-wrap:wrap" id="names">${app.store.settings.myNames.map((n, i) => `<span class="chip brand">${esc(n)}<button data-rm="${i}" style="display:grid">${icon('close', 14)}</button></span>`).join('')}</div><div class="row" style="margin-top:12px"><input class="input" id="nn" placeholder="chess.com / lichess"><button class="btn" id="addn">${icon('plus', 18)}</button></div></div>
      <div class="section-title"><h3>${lang === 'tr' ? 'Veriler' : 'Data'}</h3></div>
      <div class="card card-pad row" style="flex-wrap:wrap"><button class="btn" id="exp">${icon('download', 18)}${t('export')}</button><label class="btn" style="cursor:pointer">${icon('upload', 18)}${t('import')}<input type="file" id="imp" accept="application/json" hidden></label><span class="spacer"></span><button class="btn btn-ghost" id="rst" style="color:var(--bad)">${icon('trash', 18)}${t('reset')}</button></div>
      <p class="fairplay">Hamle · GPL-3.0 · Stockfish 19 (GPL-3.0) · three.js (MIT) · chess.js (BSD) · cburnett pieces (GPL-2.0+) · lichess chess-openings (CC0)</p>
    </div>`;
    on(root, 'click', '[data-open]', (e, el) => { if (e.target.closest('[data-del]')) return; app.nav('review/' + el.dataset.open); });
    on(root, 'click', '[data-del]', async (e, el) => { e.stopPropagation(); if (await app.confirm(t('delete') + '?')) { await app.store.deleteGame(el.dataset.del); render(); } });
    on(root, 'click', '[data-rm]', (e, el) => { const n = app.store.settings.myNames.slice(); n.splice(+el.dataset.rm, 1); app.store.set('myNames', n); render(); });
    root.querySelector('#addn').onclick = () => { const v = root.querySelector('#nn').value.trim(); if (v) { app.store.addMyName(v); render(); } };
    root.querySelector('#exp').onclick = async () => {
      const data = await app.store.exportAll();
      const blob = new Blob([JSON.stringify(data)], { type: 'application/json' });
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `hamle-backup-${new Date().toISOString().slice(0, 10)}.json`; a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    };
    root.querySelector('#imp').onchange = async (e) => {
      const f = e.target.files[0]; if (!f) return;
      try { await app.store.importAll(JSON.parse(await f.text())); app.toast(t('toast_saved')); render(); } catch (err) { app.toast(String(err.message || err), 'x'); }
    };
    root.querySelector('#rst').onclick = async () => { if (await app.confirm(t('reset_confirm'))) { await app.store.resetAll(); location.reload(); } };
  };
  render();
  return { destroy() {} };
}
