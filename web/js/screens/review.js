/*
 * Game review — board-first "arena": the board never scrolls away. Coach,
 * moves, report and opponent are pages of the panel (side panel on wide
 * screens, swipeable pages under the board on phones).
 *
 * All panel events are handled by ONE delegated listener created at mount
 * time; renders only replace HTML. (v1 attached a new listener on every
 * render, so after a few moves one click ran many times.)
 */
import { Chess } from '../../vendor/chess.min.js';
import { h, esc, sleep } from '../core/util.js';
import { t } from '../core/i18n.js';
import { icon, clsBadge } from '../ui/icons.js';
import { mascotSVG, monogramSVG } from '../ui/mascots.js';
import { BoardView } from '../ui/boardview.js';
import { createArena, toolsHTML, bindTools, playerBarHTML } from '../ui/arena.js';
import { parseGame, gameTitle, hashGame, timeControlLabel } from '../chess/pgn.js';
import { analyzeGame, buildReview, DEPTHS, evaluatePosition } from '../analysis/review.js';
import { explainMove, gameLessons, formatEval, CLASS_LABEL, chip } from '../analysis/coach.js';
import { CLASS_META, winWhite } from '../analysis/classify.js';
import { profileFromReview, mergeProfiles, LABEL_TEXT, adviceAgainst } from '../analysis/profile.js';
import { simulateEnding } from '../analysis/clone.js';
import { uciLineToSan, parseBoard, material } from '../chess/board-utils.js';
import { loadOpenings } from '../chess/openings.js';
import { SAMPLES } from '../data/samples.js';
import { decodeShared } from '../core/share.js';

const ORDER = ['brilliant', 'great', 'best', 'excellent', 'good', 'book', 'inaccuracy', 'mistake', 'miss', 'blunder'];
const BAD = ['inaccuracy', 'mistake', 'blunder', 'miss'];
const GREEN = '#3DAA55', RED = '#E5533D', BLUE = '#1F56C3';

function evalGraphSVG(rv, ply, w = 600, hgt = 60) {
  const n = rv.winSeries.length;
  if (n < 2) return '';
  const X = (i) => (i / (n - 1)) * w, Y = (wv) => hgt - wv * hgt;
  let d = `M0 ${hgt} `;
  rv.winSeries.forEach((v, i) => { d += `L${X(i).toFixed(1)} ${Y(v).toFixed(1)} `; });
  d += `L${w} ${hgt} Z`;
  let dots = '';
  for (const r of rv.records || []) {
    if (!['brilliant', 'great', 'blunder', 'mistake', 'miss'].includes(r.cls)) continue;
    dots += `<circle cx="${X(r.ply).toFixed(1)}" cy="${Y(rv.winSeries[r.ply]).toFixed(1)}" r="3.4" fill="${CLASS_META[r.cls].color}" stroke="#fff" stroke-width="1.1" vector-effect="non-scaling-stroke"/>`;
  }
  return `<svg viewBox="0 0 ${w} ${hgt}" preserveAspectRatio="none"><rect width="${w}" height="${hgt}" fill="#2E2F36"/><path d="${d}" fill="#F4F4F6"/><line x1="0" y1="${hgt / 2}" x2="${w}" y2="${hgt / 2}" stroke="#888" stroke-width=".6" stroke-dasharray="3 3" vector-effect="non-scaling-stroke"/>${dots}<line x1="${X(ply)}" y1="0" x2="${X(ply)}" y2="${hgt}" stroke="#4C8DFF" stroke-width="2" vector-effect="non-scaling-stroke"/></svg>`;
}

function capturedInfo(fen) {
  const sq = parseBoard(fen).sq;
  const start = { p: 8, n: 2, b: 2, r: 2, q: 1 };
  const have = { w: { p: 0, n: 0, b: 0, r: 0, q: 0 }, b: { p: 0, n: 0, b: 0, r: 0, q: 0 } };
  for (const p of sq) if (p && p[1] !== 'k') have[p[0]][p[1]]++;
  const lost = (c) => { const o = []; for (const k of ['q', 'r', 'b', 'n', 'p']) for (let i = 0; i < Math.max(0, start[k] - have[c][k]); i++) o.push(k); return o; };
  const m = material(sq);
  return { lostW: lost('w'), lostB: lost('b'), diff: m.w - m.b };
}

/** Steps for a UCI line: [{fen, san, from, to, uci, color}] */
function stepsFromUci(fen0, ucis) {
  const c = new Chess(fen0); const out = [];
  for (const u of ucis || []) {
    let m; try { m = c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] || undefined }); } catch (e) { break; }
    if (!m) break;
    out.push({ fen: c.fen(), san: m.san, from: m.from, to: m.to, uci: u, color: m.color, captured: m.captured, flags: m.flags, promotion: m.promotion });
  }
  return out;
}

export function mount(app, root, params) {
  const lang = app.lang;
  const tr = lang === 'tr';
  const S = {
    game: null, id: null, rv: null, you: null, ply: 0, orient: 'w', analyzing: false, cancelled: false, auto: null,
    variation: null, solve: null, showThreat: false, oppProfile: null, depthKey: app.store.settings.depth,
    alts: new Map(), altPly: null, explore: null, names: { w: t('white'), b: t('black') }, spectator: false, pgn: '', progress: null
  };

  const A = createArena(app, root, {
    tabs: [
      { key: 'coach', label: t('tab_coach'), icon: 'sparkle' },
      { key: 'moves', label: t('tab_moves'), icon: 'review' },
      { key: 'report', label: t('tab_report'), icon: 'chart' },
      { key: 'opponent', label: t('tab_opponent'), icon: 'users' }
    ],
    panelW: 440,
    foot: `<div class="graph" data-graph></div>
      <div class="navbar">
        <button class="icon-btn" data-act="first" title="Home">${icon('first')}</button>
        <button class="icon-btn" data-act="prev" title="←">${icon('prev')}</button>
        <div class="grow ply-label" data-plyl></div>
        <button class="icon-btn" data-act="next" title="→">${icon('next')}</button>
        <button class="icon-btn" data-act="last" title="End">${icon('last')}</button>
        <button class="icon-btn" data-act="auto" title="${t('autoplay')}">${icon('playf')}</button>
        <button class="icon-btn" data-act="mistake" title="${t('next_mistake')}">${icon('target')}</button>
      </div>`
  });
  const P = { coach: A.pane('coach'), moves: A.pane('moves'), report: A.pane('report'), opponent: A.pane('opponent') };
  const graphEl = A.panel.querySelector('[data-graph]');
  const plyLabel = A.panel.querySelector('[data-plyl]');
  const toolsMob = A.el.querySelector('[data-tools]');
  toolsMob.innerHTML = toolsHTML(app);
  bindTools(app, A.el, { flip: () => flip() });

  const board = new BoardView(app, A.stageEl, { orientation: 'w', interactive: false, onMove: (m) => onBoardMove(m) });
  A.onTab = (k) => { if (k === 'moves') scrollCurMove(); };

  // ------------------------------------------------------------ loading the game
  (async () => {
    await loadOpenings();
    const param = (params || '').trim();
    let data = null;
    if (param) {
      const sample = SAMPLES.find((s) => s.id === param);
      if (sample) { if (sample.you) app.store.addMyName(sample.you); else S.spectator = true; app.pending = { game: parseGame(sample.pgn), pgn: sample.pgn }; }
      else if (param.startsWith('pgn:')) {
        const pgn = decodeShared(param.slice(4));
        if (pgn) { const g = parseGame(pgn); if (!g.error) app.pending = { game: g, pgn }; }
      } else if (param.startsWith('s:') && app.cloud && app.cloud.enabled) {
        try { const sh = await app.cloud.getShared(param.slice(2)); if (sh) { const g = parseGame(sh.pgn); if (!g.error) app.pending = { game: g, pgn: sh.pgn }; } } catch (e) { app.toast(esc(e.message || e), 'info'); }
      } else { data = await app.store.getGame(param); if (data) { S.id = param; S.game = parseGame(data.pgn); S.pgn = data.pgn; } }
    }
    if (!S.game && app.pending) { S.game = app.pending.game; S.pgn = app.pending.pgn; app.pending = null; }
    if (!S.game && app.store.library.length) { const e = app.store.library[0]; data = await app.store.getGame(e.id); if (data) { S.id = e.id; S.game = parseGame(data.pgn); S.pgn = data.pgn; } }
    if (!S.game) { renderEmpty(); return; }
    if (S.game.isPosition) { startExplore(S.game.startFen); return; }
    S.id = S.id || hashGame(S.game);
    if (!data) data = await app.store.getGame(S.id);
    await chooseYou();
    S.orient = S.you === 'b' ? 'b' : 'w';
    board.setOrientation(S.orient);
    A.flipEval(S.orient === 'b');
    const ti = gameTitle(S.game);
    A.setTitle(`${ti.white} – ${ti.black}`);
    goto(0, false);
    if (data && data.evals && data.evals.length === S.game.positions.length) {
      S.rv = buildReview(S.game, data.evals, { depth: data.depth, engine: data.engine });
      afterAnalysis(false);
    } else runAnalysis();
  })();

  function renderEmpty() {
    P.coach.innerHTML = `<div class="empty-state">${mascotSVG('n', { mood: 'think', size: 84 })}<h2 class="h3">${t('nav_review')}</h2><p class="muted">${t('empty_library')}</p><a class="btn btn-primary" href="#/">${icon('paste', 18)}${t('paste_title')}</a></div>`;
    board.setPosition('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', { animate: false });
  }

  async function chooseYou() {
    const h0 = S.game.headers;
    const w = h0.White, b = h0.Black;
    if (app.store.isMe(w)) S.you = 'w';
    else if (app.store.isMe(b)) S.you = 'b';
    else if (S.spectator) S.you = null;
    else if (w || b) {
      S.you = await new Promise((res) => {
        const body = h(`<div><p class="muted" style="margin-bottom:16px">${t('who_sub')}</p><div class="col"><button class="btn btn-lg" data-c="w">${monogramSVG(w || t('white'), { size: 30, color: 'w' })}${esc(w || t('white'))}</button><button class="btn btn-lg" data-c="b">${monogramSVG(b || t('black'), { size: 30, color: 'b' })}${esc(b || t('black'))}</button><button class="btn btn-ghost" data-c="">${t('spectator')}</button></div></div>`);
        const m = app.modal(t('who_are_you'), body, { size: 'sm', onClose: () => res(null) });
        body.querySelectorAll('[data-c]').forEach((bt) => bt.onclick = () => { const c = bt.dataset.c || null; if (c) app.store.addMyName(c === 'w' ? w : b); res(c); m.close(); });
      });
    }
    S.names = { w: h0.White || t('white'), b: h0.Black || t('black') };
  }

  // ------------------------------------------------------------ analysis
  async function runAnalysis() {
    S.analyzing = true;
    S.progress = { done: 0, total: S.game.positions.length };
    const depth = DEPTHS[S.depthKey] || DEPTHS.standard;
    renderAll();
    try {
      const rv = await analyzeGame(S.game, app.engine, {
        depth, multipv: 3, isCancelled: () => S.cancelled,
        onProgress: ({ done, total, evals }) => {
          S.progress = { done, total, depth: evals[done - 1] ? evals[done - 1].depth : depth };
          const bar = P.coach.querySelector('.bar > div'); if (bar) bar.style.width = Math.round((done / total) * 100) + '%';
          const sub = P.coach.querySelector('[data-sub]'); if (sub) sub.textContent = t('analyzing_sub', { i: done, n: total, d: S.progress.depth });
          if (done > 1 && done % 2 === 0) {
            const ws = evals.slice(0, done).map((e) => winWhite(e.terminal || e.best));
            graphEl.innerHTML = evalGraphSVG({ winSeries: ws.concat(Array(total - done).fill(0.5)), records: [] }, done - 1);
          }
        }
      });
      if (S.cancelled) return;
      S.rv = rv;
      S.analyzing = false;
      await app.store.putGame(libraryEntry(), { pgn: S.pgn || toPgn(S.game), evals: rv.evals, depth: rv.depth, engine: rv.engine, savedAt: Date.now() });
      afterAnalysis(true);
    } catch (e) {
      S.analyzing = false;
      if (!S.cancelled) { console.error(e); P.coach.innerHTML = `<div class="analyzing">${mascotSVG('n', { mood: 'shock', size: 80 })}<b>${t('engine_failed')}</b><p class="muted">${esc(e.message || e)}</p><button class="btn btn-sm" data-a="reanalyze">${icon('refresh', 16)}${tr ? 'Tekrar dene' : 'Try again'}</button></div>`; }
    }
  }

  function libraryEntry() {
    const ti = gameTitle(S.game);
    return { id: S.id, white: ti.white, black: ti.black, whiteElo: ti.whiteElo, blackElo: ti.blackElo, result: ti.result, date: ti.date, tc: ti.timeControl, you: S.you, opening: S.rv && S.rv.opening ? S.rv.opening.name : '', acc: S.rv ? { w: S.rv.sides.w.accuracy, b: S.rv.sides.b.accuracy } : null, plies: S.game.moves.length, analyzedAt: Date.now(), tags: S.rv && S.you ? S.rv.sides[S.you].tags : {} };
  }

  function afterAnalysis(fresh) {
    if (S.you) computeOppProfile();
    if (fresh) {
      app.sound.play('xp');
      app.toast(t('analysis_done'), 'sparkle');
      const badges = ['first_review'];
      app.store.progress.reviews = (app.store.progress.reviews || 0) + 1;
      if (app.store.progress.reviews >= 5) badges.push('five_reviews');
      if (S.you && S.rv.records.some((r) => r.color === S.you && r.cls === 'brilliant')) badges.push('brilliant');
      app.reward(20, badges);
    }
    renderAll();
    goto(S.ply, false);
  }

  async function computeOppProfile() {
    const oppColor = S.you === 'w' ? 'b' : 'w';
    const oppName = S.names[oppColor];
    const profs = [profileFromReview(S.game, S.rv, oppColor)];
    for (const e of app.store.library) {
      if (e.id === S.id) continue;
      const c = e.white && e.white.toLowerCase() === oppName.toLowerCase() ? 'w' : e.black && e.black.toLowerCase() === oppName.toLowerCase() ? 'b' : null;
      if (!c) continue;
      const d = await app.store.getGame(e.id); if (!d || !d.evals) continue;
      const gg = parseGame(d.pgn); if (gg.positions.length !== d.evals.length) continue;
      profs.push(profileFromReview(gg, buildReview(gg, d.evals, {}), c));
    }
    S.oppProfile = mergeProfiles(profs);
    S.oppProfile.name = oppName;
    renderOpponent();
    if (!S.variation && !S.solve) renderCoach();
  }

  // ------------------------------------------------------------ navigation
  const rec = () => (S.rv && S.ply > 0 ? S.rv.records[S.ply - 1] : null);
  const fenAt = (ply) => S.game.positions[ply];

  function goto(ply, sound = true) {
    if (!S.game) return;
    endVariation(false); endSolve(false);
    ply = Math.max(0, Math.min(S.game.moves.length, ply));
    const forward = ply === S.ply + 1;
    S.ply = ply;
    S.showThreat = false;
    const mv = ply > 0 ? S.game.moves[ply - 1] : null;
    board.setPosition(fenAt(ply), { lastMove: mv ? { from: mv.from, to: mv.to } : null, animate: forward });
    if (sound && mv && forward) app.sound.forMove(mv);
    decorate();
    updateBars();
    updateEval();
    plyLabel.textContent = mv ? `${mv.moveNumber}${mv.color === 'w' ? '.' : '…'} ${mv.san}` : t('start');
    if (S.rv) graphEl.innerHTML = evalGraphSVG(S.rv, ply);
    renderCoach();
    markMove();
  }

  function decorate() {
    const r = rec();
    const arrows = [];
    if (r) {
      board.setBadge({ sq: r.to, cls: r.cls });
      if (r.best && r.best.uci !== r.uci && BAD.includes(r.cls)) arrows.push({ from: r.best.uci.slice(0, 2), to: r.best.uci.slice(2, 4), color: GREEN });
      if (S.showThreat && r.reply) arrows.push({ from: r.reply.uci.slice(0, 2), to: r.reply.uci.slice(2, 4), color: RED });
    } else board.setBadge(null);
    board.setArrows(arrows);
    board.setMarks([]);
  }

  function updateEval() {
    let wv = 0.5, label = '0.0';
    if (S.rv) { wv = S.rv.winSeries[S.ply]; const s = S.rv.records[S.ply - 1] ? S.rv.records[S.ply - 1].evalAfter : (S.rv.evals[0] && S.rv.evals[0].lines[0]); label = formatEval(s); }
    A.setEval(wv, label);
  }

  function updateBars() {
    if (!S.game) return;
    const ti = gameTitle(S.game);
    const ci = capturedInfo(fenAt(S.ply));
    const bar = (c, withTools) => playerBarHTML({
      name: c === 'w' ? ti.white : ti.black, elo: c === 'w' ? ti.whiteElo : ti.blackElo, color: c, you: S.you === c,
      caps: c === 'w' ? ci.lostB : ci.lostW, capColor: c === 'w' ? 'b' : 'w', adv: c === 'w' ? ci.diff : -ci.diff,
      acc: S.rv ? S.rv.sides[c].accuracy : null, medal: monogramSVG(c === 'w' ? ti.white : ti.black, { size: 30, color: c }),
      right: withTools ? `<div class="tools">${toolsHTML(app)}</div>` : ''
    });
    const top = S.orient === 'w' ? 'b' : 'w';
    A.top.innerHTML = bar(top, true);
    A.bottom.innerHTML = bar(top === 'w' ? 'b' : 'w', false);
  }

  function flip() {
    S.orient = S.orient === 'w' ? 'b' : 'w';
    board.setOrientation(S.orient);
    A.flipEval(S.orient === 'b');
    updateBars();
  }

  // ------------------------------------------------------------ rendering
  function renderAll() { renderCoach(); renderMoves(); renderReport(); renderOpponent(); }
  const ctx = () => ({ lang, you: S.you, names: S.names, records: S.rv.records, oppProfile: S.oppProfile });
  const skeleton = () => `<div class="skel-stack"><div class="skeleton" style="height:64px"></div><div class="skeleton" style="height:120px"></div><div class="skeleton" style="height:90px"></div></div>`;

  function renderCoach() {
    if (S.explore) return renderExplore();
    if (S.analyzing) {
      const p = S.progress || { done: 0, total: 1 };
      P.coach.innerHTML = `<div class="analyzing"><div class="avatar">${mascotSVG('n', { mood: 'think', size: 76 })}</div><div class="h3">${t('analyzing')}</div><div class="bar"><div style="width:${Math.round((p.done / p.total) * 100)}%"></div></div><div class="muted" data-sub style="font-size:13px">${esc(app.engine.name || t('engine_loading'))}</div><button class="btn btn-sm btn-ghost" data-a="cancel">${t('cancel')}</button></div>`;
      return;
    }
    if (!S.rv) { P.coach.innerHTML = S.game ? skeleton() : P.coach.innerHTML; return; }
    if (S.solve) return renderSolve();
    const vbar = varbarHTML();
    const r = rec();
    if (!r) {
      const ti = gameTitle(S.game);
      const sideTxt = S.you ? `${t('accuracy')}: <b>${S.rv.sides[S.you].accuracy}%</b> · ${esc(S.names[S.you === 'w' ? 'b' : 'w'])}: <b>${S.rv.sides[S.you === 'w' ? 'b' : 'w'].accuracy}%</b>` : `${esc(ti.white)} <b>${S.rv.sides.w.accuracy}%</b> · ${esc(ti.black)} <b>${S.rv.sides.b.accuracy}%</b>`;
      P.coach.innerHTML = `${vbar}<div class="coach"><div class="avatar">${mascotSVG('n', { mood: 'happy', size: 56 })}</div><div class="bubble"><div class="bubble-head">${t('coach_start_title')}</div><p>${t('coach_intro')}</p>${S.rv.opening ? `<p>${icon('book', 15, 'style="display:inline;vertical-align:-2px"')} <i>${esc(S.rv.opening.eco)} · ${esc(S.rv.opening.name)}</i></p>` : ''}<p>${sideTxt}</p>${timeControlLabel(ti.timeControl, lang) ? `<p class="muted">${esc(timeControlLabel(ti.timeControl, lang))}</p>` : ''}</div></div>
        <div class="coach-actions"><button class="btn btn-primary btn-block" data-go="1">${icon('playf', 16)}${tr ? 'İncelemeye başla' : 'Start review'}</button></div>
        <div class="sub-h">${t('key_moments')}</div>${keyMomentsHTML()}
        ${S.you ? `<div class="sub-h">${t('lessons_from')}</div>${gameLessons(S.rv, S.you, lang).map((l) => `<div class="lesson-card"><div class="li">${icon('bulb', 18)}</div><div><b>${esc(l.title)}</b><p>${esc(l.text)}</p></div></div>`).join('')}` : ''}`;
      return;
    }
    const ex = explainMove(r, ctx());
    const bad = BAD.includes(r.cls);
    const canSolve = r.best && r.best.uci !== r.uci;
    const showAlt = (bad && r.loss >= 0.03) || r.cls === 'brilliant' || r.cls === 'great';
    P.coach.innerHTML = `${vbar}<div class="coach"><div class="avatar">${mascotSVG('n', { mood: ex.mood, size: 56 })}</div><div class="bubble cls-${r.cls}">
        <div class="bubble-head">${clsBadge(r.cls, 24)}<span>${esc(r.moveNumber + (r.color === 'w' ? '.' : '…') + ' ' + r.san)} · ${CLASS_LABEL[lang][r.cls]}</span><span class="ev">${formatEval(r.evalAfter)}</span></div>
        ${ex.parts.map((p) => `<p>${p}</p>`).join('')}
        ${ex.tips.map((tp) => `<div class="tip">${icon('bulb', 16)}<span>${tp}</span></div>`).join('')}
      </div></div>
      <div class="coach-actions">
        ${canSolve ? `<button class="btn btn-sm btn-primary" data-a="solve">${icon('target', 16)}${t('find_best')}</button>` : ''}
        ${bad && r.reply ? `<button class="btn btn-sm ${S.showThreat ? 'btn-coral on' : ''}" data-a="threat">${icon('eye', 16)}${t('show_threat')}</button>` : ''}
        ${showAlt ? `<button class="btn btn-sm btn-tq ${S.altPly === r.ply ? 'on' : ''}" data-a="alt">${icon('layers', 16)}${t('alternatives')}</button>` : ''}
        <button class="btn btn-sm btn-ghost" data-a="play">${icon('swords', 16)}${t('play_from_here')}</button>
      </div>
      ${S.altPly === r.ply ? altHTML(r) : ''}
      <div class="sub-h">${tr ? 'Motorun önerdiği devamlar' : 'Engine lines'} <span class="faint" style="text-transform:none;letter-spacing:0">· ${esc(S.rv.engine || '')} d${r.depth}</span></div>
      <div class="lines">${r.alts.map((a, i) => `<div class="line-row" data-line="${i}" title="${t('watch_on_board')}"><span class="ev ${a.win >= 0.5 === (r.color === 'w') ? 'w' : 'b'}">${formatEval({ cp: a.cp, mate: a.mate })}</span><span class="mv"><b>${esc(a.pv[0] || '')}</b> ${esc(a.pv.slice(1, 7).join(' '))}</span>${icon('next', 16)}</div>`).join('')}</div>`;
  }

  function keyMomentsHTML() {
    const list = S.rv.keyMoments.map((p) => S.rv.records[p - 1]).filter(Boolean);
    if (!list.length) return `<p class="faint" style="padding:6px">—</p>`;
    return list.map((r) => `<div class="km" data-km="${r.ply}">${clsBadge(r.cls, 22)}<b>${r.moveNumber}${r.color === 'w' ? '.' : '…'} ${esc(r.san)}</b><span class="muted" style="font-size:13px">${CLASS_LABEL[lang][r.cls]}</span><span class="spacer"></span><span class="faint" style="font:600 12px var(--mono)">${formatEval(r.evalBefore)} → ${formatEval(r.evalAfter)}</span></div>`).join('');
  }

  function renderMoves() {
    if (!S.rv) { P.moves.innerHTML = S.analyzing || S.game ? skeleton() : ''; return; }
    const recs = S.rv.records;
    let html = '<div class="movelist">';
    const first = S.game.moves[0];
    if (first && first.color === 'b') html += `<div class="no">${first.moveNumber}.</div><div class="mv empty">…</div>`;
    for (const r of recs) {
      if (r.color === 'w') html += `<div class="no">${r.moveNumber}.</div>`;
      html += `<div class="mv" data-ply="${r.ply}">${clsBadge(r.cls, 17)}${esc(r.san)}</div>`;
    }
    P.moves.innerHTML = html + '</div>';
    markMove();
  }
  function markMove() {
    P.moves.querySelectorAll('.mv.cur').forEach((e) => e.classList.remove('cur'));
    const cur = P.moves.querySelector(`.mv[data-ply="${S.ply}"]`);
    if (cur) { cur.classList.add('cur'); if (A.current === 'moves') scrollCurMove(); }
  }
  function scrollCurMove() {
    const cur = P.moves.querySelector('.mv.cur'); if (!cur) return;
    const pane = P.moves, top = cur.offsetTop - pane.clientHeight / 2;
    pane.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
  }

  function renderReport() {
    if (!S.rv) { P.report.innerHTML = S.game ? skeleton() : ''; return; }
    const sw = S.rv.sides.w, sb = S.rv.sides.b, ti = gameTitle(S.game);
    const ph = (side, k) => side.phases[k] ? clsBadge(side.phases[k].grade, 22) : '<span class="faint">—</span>';
    P.report.innerHTML = `
      <div class="report-players">
        <div class="rp">${monogramSVG(ti.white, { size: 46, color: 'w' })}<div class="nm">${esc(ti.white)}</div><div class="acc">${sw.accuracy}<small>%</small></div><span class="chip">${t('acpl')}: ${sw.acpl}</span></div>
        <div class="rp">${monogramSVG(ti.black, { size: 46, color: 'b' })}<div class="nm">${esc(ti.black)}</div><div class="acc">${sb.accuracy}<small>%</small></div><span class="chip">${t('acpl')}: ${sb.acpl}</span></div>
      </div>
      <div class="sub-h">${t('classification')}</div>
      <table class="cls-table">${ORDER.map((c) => `<tr><td>${sw.counts[c] || 0}</td><td class="lab">${clsBadge(c, 20)}${CLASS_LABEL[lang][c]}</td><td>${sb.counts[c] || 0}</td></tr>`).join('')}</table>
      <div class="sub-h">${t('phase_perf')}</div>
      ${['opening', 'middlegame', 'endgame'].map((k) => `<div class="phase-row"><span>${t(k)}</span>${ph(sw, k)}${ph(sb, k)}</div>`).join('')}
      ${S.rv.opening ? `<div class="sub-h">${t('opening')}</div><p><b>${esc(S.rv.opening.eco)}</b> · ${esc(S.rv.opening.name)}</p>` : ''}
      <div class="sub-h">${t('key_moments')}</div>${keyMomentsHTML()}
      ${S.you ? `<div class="sub-h">${t('lessons_from')}</div>${gameLessons(S.rv, S.you, lang).map((l) => `<div class="lesson-card"><div class="li">${icon('bulb', 18)}</div><div><b>${esc(l.title)}</b><p>${esc(l.text)}</p><a href="#/train" style="font-size:13px;font-weight:700">${t('open_lesson')} →</a></div></div>`).join('')}` : ''}
      <div class="sub-h">${t('share_title')}</div>
      <div class="coach-actions"><button class="btn btn-sm" data-a="share">${icon('share', 16)}${t('share_link')}</button><button class="btn btn-sm btn-ghost" data-a="copypgn">${icon('paste', 16)}${t('copy_pgn')}</button></div>`;
  }

  function renderOpponent() {
    if (!S.rv) { P.opponent.innerHTML = S.game ? skeleton() : ''; return; }
    const sides = S.you ? [S.you === 'w' ? 'b' : 'w'] : ['w', 'b'];
    let html = '';
    for (const c of sides) {
      const p = S.you && S.oppProfile ? S.oppProfile : profileFromReview(S.game, S.rv, c);
      const L = LABEL_TEXT[lang];
      const m = p.metrics;
      const bar = (k, v) => `<div class="metric"><span>${t(k)}</span><b>${v == null ? '—' : Math.round(v * 100) + '%'}</b><div class="mbar"><div style="width:${Math.round((v || 0) * 100)}%"></div></div></div>`;
      html += `<div class="opp-card"><div class="av">${monogramSVG(p.name, { size: 56, color: c })}</div><div style="min-width:0"><div class="h3">${esc(p.name)}</div><div class="muted" style="font-size:13px">${p.elo ? p.elo + ' · ' : ''}${t('games_vs', { n: m.games })}</div><div class="label-chips">${p.labels.map((l) => `<span class="chip tq" title="${esc(L[l.key][1])}">${esc(L[l.key][0])} · ${esc(l.stat)}</span>`).join('')}</div></div></div>
        <div style="margin-top:10px">${p.labels.map((l) => `<p class="muted" style="font-size:13.5px;margin:4px 2px">• <b>${esc(L[l.key][0])}:</b> ${esc(L[l.key][1])}</p>`).join('')}</div>
        <div class="sub-h">${t('opp_profile')}</div>
        ${bar('m_accuracy', (m.accuracy || 0) / 100)}${bar('m_checks', m.checksRate)}${bar('m_forcing', m.forcingRate)}${bar('m_kingzone', m.kingPressure)}${bar('m_punish', m.punishRate)}
        ${S.you ? `<div class="sub-h">${t('how_to_play')}</div>${adviceAgainst(p, lang).map((a) => `<div class="advice">${icon('check', 16)}<span>${esc(a)}</span></div>`).join('')}<button class="btn btn-coral btn-block" style="margin-top:8px" data-a="clone">${icon('bot', 18)}${t('play_clone')}</button>` : ''}`;
    }
    P.opponent.innerHTML = html;
  }

  // ------------------------------------------------------------ variation player (never plays by itself)
  function startVariation(fen0, steps, o = {}) {
    endSolve(false);
    stopAuto();
    if (!steps.length) return;
    S.variation = { fen0, steps, i: Math.max(1, Math.min(steps.length, o.i || 1)), kind: o.kind || 'line', label: o.label || t('var_line') };
    showVar();
    if (A.mode === 'stack' && A.current !== 'coach') A.show('coach');
    P.coach.scrollTo({ top: 0, behavior: 'smooth' });
  }
  function showVar(animate = true) {
    const V = S.variation; if (!V) return;
    const st = V.steps[V.i - 1];
    board.setBadge(null);
    board.setPosition(st ? st.fen : V.fen0, { lastMove: st ? { from: st.from, to: st.to } : null, animate });
    board.setArrows(st ? [{ from: st.from, to: st.to, color: V.kind === 'threat' ? RED : V.kind === 'clone' ? '#C0563B' : GREEN, opacity: 0.6 }] : []);
    board.setMarks([]);
    if (st && animate) app.sound.forMove({ san: st.san, captured: st.captured || /x/.test(st.san), flags: st.flags || '', promotion: st.promotion });
    plyLabel.textContent = `${V.label} · ${V.i}/${V.steps.length}`;
    renderCoach();
  }
  function stepVar(d) {
    const V = S.variation; if (!V) return;
    const ni = Math.max(0, Math.min(V.steps.length, V.i + d));
    if (ni === V.i) return;
    V.i = ni; showVar(d > 0);
  }
  function endVariation(restore) {
    if (!S.variation) return;
    S.variation = null;
    stopAuto();
    if (restore) {
      const mv = S.ply > 0 ? S.game.moves[S.ply - 1] : null;
      board.setPosition(fenAt(S.ply), { lastMove: mv ? { from: mv.from, to: mv.to } : null, animate: false });
      decorate();
      plyLabel.textContent = mv ? `${mv.moveNumber}${mv.color === 'w' ? '.' : '…'} ${mv.san}` : t('start');
      renderCoach();
    }
  }
  function varbarHTML() {
    const V = S.variation; if (!V) return '';
    const first = V.steps[0];
    let no = 0, col = 'w';
    try { const p = V.fen0.split(' '); col = p[1]; no = +p[5] || 1; } catch (e) { no = 1; }
    let seq = '';
    V.steps.forEach((s, j) => {
      if (col === 'w') seq += `<span class="n">${no}.</span>`; else if (j === 0) seq += `<span class="n">${no}…</span>`;
      seq += `<span class="${j === V.i - 1 ? 'cur' : ''}" data-vj="${j + 1}"><b>${esc(s.san)}</b></span>`;
      if (col === 'b') no++; col = col === 'w' ? 'b' : 'w';
    });
    return `<div class="varbar ${V.kind === 'threat' ? 'threat' : ''}"><div class="vtitle">${icon(V.kind === 'threat' ? 'eye' : 'layers', 16)}<b>${esc(V.label)}</b><span class="faint">${V.i}/${V.steps.length}</span></div>
      <div class="seq">${seq}</div>
      <div class="vctrl"><button data-v="prev" title="◀">${icon('prev', 18)}</button><button data-v="next" title="▶">${icon('next', 18)}</button><button data-v="auto" title="${t('autoplay')}">${icon(S.auto ? 'pause' : 'playf', 16)}</button><button class="back" data-v="exit">${icon('close', 16)}<span>${t('back_to_game')}</span></button></div></div>`;
  }

  // ------------------------------------------------------------ solve mode ("find the best move")
  function startSolve(r) {
    endVariation(false);
    stopAuto();
    S.solve = { r, tries: 0, solved: false, revealed: false, hint: false, msg: null };
    board.setPosition(r.fenBefore, { animate: false });
    board.setBadge(null); board.setArrows([]); board.setMarks([]);
    board.setInteractive(true, r.color);
    plyLabel.textContent = `${t('find_best')} · ${r.moveNumber}${r.color === 'w' ? '.' : '…'}`;
    if (A.mode === 'stack' && A.current !== 'coach') A.show('coach');
    renderCoach();
    P.coach.scrollTo({ top: 0, behavior: 'smooth' });
  }
  function endSolve(restore) {
    if (!S.solve) return;
    S.solve = null;
    board.setInteractive(false);
    if (restore) goto(S.ply, false);
  }
  function renderSolve() {
    const R = S.solve, r = R.r;
    const side = r.color === 'w' ? t('white') : t('black');
    const mood = R.solved ? 'wow' : R.msg && R.msg.kind === 'bad' ? 'worried' : 'think';
    const bestSan = chip(r.best.san, r.best.uci, r.fenBefore);
    P.coach.innerHTML = `<div class="solve-box"><div class="coach"><div class="avatar">${mascotSVG('n', { mood, size: 56 })}</div><div class="bubble"><div class="bubble-head">${icon('target', 18)}${t('find_best')} · ${r.moveNumber}${r.color === 'w' ? '.' : '…'}</div>
      <p>${R.msg ? R.msg.html : t('solve_prompt', { side })}</p>
      ${R.revealed && !R.solved ? `<p>${t('solution_is', { san: bestSan })} ${explainMove({ ...r, cls: 'mistake' }, ctx()).parts.slice(1, 2).join(' ')}</p>` : ''}</div></div>
      <div class="coach-actions">
        ${R.solved || R.revealed ? `<button class="btn btn-sm btn-ok" data-s="line">${icon('next', 16)}${t('step_line')}</button>` : `<button class="btn btn-sm" data-s="hint">${icon('bulb', 16)}${t('hint')}</button><button class="btn btn-sm btn-ghost" data-s="reveal">${icon('eye', 16)}${t('show_solution')}</button>`}
        <button class="btn btn-sm btn-ghost" data-s="exit">${icon('close', 16)}${t('back_to_game')}</button>
      </div></div>`;
  }

  async function onBoardMove(m) {
    if (S.explore) return exploreMove(m);
    if (!S.solve || S.solve.solved) return false;
    const R = S.solve, r = R.r;
    const c = new Chess(r.fenBefore);
    let mv; try { mv = c.move(m); } catch (e) { return false; }
    if (!mv) return false;
    board.setPosition(c.fen(), { lastMove: { from: mv.from, to: mv.to }, animate: false });
    app.sound.forMove(mv);
    const uci = mv.from + mv.to + (mv.promotion || '');
    const bestWin = r.winBefore;
    const alt = r.alts.find((a) => a.uci === uci);
    let win = alt ? alt.win : null;
    if (win == null) {
      try {
        const ev = await evaluatePosition(app.engine, c.fen(), { depth: 12, multipv: 1, priority: true });
        const s = ev.terminal || ev.best;
        win = r.color === 'w' ? winWhite(s) : 1 - winWhite(s);
      } catch (e) { win = 0; }
    }
    if (S.solve !== R) return true;
    R.tries++;
    const sanC = chip(mv.san, uci, r.fenBefore);
    if (win >= bestWin - 0.03) {
      R.solved = true;
      R.msg = { kind: 'ok', html: t('retry_correct', { san: sanC }) };
      board.flash(mv.to, 'good'); app.sound.play('correct');
      app.reward(R.tries === 1 && !R.hint ? 15 : 8, ['retry']);
      board.setInteractive(false);
    } else if (win > r.winAfter + 0.05 && r.color === S.you) {
      R.msg = { kind: 'ok', html: t('retry_ok', { san: sanC }) };
      board.flash(mv.to, 'hint'); app.sound.play('tap');
      setTimeout(() => { if (S.solve === R) board.setPosition(r.fenBefore, { animate: true }); }, 900);
    } else {
      R.msg = { kind: 'bad', html: t('retry_wrong', { san: sanC }) };
      board.flash(mv.to, 'wrong'); app.sound.play('wrong');
      setTimeout(() => { if (S.solve === R) board.setPosition(r.fenBefore, { animate: true }); }, 900);
    }
    renderCoach();
    return true;
  }

  // ------------------------------------------------------------ alternative endings (inline, on the main board)
  function altData(r) {
    let d = S.alts.get(r.ply);
    if (d) return d;
    const you = r.color;
    const engine = stepsFromUci(r.fenBefore, r.best.pvUci.slice(0, 10));
    const game = S.game.moves.slice(r.ply - 1, r.ply + 9).map((m) => ({ fen: m.fenAfter, san: m.san, from: m.from, to: m.to, color: m.color }));
    const lastR = S.rv.records[Math.min(S.rv.records.length, r.ply + 9) - 1];
    d = { you, engine, engineOut: formatEval(r.best.score), game, gameOut: formatEval(lastR ? lastR.evalAfter : r.evalAfter), clone: [], cloneState: 'idle', cloneOut: '' };
    S.alts.set(r.ply, d);
    return d;
  }
  function runClone(r) {
    const d = altData(r);
    if (d.cloneState === 'running' || d.cloneState === 'done') return;
    d.cloneState = 'running'; d.clone = [];
    const prof = S.oppProfile || profileFromReview(S.game, S.rv, r.color === 'w' ? 'b' : 'w');
    const token = (d.token = {});
    simulateEnding(app.engine, r.fenBefore, r.best.uci, {
      you: r.color, profile: prof, plies: 9, seed: r.ply * 31 + 7,
      isCancelled: () => d.token !== token,
      onStep: (st, all) => { if (d.token !== token) return; d.clone = all.slice(); refreshAlt(r); }
    }).then((steps) => {
      if (d.token !== token) return;
      d.clone = steps.slice(); d.cloneOut = steps.result || formatEval(steps.final); d.cloneState = 'done';
      refreshAlt(r);
    }).catch((e) => { console.warn(e); if (d.token !== token) return; d.cloneState = 'error'; refreshAlt(r); });
  }
  function refreshAlt(r) {
    if (S.altPly !== r.ply || S.ply !== r.ply || S.solve) return;
    const box = P.coach.querySelector('.alt-box');
    if (box) box.outerHTML = altHTML(r); else renderCoach();
  }
  function seqHTML(steps, fen0, k) {
    let no = 1, col = 'w';
    try { const p = fen0.split(' '); col = p[1]; no = +p[5] || 1; } catch (e) { /* default */ }
    let out = '';
    steps.forEach((s, j) => { if (col === 'w') out += `<span class="n">${no}.</span>`; else if (j === 0) out += `<span class="n">${no}…</span>`; out += `<span class="s" data-alt="${k}" data-j="${j + 1}">${esc(s.san)}</span> `; if (col === 'b') no++; col = col === 'w' ? 'b' : 'w'; });
    return out;
  }
  function altHTML(r) {
    const d = altData(r);
    const oppName = S.names[r.color === 'w' ? 'b' : 'w'];
    const prof = S.oppProfile;
    const cloneBody = d.cloneState === 'error'
      ? `<p class="muted">${t('sim_failed')}</p><button class="btn btn-sm" data-a="clone-retry">${icon('refresh', 15)}${t('retry_sim')}</button>`
      : `<div class="seq">${seqHTML(d.clone, r.fenBefore, 'clone')}${d.cloneState === 'running' ? `<span class="sim">${icon('bot', 14)}${t('simulating')}</span>` : ''}</div>`;
    return `<div class="alt-box"><div class="alt-head">${icon('layers', 17)}<b>${t('alt_title')}</b><span class="muted">${t('alt_sub', { move: `<b>${esc(r.san)}</b>`, best: `<b>${esc(r.best.san)}</b>` })}</span></div>
      <div class="altc"><div class="altc-h"><span class="dot g"></span><b>${t('alt_engine')}</b><span class="out">${esc(d.engineOut)}</span></div><div class="desc">${t('alt_engine_d')}</div><div class="seq">${seqHTML(d.engine, r.fenBefore, 'engine')}</div><button class="btn btn-sm btn-ok" data-a="alt-view" data-k="engine">${icon('next', 15)}${t('watch_on_board')}</button></div>
      <div class="altc hl"><div class="altc-h"><span class="dot c"></span><b>${t('alt_clone', { name: esc(oppName) })}</b><span class="out">${esc(d.cloneOut || '')}</span></div><div class="desc">${t('alt_clone_d')}${prof && prof.labels.length ? ' · ' + prof.labels.map((l) => esc(LABEL_TEXT[lang][l.key][0])).join(', ') : ''}</div>${cloneBody}
        <div class="row-btns"><button class="btn btn-sm btn-coral" data-a="alt-view" data-k="clone" ${d.clone.length ? '' : 'disabled'}>${icon('next', 15)}${t('watch_on_board')}</button><button class="btn btn-sm btn-ghost" data-a="play">${icon('swords', 15)}${t('try_yourself')}</button></div></div>
      <div class="altc"><div class="altc-h"><span class="dot r"></span><b>${t('alt_game')}</b><span class="out">${esc(d.gameOut)}</span></div><div class="desc">${t('alt_game_d')}</div><div class="seq">${seqHTML(d.game, r.fenBefore, 'game')}</div><button class="btn btn-sm" data-a="alt-view" data-k="game">${icon('next', 15)}${t('watch_on_board')}</button></div>
    </div>`;
  }
  function viewAlt(r, k, j = 1) {
    const d = altData(r);
    const steps = d[k];
    if (!steps || !steps.length) return;
    const label = k === 'engine' ? t('alt_engine') : k === 'clone' ? t('alt_clone', { name: S.names[r.color === 'w' ? 'b' : 'w'] }) : t('alt_game');
    startVariation(r.fenBefore, steps, { kind: k === 'clone' ? 'clone' : 'line', label, i: j });
  }

  // ------------------------------------------------------------ explore mode (FEN)
  async function startExplore(fen) {
    S.explore = { fen, history: [fen], ev: null };
    S.names = { w: t('white'), b: t('black') };
    A.el.classList.add('single');
    board.setPosition(fen, { animate: false });
    board.setInteractive(true, 'both');
    A.top.innerHTML = `<span class="pn">${tr ? 'Konum analizi' : 'Position analysis'}</span><span class="right"><div class="tools">${toolsHTML(app)}</div></span>`;
    A.bottom.innerHTML = '';
    A.setTitle(tr ? 'Konum analizi' : 'Position analysis');
    exploreEval();
  }
  async function exploreEval() {
    const fen = S.explore.fen;
    S.explore.ev = null;
    renderExplore();
    try {
      const ev = await evaluatePosition(app.engine, fen, { depth: 16, multipv: 3, priority: true });
      if (!S.explore || S.explore.fen !== fen) return;
      S.explore.ev = ev;
      const wv = winWhite(ev.terminal || ev.best);
      A.setEval(wv, formatEval(ev.terminal || ev.best));
      if (ev.lines[0]) board.setArrows([{ from: ev.lines[0].uci.slice(0, 2), to: ev.lines[0].uci.slice(2, 4), color: GREEN }]);
      renderExplore();
    } catch (e) { console.warn(e); }
  }
  function renderExplore() {
    const X = S.explore; const fen = X.fen; const ev = X.ev;
    if (!ev) { P.coach.innerHTML = `<div class="analyzing"><div class="avatar">${mascotSVG('n', { mood: 'think', size: 70 })}</div><div class="muted">${t('analyzing')}</div></div>`; return; }
    const turn = fen.split(' ')[1];
    const lines = ev.lines;
    const best = lines.length ? chip(uciLineToSan(fen, [lines[0].uci])[0], lines[0].uci, fen) : '';
    P.coach.innerHTML = `<div class="coach"><div class="avatar">${mascotSVG('n', { mood: 'calm', size: 56 })}</div><div class="bubble"><div class="bubble-head">${t('eval')}<span class="ev">${formatEval(ev.terminal || ev.best)}</span></div><p>${lines.length ? (tr ? `${turn === 'w' ? 'Beyaz' : 'Siyah'} için en iyi hamle ${best}.` : `Best for ${turn === 'w' ? 'White' : 'Black'}: ${best}.`) : ''}</p><p class="muted">${tr ? 'Tahtada hamle yaparak konumu keşfedebilirsin.' : 'Make moves on the board to explore.'}</p></div></div>
      <div class="lines">${lines.map((l, i) => `<div class="line-row" data-xline="${i}"><span class="ev ${winWhite(l) >= 0.5 ? 'w' : 'b'}">${formatEval(l)}</span><span class="mv"><b>${esc(uciLineToSan(fen, l.pv, 1)[0] || '')}</b> ${esc(uciLineToSan(fen, l.pv, 8).slice(1).join(' '))}</span>${icon('next', 16)}</div>`).join('')}</div>
      <div class="coach-actions"><button class="btn btn-sm" data-a="x-undo">${icon('undo', 16)}${t('takeback')}</button></div>`;
  }
  function exploreMove(m) {
    const c = new Chess(S.explore.fen);
    let mv; try { mv = c.move(m); } catch (e) { return false; }
    if (!mv) return false;
    S.explore.fen = c.fen(); S.explore.history.push(c.fen());
    board.setPosition(c.fen(), { lastMove: { from: mv.from, to: mv.to }, animate: false });
    app.sound.forMove(mv);
    exploreEval();
    return true;
  }

  // ------------------------------------------------------------ chips in coach text → line on the board
  function chipLine(c) {
    const chips = [...c.parentElement.querySelectorAll('b.san')];
    const start = chips.indexOf(c);
    let base = null, b0 = start;
    for (let i = start; i >= 0; i--) { if (chips[i].dataset.fen) { base = chips[i].dataset.fen; b0 = i; break; } }
    if (!base) return null;
    const ucis = [];
    for (let i = b0; i < chips.length; i++) { if (i > b0 && chips[i].dataset.fen) break; if (chips[i].dataset.uci) ucis.push(chips[i].dataset.uci); }
    return { base, ucis, at: start - b0 + 1 };
  }

  // ------------------------------------------------------------ ONE delegated listener for the panel
  A.panel.addEventListener('click', (e) => {
    const el = e.target.closest('[data-a],[data-go],[data-km],[data-line],[data-xline],[data-ply],[data-v],[data-vj],[data-s],[data-alt],[data-act],b.san,[data-graph]');
    if (!el || !A.panel.contains(el)) return;
    if (el.disabled) return;
    const r = rec();
    if (el.matches('[data-graph]')) { if (!S.rv) return; const rc = el.getBoundingClientRect(); goto(Math.round(((e.clientX - rc.left) / rc.width) * S.game.moves.length)); return; }
    if (el.matches('[data-act]')) return act(el.dataset.act);
    if (el.matches('[data-go]')) return goto(+el.dataset.go);
    if (el.matches('[data-km]')) { A.show('coach'); return goto(+el.dataset.km); }
    if (el.matches('[data-ply]')) return goto(+el.dataset.ply);
    if (el.matches('[data-v]')) {
      const k = el.dataset.v;
      if (k === 'prev') stepVar(-1); else if (k === 'next') stepVar(1); else if (k === 'exit') endVariation(true);
      else if (k === 'auto') { if (S.auto) stopAuto(); else startAuto(); renderCoach(); }
      return;
    }
    if (el.matches('[data-vj]')) { if (S.variation) { S.variation.i = +el.dataset.vj; showVar(false); } return; }
    if (el.matches('[data-line]')) { if (!r) return; const a = r.alts[+el.dataset.line]; if (a) startVariation(r.fenBefore, stepsFromUci(r.fenBefore, a.pvUci), { label: `${t('var_engine')} ${+el.dataset.line + 1}` }); return; }
    if (el.matches('[data-xline]')) { const l = S.explore.ev.lines[+el.dataset.xline]; board.setArrows([{ from: l.uci.slice(0, 2), to: l.uci.slice(2, 4), color: BLUE }]); return; }
    if (el.matches('[data-alt]')) { if (r) viewAlt(r, el.dataset.alt, +el.dataset.j); return; }
    if (el.matches('b.san')) {
      const L = chipLine(el); if (!L) return;
      const steps = stepsFromUci(L.base, L.ucis);
      if (steps.length) startVariation(L.base, steps, { label: t('var_line'), i: L.at });
      return;
    }
    if (el.matches('[data-s]')) {
      const R = S.solve; if (!R) return;
      const k = el.dataset.s, rr = R.r;
      if (k === 'hint') { R.hint = true; board.setMarks([{ sq: rr.best.uci.slice(0, 2), kind: 'hint' }]); R.msg = { kind: 'hint', html: t('retry_hint', { hint: tr ? 'işaretli taşı oynat.' : 'move the highlighted piece.' }) }; renderCoach(); }
      if (k === 'reveal') { R.revealed = true; board.setInteractive(false); board.setArrows([{ from: rr.best.uci.slice(0, 2), to: rr.best.uci.slice(2, 4), color: GREEN }]); renderCoach(); }
      if (k === 'line') { const steps = stepsFromUci(rr.fenBefore, rr.best.pvUci.slice(0, 10)); S.solve = null; board.setInteractive(false); startVariation(rr.fenBefore, steps, { label: t('var_engine'), i: 1 }); }
      if (k === 'exit') endSolve(true);
      return;
    }
    const a = el.dataset.a;
    if (a === 'cancel') { S.cancelled = true; app.engine.cancelAll(); app.nav(''); }
    if (a === 'reanalyze') { S.cancelled = false; runAnalysis(); }
    if (a === 'solve' && r) startSolve(r);
    if (a === 'threat' && r) { S.showThreat = !S.showThreat; decorate(); renderCoach(); }
    if (a === 'alt' && r) { if (S.altPly === r.ply) S.altPly = null; else { S.altPly = r.ply; runClone(r); } renderCoach(); if (S.altPly) { const box = P.coach.querySelector('.alt-box'); if (box) box.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } }
    if (a === 'clone-retry' && r) { const d = altData(r); d.cloneState = 'idle'; runClone(r); refreshAlt(r); }
    if (a === 'alt-view' && r) viewAlt(r, el.dataset.k, 1);
    if (a === 'play') { const base = r || { fenBefore: fenAt(S.ply), color: S.game.positions[S.ply].split(' ')[1] }; app.nav('play/' + encodeURIComponent(JSON.stringify({ fen: base.fenBefore, you: S.you || base.color, opp: S.oppProfile ? S.oppProfile.name : null }))); }
    if (a === 'clone') app.nav('play/' + encodeURIComponent(JSON.stringify({ opp: S.oppProfile ? S.oppProfile.name : S.names[S.you === 'w' ? 'b' : 'w'], you: S.you })));
    if (a === 'x-undo' && S.explore && S.explore.history.length > 1) { S.explore.history.pop(); S.explore.fen = S.explore.history[S.explore.history.length - 1]; board.setPosition(S.explore.fen, { animate: true }); exploreEval(); }
    if (a === 'share') shareGame();
    if (a === 'copypgn') copyText(S.pgn || toPgn(S.game), t('copied'));
  });
  A.panel.addEventListener('mouseover', (e) => {
    const c = e.target.closest('b.san'); if (!c || S.variation || S.solve) return;
    const u = c.dataset.uci; if (u && c.dataset.fen) board.setArrows([{ from: u.slice(0, 2), to: u.slice(2, 4), color: BLUE }]);
  });
  A.panel.addEventListener('mouseout', (e) => { if (e.target.closest('b.san') && !S.variation && !S.solve && !S.explore) decorate(); });

  // ------------------------------------------------------------ navigation actions
  function act(a) {
    if (!S.game) return;
    if (a !== 'auto') stopAuto();
    if (S.variation && (a === 'prev' || a === 'next')) return stepVar(a === 'next' ? 1 : -1);
    if (S.variation && (a === 'first' || a === 'last')) { S.variation.i = a === 'first' ? 0 : S.variation.steps.length; return showVar(false); }
    if (S.solve && a !== 'mistake' && a !== 'auto') endSolve(false);
    if (a === 'first') goto(0);
    if (a === 'prev') goto(S.ply - 1);
    if (a === 'next') goto(S.ply + 1);
    if (a === 'last') goto(S.game.moves.length);
    if (a === 'mistake' && S.rv) {
      const list = S.rv.records.filter((r) => (!S.you || r.color === S.you) && BAD.includes(r.cls));
      const nx = list.find((r) => r.ply > S.ply) || list[0];
      if (nx) { A.show('coach'); goto(nx.ply); }
    }
    if (a === 'auto') { if (S.auto) stopAuto(); else startAuto(); }
  }
  function startAuto() {
    stopAuto();
    S.auto = setInterval(() => {
      if (S.variation) { if (S.variation.i >= S.variation.steps.length) { stopAuto(); renderCoach(); } else stepVar(1); return; }
      if (S.ply >= S.game.moves.length) stopAuto(); else goto(S.ply + 1);
    }, 1300);
    const b = A.panel.querySelector('[data-act=auto]'); if (b) b.innerHTML = icon('pause');
  }
  function stopAuto() {
    if (!S.auto) return;
    clearInterval(S.auto); S.auto = null;
    const b = A.panel.querySelector('[data-act=auto]'); if (b) b.innerHTML = icon('playf');
  }

  const key = (e) => {
    if (/input|textarea|select/i.test(document.activeElement.tagName) || document.querySelector('.overlay')) return;
    if (e.key === 'ArrowRight') { e.preventDefault(); act('next'); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); act('prev'); }
    if (e.key === 'Home') act('first');
    if (e.key === 'End') act('last');
    if (e.key === 'f') flip();
    if (e.key === 'Escape') { if (S.variation) endVariation(true); else if (S.solve) endSolve(true); }
  };
  document.addEventListener('keydown', key);

  // ------------------------------------------------------------ share
  async function shareGame() {
    const pgn = S.pgn || toPgn(S.game);
    let url = null;
    if (app.cloud && app.cloud.enabled && app.cloud.user) {
      try { const id = await app.cloud.shareGame(gameTitle(S.game), pgn); url = `${location.origin}${location.pathname}#/review/s:${id}`; } catch (e) { console.warn(e); }
    }
    if (!url) { const { encodeShared } = await import('../core/share.js'); url = `${location.origin}${location.pathname}#/review/pgn:${encodeShared(pgn)}`; }
    if (navigator.share && /Android|iPhone|iPad/i.test(navigator.userAgent)) { try { await navigator.share({ title: 'Hamle', url }); return; } catch (e) { /* fall back to copy */ } }
    copyText(url, t('link_copied'));
  }
  function copyText(text, msg) {
    const done = () => app.toast(msg, 'check');
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(text).then(done, () => fallback());
    else fallback();
    function fallback() { const ta = h(`<textarea style="position:fixed;opacity:0"></textarea>`); ta.value = text; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); done(); } catch (e) { app.modal(t('share_title'), `<textarea class="input" style="width:100%;height:120px">${esc(text)}</textarea>`); } ta.remove(); }
  }

  function toPgn(g) {
    const hd = Object.entries(g.headers).map(([k, v]) => `[${k} "${v}"]`).join('\n');
    let mv = '';
    g.moves.forEach((m) => { if (m.color === 'w') mv += m.moveNumber + '. '; mv += m.san + ' '; });
    return hd + '\n\n' + mv + (g.result || '*');
  }

  renderAll();
  return {
    destroy() {
      S.cancelled = S.analyzing; if (S.analyzing) app.engine.cancelAll();
      for (const d of S.alts.values()) d.token = null;
      stopAuto(); document.removeEventListener('keydown', key); board.destroy(); A.destroy();
    }
  };
}
