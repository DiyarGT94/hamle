/* Small DOM + misc helpers */
export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

export function h(html) {
  const t = document.createElement('template');
  t.innerHTML = html.trim();
  return t.content.firstElementChild;
}

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export function on(el, ev, sel, fn) {
  if (typeof sel === 'function') { el.addEventListener(ev, sel); return () => el.removeEventListener(ev, sel); }
  const handler = (e) => { const t = e.target.closest(sel); if (t && el.contains(t)) fn(e, t); };
  el.addEventListener(ev, handler);
  return () => el.removeEventListener(ev, handler);
}

export const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export const raf = () => new Promise((r) => requestAnimationFrame(r));
export const isMobile = () => window.matchMedia('(max-width: 900px)').matches;

export function debounce(fn, ms) { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; }

export function today() { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
export function daysBetween(a, b) { return Math.round((new Date(b) - new Date(a)) / 86400000); }

export function fmtDate(s, lang) {
  if (!s) return '';
  const m = /^(\d{4})[.-](\d{2})[.-](\d{2})/.exec(s);
  if (!m) return s;
  const d = new Date(+m[1], +m[2] - 1, +m[3]);
  try { return d.toLocaleDateString(lang === 'tr' ? 'tr-TR' : 'en-GB', { day: 'numeric', month: 'short', year: 'numeric' }); } catch (e) { return s; }
}

export function confetti(x = window.innerWidth / 2, y = window.innerHeight / 3, n = 70) {
  const c = document.createElement('canvas');
  c.className = 'confetti';
  c.width = window.innerWidth * devicePixelRatio; c.height = window.innerHeight * devicePixelRatio;
  document.body.appendChild(c);
  const g = c.getContext('2d'); g.scale(devicePixelRatio, devicePixelRatio);
  const colors = ['#1F56C3', '#14A39A', '#E5533D', '#D4A72C', '#7C5CD6', '#3DAA55'];
  const P = Array.from({ length: n }, () => ({ x, y, vx: (Math.random() - 0.5) * 9, vy: -Math.random() * 9 - 3, r: Math.random() * 6 + 3, c: colors[(Math.random() * colors.length) | 0], a: Math.random() * 6, va: (Math.random() - 0.5) * 0.3 }));
  let t = 0;
  (function frame() {
    g.clearRect(0, 0, c.width, c.height);
    for (const p of P) { p.vy += 0.28; p.x += p.vx; p.y += p.vy; p.a += p.va; g.save(); g.translate(p.x, p.y); g.rotate(p.a); g.fillStyle = p.c; g.globalAlpha = Math.max(0, 1 - t / 90); g.fillRect(-p.r / 2, -p.r / 4, p.r, p.r / 2); g.restore(); }
    if (++t < 90) requestAnimationFrame(frame); else c.remove();
  })();
}

/** Tiny key-value store: IndexedDB with localStorage fallback (works on file:// too). */
export class KV {
  constructor(name = 'hamle') { this.name = name; this.db = null; this.ready = this._open(); }
  async _open() {
    try {
      if (!('indexedDB' in window)) throw new Error('no idb');
      this.db = await new Promise((res, rej) => {
        const r = indexedDB.open(this.name, 1);
        r.onupgradeneeded = () => r.result.createObjectStore('kv');
        r.onsuccess = () => res(r.result);
        r.onerror = () => rej(r.error);
        setTimeout(() => rej(new Error('idb timeout')), 2500);
      });
    } catch (e) { this.db = null; }
  }
  async get(k) {
    await this.ready;
    if (!this.db) { try { const v = localStorage.getItem(this.name + ':' + k); return v ? JSON.parse(v) : undefined; } catch (e) { return undefined; } }
    return new Promise((res) => { const r = this.db.transaction('kv').objectStore('kv').get(k); r.onsuccess = () => res(r.result); r.onerror = () => res(undefined); });
  }
  async set(k, v) {
    await this.ready;
    if (!this.db) { try { localStorage.setItem(this.name + ':' + k, JSON.stringify(v)); } catch (e) { console.warn('storage full', e); } return; }
    return new Promise((res) => { const tx = this.db.transaction('kv', 'readwrite'); tx.objectStore('kv').put(v, k); tx.oncomplete = () => res(); tx.onerror = () => res(); });
  }
  async del(k) {
    await this.ready;
    if (!this.db) { localStorage.removeItem(this.name + ':' + k); return; }
    return new Promise((res) => { const tx = this.db.transaction('kv', 'readwrite'); tx.objectStore('kv').delete(k); tx.oncomplete = () => res(); tx.onerror = () => res(); });
  }
  async keys(prefix = '') {
    await this.ready;
    if (!this.db) { const out = []; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith(this.name + ':' + prefix)) out.push(k.slice(this.name.length + 1)); } return out; }
    return new Promise((res) => { const r = this.db.transaction('kv').objectStore('kv').getAllKeys(); r.onsuccess = () => res(r.result.filter((k) => String(k).startsWith(prefix))); r.onerror = () => res([]); });
  }
}
