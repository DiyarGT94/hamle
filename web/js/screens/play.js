/* Play: an opponent clone that imitates a scouted player, with live coaching on every move. */
import { Chess } from '../../vendor/chess.min.js';
import { h, esc, sleep, confetti } from '../core/util.js';
import { t } from '../core/i18n.js';
import { icon, clsBadge } from '../ui/icons.js';
import { mascotSVG, monogramSVG } from '../ui/mascots.js';
import { createArena, toolsHTML, bindTools, playerBarHTML } from '../ui/arena.js';
import { BoardView } from '../ui/boardview.js';
import { START_FEN, parseGame } from '../chess/pgn.js';
import { evaluatePosition, buildReview } from '../analysis/review.js';
import { winWhite, baseClass } from '../analysis/classify.js';
import { cloneMove } from '../analysis/clone.js';
import { profileFromReview, mergeProfiles, LABEL_TEXT } from '../analysis/profile.js';
import { formatEval, CLASS_LABEL, chip } from '../analysis/coach.js';
import { describeMove, uciLineToSan } from '../chess/board-utils.js';

const PRESETS = [
  { key: 'club', name: () => t('generic_club'), style: { aggression: 0.45, checkLove: 0.35, accuracy: 72 }, labels: [{ key: 'balanced', stat: '72%' }] },
  { key: 'master', name: () => t('generic_master'), style: { aggression: 0.5, checkLove: 0.4, accuracy: 90 }, labels: [{ key: 'solid', stat: '90%' }] },
  { key: 'sf', name: () => t('full_strength'), style: { aggression: 0.3, checkLove: 0.2, accuracy: 99.5 }, labels: [{ key: 'tactician', stat: '100%' }] }
];

async function opponentProfiles(app) {
  const byName = new Map();
  for (const e of app.store.library) {
    if (!e.you) continue;
    const c = e.you === 'w' ? 'b' : 'w';
    const name = c === 'w' ? e.white : e.black;
    if (!name) continue;
    if (!byName.has(name.toLowerCase())) byName.set(name.toLowerCase(), { name, ids: [] });
    byName.get(name.toLowerCase()).ids.push([e.id, c]);
  }
  const out = [];
  for (const { name, ids } of byName.values()) {
    const profs = [];
    for (const [id, c] of ids.slice(0, 6)) {
      const d = await app.store.getGame(id); if (!d || !d.evals) continue;
      const g = parseGame(d.pgn); if (g.positions.length !== d.evals.length) continue;
      profs.push(profileFromReview(g, buildReview(g, d.evals, {}), c));
    }
    if (profs.length) { const p = mergeProfiles(profs); p.name = name; out.push(p); }
  }
  return out;
}

export function mount(app, root, params) {
  const lang = app.lang;
  let P = {};
  try { P = params ? JSON.parse(decodeURIComponent(params)) : {}; } catch (e) { P = {}; }
  const S = { profiles: [], opp: null, you: P.you || 'w', startFen: P.fen || START_FEN, game: null, busy: false, feed: [], pre: null, over: false, history: [] };

  const A = createArena(app, root, { tabs: [], evalBar: false, panelW: 400, foot: '<div class="navbar play-nav" data-nb></div>' });
  A.el.classList.add('single');
  A.setTitle(t('nav_play'));
  const side = A.pane('main');
  const nb = A.panel.querySelector('[data-nb]');
  A.el.querySelector('[data-tools]').innerHTML = toolsHTML(app);
  bindTools(app, A.el, { flip: () => { board.setOrientation(board.opts.orientation === 'w' ? 'b' : 'w'); strips(); } });
  const $ = (s) => A.el.querySelector(s);
  const board = new BoardView(app, A.stageEl, { orientation: S.you, interactive: false, movable: S.you, onMove: (m) => userMove(m) });
  board.setPosition(S.startFen, { animate: false });

  // ---------------------------------------------------------------- setup
  async function setup() {
    nb.innerHTML = '';
    side.innerHTML = `<div class="analyzing"><div class="skeleton" style="width:100%;height:160px"></div></div>`;
    S.profiles = await opponentProfiles(app);
    if (P.opp) S.opp = S.profiles.find((p) => p.name.toLowerCase() === String(P.opp).toLowerCase()) || null;
    if (!S.opp) S.opp = S.profiles[0] || { ...PRESETS[0], name: PRESETS[0].name() };
    renderSetup();
    if (P.fen || P.opp) start();
  }

  function renderSetup() {
    const opts = S.profiles.map((p) => ({ id: 'p:' + p.name, name: p.name, sub: p.labels.map((l) => LABEL_TEXT[lang][l.key][0]).join(' · ') + (p.metrics ? ` · ${Math.round(p.metrics.accuracy || 0)}%` : ''), p }))
      .concat(PRESETS.map((x) => ({ id: 'x:' + x.key, name: x.name(), sub: LABEL_TEXT[lang][x.labels[0].key][0], p: { ...x, name: x.name() } })));
    side.innerHTML = `<div class="setup">
      <div class="coach"><div class="avatar">${mascotSVG('n', { mood: 'happy', size: 64 })}</div><div class="bubble"><div class="bubble-head">${t('play_title')}</div><p>${t('play_sub')}</p></div></div>
      <div class="sub-h">${t('opponent')}</div>
      <div class="opp-pick">${opts.map((o) => `<button class="opp-opt ${S.opp && S.opp.name === o.p.name ? 'on' : ''}" data-opp="${esc(o.id)}"><b>${esc(o.name)}</b><span>${esc(o.sub)}</span></button>`).join('')}</div>
      <div class="sub-h">${t('color')}</div>
      <div class="seg" id="col"><button data-c="w" class="${S.you === 'w' ? 'on' : ''}">${t('white')}</button><button data-c="b" class="${S.you === 'b' ? 'on' : ''}">${t('black')}</button><button data-c="r">${t('random')}</button></div>
      ${S.startFen !== START_FEN ? `<p class="muted" style="font-size:13px">${icon('info', 14, 'style="display:inline;vertical-align:-2px"')} ${lang === 'tr' ? 'Analizdeki kritik konumdan başlanacak.' : 'Starts from the critical position of your review.'} <a href="#" data-std>${t('start_pos')}</a></p>` : ''}
      <button class="btn btn-primary btn-lg btn-block" data-start>${icon('swords', 20)}${t('new_game')}</button></div>`;
    strips();
  }

  function strips() {
    const opp = S.opp ? S.opp.name : '';
    const me = app.cloud && app.cloud.profile ? app.cloud.profile.display_name : (app.store.settings.myNames[0] || t('you'));
    const mk = (c, tools) => playerBarHTML({ name: c === S.you ? me : opp, color: c, you: c === S.you, medal: monogramSVG(c === S.you ? me : opp, { size: 30, color: c }),
      right: (c !== S.you && S.busy ? `<span class="muted thinking-l">${t('thinking')}<span class="thinking"><i></i><i></i><i></i></span></span>` : '') + (tools ? `<div class="tools">${toolsHTML(app)}</div>` : '') });
    const top = board.opts.orientation === 'w' ? 'b' : 'w';
    A.top.innerHTML = mk(top, true); A.bottom.innerHTML = mk(top === 'w' ? 'b' : 'w', false);
  }

  // ---------------------------------------------------------------- game
  function start() {
    S.game = new Chess(S.startFen);
    S.feed = []; S.over = false; S.history = [];
    board.setOrientation(S.you);
    board.setPosition(S.game.fen(), { animate: false });
    board.setArrows([]);
    renderGame();
    app.engine.newGame();
    if (S.game.turn() !== S.you) botMove(); else { board.setInteractive(true, S.you); preEval(); }
  }

  function renderGame() {
    side.innerHTML = `<div class="coach"><div class="avatar">${mascotSVG('n', { mood: 'calm', size: 56 })}</div><div class="bubble"><div class="bubble-head">${t('coach_feedback')}<span class="ev" id="ev">0.00</span></div><p class="muted" id="hdr">${lang === 'tr' ? `${esc(S.opp.name)} klonuna karşı oynuyorsun. Her hamlende yorum yapacağım.` : `You are playing ${esc(S.opp.name)}'s clone. I'll comment on every move.`}</p></div></div><div class="feed" id="feed" style="margin-top:12px"></div>`;
    nb.innerHTML = `<button class="btn btn-sm" data-g="hint">${icon('bulb', 16)}${t('hint')}</button><button class="btn btn-sm" data-g="undo">${icon('undo', 16)}${t('takeback')}</button><span class="grow"></span><button class="btn btn-sm btn-ghost" data-g="resign">${icon('flag', 16)}${t('resign')}</button><button class="btn btn-sm btn-ghost" data-g="new" title="${t('new_game')}">${icon('plus', 16)}</button>`;
    strips();
  }

  function feed(html, cls) {
    const f = $('#feed'); if (!f) return;
    const el = h(`<div class="feed-item">${cls ? clsBadge(cls, 22) : monogramSVG(S.opp ? S.opp.name : '?', { size: 22, color: S.you === 'w' ? 'b' : 'w' })}<div>${html}</div></div>`);
    f.prepend(el);
  }

  async function preEval() {
    const fen = S.game.fen();
    S.pre = { fen, promise: evaluatePosition(app.engine, fen, { depth: 13, multipv: 3, priority: true }) };
  }

  async function userMove(m) {
    if (S.busy || S.over || S.game.turn() !== S.you) return false;
    const before = S.game.fen();
    let mv; try { mv = S.game.move(m); } catch (e) { return false; }
    if (!mv) return false;
    S.history.push(before);
    board.setPosition(S.game.fen(), { lastMove: { from: mv.from, to: mv.to }, animate: false });
    board.setArrows([]);
    app.sound.forMove(mv);
    board.setInteractive(false);
    S.busy = true; strips();
    // coach feedback
    const uci = mv.from + mv.to + (mv.promotion || '');
    const pre = S.pre && S.pre.fen === before ? await S.pre.promise : await evaluatePosition(app.engine, before, { depth: 13, multipv: 3, priority: true });
    const pov = (w) => (S.you === 'w' ? w : 1 - w);
    const bestLine = pre.lines[0];
    const winBefore = pov(winWhite(pre.terminal || pre.best));
    let alt = pre.lines.find((l) => l.uci === uci);
    let winAfter;
    let afterEval = null;
    if (alt) winAfter = pov(winWhite(alt));
    else { afterEval = await evaluatePosition(app.engine, S.game.fen(), { depth: 12, multipv: 1, priority: true }); winAfter = pov(winWhite(afterEval.terminal || afterEval.best)); }
    const isBest = bestLine && bestLine.uci === uci;
    const loss = isBest ? 0 : Math.max(0, winBefore - winAfter);
    const cls = S.history.length <= 8 && loss < 0.04 && !isBest ? 'good' : isBest ? 'best' : loss <= 0.0001 ? 'excellent' : baseClass(loss);
    const ev = alt || (afterEval && (afterEval.terminal || afterEval.best)) || pre.best;
    $('#ev').textContent = formatEval(ev);
    const sanC = chip(mv.san, uci, before);
    if (['inaccuracy', 'mistake', 'blunder'].includes(cls) && bestLine) {
      const bestSan = uciLineToSan(before, [bestLine.uci])[0];
      const d = describeMove(before, bestLine.uci, S.history.length);
      const why = d ? (d.capture && d.captureGain >= 2 ? (lang === 'tr' ? 'materyal kazanıyordu' : 'won material') : d.fork ? (lang === 'tr' ? 'çatal atıyordu' : 'was a fork') : d.check ? (lang === 'tr' ? 'şahla inisiyatifi alıyordu' : 'seized the initiative with check') : d.develops ? (lang === 'tr' ? 'taş geliştiriyordu' : 'developed a piece') : d.castle ? (lang === 'tr' ? 'şahı güvene alıyordu' : 'secured the king') : d.savedPieces.length ? (lang === 'tr' ? 'saldırı altındaki taşı kurtarıyordu' : 'saved the attacked piece') : (lang === 'tr' ? 'pozisyonu koruyordu' : 'kept the position')) : '';
      const pd = describeMove(before, uci, S.history.length);
      const hangTxt = pd && (pd.movedPieceHangs || pd.newlyHanging.length) ? (lang === 'tr' ? ' Taşın korumasız kaldı.' : ' It leaves a piece loose.') : '';
      feed(`<b>${sanC} · ${CLASS_LABEL[lang][cls]}</b><br>${lang === 'tr' ? `Bunun yerine ${chip(bestSan, bestLine.uci, before)} oynamalıydın; o hamle ${why}.` : `Better was ${chip(bestSan, bestLine.uci, before)} — it ${why}.`}${hangTxt} <a href="#" data-tb>${t('takeback')}</a>`, cls);
      board.setArrows([{ from: bestLine.uci.slice(0, 2), to: bestLine.uci.slice(2, 4), color: '#3DAA55', opacity: 0.6 }]);
      app.sound.play(cls === 'blunder' ? 'blunder' : 'tap');
    } else feed(`<b>${sanC} · ${CLASS_LABEL[lang][cls]}</b>`, cls);
    S.busy = false;
    if (checkEnd()) return true;
    await botMove();
    return true;
  }

  async function botMove() {
    if (S.over) return;
    S.busy = true; strips();
    const t0 = Date.now();
    const cm = await cloneMove(app.engine, S.game.fen(), S.opp);
    await sleep(Math.max(0, 650 - (Date.now() - t0)));
    if (!S.game || S.over) return;
    if (!cm) { S.busy = false; checkEnd(); return; }
    const before = S.game.fen();
    const mv = S.game.move({ from: cm.uci.slice(0, 2), to: cm.uci.slice(2, 4), promotion: cm.uci[4] || undefined });
    S.history.push(before);
    board.setPosition(S.game.fen(), { lastMove: { from: mv.from, to: mv.to }, animate: true });
    app.sound.forMove(mv);
    const sharp = cm.candidates.length > 1 && cm !== cm.candidates[0] && cm.uci !== cm.candidates[0].uci;
    feed(`<b>${esc(S.opp.name)}: ${chip(mv.san, cm.uci, before)}</b>${sharp ? ` <span class="muted">${lang === 'tr' ? '(insan gibi bir seçim)' : '(a human-like choice)'}</span>` : ''}`);
    S.busy = false; strips();
    if (checkEnd()) return;
    board.setInteractive(true, S.you);
    preEval();
  }

  function checkEnd() {
    const g = S.game;
    if (!g.isGameOver()) return false;
    S.over = true; board.setInteractive(false);
    let msg, mood = 'calm';
    if (g.isCheckmate()) {
      const youWin = g.turn() !== S.you;
      msg = youWin ? t('you_won') : t('you_lost'); mood = youWin ? 'wow' : 'worried';
      if (youWin) { confetti(); app.reward(25, ['clone']); } else app.reward(10);
    } else { msg = t('draw'); app.reward(12); }
    app.sound.play('end');
    const box = h(`<div class="card card-pad end-card">${mascotSVG('n', { mood, size: 72 })}<div class="h3" style="margin:6px 0 12px">${msg}</div><button class="btn btn-primary btn-block" data-rev>${icon('review', 18)}${t('review_game')}</button></div>`);
    side.prepend(box); side.scrollTo({ top: 0, behavior: 'smooth' });
    return true;
  }

  function reviewGame() {
    const hd = { Event: 'Hamle clone game', Site: 'Hamle', Date: new Date().toISOString().slice(0, 10).replace(/-/g, '.'), White: S.you === 'w' ? (app.store.settings.myNames[0] || 'Me') : S.opp.name + ' (clone)', Black: S.you === 'b' ? (app.store.settings.myNames[0] || 'Me') : S.opp.name + ' (clone)', Result: S.game.isCheckmate() ? (S.game.turn() === 'w' ? '0-1' : '1-0') : S.game.isDraw() ? '1/2-1/2' : '*' };
    if (S.startFen !== START_FEN) { hd.SetUp = '1'; hd.FEN = S.startFen; }
    for (const [k, v] of Object.entries(hd)) S.game.setHeader ? S.game.setHeader(k, v) : S.game.header(k, v);
    const pgn = S.game.pgn();
    const g = parseGame(pgn);
    if (!app.store.isMe(S.you === 'w' ? hd.White : hd.Black)) app.store.addMyName(S.you === 'w' ? hd.White : hd.Black);
    app.pending = { game: g, pgn };
    app.nav('review');
  }

  function takeback() {
    if (S.busy || S.history.length < 1) return;
    const back = S.game.turn() === S.you ? 2 : 1;
    for (let i = 0; i < back && S.history.length; i++) { S.game.undo(); S.history.pop(); }
    S.over = false;
    board.setPosition(S.game.fen(), { animate: true });
    board.setArrows([]);
    board.setInteractive(true, S.you);
    preEval();
  }

  // one delegated listener for the whole panel (setup, feed and controls)
  A.panel.addEventListener('click', async (e) => {
    const el = e.target.closest('[data-opp],[data-c],[data-std],[data-start],[data-g],[data-tb],[data-rev],b.san');
    if (!el || !A.panel.contains(el)) return;
    if (el.matches('[data-opp]')) {
      const id = el.dataset.opp;
      S.opp = id.startsWith('p:') ? S.profiles.find((p) => 'p:' + p.name === id) : (() => { const x = PRESETS.find((q) => 'x:' + q.key === id); return { ...x, name: x.name() }; })();
      return renderSetup();
    }
    if (el.matches('[data-c]')) { S.you = el.dataset.c === 'r' ? (Math.random() < 0.5 ? 'w' : 'b') : el.dataset.c; board.setOrientation(S.you); return renderSetup(); }
    if (el.matches('[data-std]')) { e.preventDefault(); S.startFen = START_FEN; board.setPosition(START_FEN, { animate: false }); return renderSetup(); }
    if (el.matches('[data-start]')) return start();
    if (el.matches('[data-tb]')) { e.preventDefault(); return takeback(); }
    if (el.matches('[data-rev]')) return reviewGame();
    if (el.matches('b.san')) { const u = el.dataset.uci; if (u) board.setArrows([{ from: u.slice(0, 2), to: u.slice(2, 4), color: '#1F56C3' }]); return; }
    const g = el.dataset.g;
    if (g === 'hint' && S.pre && !S.busy) { const r = await S.pre.promise; if (r.lines[0]) { board.setArrows([{ from: r.lines[0].uci.slice(0, 2), to: r.lines[0].uci.slice(2, 4), color: '#14A39A' }]); app.sound.play('tap'); } }
    if (g === 'undo') takeback();
    if (g === 'resign' && !S.over && S.game) { S.over = true; board.setInteractive(false); feed(`<b>${t('you_lost')}</b>`); app.reward(5); const box = h(`<div class="card card-pad end-card"><button class="btn btn-primary btn-block" data-rev>${icon('review', 18)}${t('review_game')}</button></div>`); side.prepend(box); }
    if (g === 'new') { S.game = null; S.over = true; board.setInteractive(false); board.setPosition(S.startFen, { animate: false }); renderSetup(); }
  });
  setup();
  return { destroy() { S.over = true; app.engine.cancelAll(); board.destroy(); A.destroy(); } };
}
