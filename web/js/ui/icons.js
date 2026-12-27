/* Line icon set (24×24, SF-Symbols-like). */
const P = {
  home: '<path d="M3.5 10.5 12 3.8l8.5 6.7"/><path d="M5.5 9.2V20h13V9.2"/><path d="M10 20v-5.5h4V20"/>',
  review: '<path d="M4 19h16"/><path d="M6 15l3.5-4 3 2.5L18 7"/><circle cx="18" cy="7" r="1.4"/>',
  train: '<path d="M12 4 2.8 8.6 12 13.2l9.2-4.6z"/><path d="M6.5 10.6v4.3c1.6 1.4 3.4 2.1 5.5 2.1s3.9-.7 5.5-2.1v-4.3"/><path d="M21.2 8.6V14"/>',
  play: '<path d="M7.5 20.5h9"/><path d="M8.6 20.5c.3-2.4 1-4.3 2.2-5.6-1.8-.2-3.2-1.3-3.2-3.4 0-2.8 2.4-5.2 5.9-6.8l1.3 1.6c1.6.9 2.6 2.6 2.6 4.6 0 2.7-1.1 4.6-2.2 6.4-.6 1-.9 2.1-1 3.2"/><circle cx="12.4" cy="8.8" r=".7" fill="currentColor" stroke="none"/>',
  profile: '<circle cx="12" cy="8.2" r="3.8"/><path d="M4.8 20.2c1.1-3.6 3.8-5.4 7.2-5.4s6.1 1.8 7.2 5.4"/>',
  studio: '<path d="M12 3.2 20 7.6v8.8L12 20.8 4 16.4V7.6z"/><path d="M4 7.6l8 4.4 8-4.4"/><path d="M12 12v8.8"/>',
  first: '<path d="M6 5v14"/><path d="M18 6 10 12l8 6z"/>',
  prev: '<path d="M15 5 8 12l7 7"/>',
  next: '<path d="M9 5l7 7-7 7"/>',
  last: '<path d="M18 5v14"/><path d="M6 6l8 6-8 6z"/>',
  playf: '<path d="M8 5.5v13l10.5-6.5z" fill="currentColor"/>',
  pause: '<path d="M8 5.5v13M16 5.5v13" stroke-width="2.6"/>',
  flip: '<path d="M7 4v14"/><path d="M4 7l3-3 3 3"/><path d="M17 20V6"/><path d="M20 17l-3 3-3-3"/>',
  camera: '<path d="M4 8.5h3.2L9 6h6l1.8 2.5H20V19H4z"/><circle cx="12" cy="13.3" r="3.4"/>',
  cube: '<path d="M12 3.2 20 7.6v8.8L12 20.8 4 16.4V7.6z"/><path d="M4 7.6l8 4.4 8-4.4M12 12v8.8"/>',
  grid: '<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M4 12h16M12 4v16"/>',
  sound: '<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z"/><path d="M15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a7.8 7.8 0 0 1 0 11"/>',
  mute: '<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z"/><path d="M16 9.5l5 5M21 9.5l-5 5"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2.8v2.4M12 18.8v2.4M4.2 7.5l2 1.2M17.8 15.3l2 1.2M4.2 16.5l2-1.2M17.8 8.7l2-1.2"/><circle cx="12" cy="12" r="7"/>',
  paste: '<rect x="5" y="4.5" width="14" height="16.5" rx="2.4"/><path d="M9 4.5V3.2h6v1.3"/><path d="M8.5 10h7M8.5 13.5h7M8.5 17h4"/>',
  sparkle: '<path d="M12 3.5 13.7 9 19 10.5 13.7 12 12 17.5 10.3 12 5 10.5 10.3 9z"/><path d="M18.5 15.5l.7 2 2 .7-2 .7-.7 2-.7-2-2-.7 2-.7z"/>',
  flame: '<path d="M12 21c-3.7 0-6.3-2.6-6.3-6 0-3 2.1-5.2 3.6-7.2.3 1.6 1.1 2.6 2.1 3.2-.2-3.3 1.4-5.9 3.6-7.6-.1 2.9 1.2 4.6 2.6 6.4 1.1 1.4 1.9 2.9 1.9 5.2 0 3.4-3 6-7.5 6z" fill="currentColor" stroke="none"/>',
  bolt: '<path d="M13.5 2.8 5.5 13.5h6l-1 7.7 8-10.7h-6z" fill="currentColor" stroke="none"/>',
  heart: '<path d="M12 20.2S3.8 15.2 3.8 9.4A4.3 4.3 0 0 1 12 7.3a4.3 4.3 0 0 1 8.2 2.1c0 5.8-8.2 10.8-8.2 10.8z" fill="currentColor" stroke="none"/>',
  check: '<path d="M5 12.5l4.3 4.3L19 7.2" stroke-width="2.4"/>',
  x: '<path d="M6 6l12 12M18 6 6 18" stroke-width="2.2"/>',
  info: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5.5M12 7.8v.4"/>',
  bulb: '<path d="M9 17.5h6M10 20.5h4"/><path d="M12 3.5a5.8 5.8 0 0 0-3.4 10.5c.6.5.9 1.2.9 2v1.5h5V16c0-.8.3-1.5.9-2A5.8 5.8 0 0 0 12 3.5z"/>',
  undo: '<path d="M8.5 8H15a5 5 0 0 1 0 10H9"/><path d="M11.5 4.8 8.2 8l3.3 3.2"/>',
  trash: '<path d="M4.5 6.5h15M9.5 6.5V4.2h5v2.3M6.5 6.5l1 13.5h9l1-13.5"/>',
  download: '<path d="M12 4v11M7.5 10.5 12 15l4.5-4.5M5 19.5h14"/>',
  upload: '<path d="M12 15V4M7.5 8.5 12 4l4.5 4.5M5 19.5h14"/>',
  globe: '<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.4 2.5 3.4 5.3 3.4 8.5s-1 6-3.4 8.5c-2.4-2.5-3.4-5.3-3.4-8.5s1-6 3.4-8.5z"/>',
  moon: '<path d="M19.5 14.6A7.8 7.8 0 0 1 9.4 4.5 7.8 7.8 0 1 0 19.5 14.6z"/>',
  sun: '<circle cx="12" cy="12" r="3.8"/><path d="M12 2.8v2M12 19.2v2M2.8 12h2M19.2 12h2M5.5 5.5l1.4 1.4M17.1 17.1l1.4 1.4M5.5 18.5l1.4-1.4M17.1 6.9l1.4-1.4"/>',
  eye: '<path d="M2.8 12S6.2 5.8 12 5.8 21.2 12 21.2 12 17.8 18.2 12 18.2 2.8 12 2.8 12z"/><circle cx="12" cy="12" r="2.8"/>',
  close: '<path d="M6 6l12 12M18 6 6 18"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  book: '<path d="M4 5.5c2.7-1 5.4-1 8 .8 2.6-1.8 5.3-1.8 8-.8v13c-2.7-1-5.4-1-8 .8-2.6-1.8-5.3-1.8-8-.8z"/><path d="M12 6.3v13"/>',
  trophy: '<path d="M8 4.5h8v4.2a4 4 0 0 1-8 0z"/><path d="M8 6H4.8c0 2.6 1.3 4 3.4 4.3M16 6h3.2c0 2.6-1.3 4-3.4 4.3"/><path d="M12 12.7v3.3M8.5 20h7M9.5 20c0-2 1.1-3.6 2.5-4 1.4.4 2.5 2 2.5 4"/>',
  target: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.8"/><circle cx="12" cy="12" r="1.2" fill="currentColor"/>',
  crown: '<path d="M4 17.5 3 7.5l5 4.2L12 5l4 6.7 5-4.2-1 10z"/><path d="M4.5 20.5h15"/>',
  users: '<circle cx="9" cy="8.5" r="3.3"/><path d="M3 19.5c.8-3 3.1-4.6 6-4.6s5.2 1.6 6 4.6"/><path d="M15.5 5.6a3.3 3.3 0 0 1 0 6M17.5 14.9c1.8.5 3 1.9 3.5 4.6"/>',
  arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  swords: '<path d="M4 4l9.5 9.5M4 4h3.5L17 13.5M4 4v3.5L13.5 17"/><path d="M14.5 17.5l3-3M16 19l3-3M18.5 18.5l2 2"/>',
  wand: '<path d="M4 20 15 9"/><path d="M14 4.5v2.5M18.8 6.2l-1.8 1.8M19.5 11H17M12.5 6.5 15 9l-2.5 2.5L10 9z"/>',
  layers: '<path d="M12 4 3 8.5l9 4.5 9-4.5z"/><path d="M3 12.5l9 4.5 9-4.5M3 16.5l9 4.5 9-4.5"/>',
  palette: '<path d="M12 3.5a8.5 8.5 0 1 0 0 17c1.3 0 1.7-1 1.2-2-.6-1.2.2-2.5 1.5-2.5H17a3.5 3.5 0 0 0 3.5-3.5c0-5-3.8-9-8.5-9z"/><circle cx="7.8" cy="11" r="1.1" fill="currentColor"/><circle cx="10.5" cy="7.3" r="1.1" fill="currentColor"/><circle cx="15" cy="7.6" r="1.1" fill="currentColor"/>',
  bot: '<rect x="5" y="8" width="14" height="11" rx="3"/><path d="M12 4.5V8M9.3 13h.01M14.7 13h.01M9.5 16.5h5"/>',
  chart: '<path d="M4 20V4M4 20h16"/><path d="M8 16v-4M12 16V8M16 16v-6"/>',
  graduation: '<path d="M12 4 2.8 8.6 12 13.2l9.2-4.6z"/><path d="M6.5 10.6v4.3c1.6 1.4 3.4 2.1 5.5 2.1s3.9-.7 5.5-2.1v-4.3"/>',
  lock: '<rect x="5.5" y="10.5" width="13" height="10" rx="2.2"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5"/>',
  star: '<path d="M12 3.8l2.5 5.2 5.7.8-4.1 4 1 5.6L12 16.8l-5.1 2.6 1-5.6-4.1-4 5.7-.8z" fill="currentColor" stroke="none"/>',
  flag: '<path d="M5.5 21V4"/><path d="M5.5 4.5h11l-2.2 3.8 2.2 3.8h-11"/>',
  cloud: '<path d="M7.5 18.5h9.8a4.2 4.2 0 0 0 .6-8.4 5.8 5.8 0 0 0-11.2 1.3 3.6 3.6 0 0 0 .8 7.1z"/>',
  mail: '<rect x="3.5" y="5.5" width="17" height="13" rx="2.4"/><path d="M4 7l8 6 8-6"/>',
  logout: '<path d="M14.5 4.5h3a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2h-3"/><path d="M10 8l-4 4 4 4M6 12h9.5"/>',
  userplus: '<circle cx="9.5" cy="8.3" r="3.6"/><path d="M3.2 19.8c.9-3.4 3.3-5.1 6.3-5.1s5.4 1.7 6.3 5.1"/><path d="M18.5 8v6M15.5 11h6"/>',
  import: '<path d="M12 3.8v10.5M7.8 10.2 12 14.4l4.2-4.2"/><path d="M4.5 15.5v3a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2v-3"/>',
  refresh: '<path d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3"/><path d="M19.5 4.5v4.2h-4.2"/>',
  medal: '<circle cx="12" cy="14.5" r="5.5"/><path d="M8.5 3.5h7l-2 6.2M10.5 9.7 8.5 3.5"/><path d="M12 12.2l.8 1.6 1.7.25-1.25 1.2.3 1.7-1.55-.8-1.55.8.3-1.7-1.25-1.2 1.7-.25z" fill="currentColor" stroke="none"/>',
  share: '<path d="M12 15V3.8M8 7.5l4-4 4 4"/><path d="M6 11H5v9h14v-9h-1"/>'
};

export function icon(name, size = 22, extra = '') {
  const p = P[name] || P.info;
  return `<svg class="ic ic-${name}" ${extra} width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
}

/** Classification badges — gradient medallions with path-drawn glyphs (no font dependence). */
import { CLASS_META } from '../analysis/classify.js';
export const BADGE_GRAD = {
  brilliant: ['#2FC7B8', '#0F857B'], great: ['#5B92E2', '#2C5AA8'], best: ['#8AC24A', '#55851E'], excellent: ['#A0C85A', '#6A952A'],
  good: ['#A9C29A', '#77926A'], book: ['#C7A276', '#8C6842'], forced: ['#A6A6AD', '#73737A'],
  inaccuracy: ['#F4C944', '#C4930C'], mistake: ['#F6A24C', '#CC6A14'], miss: ['#F27A5A', '#C04227'], blunder: ['#EE544C', '#AC1D17']
};
const W = '#fff';
const excl = (x, s = 1) => `<g transform="translate(${x} 12) scale(${s}) translate(-12 -12)"><path d="M10.72 6.4a1.28 1.28 0 0 1 2.56 0l-.38 6.75a.9.9 0 0 1-1.8 0z" fill="${W}"/><circle cx="12" cy="16.55" r="1.38" fill="${W}"/></g>`;
const quest = (x, s = 1) => `<g transform="translate(${x} 12) scale(${s}) translate(-12 -12)"><path d="M9.35 9.3a2.65 2.65 0 1 1 4.05 2.25c-.95.55-1.4 1.05-1.4 2.1v.35" fill="none" stroke="${W}" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round"/><circle cx="12" cy="16.75" r="1.35" fill="${W}"/></g>`;
const GLYPH = {
  brilliant: excl(9.15) + excl(14.85),
  great: excl(12, 1.12),
  best: `<path d="M12 5.6l1.95 3.95 4.35.63-3.15 3.07.74 4.33L12 15.53l-3.89 2.05.74-4.33-3.15-3.07 4.35-.63z" fill="${W}"/>`,
  excellent: `<path d="M6.9 12.6l3.2 3.2 6.9-7.3" fill="none" stroke="${W}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/><path d="M17.6 4.6l.55 1.4 1.4.55-1.4.55-.55 1.4-.55-1.4-1.4-.55 1.4-.55z" fill="${W}"/>`,
  good: `<path d="M7.4 12.5l3 3 6.2-6.6" fill="none" stroke="${W}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>`,
  book: `<path d="M6.3 7.9c1.9-.65 3.8-.5 5.7.65 1.9-1.15 3.8-1.3 5.7-.65v8.6c-1.9-.65-3.8-.5-5.7.65-1.9-1.15-3.8-1.3-5.7-.65z" fill="${W}"/><path d="M12 8.6v8.5" stroke="rgba(0,0,0,.28)" stroke-width="1"/>`,
  forced: `<path d="M6.6 12h9.6M12.8 8.2l3.8 3.8-3.8 3.8" fill="none" stroke="${W}" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/>`,
  inaccuracy: quest(9.7, 0.9) + excl(15.3, 0.9),
  mistake: quest(12, 1.08),
  miss: `<circle cx="12" cy="12" r="5.4" fill="none" stroke="${W}" stroke-width="2"/><path d="M7.4 16.6 16.6 7.4" stroke="${W}" stroke-width="2.3" stroke-linecap="round"/>`,
  blunder: quest(9.2, 0.9) + quest(14.8, 0.9)
};
function defsFor(cls, id) {
  const [a, b] = BADGE_GRAD[cls];
  return `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;
}
let defsReady = false;
function ensureDefs() {
  if (defsReady || typeof document === 'undefined' || !document.body) return;
  defsReady = true;
  const d = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  d.setAttribute('width', '0'); d.setAttribute('height', '0'); d.setAttribute('aria-hidden', 'true');
  d.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden';
  d.innerHTML = `<defs>${Object.keys(BADGE_GRAD).map((c) => defsFor(c, 'hb-' + c)).join('')}</defs>`;
  document.body.appendChild(d);
}
function badgeBody(cls, fillRef) {
  return `<circle cx="12" cy="12.5" r="11" fill="rgba(0,0,0,.18)"/><circle cx="12" cy="12" r="11" fill="${fillRef}"/><path d="M3.4 9.2A9 9 0 0 1 20.6 9.2 14 9 0 0 0 3.4 9.2z" fill="rgba(255,255,255,.2)"/><circle cx="12" cy="12" r="10.35" fill="none" stroke="rgba(255,255,255,.38)" stroke-width=".8"/>${GLYPH[cls] || ''}`;
}
export function clsBadge(cls, size = 20) {
  if (!CLASS_META[cls] || !BADGE_GRAD[cls]) return '';
  ensureDefs();
  return `<svg class="cls-badge" width="${size}" height="${size}" viewBox="0 0 24 24" role="img" aria-label="${cls}">${badgeBody(cls, `url(#hb-${cls})`)}</svg>`;
}
/** Self-contained SVG (own gradient) for canvases and textures. */
export function clsBadgeSVG(cls, size = 64) {
  if (!BADGE_GRAD[cls]) return '';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 24 24"><defs>${defsFor(cls, 'g')}</defs>${badgeBody(cls, 'url(#g)')}</svg>`;
}
export function clsBadgeDataURI(cls, size = 64) {
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(clsBadgeSVG(cls, size));
}
