/*
 * Game review pipeline: engine evaluation of every position, move
 * classification, accuracy, phases, key moments and opening detection.
 */
import { Chess } from '../../vendor/chess.min.js';
import { winWhite, cpWhite, moveAccuracy, baseClass, gameAccuracy, phaseGrade } from './classify.js';
import { describeMove, uciLineToSan, parseBoard, phaseOf } from '../chess/board-utils.js';
import { inBook, openingAt, openingOfGame } from '../chess/openings.js';

export const DEPTHS = { fast: 11, standard: 14, deep: 18 };

function terminalScore(fen) {
  const c = new Chess(fen);
  if (c.isCheckmate()) return { terminal: 'mate', winner: c.turn() === 'w' ? 'b' : 'w', mate: 0 };
  if (c.isDraw() || c.isStalemate() || c.isInsufficientMaterial() || c.isThreefoldRepetition()) return { terminal: 'draw', cp: 0 };
  return null;
}

/** Engine result (side-to-move scores) → normalised lines with White-view scores. */
export function normalizeResult(fen, r) {
  const turn = fen.split(' ')[1];
  const s = turn === 'w' ? 1 : -1;
  const lines = (r.lines || []).filter((l) => l.pv && l.pv.length).map((l) => ({
    uci: l.pv[0], pv: l.pv.slice(0, 16), depth: l.depth,
    cp: l.cp != null ? l.cp * s : null,
    mate: l.mate != null ? l.mate * s : null,
    winner: l.mate != null ? ((l.mate > 0) === (turn === 'w') ? 'w' : 'b') : undefined
  }));
  return { fen, depth: r.depth || 0, lines, best: lines[0] || null, engine: r.engine };
}

export async function evaluatePosition(eng, fen, opts) {
  const t = terminalScore(fen);
  if (t) return { fen, depth: 0, lines: [], best: t, terminal: t };
  const r = await eng.analyze(fen, opts);
  return normalizeResult(fen, r);
}

/**
 * Analyse a parsed game. `eng` must expose analyze(fen, {depth, multipv}).
 * onProgress({done, total, evals}) is called after each position.
 */
export async function analyzeGame(game, eng, { depth = DEPTHS.standard, multipv = 3, onProgress, isCancelled } = {}) {
  const total = game.positions.length;
  const evals = new Array(total);
  for (let i = 0; i < total; i++) {
    if (isCancelled && isCancelled()) throw new Error('cancelled');
    // adaptive depth: decided positions need less search
    let d = depth;
    const prev = i > 0 ? evals[i - 1] : null;
    if (prev && prev.best && !prev.terminal && (prev.best.mate != null || Math.abs(prev.best.cp || 0) >= 800)) d = Math.max(10, depth - 4);
    evals[i] = await evaluatePosition(eng, game.positions[i], { depth: d, multipv });
    if (onProgress) onProgress({ done: i + 1, total, evals });
  }
  // Verification pass: a shallow search can miss a refutation (for example a
  // queen sacrifice that is pruned away). If the move played equals the
  // engine's choice but the next position is clearly worse for the mover, the
  // first search was unreliable, so that position is searched again deeper.
  for (let i = 0; i < game.moves.length; i++) {
    if (isCancelled && isCancelled()) throw new Error('cancelled');
    const evB = evals[i], evA = evals[i + 1], mv = game.moves[i];
    if (!evB || !evA || evB.terminal || !evB.best || evB.best.uci !== mv.uci) continue;
    const pov = (w) => (mv.color === 'w' ? w : 1 - w);
    const drop = pov(winWhite(scoreOf(evB))) - pov(winWhite(scoreOf(evA)));
    if (drop > 0.15) {
      const deeper = await evaluatePosition(eng, game.positions[i], { depth: Math.max(depth + 4, 18), multipv });
      if (deeper && deeper.best) { deeper.verified = true; evals[i] = deeper; }
    }
  }
  return buildReview(game, evals, { depth, engine: (evals.find((e) => e.engine) || {}).engine || '' });
}

const scoreOf = (ev) => (ev.terminal ? ev.terminal : ev.best);

export function buildReview(game, evals, meta = {}) {
  const records = [];
  const winSeries = evals.map((ev) => winWhite(scoreOf(ev)));
  const cpSeries = evals.map((ev) => cpWhite(scoreOf(ev)));
  for (let i = 0; i < game.moves.length; i++) {
    const mv = game.moves[i];
    const evB = evals[i], evA = evals[i + 1];
    const mover = mv.color;
    const pov = (w) => (mover === 'w' ? w : 1 - w);
    const bestLine = evB.lines[0] || null;
    const playedLine = evB.lines.find((l) => l.uci === mv.uci) || null;
    const winBefore = pov(winWhite(scoreOf(evB)));
    let winAfter = pov(winWhite(scoreOf(evA)));
    const isBest = bestLine && bestLine.uci === mv.uci;
    if (playedLine && !evA.terminal) winAfter = Math.min(winAfter, pov(winWhite(playedLine))) * 0.5 + Math.max(winAfter, pov(winWhite(playedLine))) * 0.5;
    if (isBest) winAfter = Math.max(winAfter, winBefore - 0.0001);
    const loss = isBest ? 0 : Math.max(0, winBefore - winAfter);
    const second = evB.lines[1] || null;
    const secondGap = second ? Math.max(0, winBefore - pov(winWhite(second))) : 0;
    const legalCount = new Chess(mv.fenBefore).moves().length;
    const ply = i + 1;
    const desc = describeMove(mv.fenBefore, mv.uci, ply);
    const sqBefore = parseBoard(mv.fenBefore).sq;
    const rec = {
      ply, color: mover, san: mv.san, uci: mv.uci, from: mv.from, to: mv.to, piece: mv.piece,
      moveNumber: mv.moveNumber, fenBefore: mv.fenBefore, fenAfter: mv.fenAfter,
      winBefore, winAfter, loss, secondGap, legalCount,
      evalBefore: scoreOf(evB), evalAfter: scoreOf(evA),
      cpBefore: cpSeries[i], cpAfter: cpSeries[i + 1],
      best: bestLine ? { uci: bestLine.uci, san: uciLineToSan(mv.fenBefore, [bestLine.uci])[0] || bestLine.uci, pv: uciLineToSan(mv.fenBefore, bestLine.pv, 10), pvUci: bestLine.pv.slice(0, 10), score: bestLine } : null,
      alts: evB.lines.slice(0, 3).map((l) => ({ uci: l.uci, san: uciLineToSan(mv.fenBefore, [l.uci])[0] || l.uci, pv: uciLineToSan(mv.fenBefore, l.pv, 8), pvUci: l.pv.slice(0, 8), win: pov(winWhite(l)), cp: l.cp, mate: l.mate })),
      reply: evA.lines[0] ? { uci: evA.lines[0].uci, san: uciLineToSan(mv.fenAfter, [evA.lines[0].uci])[0] || '', pv: uciLineToSan(mv.fenAfter, evA.lines[0].pv, 8), pvUci: evA.lines[0].pv.slice(0, 8), score: evA.lines[0] } : null,
      desc, phase: phaseOf(sqBefore, ply), depth: evB.depth
    };
    rec.accuracy = moveAccuracy(winBefore * 100, winAfter * 100);
    // ---- classification ----
    let cls;
    const mateFor = (s, c) => s && ((s.terminal === 'mate' && s.winner === c) || (s.mate != null && s.mate !== 0 && ((s.mate > 0) === (c === 'w'))));
    const mateDist = (s) => (s && s.mate != null ? Math.abs(s.mate) : s && s.terminal === 'mate' ? 0 : 99);
    const opp = mover === 'w' ? 'b' : 'w';
    rec.allowsMate = mateFor(scoreOf(evA), opp) && !(bestLine && mateFor(bestLine, opp)) ? mateDist(scoreOf(evA)) : 0;
    rec.missedMate = bestLine && mateFor(bestLine, mover) && !(mateFor(scoreOf(evA), mover) && mateDist(scoreOf(evA)) <= mateDist(bestLine)) ? mateDist(bestLine) : 0;
    if (legalCount === 1) cls = 'forced';
    else if (ply <= 24 && loss <= 0.12 && inBook(mv.fenAfter)) cls = 'book';
    else cls = isBest ? 'best' : (loss <= 0.0001 ? 'excellent' : baseClass(loss));
    if (rec.allowsMate && cls !== 'forced') {
      const min = rec.allowsMate <= 3 ? 'blunder' : 'mistake';
      if (rank(cls) < rank(min)) cls = min;
    }
    if (rec.missedMate && rec.missedMate <= 2 && !rec.allowsMate && rank(cls) < rank('miss')) cls = 'miss';
    if ((cls === 'best' || cls === 'excellent') && desc) {
      const sacrificed = sacrificeValue(desc);
      const matingSac = isBest && sacrificed >= 5 && bestLine && bestLine.mate != null && ((bestLine.mate > 0) === (mover === 'w')) && !desc.mate;
      if ((sacrificed >= 2 && winAfter >= 0.45 && winBefore < 0.97 && !desc.mate) || matingSac) cls = 'brilliant';
      else if (isBest && legalCount > 1 && winBefore < 0.93 && !isRecapture(game, i) && (secondGap >= 0.15 || (winBefore < 0.38 && winAfter >= 0.5))) cls = 'great';
    }
    if (['inaccuracy', 'mistake', 'blunder'].includes(cls) && records.length) {
      const prev = records[records.length - 1];
      if (prev && ['mistake', 'blunder'].includes(prev.cls) && loss >= 0.1) {
        const myWinBeforeTheirMistake = 1 - prev.winBefore;
        if (winAfter >= myWinBeforeTheirMistake - 0.06) cls = 'miss';
      }
    }
    rec.cls = cls;
    rec.tags = tagsFor(rec);
    records.push(rec);
  }
  return summarize(game, records, evals, winSeries, cpSeries, meta);
}

const RANK = { brilliant: 0, great: 0, best: 0, excellent: 1, good: 2, book: 0, forced: 0, inaccuracy: 3, mistake: 4, miss: 4.5, blunder: 5 };
function rank(c) { return RANK[c] ?? 0; }

function sacrificeValue(d) {
  const vals = { p: 1, n: 3, b: 3, r: 5, q: 9 };
  let offered = 0;
  const hangs = d.newlyHanging.concat(d.movedPieceHangs ? [d.movedPieceHangs] : []);
  for (const h of hangs) if (vals[h.piece] >= 3) offered = Math.max(offered, h.gain - Math.max(0, d.captureGain));
  return offered;
}

function isRecapture(game, i) {
  if (i === 0) return false;
  const prev = game.moves[i - 1], cur = game.moves[i];
  return !!(prev.captured && cur.captured && prev.to === cur.to);
}

/** Pattern tags used for profiling the player's habits. */
function tagsFor(r) {
  const t = [];
  const d = r.desc; if (!d) return t;
  const bad = ['inaccuracy', 'mistake', 'blunder', 'miss'].includes(r.cls);
  if (d.kingWalk) t.push('king_walk');
  if (d.earlyQueen) t.push('early_queen');
  if (d.flankPawn && !['book', 'best', 'excellent'].includes(r.cls)) t.push('flank_pawns');
  if (bad) {
    if (d.newlyHanging.length || d.movedPieceHangs) t.push('hanging_piece');
    if (d.ignoredThreats.length) t.push('ignored_threat');
    if (r.evalAfter && r.evalAfter.mate != null && ((r.color === 'w' && r.evalAfter.mate < 0) || (r.color === 'b' && r.evalAfter.mate > 0))) t.push('allowed_mate');
    if (r.best && r.best.score && r.best.score.mate != null && ((r.color === 'w' && r.best.score.mate > 0) || (r.color === 'b' && r.best.score.mate < 0))) t.push('missed_mate');
    if (r.best) {
      const bd = describeMove(r.fenBefore, r.best.uci, r.ply);
      if (bd && bd.capture && bd.captureGain >= 2) t.push('missed_material');
      if (bd && bd.fork) t.push('missed_fork');
    }
    if (r.reply) {
      const rd = describeMove(r.fenAfter, r.reply.uci, r.ply + 1);
      if (rd && rd.fork) t.push('allowed_fork');
    }
    if (r.phase === 'opening' && d.develops === false && d.piece !== 'p' && d.piece !== 'k' && !d.castle && !d.capture) t.push('slow_development');
  }
  return t;
}

function summarize(game, records, evals, winSeries, cpSeries, meta) {
  const sides = {};
  for (const color of ['w', 'b']) {
    const mine = records.filter((r) => r.color === color);
    const counts = {};
    for (const r of mine) counts[r.cls] = (counts[r.cls] || 0) + 1;
    const cpl = mine.map((r) => Math.max(0, (color === 'w' ? 1 : -1) * (r.cpBefore - r.cpAfter))).map((x) => Math.min(x, 600));
    const phases = {};
    for (const ph of ['opening', 'middlegame', 'endgame']) {
      const pm = mine.filter((r) => r.phase === ph);
      if (pm.length) { const acc = pm.reduce((s, r) => s + r.accuracy, 0) / pm.length; phases[ph] = { acc: Math.round(acc), grade: phaseGrade(acc), n: pm.length }; }
    }
    const tags = {};
    for (const r of mine) for (const tg of r.tags) tags[tg] = (tags[tg] || 0) + 1;
    sides[color] = {
      accuracy: gameAccuracy(records, color, winSeries),
      acpl: mine.length ? Math.round(cpl.reduce((s, x) => s + x, 0) / mine.length) : 0,
      counts, phases, tags, moves: mine.length
    };
  }
  // key moments: biggest losses (any side), sorted by loss
  const keyMoments = records
    .filter((r) => r.loss >= 0.08 || ['brilliant', 'great', 'blunder', 'mistake', 'miss'].includes(r.cls))
    .sort((a, b) => (['brilliant', 'blunder'].includes(b.cls) ? 1 : 0) - (['brilliant', 'blunder'].includes(a.cls) ? 1 : 0) || b.loss - a.loss)
    .slice(0, 8).map((r) => r.ply).sort((a, b) => a - b);
  const opening = openingOfGame(game.positions);
  // book moves name per ply
  for (const r of records) { const o = openingAt(r.fenAfter); if (o) r.opening = o; }
  return {
    version: 2, createdAt: Date.now(), depth: meta.depth, engine: meta.engine,
    records, winSeries, cpSeries, sides, keyMoments, opening,
    evals: evals.map((e) => ({ depth: e.depth, lines: e.lines.slice(0, 3).map((l) => ({ uci: l.uci, pv: l.pv.slice(0, 10), cp: l.cp, mate: l.mate })), terminal: e.terminal || null }))
  };
}
