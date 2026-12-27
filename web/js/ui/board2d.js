/*
 * 2D chessboard: DOM squares + absolutely positioned pieces, SVG arrows,
 * classification badges, click & drag moves, promotion picker, çini frame.
 */
import { Chess } from '../../vendor/chess.min.js';
import { ciniFrameSVG } from './cini.js';
import { squareColorsCSS } from './textures.js';
import { mascotDataURI } from './mascots.js';
import { clsBadge } from './icons.js';

const FILES = 'abcdefgh';
export const spriteRegistry = (window.HAMLE_SPRITES = window.HAMLE_SPRITES || {});
const pieceURLCache = {};

export function pieceImage(set, code) { // code e.g. 'wK'
  if (set === 'mascot') set = 'royal';
  if (set !== 'classic' && spriteRegistry[set] && spriteRegistry[set][code]) return `url("${spriteRegistry[set][code]}")`;
  return `url("assets/pieces/cburnett/${code}.svg")`;
}

function parseFenBoard(fen) {
  const out = [];
  const rows = fen.split(' ')[0].split('/');
  for (let r = 0; r < 8; r++) {
    let f = 0;
    for (const ch of rows[r]) {
      if (/\d/.test(ch)) { f += +ch; continue; }
      const color = ch === ch.toUpperCase() ? 'w' : 'b';
      out.push({ sq: FILES[f] + (8 - r), code: color + ch.toUpperCase() });
      f++;
    }
  }
  return out;
}

let uid = 0;

export class Board2D {
  constructor(el, opts = {}) {
    this.el = el;
    this.o = Object.assign({ orientation: 'w', interactive: false, movable: 'both', coords: true, pieceSet: 'classic', theme: 'walnut', frame: 'kutahya', settings: null, onMove: null, animMs: 220, requestSprites: null }, opts);
    this.fen = null;
    this.pieces = new Map();
    this.sel = null;
    this.marks = [];
    this.arrows = [];
    this.badge = null;
    this.root = document.createElement('div');
    this.root.className = 'board2d';
    this.root.innerHTML = '<div class="frame"></div><div class="squares"></div><div class="pieces"></div><svg class="over" viewBox="0 0 800 800" preserveAspectRatio="none"></svg>';
    el.appendChild(this.root);
    this.frameEl = this.root.querySelector('.frame');
    this.sqEl = this.root.querySelector('.squares');
    this.pcEl = this.root.querySelector('.pieces');
    this.svg = this.root.querySelector('svg.over');
    this._buildSquares();
    this._applyAppearance();
    this.ro = new ResizeObserver(() => this._layout());
    this.ro.observe(this.root);
    this._bind();
    this._layout();
  }

  // ---------------- layout & appearance
  _buildSquares() {
    this.sqEl.innerHTML = '';
    this.sqEls = {};
    for (let row = 0; row < 8; row++) for (let col = 0; col < 8; col++) {
      const file = this.o.orientation === 'w' ? col : 7 - col;
      const rank = this.o.orientation === 'w' ? 8 - row : row + 1;
      const name = FILES[file] + rank;
      const d = document.createElement('div');
      d.className = 'sq ' + ((file + rank) % 2 === 1 ? 'l' : 'd');
      d.dataset.sq = name;
      if (this.o.coords) {
        if (col === 0) d.insertAdjacentHTML('beforeend', `<span class="coord r">${rank}</span>`);
        if (row === 7) d.insertAdjacentHTML('beforeend', `<span class="coord f">${FILES[file]}</span>`);
      }
      this.sqEl.appendChild(d);
      this.sqEls[name] = d;
    }
  }

  _applyAppearance() {
    const c = squareColorsCSS(this.o.theme, this.o.settings);
    this.root.style.setProperty('--sq-l', c.light);
    this.root.style.setProperty('--sq-d', c.dark);
    this.root.style.setProperty('--tex-l', c.texL);
    this.root.style.setProperty('--tex-d', c.texD);
    this.sqEl.classList.toggle('tex', c.tex);
    this.root.style.setProperty('--anim', this.o.animMs + 'ms');
    this._layout(true);
    this._renderPiecesImages();
  }

  _layout(force) {
    const w = this.root.clientWidth;
    if (!w) return;
    if (!force && w === this._w) return;
    this._w = w;
    const band = this.o.frame === 'none' ? 0 : Math.max(9, Math.round(w * 0.034));
    this.band = band;
    const inner = w - band * 2;
    for (const e of [this.sqEl, this.pcEl, this.svg]) { e.style.left = band + 'px'; e.style.top = band + 'px'; e.style.width = inner + 'px'; e.style.height = inner + 'px'; }
    this.root.style.setProperty('--sqpx', inner / 8 + 'px');
    if (this.o.frame === 'kutahya' || this.o.frame === 'iznik') {
      const svg = ciniFrameSVG(Math.round(w), Math.round(w), band, this.o.frame);
      this.frameEl.style.background = `url("data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}")`;
      this.frameEl.style.backgroundSize = '100% 100%';
    } else if (this.o.frame === 'wood') {
      this.frameEl.style.background = 'linear-gradient(135deg,#7a4f2c,#4b2f19 60%,#6a4426)';
      this.frameEl.style.boxShadow = 'inset 0 0 0 1px rgba(255,255,255,.12), 0 12px 40px rgba(20,30,60,.18)';
    } else {
      this.frameEl.style.background = 'none';
      this.frameEl.style.boxShadow = 'none';
    }
  }

  setAppearance(o) {
    const reorient = o.orientation && o.orientation !== this.o.orientation;
    const recoord = o.coords !== undefined && o.coords !== this.o.coords;
    Object.assign(this.o, o);
    if (reorient || recoord) { this._buildSquares(); this._placeAll(false); this._renderMarks(); this._renderArrows(); }
    this._applyAppearance();
  }
  setOrientation(c) { this.setAppearance({ orientation: c }); }

  // ---------------- coordinates
  _xy(sq) {
    const f = FILES.indexOf(sq[0]), r = +sq[1] - 1;
    return this.o.orientation === 'w' ? [f, 7 - r] : [7 - f, r];
  }
  _sqAt(clientX, clientY) {
    const rect = this.sqEl.getBoundingClientRect();
    const x = Math.floor(((clientX - rect.left) / rect.width) * 8), y = Math.floor(((clientY - rect.top) / rect.height) * 8);
    if (x < 0 || x > 7 || y < 0 || y > 7) return null;
    const f = this.o.orientation === 'w' ? x : 7 - x, r = this.o.orientation === 'w' ? 7 - y : y;
    return FILES[f] + (r + 1);
  }

  // ---------------- pieces
  _renderPiecesImages() {
    const set = this.o.pieceSet;
    if (set !== 'classic' && set !== 'mascot' && !(spriteRegistry[set] && spriteRegistry[set].wK) && this.o.requestSprites) {
      this.o.requestSprites(set).then(() => this._renderPiecesImages()).catch(() => {});
    }
    const cls = set === 'mascot' ? 'set-mascot' : set !== 'classic' && spriteRegistry[set] ? 'set-sprite' : '';
    for (const p of this.pieces.values()) { p.el.style.backgroundImage = pieceImage(set, p.code); p.el.className = 'pc ' + cls; }
  }

  _newPiece(code, sq) {
    const el = document.createElement('div');
    const set = this.o.pieceSet;
    el.className = 'pc ' + (set === 'mascot' ? 'set-mascot' : set !== 'classic' && spriteRegistry[set] ? 'set-sprite' : '');
    el.style.backgroundImage = pieceImage(set, code);
    const id = ++uid;
    const p = { id, code, sq, el };
    this._place(p, false);
    this.pcEl.appendChild(el);
    this.pieces.set(id, p);
    return p;
  }
  _place(p, animate = true) {
    const [x, y] = this._xy(p.sq);
    if (!animate) { p.el.style.transition = 'none'; p.el.style.transform = `translate(${x * 100}%, ${y * 100}%)`; void p.el.offsetWidth; p.el.style.transition = ''; }
    else p.el.style.transform = `translate(${x * 100}%, ${y * 100}%)`;
  }
  _placeAll(animate) { for (const p of this.pieces.values()) this._place(p, animate); }

  setPosition(fen, { lastMove = null, animate = true, check = true } = {}) {
    const next = parseFenBoard(fen);
    const old = [...this.pieces.values()];
    const used = new Set();
    const assigned = new Map();
    // 1) unchanged
    for (const n of next) {
      const o = old.find((p) => !used.has(p.id) && p.sq === n.sq && p.code === n.code);
      if (o) { used.add(o.id); assigned.set(n, o); }
    }
    // 2) moved piece from lastMove.from
    if (lastMove) {
      const n = next.find((x) => !assigned.has(x) && x.sq === lastMove.to);
      const o = old.find((p) => !used.has(p.id) && p.sq === lastMove.from);
      if (n && o) { used.add(o.id); if (o.code !== n.code) { o.code = n.code; o.el.style.backgroundImage = pieceImage(this.o.pieceSet, n.code); } o.sq = n.sq; assigned.set(n, o); }
    }
    // 3) nearest same-type
    for (const n of next) {
      if (assigned.has(n)) continue;
      let best = null, bd = 99;
      for (const p of old) {
        if (used.has(p.id) || p.code !== n.code) continue;
        const [ax, ay] = this._xy(p.sq), [bx, by] = this._xy(n.sq);
        const d = Math.abs(ax - bx) + Math.abs(ay - by);
        if (d < bd) { bd = d; best = p; }
      }
      if (best) { used.add(best.id); best.sq = n.sq; assigned.set(n, best); }
    }
    // remove captured
    for (const p of old) {
      if (!used.has(p.id)) {
        this.pieces.delete(p.id);
        if (animate) { p.el.classList.add('gone'); setTimeout(() => p.el.remove(), 260); } else p.el.remove();
      }
    }
    // place
    for (const n of next) {
      const p = assigned.get(n);
      if (p) {
        const skip = this._dragged && this._dragged === p.sq;
        this._place(p, animate && !skip);
      } else {
        const np = this._newPiece(n.code, n.sq);
        if (animate) { np.el.style.opacity = '0'; requestAnimationFrame(() => { np.el.style.opacity = '1'; }); }
      }
    }
    this._dragged = null;
    this.fen = fen;
    this.lastMove = lastMove;
    try { this.chess = new Chess(fen); } catch (e) { this.chess = null; }
    this.checkSq = null;
    if (check && this.chess && this.chess.inCheck()) {
      const turn = this.chess.turn();
      const k = this.chess.board().flat().find((x) => x && x.type === 'k' && x.color === turn);
      if (k) this.checkSq = k.square;
    }
    this.sel = null;
    this._renderMarks();
  }

  // ---------------- marks / arrows / badges
  setMarks(marks) { this.marks = marks || []; this._renderMarks(); }
  _renderMarks() {
    for (const e of this.sqEl.querySelectorAll('.mark')) e.remove();
    const add = (sq, kind) => { const s = this.sqEls[sq]; if (!s) return; const m = document.createElement('div'); m.className = 'mark ' + kind; s.prepend(m); };
    if (this.lastMove) { add(this.lastMove.from, 'last'); add(this.lastMove.to, 'last'); }
    if (this.checkSq) add(this.checkSq, 'check');
    for (const m of this.marks) add(m.sq, m.kind);
    if (this.sel) {
      add(this.sel, 'sel');
      for (const t of this.targets || []) add(t.to, t.captured ? 'capm' : 'dotm');
    }
  }

  setArrows(arrows) { this.arrows = arrows || []; this._renderArrows(); }
  _renderArrows() {
    const parts = [];
    const ctr = (sq) => { const [x, y] = this._xy(sq); return [x * 100 + 50, y * 100 + 50]; };
    for (const a of this.arrows) {
      if (!a.from || !a.to || a.from === a.to) continue;
      const [x1, y1] = ctr(a.from), [x2, y2] = ctr(a.to);
      const col = a.color || '#3DAA55', op = a.opacity ?? 0.82, w = a.width || 15;
      const dx = x2 - x1, dy = y2 - y1;
      const knight = (Math.abs(dx) === 100 && Math.abs(dy) === 200) || (Math.abs(dx) === 200 && Math.abs(dy) === 100);
      let pts;
      if (knight) { const mid = Math.abs(dy) > Math.abs(dx) ? [x1, y2] : [x2, y1]; pts = [[x1, y1], mid, [x2, y2]]; }
      else pts = [[x1, y1], [x2, y2]];
      const [px, py] = pts[pts.length - 2];
      const ang = Math.atan2(y2 - py, x2 - px);
      const head = w * 2.5, hw = w * 2.1;
      const ex = x2 - Math.cos(ang) * head * 0.85, ey = y2 - Math.sin(ang) * head * 0.85;
      const shaft = pts.slice(0, -1).concat([[ex, ey]]);
      const start = shaft[0];
      const sx = start[0] + Math.cos(Math.atan2(shaft[1][1] - start[1], shaft[1][0] - start[0])) * 22, sy = start[1] + Math.sin(Math.atan2(shaft[1][1] - start[1], shaft[1][0] - start[0])) * 22;
      shaft[0] = [sx, sy];
      const d = 'M' + shaft.map((p) => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' L');
      const hx1 = x2 - Math.cos(ang) * head + Math.cos(ang + Math.PI / 2) * hw / 2, hy1 = y2 - Math.sin(ang) * head + Math.sin(ang + Math.PI / 2) * hw / 2;
      const hx2 = x2 - Math.cos(ang) * head - Math.cos(ang + Math.PI / 2) * hw / 2, hy2 = y2 - Math.sin(ang) * head - Math.sin(ang + Math.PI / 2) * hw / 2;
      parts.push(`<g opacity="${op}"><path d="${d}" stroke="${col}" stroke-width="${w}" fill="none" stroke-linecap="round" stroke-linejoin="round" ${a.dashed ? 'stroke-dasharray="1 26"' : ''}/><path d="M${x2} ${y2} L${hx1.toFixed(1)} ${hy1.toFixed(1)} L${hx2.toFixed(1)} ${hy2.toFixed(1)}Z" fill="${col}"/></g>`);
    }
    this.svg.innerHTML = parts.join('');
  }

  setBadge(b) {
    if (this.badgeEl) { this.badgeEl.remove(); this.badgeEl = null; }
    this.badge = b;
    if (!b || !b.sq || !b.cls) return;
    const [x, y] = this._xy(b.sq);
    const el = document.createElement('div');
    el.className = 'badge';
    el.innerHTML = clsBadge(b.cls, 40);
    el.style.left = `calc(${this.band}px + (100% - ${this.band * 2}px) * ${(x + 1) / 8})`;
    el.style.top = `calc(${this.band}px + (100% - ${this.band * 2}px) * ${y / 8})`;
    this.root.appendChild(el);
    this.badgeEl = el;
  }

  flash(sq, kind = 'good', ms = 700) {
    const s = this.sqEls[sq]; if (!s) return;
    const m = document.createElement('div'); m.className = 'mark ' + kind; s.prepend(m);
    setTimeout(() => m.remove(), ms);
  }

  // ---------------- interaction
  _canMove(sq) {
    if (!this.o.interactive || !this.chess) return false;
    const p = this.chess.get(sq);
    if (!p) return false;
    if (this.o.movable === 'both') return p.color === this.chess.turn();
    return p.color === this.o.movable && p.color === this.chess.turn();
  }
  _select(sq) {
    this.sel = sq;
    this.targets = sq ? this.chess.moves({ square: sq, verbose: true }) : [];
    this._renderMarks();
  }
  _pieceAt(sq) { for (const p of this.pieces.values()) if (p.sq === sq) return p; return null; }

  async _tryMove(from, to) {
    const cand = (this.targets || []).filter((m) => m.to === to);
    if (!cand.length) return false;
    let promotion;
    if (cand.some((m) => m.promotion)) { promotion = await this._askPromotion(to, this.chess.turn()); if (!promotion) return false; }
    const mv = { from, to, promotion };
    this.sel = null; this.targets = [];
    if (this.o.onMove) {
      const ok = await this.o.onMove(mv);
      if (!ok) { this._placeAll(true); this._renderMarks(); return false; }
    }
    return true;
  }

  _askPromotion(sq, color) {
    return new Promise((res) => {
      const [x, y] = this._xy(sq);
      const box = document.createElement('div');
      box.className = 'promo';
      const top = y < 4;
      box.style.left = `calc(${this.band}px + (100% - ${this.band * 2}px) * ${x / 8})`;
      box.style[top ? 'top' : 'bottom'] = `${this.band}px`;
      for (const t of ['Q', 'N', 'R', 'B']) {
        const b = document.createElement('button');
        b.style.backgroundImage = pieceImage(this.o.pieceSet === 'classic' ? 'classic' : this.o.pieceSet, color + t);
        b.onclick = (e) => { e.stopPropagation(); box.remove(); res(t.toLowerCase()); };
        box.appendChild(b);
      }
      const cancel = (e) => { if (!box.contains(e.target)) { box.remove(); document.removeEventListener('pointerdown', cancel, true); res(null); } };
      setTimeout(() => document.addEventListener('pointerdown', cancel, true), 0);
      this.root.appendChild(box);
    });
  }

  _bind() {
    let drag = null;
    this.root.addEventListener('pointerdown', (e) => {
      if (!this.o.interactive || e.button > 0) return;
      const sq = this._sqAt(e.clientX, e.clientY);
      if (!sq) return;
      if (this.sel && this.sel !== sq && (this.targets || []).some((m) => m.to === sq)) { this._tryMove(this.sel, sq); return; }
      if (this._canMove(sq)) {
        this._select(sq);
        const p = this._pieceAt(sq);
        if (p) {
          const rect = this.pcEl.getBoundingClientRect();
          drag = { p, sq, x0: e.clientX, y0: e.clientY, rect, moved: false };
          this.root.setPointerCapture(e.pointerId);
        }
      } else { this._select(null); if (this.o.onEmptyClick) this.o.onEmptyClick(sq); }
    });
    this.root.addEventListener('pointermove', (e) => {
      if (!drag) return;
      const dx = e.clientX - drag.x0, dy = e.clientY - drag.y0;
      if (!drag.moved && Math.hypot(dx, dy) < 5) return;
      drag.moved = true;
      const s = drag.rect.width / 8;
      const x = e.clientX - drag.rect.left - s / 2, y = e.clientY - drag.rect.top - s / 2;
      drag.p.el.classList.add('drag');
      drag.p.el.style.transform = `translate(${x}px, ${y}px)`;
    });
    const end = async (e) => {
      if (!drag) return;
      const d = drag; drag = null;
      d.p.el.classList.remove('drag');
      if (!d.moved) return; // click-select stays
      const to = this._sqAt(e.clientX, e.clientY);
      if (to && to !== d.sq && (this.targets || []).some((m) => m.to === to)) {
        this._dragged = to;
        const [x, y] = this._xy(to);
        d.p.el.style.transition = 'none';
        d.p.el.style.transform = `translate(${x * 100}%, ${y * 100}%)`;
        void d.p.el.offsetWidth; d.p.el.style.transition = '';
        const ok = await this._tryMove(d.sq, to);
        if (!ok) this._place(d.p, true);
      } else { this._place(d.p, true); }
    };
    this.root.addEventListener('pointerup', end);
    this.root.addEventListener('pointercancel', end);
  }

  destroy() { this.ro.disconnect(); this.root.remove(); }
}

/** Static mini board (thumbnail) as an SVG string — cheap for lists & alt cards. */
export function miniBoardSVG(fen, { orientation = 'w', light = '#EEE3CF', dark = '#B08D64', lastMove = null, arrows = [], size = 240 } = {}) {
  const pcs = parseFenBoard(fen);
  const xy = (sq) => { const f = FILES.indexOf(sq[0]), r = +sq[1] - 1; return orientation === 'w' ? [f, 7 - r] : [7 - f, r]; };
  let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 800" width="${size}" height="${size}" class="mini">`;
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) s += `<rect x="${x * 100}" y="${y * 100}" width="100" height="100" fill="${(x + y) % 2 ? dark : light}"/>`;
  if (lastMove) for (const sq of [lastMove.from, lastMove.to]) { const [x, y] = xy(sq); s += `<rect x="${x * 100}" y="${y * 100}" width="100" height="100" fill="rgba(255,214,64,.45)"/>`; }
  for (const p of pcs) { const [x, y] = xy(p.sq); s += `<image href="assets/pieces/cburnett/${p.code}.svg" x="${x * 100 + 4}" y="${y * 100 + 4}" width="92" height="92"/>`; }
  for (const a of arrows) {
    const [x1, y1] = xy(a.from), [x2, y2] = xy(a.to);
    const X1 = x1 * 100 + 50, Y1 = y1 * 100 + 50, X2 = x2 * 100 + 50, Y2 = y2 * 100 + 50, ang = Math.atan2(Y2 - Y1, X2 - X1);
    const ex = X2 - Math.cos(ang) * 30, ey = Y2 - Math.sin(ang) * 30;
    s += `<g opacity=".85"><line x1="${X1}" y1="${Y1}" x2="${ex}" y2="${ey}" stroke="${a.color}" stroke-width="16" stroke-linecap="round"/><path d="M${X2} ${Y2} L${X2 - Math.cos(ang) * 40 + Math.cos(ang + 1.57) * 22} ${Y2 - Math.sin(ang) * 40 + Math.sin(ang + 1.57) * 22} L${X2 - Math.cos(ang) * 40 - Math.cos(ang + 1.57) * 22} ${Y2 - Math.sin(ang) * 40 - Math.sin(ang + 1.57) * 22}Z" fill="${a.color}"/></g>`;
  }
  return s + '</svg>';
}
