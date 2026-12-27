/*
 * BoardView — one API for the main board, rendered either by the shared
 * 3D viewport (Blender-like studio) or by the 2D DOM board.
 */
import { Board2D } from './board2d.js';

export class BoardView {
  constructor(app, container, opts = {}) {
    this.app = app;
    this.container = container;
    this.opts = { interactive: false, movable: 'both', orientation: 'w', onMove: null, force2d: false, ...opts };
    this.state = { fen: null, lastMove: null, arrows: [], marks: [], badge: null };
    this.mode = null;
    this._mount();
    this._unsub = app.store.on((e) => { if (e.type === 'settings') this._onSettings(e.key); });
  }

  get want3d() {
    if (this.opts.force2d) return false;
    if (this.opts.force3d) return this.app.has3d();
    return this.app.store.settings.render === '3d' && this.app.has3d();
  }

  _appearance() {
    const s = this.app.store.settings;
    return { pieceSet: s.pieceSet, theme: s.boardTheme, frame: s.frame, coords: s.coords, settings: s, animMs: Math.round(220 / (s.animSpeed || 1)), requestSprites: (set) => this.app.ensureSprites(set) };
  }

  async _mount() {
    this.container.innerHTML = '';
    if (this.impl) { this.impl.detach ? this.impl.detach(this) : this.impl.destroy(); this.impl = null; }
    if (this.want3d) {
      this.mode = '3d';
      try {
        const vp = await this.app.getViewport();
        if (this.mode !== '3d' || this.destroyed) return;
        this.impl = vp.attach(this.container, this, { ...this.opts, ...this._appearance() });
      } catch (e) {
        console.warn('3D unavailable, using 2D', e);
        this.app._no3d = true;
        this.mode = '2d';
        this.impl = new Board2D(this.container, { ...this.opts, ...this._appearance() });
      }
    } else {
      this.mode = '2d';
      this.impl = new Board2D(this.container, { ...this.opts, ...this._appearance() });
    }
    this._replay();
  }

  _replay() {
    const s = this.state;
    if (!this.impl) return;
    if (s.fen) this.impl.setPosition(s.fen, { lastMove: s.lastMove, animate: false });
    this.impl.setArrows(s.arrows);
    this.impl.setMarks(s.marks);
    this.impl.setBadge(s.badge);
  }

  _onSettings(key) {
    if (key === 'render') { if ((this.want3d ? '3d' : '2d') !== this.mode) this._mount(); return; }
    if (['pieceSet', 'boardTheme', 'frame', 'coords', 'customLight', 'customDark', 'animSpeed'].includes(key) && this.impl) this.impl.setAppearance(this._appearance());
  }

  setPosition(fen, o = {}) { this.state.fen = fen; this.state.lastMove = o.lastMove || null; if (this.impl) this.impl.setPosition(fen, o); }
  setArrows(a) { this.state.arrows = a || []; if (this.impl) this.impl.setArrows(this.state.arrows); }
  setMarks(m) { this.state.marks = m || []; if (this.impl) this.impl.setMarks(this.state.marks); }
  setBadge(b) { this.state.badge = b || null; if (this.impl) this.impl.setBadge(this.state.badge); }
  setOrientation(c) { this.opts.orientation = c; if (this.impl) this.impl.setAppearance({ orientation: c }); }
  setInteractive(on, movable) { this.opts.interactive = on; if (movable) this.opts.movable = movable; if (this.impl) Object.assign(this.impl.o || this.impl.opts || {}, { interactive: on, movable: this.opts.movable }); }
  flash(sq, kind) { if (this.impl && this.impl.flash) this.impl.flash(sq, kind); }
  destroy() { this.destroyed = true; this._unsub(); if (this.impl) { if (this.impl.detach) this.impl.detach(this); else this.impl.destroy(); } }
}
