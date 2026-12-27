/*
 * Opening book lookup (3,865 named lines from lichess-org/chess-openings, CC0).
 * Loaded with a <script> tag so it also works from file://.
 */
let loading = null;
const epd = (fen) => fen.split(' ').slice(0, 4).join(' ');

export function loadOpenings() {
  if (window.HAMLE_OPENINGS) return Promise.resolve(window.HAMLE_OPENINGS);
  if (loading) return loading;
  loading = new Promise((resolve) => {
    const s = document.createElement('script');
    s.src = new URL('data/openings.js', document.baseURI).href;
    s.onload = () => resolve(window.HAMLE_OPENINGS || null);
    s.onerror = () => resolve(null);
    document.head.appendChild(s);
  });
  return loading;
}

const db = () => window.HAMLE_OPENINGS;

export function openingAt(fen) {
  const d = db(); if (!d) return null;
  const i = d.named[epd(fen)];
  return i == null ? null : { eco: d.names[i][0], name: d.names[i][1] };
}

export function inBook(fen) {
  const d = db(); if (!d) return false;
  const k = epd(fen);
  return d.named[k] != null || d.next[k] != null;
}

export function bookMoves(fen) {
  const d = db(); if (!d) return [];
  const list = d.next[epd(fen)] || [];
  return list.map(([san, i]) => ({ san, eco: d.names[i][0], name: d.names[i][1] }));
}

/** Deepest named opening reached in a list of positions. */
export function openingOfGame(positions) {
  let best = null, ply = 0;
  for (let i = 0; i < Math.min(positions.length, 40); i++) {
    const o = openingAt(positions[i]);
    if (o) { best = o; ply = i; }
  }
  return best ? { ...best, ply } : null;
}
