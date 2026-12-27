/*
 * Opponent clone: a human-like move policy built on top of Stockfish
 * MultiPV. Candidate moves are sampled with a softmax over win
 * probability, a temperature derived from the player's measured accuracy
 * and bonuses that reflect their style (checks, captures).
 *
 *   P(m) ∝ exp((win(m) − win_best) / T) · (1 + a·forcing(m)) · (1 + c·check(m))
 */
import { Chess } from '../../vendor/chess.min.js';
import { evaluatePosition } from './review.js';
import { winWhite } from './classify.js';
import { uciLineToSan } from '../chess/board-utils.js';

export function clonePolicy(profile) {
  const st = (profile && profile.style) || { aggression: 0.4, checkLove: 0.3, accuracy: 80 };
  const acc = st.accuracy || 80;
  const T = Math.max(0.012, Math.min(0.2, 0.015 + (96 - acc) * 0.0045));
  const depth = acc >= 92 ? 14 : acc >= 82 ? 12 : 10;
  return { T, depth, aggression: st.aggression, checkLove: st.checkLove };
}

export function seededRng(seed) {
  let s = (seed >>> 0) || 1;
  return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) % 100000) / 100000; };
}

export async function cloneMove(eng, fen, profile, rng = Math.random) {
  const pol = clonePolicy(profile);
  const ev = await evaluatePosition(eng, fen, { depth: pol.depth, multipv: 4, priority: true });
  if (!ev.lines.length) return null;
  const turn = fen.split(' ')[1];
  const pov = (w) => (turn === 'w' ? w : 1 - w);
  const cands = ev.lines.map((l) => {
    const san = uciLineToSan(fen, [l.uci])[0] || l.uci;
    return { uci: l.uci, san, win: pov(winWhite(l)), check: /[+#]/.test(san), capture: san.includes('x'), line: l };
  });
  const best = Math.max(...cands.map((c) => c.win));
  let tot = 0;
  for (const c of cands) {
    if (/#/.test(c.san)) { c.w = 1e9; tot += c.w; continue; }
    let w = Math.exp((c.win - best) / pol.T);
    if (c.check || c.capture) w *= 1 + 0.6 * pol.aggression;
    if (c.check) w *= 1 + 0.8 * pol.checkLove;
    c.w = w; tot += w;
  }
  for (const c of cands) c.p = c.w / tot;
  let r = rng(), chosen = cands[0];
  for (const c of cands) { if ((r -= c.p) <= 0) { chosen = c; break; } }
  return { ...chosen, candidates: cands, eval: ev.best };
}

/**
 * Simulate an alternative ending: from `fen`, play `firstUci` (the improved
 * move), then let the clone answer for the opponent while "you" follow the
 * engine. Returns a list of steps with evaluations.
 */
export async function simulateEnding(eng, fen, firstUci, { you, profile, plies = 12, seed = 7, onStep, isCancelled } = {}) {
  const rng = seededRng(seed);
  const c = new Chess(fen);
  const steps = [];
  const first = c.move({ from: firstUci.slice(0, 2), to: firstUci.slice(2, 4), promotion: firstUci[4] || undefined });
  if (!first) return steps;
  steps.push({ fen: c.fen(), san: first.san, uci: firstUci, by: 'you', from: first.from, to: first.to });
  for (let i = 0; i < plies && !c.isGameOver(); i++) {
    if (isCancelled && isCancelled()) break;
    const side = c.turn();
    let mv;
    if (side === you) {
      const ev = await evaluatePosition(eng, c.fen(), { depth: 13, multipv: 1, priority: true });
      if (!ev.lines.length) break;
      mv = { uci: ev.lines[0].uci, eval: ev.best };
    } else {
      const cm = await cloneMove(eng, c.fen(), profile, rng);
      if (!cm) break;
      mv = { uci: cm.uci, eval: cm.eval, prob: cm.p, candidates: cm.candidates.length };
    }
    const m = c.move({ from: mv.uci.slice(0, 2), to: mv.uci.slice(2, 4), promotion: mv.uci[4] || undefined });
    if (!m) break;
    const step = { fen: c.fen(), san: m.san, uci: mv.uci, by: side === you ? 'you' : 'opp', from: m.from, to: m.to, evalBefore: mv.eval, prob: mv.prob };
    steps.push(step);
    if (onStep) onStep(step, steps);
  }
  // final evaluation
  const fin = await evaluatePosition(eng, c.fen(), { depth: 14, multipv: 1, priority: true });
  steps.final = fin.terminal || fin.best;
  steps.finalFen = c.fen();
  steps.gameOver = c.isGameOver();
  steps.result = c.isCheckmate() ? (c.turn() === 'w' ? '0-1' : '1-0') : c.isDraw() ? '1/2-1/2' : null;
  return steps;
}
