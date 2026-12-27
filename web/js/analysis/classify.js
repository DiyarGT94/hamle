/*
 * Win probability, expected-points loss, move classification and accuracy.
 *
 *  win(cp)   = 1 / (1 + e^(-0.00368208·cp))            (lichess model)
 *  loss      = max(0, win_best − win_played)          (expected points)
 *  accuracy  = 103.1668·e^(−0.04354·Δwin%) − 3.1669    (per move)
 *
 * Thresholds follow the widely published chess.com "Classification v2"
 * expected-points bands: best 0, excellent ≤.02, good ≤.05,
 * inaccuracy ≤.10, mistake ≤.20, blunder >.20.
 */
export const CLASSES = ['brilliant', 'great', 'best', 'excellent', 'good', 'book', 'forced', 'inaccuracy', 'mistake', 'miss', 'blunder'];
export const CLASS_META = {
  brilliant: { sym: '!!', color: '#1FB8AA', good: true },
  great: { sym: '!', color: '#4C83D6', good: true },
  best: { sym: '★', color: '#77B23A', good: true },
  excellent: { sym: '👍', color: '#8DBB45', good: true },
  good: { sym: '✓', color: '#98B488', good: true },
  book: { sym: '📖', color: '#B48D63', good: true },
  forced: { sym: '→', color: '#919198', good: true },
  inaccuracy: { sym: '?!', color: '#E9B420', good: false },
  mistake: { sym: '?', color: '#F08A2C', good: false },
  miss: { sym: '✕', color: '#E8603C', good: false },
  blunder: { sym: '??', color: '#E0352B', good: false }
};

export function cpToWin(cp) {
  const c = Math.max(-1000, Math.min(1000, cp));
  return 1 / (1 + Math.exp(-0.00368208 * c));
}

/** score object {cp, mate} (White's view) → White win probability 0..1 */
export function winWhite(s) {
  if (!s) return 0.5;
  if (s.terminal === 'mate') return s.winner === 'w' ? 1 : 0;
  if (s.terminal === 'draw') return 0.5;
  if (s.mate != null) return s.mate > 0 ? 1 : s.mate < 0 ? 0 : (s.winner === 'w' ? 1 : 0);
  return cpToWin(s.cp || 0);
}

export function cpWhite(s) {
  if (!s) return 0;
  if (s.terminal === 'mate' || (s.mate != null)) {
    const sign = s.terminal === 'mate' ? (s.winner === 'w' ? 1 : -1) : Math.sign(s.mate || (s.winner === 'w' ? 1 : -1));
    return sign * 1000;
  }
  if (s.terminal === 'draw') return 0;
  return Math.max(-1000, Math.min(1000, s.cp || 0));
}

export function moveAccuracy(winBeforePct, winAfterPct) {
  const d = Math.max(0, winBeforePct - winAfterPct);
  const a = 103.1668 * Math.exp(-0.04354 * d) - 3.1669;
  return Math.max(0, Math.min(100, a));
}

export function baseClass(loss) {
  if (loss <= 0.0001) return 'best';
  if (loss <= 0.02) return 'excellent';
  if (loss <= 0.05) return 'good';
  if (loss <= 0.10) return 'inaccuracy';
  if (loss <= 0.20) return 'mistake';
  return 'blunder';
}

/** Lichess-style game accuracy: (volatility-weighted mean + harmonic mean) / 2 */
export function gameAccuracy(records, color, winSeriesWhite) {
  const mine = records.filter((r) => r.color === color);
  if (!mine.length) return null;
  const n = winSeriesWhite.length;
  const win = Math.max(2, Math.min(8, Math.round(n / 10)));
  const weights = [];
  for (let i = 0; i < n - 1; i++) {
    const a = Math.max(0, i - win + 1), seg = winSeriesWhite.slice(a, i + 2).map((x) => x * 100);
    const mean = seg.reduce((s, x) => s + x, 0) / seg.length;
    const sd = Math.sqrt(seg.reduce((s, x) => s + (x - mean) ** 2, 0) / seg.length);
    weights.push(Math.max(0.5, Math.min(12, sd)));
  }
  let ws = 0, wsum = 0, hs = 0;
  for (const r of mine) {
    const w = weights[r.ply - 1] ?? 1;
    ws += r.accuracy * w; wsum += w;
    hs += 1 / Math.max(r.accuracy, 1);
  }
  const weighted = ws / wsum;
  const harmonic = mine.length / hs;
  return Math.round(((weighted + harmonic) / 2) * 10) / 10;
}

export function phaseGrade(acc) {
  if (acc == null) return null;
  if (acc >= 88) return 'best';
  if (acc >= 75) return 'excellent';
  if (acc >= 62) return 'good';
  if (acc >= 48) return 'inaccuracy';
  if (acc >= 35) return 'mistake';
  return 'blunder';
}
