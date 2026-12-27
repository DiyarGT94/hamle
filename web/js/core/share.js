/*
 * Share links without a server: the game is packed into the URL itself
 * (#/review/pgn:<base64url>). Only the headers that matter are kept and
 * clock comments are dropped, so a typical game fits in about 1 kB.
 */
const KEEP = ['Event', 'Site', 'Date', 'White', 'Black', 'Result', 'WhiteElo', 'BlackElo', 'TimeControl', 'ECO', 'FEN', 'SetUp'];

export function compactPgn(pgn) {
  const headers = [];
  String(pgn).replace(/\[(\w+)\s+"([^"]*)"\]/g, (m, k, v) => { if (KEEP.includes(k)) headers.push(`[${k} "${v}"]`); return ''; });
  const moves = String(pgn)
    .replace(/\[(\w+)\s+"[^"]*"\]/g, ' ')
    .replace(/\{[^}]*\}/g, ' ')
    .replace(/;[^\n]*/g, ' ')
    .replace(/\$\d+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return headers.join('\n') + (headers.length ? '\n\n' : '') + moves;
}

function toB64url(bytes) {
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function fromB64url(s) {
  const b64 = s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4);
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

export function encodeShared(pgn) { return toB64url(new TextEncoder().encode(compactPgn(pgn))); }
export function decodeShared(s) {
  try { return new TextDecoder().decode(fromB64url(decodeURIComponent(s))); } catch (e) { return null; }
}
