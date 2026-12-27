/*
 * Emblems — the coach and the lesson guides are shown as engraved
 * medallions with a Staunton piece (no cartoon faces). The mood of the
 * coach is expressed by the colour of the enamel. Player avatars are
 * monogram discs. The exported API is the same as the old mascot module.
 */
import { esc } from '../core/util.js';

const MOOD = {
  calm: ['#2B3E78', '#141E40'], happy: ['#1F8A66', '#0D4B37'], wow: ['#C9972A', '#71500B'],
  think: ['#4A4FA8', '#22265E'], worried: ['#C27A22', '#6B400C'], shock: ['#B6372F', '#5E1612']
};
const PIECE_TONE = { p: ['#2E6B8F', '#163A52'], n: ['#2B3E78', '#141E40'], b: ['#6A3F98', '#341C52'], r: ['#1F6E6A', '#0D3B39'], q: ['#9A2F45', '#4E1322'], k: ['#8A6A1F', '#4A370B'] };
let uid = 0;

function medallion(type, c1, c2, size, pieceColor = 'w') {
  const id = 'em' + (++uid);
  const p = `assets/pieces/cburnett/${pieceColor}${String(type || 'n').toUpperCase()}.svg`;
  return `<svg class="emblem" width="${size}" height="${size}" viewBox="0 0 64 64" aria-hidden="true">
<defs><radialGradient id="${id}a" cx="40%" cy="30%" r="75%"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></radialGradient>
<linearGradient id="${id}b" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F6DE97"/><stop offset=".45" stop-color="#C99A35"/><stop offset="1" stop-color="#8A6416"/></linearGradient></defs>
<circle cx="32" cy="33.2" r="30" fill="rgba(0,0,0,.22)"/>
<circle cx="32" cy="32" r="30" fill="url(#${id}b)"/>
<circle cx="32" cy="32" r="27.2" fill="url(#${id}a)"/>
<circle cx="32" cy="32" r="24.6" fill="none" stroke="rgba(246,222,151,.45)" stroke-width=".9" stroke-dasharray="1.2 2.1"/>
<image href="${p}" x="12.5" y="11.5" width="39" height="39" preserveAspectRatio="xMidYMid meet"/>
<path d="M9 25a24 22 0 0 1 46 0 30 16 0 0 0-46 0z" fill="rgba(255,255,255,.13)"/>
</svg>`;
}

/** Coach / guide emblem. `type` is a piece letter; `mood` tints the enamel. */
export function mascotSVG(type = 'n', o = {}) {
  const size = o.size || 64;
  if (o.monogram) return monogramSVG(o.monogram, { size, color: o.color });
  const mood = o.mood || 'calm';
  const [c1, c2] = o.tone === 'piece' ? (PIECE_TONE[type] || MOOD.calm) : (MOOD[mood] || MOOD.calm);
  return medallion(type, c1, c2, size, 'w');
}

/** Monogram avatar for players: initials on a jewel-tone disc, ring shows the side. */
const JEWELS = [['#2B4C9B', '#152a5e'], ['#1F7F70', '#0d4840'], ['#7A3E9D', '#40185a'], ['#A23B4E', '#5a1525'], ['#B0782A', '#62400c'], ['#3E6E3A', '#1e3d1b'], ['#2F6F95', '#133d57'], ['#8A4F2A', '#4a2610']];
export function monogramSVG(name, { size = 32, color = null, ring = true } = {}) {
  const n = String(name || '?').trim();
  let hsh = 0; for (const ch of n.toLowerCase()) hsh = (hsh * 31 + ch.charCodeAt(0)) >>> 0;
  const [a, b] = JEWELS[hsh % JEWELS.length];
  const parts = n.replace(/[_\-.]+/g, ' ').split(/\s+|(?=[A-Z][a-z])/).filter(Boolean);
  const ini = ((parts[0] || '?')[0] + (parts[1] ? parts[1][0] : (parts[0] || '').slice(1, 2))).toUpperCase();
  const id = 'mg' + (++uid);
  const ringCol = color === 'w' ? '#F4F1EA' : color === 'b' ? '#1E1F25' : 'rgba(255,255,255,.35)';
  return `<svg class="emblem mono" width="${size}" height="${size}" viewBox="0 0 40 40" aria-hidden="true"><defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs>${ring ? `<circle cx="20" cy="20" r="19.5" fill="${ringCol}" stroke="rgba(0,0,0,.18)" stroke-width=".6"/>` : ''}<circle cx="20" cy="20" r="${ring ? 16.6 : 19.5}" fill="url(#${id})"/><text x="20" y="25.2" text-anchor="middle" font-family="-apple-system,BlinkMacSystemFont,'SF Pro Display','Segoe UI',Roboto,sans-serif" font-weight="760" font-size="14.5" fill="#fff" letter-spacing=".4">${esc(ini)}</text></svg>`;
}

/** Account avatars: a chosen piece emblem on a chosen enamel colour. */
export const AVATARS = ['k', 'q', 'n', 'b', 'r', 'p'].flatMap((p) => ['calm', 'happy', 'wow', 'think', 'shock'].map((m) => `${p}-${m}`));
export function avatarSVG(code, size = 40) {
  const [p, m] = String(code || 'n-calm').split('-');
  return mascotSVG(p || 'n', { mood: m || 'calm', size });
}

/** Data URI (no external references) for places that need an image URL. */
export function mascotDataURI(type = 'n', color = 'w', mood = 'calm') {
  const [c1, c2] = MOOD[mood] || MOOD.calm;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><circle cx="32" cy="32" r="30" fill="#C99A35"/><circle cx="32" cy="32" r="27" fill="${c1}"/><circle cx="32" cy="32" r="20" fill="${c2}"/><text x="32" y="40" text-anchor="middle" font-size="22" font-family="serif" fill="#fff">${'♔♕♖♗♘♙'['kqrbnp'.indexOf(type)] || '♘'}</text></svg>`;
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
}

// Kept for API compatibility with the old animated mascots.
export function lookAt() {}
export function blinkLoop() { return () => {}; }
