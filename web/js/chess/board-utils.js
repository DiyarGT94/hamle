/*
 * Board analysis helpers used by the coach: attack maps, static exchange
 * evaluation (SEE), hanging pieces, forks, pins, king safety, phases.
 * Squares are indexed 0..63 with a1 = 0, h1 = 7, a8 = 56.
 */
import { Chess } from '../../vendor/chess.min.js';

export const VAL = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 100 };
export const PIECE_NAMES = {
  en: { p: 'pawn', n: 'knight', b: 'bishop', r: 'rook', q: 'queen', k: 'king' },
  tr: { p: 'piyon', n: 'at', b: 'fil', r: 'kale', q: 'vezir', k: 'şah' }
};
const FILES = 'abcdefgh';
export const sqName = (i) => FILES[i & 7] + ((i >> 3) + 1);
export const sqIndex = (n) => (n.charCodeAt(1) - 49) * 8 + (n.charCodeAt(0) - 97);
const other = (c) => (c === 'w' ? 'b' : 'w');

export function parseBoard(fen) {
  const [placement, turn, castling, ep] = fen.split(' ');
  const sq = new Array(64).fill(null);
  let r = 7, f = 0;
  for (const ch of placement) {
    if (ch === '/') { r--; f = 0; continue; }
    if (ch >= '1' && ch <= '8') { f += +ch; continue; }
    const lower = ch.toLowerCase();
    sq[r * 8 + f] = (ch === lower ? 'b' : 'w') + lower;
    f++;
  }
  return { sq, turn, castling, ep };
}

const KN = [[1, 2], [2, 1], [2, -1], [1, -2], [-1, -2], [-2, -1], [-2, 1], [-1, 2]];
const KG = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]];
const DIAG = [[1, 1], [1, -1], [-1, 1], [-1, -1]];
const ORTH = [[1, 0], [-1, 0], [0, 1], [0, -1]];

/** Squares attacked by the piece standing on `from`. */
export function attacksFrom(sq, from) {
  const p = sq[from]; if (!p) return [];
  const c = p[0], t = p[1];
  const f = from & 7, r = from >> 3;
  const out = [];
  const add = (ff, rr) => { if (ff >= 0 && ff < 8 && rr >= 0 && rr < 8) out.push(rr * 8 + ff); };
  if (t === 'p') { const dr = c === 'w' ? 1 : -1; add(f - 1, r + dr); add(f + 1, r + dr); }
  else if (t === 'n') KN.forEach(([df, dr]) => add(f + df, r + dr));
  else if (t === 'k') KG.forEach(([df, dr]) => add(f + df, r + dr));
  else {
    const dirs = t === 'b' ? DIAG : t === 'r' ? ORTH : DIAG.concat(ORTH);
    for (const [df, dr] of dirs) {
      let ff = f + df, rr = r + dr;
      while (ff >= 0 && ff < 8 && rr >= 0 && rr < 8) { const s = rr * 8 + ff; out.push(s); if (sq[s]) break; ff += df; rr += dr; }
    }
  }
  return out;
}

export function attackersOf(sq, target, color) {
  const out = [];
  for (let s = 0; s < 64; s++) { const p = sq[s]; if (p && p[0] === color && attacksFrom(sq, s).includes(target)) out.push(s); }
  return out;
}

export function kingSquare(sq, color) { return sq.findIndex((p) => p === color + 'k'); }
export function inCheck(sq, color) { const k = kingSquare(sq, color); return k >= 0 && attackersOf(sq, k, other(color)).length > 0; }

/** Static exchange evaluation for moving the piece on `from` to `to` (in pawns, mover's view). */
export function see(board, from, to) {
  const sq = board.slice();
  const mover = sq[from];
  if (!mover) return 0;
  const gain = [sq[to] ? VAL[sq[to][1]] : 0];
  let onTarget = VAL[mover[1]];
  let side = mover[0];
  sq[to] = mover; sq[from] = null;
  let d = 0;
  for (;;) {
    side = other(side);
    const atk = attackersOf(sq, to, side);
    if (!atk.length) break;
    let best = atk[0];
    for (const a of atk) if (VAL[sq[a][1]] < VAL[sq[best][1]]) best = a;
    d++;
    gain[d] = onTarget - gain[d - 1];
    onTarget = VAL[sq[best][1]];
    sq[to] = sq[best]; sq[best] = null;
    if (d > 30) break;
  }
  for (let k = d; k > 0; k--) gain[k - 1] = -Math.max(-gain[k - 1], gain[k]);
  return gain[0];
}

/** Pieces of `color` that the opponent can win material from right now. */
export function hangingPieces(sq, color) {
  const out = [];
  const opp = other(color);
  for (let s = 0; s < 64; s++) {
    const p = sq[s];
    if (!p || p[0] !== color || p[1] === 'k') continue;
    const atk = attackersOf(sq, s, opp);
    if (!atk.length) continue;
    let bestGain = 0, by = -1;
    for (const a of atk) { const g = see(sq, a, s); if (g > bestGain) { bestGain = g; by = a; } }
    if (bestGain >= 1) out.push({ sq: s, piece: p[1], gain: bestGain, by, byPiece: sq[by][1] });
  }
  return out.sort((a, b) => b.gain - a.gain);
}

export function material(sq) {
  const m = { w: 0, b: 0 };
  for (const p of sq) if (p && p[1] !== 'k') m[p[0]] += VAL[p[1]];
  return m;
}

/** Enemy targets attacked by the piece on `s` that are worth attacking. */
export function threatTargets(sq, s) {
  const p = sq[s]; if (!p) return [];
  const opp = other(p[0]);
  const out = [];
  for (const t of attacksFrom(sq, s)) {
    const q = sq[t];
    if (!q || q[0] !== opp) continue;
    if (q[1] === 'k') { out.push({ sq: t, piece: 'k', king: true }); continue; }
    const defended = attackersOf(sq, t, opp).length > 0;
    if (VAL[q[1]] > VAL[p[1]] || !defended) out.push({ sq: t, piece: q[1], defended });
  }
  return out;
}

/** Absolute and relative pins against `color`. */
export function pinsAgainst(sq, color) {
  const opp = other(color);
  const out = [];
  for (let s = 0; s < 64; s++) {
    const p = sq[s];
    if (!p || p[0] !== opp || !'brq'.includes(p[1])) continue;
    const dirs = p[1] === 'b' ? DIAG : p[1] === 'r' ? ORTH : DIAG.concat(ORTH);
    for (const [df, dr] of dirs) {
      let f = (s & 7) + df, r = (s >> 3) + dr, first = -1;
      while (f >= 0 && f < 8 && r >= 0 && r < 8) {
        const t = r * 8 + f, q = sq[t];
        if (q) {
          if (first < 0) { if (q[0] !== color) break; first = t; }
          else {
            if (q[0] === color && (q[1] === 'k' || VAL[q[1]] > VAL[sq[first][1]]) && q[1] !== 'p') {
              out.push({ pinner: s, pinned: first, behind: t, absolute: q[1] === 'k', pinnedPiece: sq[first][1], behindPiece: q[1] });
            }
            break;
          }
        }
        f += df; r += dr;
      }
    }
  }
  return out;
}

export function phaseOf(sq, ply) {
  let nonPawn = 0, queens = 0;
  for (const p of sq) { if (!p) continue; if ('nbrq'.includes(p[1])) nonPawn += VAL[p[1]]; if (p[1] === 'q') queens++; }
  if (nonPawn <= 26 || (queens === 0 && nonPawn <= 32)) return 'endgame';
  if (ply <= 20) {
    // still opening if back ranks largely intact
    let undeveloped = 0;
    for (const s of [1, 2, 5, 6]) if (sq[s] && sq[s][0] === 'w' && 'nb'.includes(sq[s][1])) undeveloped++;
    for (const s of [57, 58, 61, 62]) if (sq[s] && sq[s][0] === 'b' && 'nb'.includes(sq[s][1])) undeveloped++;
    if (undeveloped >= 2 || ply <= 12) return 'opening';
  }
  return 'middlegame';
}

export function undevelopedMinors(sq, color) {
  const home = color === 'w' ? [1, 2, 5, 6] : [57, 58, 61, 62];
  return home.filter((s) => sq[s] && sq[s][0] === color && 'nb'.includes(sq[s][1])).length;
}

export function kingInfo(sq, color) {
  const k = kingSquare(sq, color);
  if (k < 0) return null;
  const rank = k >> 3, file = k & 7;
  const relRank = color === 'w' ? rank : 7 - rank;
  const dir = color === 'w' ? 1 : -1;
  let shield = 0;
  for (const df of [-1, 0, 1]) {
    const f = file + df; if (f < 0 || f > 7) continue;
    for (const dr of [1, 2]) { const r = rank + dir * dr; if (r < 0 || r > 7) continue; if (sq[r * 8 + f] === color + 'p') { shield++; break; } }
  }
  const zone = [];
  for (const [df, dr] of KG.concat([[0, 0]])) { const f = file + df, r = rank + dr; if (f >= 0 && f < 8 && r >= 0 && r < 8) zone.push(r * 8 + f); }
  let pressure = 0;
  for (const z of zone) pressure += attackersOf(sq, z, other(color)).length;
  return { sq: k, relRank, file, shield, pressure, castledLike: relRank === 0 && (file >= 6 || file <= 2) };
}

/** UCI line → SAN list (stops at the first illegal move). */
export function uciLineToSan(fen, pv, max = 99) {
  const out = [];
  let c;
  try { c = new Chess(fen); } catch (e) { return out; }
  for (const u of pv.slice(0, max)) {
    try {
      const m = c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] || undefined });
      if (!m) break;
      out.push(m.san);
    } catch (e) { break; }
  }
  return out;
}

export function applyUci(fen, uci) {
  const c = new Chess(fen);
  const m = c.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] || undefined });
  return { move: m, fen: c.fen(), chess: c };
}

/**
 * Describe what a move does on the board: captures, checks, forks, newly
 * hanging pieces, saved pieces, development, king walks, …
 */
export function describeMove(fenBefore, uci, ply = 0) {
  let res;
  try { res = applyUci(fenBefore, uci); } catch (e) { return null; }
  const { move, fen: fenAfter, chess } = res;
  const before = parseBoard(fenBefore).sq;
  const after = parseBoard(fenAfter).sq;
  const me = move.color, opp = other(me);
  const to = sqIndex(move.to), from = sqIndex(move.from);
  const d = {
    san: move.san, uci, piece: move.piece, color: me, from: move.from, to: move.to,
    capture: move.captured || null, promotion: move.promotion || null,
    check: chess.inCheck(), mate: chess.isCheckmate(), stalemate: chess.isStalemate(),
    castle: move.flags.includes('k') ? 'short' : move.flags.includes('q') ? 'long' : null,
    fenAfter, phase: phaseOf(before, ply),
    inCheckBefore: inCheck(before, me)
  };
  d.captureGain = move.captured ? see(before, from, to) : 0;
  // threats created by the moved piece
  const tgt = threatTargets(after, to);
  d.forkTargets = tgt;
  d.fork = tgt.length >= 2 && tgt.filter((t) => t.king || VAL[t.piece] >= 3).length >= 2;
  // discovered attacks: enemy pieces newly attacked by OTHER pieces
  const newlyHangingOpp = hangingPieces(after, opp);
  const oldHangingOpp = hangingPieces(before, opp).map((h) => h.sq);
  d.createsThreats = newlyHangingOpp.filter((h) => !oldHangingOpp.includes(h.sq));
  // own pieces left hanging (opponent to move now)
  const hangBefore = hangingPieces(before, me);
  const hangAfter = hangingPieces(after, me);
  d.hangsAfter = hangAfter;
  d.newlyHanging = hangAfter.filter((h) => !hangBefore.some((b) => b.sq === h.sq) && !(h.sq === to && d.captureGain >= h.gain));
  d.movedPieceHangs = hangAfter.find((h) => h.sq === to) || null;
  d.savedPieces = hangBefore.filter((b) => !hangAfter.some((h) => h.sq === b.sq || (b.sq === from && h.sq === to)));
  d.ignoredThreats = hangBefore.filter((b) => hangAfter.some((h) => h.sq === b.sq) && b.sq !== from);
  // pins created against opponent
  const pinsB = pinsAgainst(before, opp).map((p) => p.pinned);
  d.pinsCreated = pinsAgainst(after, opp).filter((p) => !pinsB.includes(p.pinned));
  // development / centre / king
  d.develops = ply <= 24 && 'nb'.includes(move.piece) && ((me === 'w' && move.from[1] === '1') || (me === 'b' && move.from[1] === '8'));
  d.centre = ['d4', 'e4', 'd5', 'e5'].includes(move.to) || (move.piece === 'p' && ['c4', 'c5', 'f4', 'f5'].includes(move.to) && ply <= 16);
  d.earlyQueen = move.piece === 'q' && ply <= 14 && !move.captured;
  d.flankPawn = move.piece === 'p' && 'abgh'.includes(move.from[0]) && ply <= 16 && !move.captured;
  const kiB = kingInfo(before, me), kiA = kingInfo(after, me);
  d.kingWalk = move.piece === 'k' && !d.castle && d.phase !== 'endgame' && kiA && kiB && (kiA.relRank > kiB.relRank || kiA.relRank >= 2) && after.some((p) => p === opp + 'q');
  d.kingLosesCastle = move.piece === 'k' && !d.castle && ply <= 30;
  d.kingAfter = kiA;
  d.materialAfter = material(after);
  d.passedPush = move.piece === 'p' && isPassed(after, to, me);
  d.rookOpenFile = move.piece === 'r' && fileOpen(after, to & 7);
  d.attacksKingZone = (() => { const ok = kingInfo(after, opp); if (!ok) return false; return attacksFrom(after, to).some((s) => Math.abs((s & 7) - ok.file) <= 1 && Math.abs((s >> 3) - (ok.sq >> 3)) <= 1); })();
  return d;
}

function isPassed(sq, s, color) {
  const f = s & 7, r = s >> 3, dir = color === 'w' ? 1 : -1;
  for (let rr = r + dir; rr >= 0 && rr < 8; rr += dir) for (const df of [-1, 0, 1]) { const ff = f + df; if (ff < 0 || ff > 7) continue; if (sq[rr * 8 + ff] === other(color) + 'p') return false; }
  return true;
}
function fileOpen(sq, f) { for (let r = 0; r < 8; r++) if (sq[r * 8 + f] && sq[r * 8 + f][1] === 'p') return false; return true; }
