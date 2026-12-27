/*
 * Procedural board textures (no image files): wood, grass pitch, concrete,
 * marble, çini glaze, ice, sand. Used as 2D square backgrounds and as the
 * 3D board surface texture.
 */
import { PALETTES } from './cini.js';

export const BOARD_THEMES = {
  walnut: { light: '#E9CFA6', dark: '#9C6B43', tex: 'wood' },
  tournament: { light: '#EEEED2', dark: '#769656', tex: null },
  grass: { light: '#7DB443', dark: '#4F8A27', tex: 'grass' },
  concrete: { light: '#D2D0CB', dark: '#8F8D88', tex: 'concrete' },
  marble: { light: '#EEECE6', dark: '#6F807E', tex: 'marble' },
  cini: { light: '#F7F1E3', dark: '#2A59AE', tex: 'cini' },
  ice: { light: '#EAF5FC', dark: '#8DB6D6', tex: 'ice' },
  sand: { light: '#F0DDB2', dark: '#C49C64', tex: 'sand' },
  midnight: { light: '#5C647A', dark: '#2D3344', tex: null },
  custom: { light: '#E8E2F4', dark: '#7A6AAE', tex: null }
};
export const THEME_KEYS = Object.keys(BOARD_THEMES);

export function themeColors(key, settings) {
  const t = BOARD_THEMES[key] || BOARD_THEMES.walnut;
  if (key === 'custom' && settings) return { ...t, light: settings.customLight || t.light, dark: settings.customDark || t.dark };
  return t;
}

// ---------- noise ----------
function rng(seed) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return (s >>> 0) / 4294967296; }; }
function makeNoise(seed) {
  const r = rng(seed); const P = new Uint8Array(512); const G = new Float32Array(256);
  for (let i = 0; i < 256; i++) { P[i] = i; G[i] = r() * 2 - 1; }
  for (let i = 255; i > 0; i--) { const j = (r() * (i + 1)) | 0; [P[i], P[j]] = [P[j], P[i]]; }
  for (let i = 0; i < 256; i++) P[i + 256] = P[i];
  const fade = (t) => t * t * (3 - 2 * t);
  return (x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
    const a = G[P[(xi & 255) + P[yi & 255]]], b = G[P[((xi + 1) & 255) + P[yi & 255]]];
    const c = G[P[(xi & 255) + P[(yi + 1) & 255]]], d = G[P[((xi + 1) & 255) + P[(yi + 1) & 255]]];
    const u = fade(xf), v = fade(yf);
    return (a * (1 - u) + b * u) * (1 - v) + (c * (1 - u) + d * u) * v;
  };
}
function fbm(n, x, y, oct = 4) { let s = 0, a = 0.5, f = 1; for (let i = 0; i < oct; i++) { s += a * n(x * f, y * f); a *= 0.5; f *= 2; } return s; }
const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const clamp255 = (v) => (v < 0 ? 0 : v > 255 ? 255 : v);

function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }

/** Paint a texture region with per-pixel shader fn(x,y) -> brightness multiplier & optional tint */
function shade(g, x0, y0, w, h, base, fn) {
  const img = g.getImageData(x0, y0, w, h); const d = img.data; const [r, gg, b] = hex(base);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4; const res = fn(x, y);
    const k = typeof res === 'number' ? res : res[0]; const add = typeof res === 'number' ? 0 : res[1];
    d[i] = clamp255(r * k + add); d[i + 1] = clamp255(gg * k + add); d[i + 2] = clamp255(b * k + add); d[i + 3] = 255;
  }
  g.putImageData(img, x0, y0);
}

const N1 = makeNoise(11), N2 = makeNoise(29), N3 = makeNoise(53);

function paintSquare(g, x0, y0, s, tex, color, light, seed, ctx = {}) {
  const off = seed * 37.13;
  switch (tex) {
    case 'wood': {
      const vertical = ctx.parquet ? ((seed % 2) === 0) : true;
      shade(g, x0, y0, s, s, color, (x, y) => {
        const u = vertical ? x / s : y / s, v = vertical ? y / s : x / s;
        const w = fbm(N1, u * 3 + off, v * 0.6, 3) * 2.4;
        const grain = Math.sin((u * 22 + w * 3.2) * Math.PI) * 0.5 + 0.5;
        const fine = fbm(N2, u * 60 + off, v * 4, 2);
        return 0.86 + grain * 0.12 + fine * 0.08 + (light ? 0.02 : 0);
      });
      break;
    }
    case 'grass': {
      shade(g, x0, y0, s, s, color, (x, y) => {
        const gx = (x0 + x) / 96, gy = (y0 + y) / 96;
        const big = fbm(N1, gx * 0.7, gy * 0.7, 3) * 0.12;
        const blades = fbm(N2, (x0 + x) / 3.2, (y0 + y) / 11, 2) * 0.22;
        const speck = N3((x0 + x) * 1.7, (y0 + y) * 1.7) * 0.06;
        return 0.84 + big + blades + speck;
      });
      // short blade strokes
      const r = rng(seed * 7 + 3);
      g.lineWidth = Math.max(1, s / 200);
      for (let i = 0; i < s * 1.2; i++) {
        const x = x0 + r() * s, y = y0 + r() * s, l = s * (0.02 + r() * 0.03);
        g.strokeStyle = r() < 0.5 ? 'rgba(255,255,200,.10)' : 'rgba(0,40,0,.12)';
        g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * l * 0.5, y - l); g.stroke();
      }
      break;
    }
    case 'concrete': {
      shade(g, x0, y0, s, s, color, (x, y) => {
        const gx = (x0 + x), gy = (y0 + y);
        const cloud = fbm(N1, gx / 140 + off, gy / 140, 4) * 0.14;
        const fine = N2(gx * 0.9, gy * 0.9) * 0.07 + N3(gx * 2.3, gy * 2.3) * 0.05;
        return 0.95 + cloud + fine;
      });
      const r = rng(seed * 13 + 1);
      for (let i = 0; i < s * 0.9; i++) { const rr = r() * s * 0.007 + 0.4; g.fillStyle = r() < 0.6 ? 'rgba(40,40,40,.25)' : 'rgba(255,255,255,.22)'; g.beginPath(); g.arc(x0 + r() * s, y0 + r() * s, rr, 0, 6.3); g.fill(); }
      // tile seams
      g.strokeStyle = 'rgba(0,0,0,.18)'; g.lineWidth = Math.max(1, s / 90); g.strokeRect(x0 + g.lineWidth / 2, y0 + g.lineWidth / 2, s - g.lineWidth, s - g.lineWidth);
      g.strokeStyle = 'rgba(255,255,255,.14)'; g.lineWidth = Math.max(1, s / 160); g.strokeRect(x0 + s / 60, y0 + s / 60, s - s / 30, s - s / 30);
      break;
    }
    case 'marble': {
      const ang = (seed * 1.7) % 3.14;
      const ca = Math.cos(ang), sa = Math.sin(ang);
      shade(g, x0, y0, s, s, color, (x, y) => {
        const u = (x * ca - y * sa) / s, v = (x * sa + y * ca) / s;
        const t = fbm(N1, u * 2.2 + off, v * 2.2, 5) * 5;
        const vein = Math.pow(Math.abs(Math.sin((u * 4 + t) * Math.PI)), 0.28);
        const cloud = fbm(N2, u * 3 + off, v * 3, 3) * 0.1;
        return [0.78 + vein * 0.26 + cloud, light ? 0 : -6];
      });
      break;
    }
    case 'cini': {
      shade(g, x0, y0, s, s, color, (x, y) => {
        const gloss = fbm(N1, (x0 + x) / 220, (y0 + y) / 220, 3) * 0.08;
        return 0.97 + gloss + N3((x0 + x) * 0.6, (y0 + y) * 0.6) * 0.02;
      });
      const P = PALETTES.kutahya; const cx = x0 + s / 2, cy = y0 + s / 2, R = s * 0.2;
      g.save(); g.globalAlpha = light ? 0.22 : 0.18;
      g.fillStyle = light ? P.cob : '#FFFFFF';
      for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + Math.PI / 4; g.beginPath(); g.ellipse(cx + Math.cos(a) * R * 0.55, cy + Math.sin(a) * R * 0.55, R * 0.5, R * 0.26, a, 0, Math.PI * 2); g.fill(); }
      g.fillStyle = light ? P.red : P.yel; g.beginPath(); g.arc(cx, cy, R * 0.22, 0, 6.3); g.fill();
      g.restore();
      // crackle
      g.strokeStyle = light ? 'rgba(30,60,120,.07)' : 'rgba(255,255,255,.07)'; g.lineWidth = 1;
      const r = rng(seed * 3 + 7);
      for (let i = 0; i < 7; i++) { g.beginPath(); let x = x0 + r() * s, y = y0 + r() * s; g.moveTo(x, y); for (let k = 0; k < 4; k++) { x += (r() - 0.5) * s * 0.3; y += (r() - 0.5) * s * 0.3; g.lineTo(x, y); } g.stroke(); }
      break;
    }
    case 'ice': {
      shade(g, x0, y0, s, s, color, (x, y) => 0.94 + fbm(N1, (x0 + x) / 90, (y0 + y) / 90, 4) * 0.16 + N2((x0 + x) * 1.4, (y0 + y) * 1.4) * 0.03);
      const r = rng(seed * 5 + 9);
      g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = Math.max(1, s / 220);
      for (let i = 0; i < 5; i++) { g.beginPath(); let x = x0 + r() * s, y = y0 + r() * s; g.moveTo(x, y); for (let k = 0; k < 5; k++) { x += (r() - 0.5) * s * 0.35; y += (r() - 0.5) * s * 0.35; g.lineTo(x, y); } g.stroke(); }
      break;
    }
    case 'sand': {
      shade(g, x0, y0, s, s, color, (x, y) => {
        const gx = x0 + x, gy = y0 + y;
        const ripple = Math.sin((gy / s * 9 + fbm(N1, gx / 120, gy / 120, 3) * 4) * Math.PI) * 0.035;
        return 0.95 + ripple + N2(gx * 2.1, gy * 2.1) * 0.08 + fbm(N3, gx / 200, gy / 200, 2) * 0.08;
      });
      break;
    }
    default: g.fillStyle = color; g.fillRect(x0, y0, s, s);
  }
}

const cache = new Map();
/** CSS url() of a single square texture for the 2D board. */
export function squareTextureCSS(themeKey, light) {
  const t = BOARD_THEMES[themeKey];
  if (!t || !t.tex) return 'none';
  const key = themeKey + (light ? 'L' : 'D');
  if (cache.has(key)) return cache.get(key);
  const s = 192; const c = canvas(s, s); const g = c.getContext('2d');
  paintSquare(g, 0, 0, s, t.tex, light ? t.light : t.dark, light, light ? 3 : 4);
  let url = 'none';
  try { url = `url("${c.toDataURL('image/jpeg', 0.86)}")`; } catch (e) { /* noop */ }
  cache.set(key, url);
  return url;
}

/** Full 8×8 board surface canvas for WebGL. */
export function boardSurfaceCanvas(themeKey, settings, size = 1024) {
  const t = themeColors(themeKey, settings);
  const c = canvas(size, size); const g = c.getContext('2d');
  const s = size / 8;
  for (let r = 0; r < 8; r++) for (let f = 0; f < 8; f++) {
    const light = (r + f) % 2 === 1;
    const x = f * s, y = (7 - r) * s;
    if (t.tex) paintSquare(g, Math.round(x), Math.round(y), Math.round(s), t.tex, light ? t.light : t.dark, light, r * 8 + f + 1, { parquet: true });
    else { g.fillStyle = light ? t.light : t.dark; g.fillRect(x, y, s + 1, s + 1); }
  }
  if (t.tex === 'grass') { // mowing stripes across ranks
    for (let r = 0; r < 8; r++) { g.fillStyle = r % 2 ? 'rgba(255,255,255,.045)' : 'rgba(0,0,0,.035)'; g.fillRect(0, r * s, size, s); }
  }
  return c;
}

export function squareColorsCSS(themeKey, settings) {
  const t = themeColors(themeKey, settings);
  return { light: t.light, dark: t.dark, texL: squareTextureCSS(themeKey, true), texD: squareTextureCSS(themeKey, false), tex: !!t.tex };
}
