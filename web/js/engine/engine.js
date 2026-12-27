/*
 * Engine manager — robust UCI engine loader with a 3-step fallback chain.
 *
 *   1. Stockfish 19 Lite (WASM) loaded as a normal Web Worker from /vendor.
 *      Works on GitHub Pages, the Android app, VS Code Live Server, …
 *   2. The same Stockfish, embedded: the WASM bytes are shipped inside a
 *      script file and the worker is created from a Blob. This works even
 *      when index.html is double-clicked (file://), where browsers refuse
 *      to start file workers — the cause of the old "Motor yüklenemedi" bug.
 *   3. Hamle Mini — a small pure-JS engine (always available).
 *
 * All engines speak UCI, so the rest of the app never needs to care which
 * one is running.
 */
import { miniEngineWorkerMain } from './mini-engine.js';

// paths are resolved against index.html (the bundle is a classic script, so no import.meta)
const assetURL = (p) => { try { return new URL(p, document.baseURI).href; } catch (e) { return p; } };
const SF_URL = assetURL('vendor/stockfish/stockfish-19-lite-single.js');
const SF_EMBED_URL = assetURL('vendor/stockfish/sf-embedded.js');

const WASM_FETCH_SHIM = `
(function(){
  var b64 = self.__HAMLE_WASM_B64, bytes = null;
  function get(){ if(!bytes){ var bin = atob(b64); bytes = new Uint8Array(bin.length); for (var i=0;i<bin.length;i++) bytes[i]=bin.charCodeAt(i); self.__HAMLE_WASM_B64=null; } return bytes; }
  var real = self.fetch ? self.fetch.bind(self) : null;
  self.fetch = function(url, opts){
    if (String(url).indexOf('.wasm') !== -1) return Promise.resolve(new Response(get(), {status:200, statusText:'OK', headers:{'Content-Type':'application/wasm'}}));
    return real ? real(url, opts) : Promise.reject(new Error('no fetch'));
  };
})();
`;

function loadScript(src) {
  return new Promise((resolve, reject) => {
    if (window.HAMLE_SF_EMBED) return resolve();
    const s = document.createElement('script');
    s.src = src; s.async = true;
    s.onload = () => resolve();
    s.onerror = () => reject(new Error('embedded engine script missing'));
    document.head.appendChild(s);
  });
}

function parseInfo(line) {
  // info depth 16 seldepth 21 multipv 3 score cp -232 nodes … pv h5g5 h7h6
  if (!line.startsWith('info') || line.indexOf(' pv ') < 0) return null;
  if (/ (lowerbound|upperbound)/.test(line)) return null;
  const t = line.split(' ');
  const o = { depth: 0, multipv: 1, cp: null, mate: null, pv: [], nodes: 0, nps: 0 };
  for (let i = 1; i < t.length; i++) {
    const k = t[i];
    if (k === 'depth') o.depth = +t[++i];
    else if (k === 'multipv') o.multipv = +t[++i];
    else if (k === 'nodes') o.nodes = +t[++i];
    else if (k === 'nps') o.nps = +t[++i];
    else if (k === 'score') { const kind = t[++i]; const v = +t[++i]; if (kind === 'cp') o.cp = v; else o.mate = v; }
    else if (k === 'pv') { o.pv = t.slice(i + 1); break; }
  }
  return o;
}

export class EngineManager {
  constructor() {
    this.worker = null;
    this.name = '';
    this.kind = '';
    this.status = 'idle';
    this.errors = [];
    this.queue = [];
    this.current = null;
    this.listeners = new Set();
    this._init = null;
    this._multipv = 1;
    this.nps = 0;
  }

  onStatus(fn) { this.listeners.add(fn); return () => this.listeners.delete(fn); }
  _emit() { for (const fn of this.listeners) { try { fn(this); } catch (e) { console.error(e); } } }

  init() {
    if (this._init) return this._init;
    this.status = 'loading'; this._emit();
    this._init = (async () => {
      const attempts = [];
      if (location.protocol !== 'file:') attempts.push(['Stockfish 19 Lite · WASM', 'stockfish', () => new Worker(SF_URL)]);
      attempts.push(['Stockfish 19 Lite · embedded', 'stockfish', async () => {
        await loadScript(SF_EMBED_URL);
        const emb = window.HAMLE_SF_EMBED;
        if (!emb) throw new Error('embed missing');
        const blob = new Blob(['self.__HAMLE_WASM_B64=', JSON.stringify(emb.wasm), ';\n', WASM_FETCH_SHIM, '\n', emb.glue], { type: 'text/javascript' });
        return new Worker(URL.createObjectURL(blob) + '#hamle.wasm');
      }]);
      attempts.push(['Hamle Mini (built-in)', 'mini', () => {
        const blob = new Blob(['(' + miniEngineWorkerMain.toString() + ')()'], { type: 'text/javascript' });
        return new Worker(URL.createObjectURL(blob));
      }]);
      for (const [name, kind, make] of attempts) {
        try {
          const w = await make();
          await this._handshake(w, kind === 'mini' ? 4000 : 15000);
          this.worker = w; this.name = name; this.kind = kind;
          this.worker.onmessage = (e) => this._onLine(String(e.data));
          this.worker.onerror = (e) => { console.error('engine error', e); };
          this.status = 'ready'; this._emit();
          return this;
        } catch (err) {
          this.errors.push(name + ': ' + (err && err.message || err));
          console.warn('[engine] ' + name + ' failed:', err);
        }
      }
      this.status = 'failed'; this._emit();
      throw new Error('No engine could be started: ' + this.errors.join(' | '));
    })();
    return this._init;
  }

  _handshake(w, timeout) {
    return new Promise((resolve, reject) => {
      let done = false;
      const timer = setTimeout(() => { if (!done) { done = true; try { w.terminate(); } catch (e) { /* noop */ } reject(new Error('timeout')); } }, timeout);
      w.onerror = (e) => { if (!done) { done = true; clearTimeout(timer); try { w.terminate(); } catch (x) { /* noop */ } reject(new Error(e.message || 'worker error')); } };
      w.onmessage = (e) => {
        const line = String(e.data);
        if (line.startsWith('uciok')) w.postMessage('isready');
        else if (line.startsWith('readyok') && !done) { done = true; clearTimeout(timer); resolve(); }
      };
      w.postMessage('uci');
    });
  }

  _onLine(line) {
    const job = this.current;
    if (!job) return;
    if (line.startsWith('info')) {
      const info = parseInfo(line);
      if (!info) return;
      if (info.nps) this.nps = info.nps;
      const prev = job.lines[info.multipv - 1];
      if (!prev || info.depth >= prev.depth) job.lines[info.multipv - 1] = info;
      job.depth = Math.max(job.depth, info.depth);
      if (job.onInfo) job.onInfo({ depth: job.depth, lines: job.lines.filter(Boolean) });
    } else if (line.startsWith('bestmove')) {
      const best = line.split(' ')[1];
      this.current = null;
      const lines = job.lines.filter(Boolean).sort((a, b) => a.multipv - b.multipv);
      job.resolve({ fen: job.fen, bestmove: best && best !== '(none)' ? best : null, depth: job.depth, lines, cancelled: job.cancelled, engine: this.name });
      this._next();
    }
  }

  _next() {
    if (this.current || !this.queue.length || !this.worker) return;
    const job = this.queue.shift();
    this.current = job;
    const mpv = job.multipv || 1;
    if (mpv !== this._multipv) { this.worker.postMessage('setoption name MultiPV value ' + mpv); this._multipv = mpv; }
    this.worker.postMessage('position fen ' + job.fen);
    let go = 'go';
    if (this.kind === 'mini') {
      const d = Math.min(job.depth || 10, 9);
      go += ' depth ' + d + ' movetime ' + Math.min(job.movetime || 1400, 1400);
    } else {
      if (job.depth) go += ' depth ' + job.depth;
      if (job.movetime) go += ' movetime ' + job.movetime;
      if (job.nodes) go += ' nodes ' + job.nodes;
      if (!job.depth && !job.movetime && !job.nodes) go += ' depth 14';
    }
    job.depth = 0;
    this.worker.postMessage(go);
  }

  /**
   * Analyse a position. Returns {bestmove, depth, lines:[{multipv, depth, cp, mate, pv[]}]}
   * Scores are from the side to move (UCI convention).
   */
  async analyze(fen, { depth = 14, multipv = 1, movetime = 0, nodes = 0, onInfo = null, priority = false } = {}) {
    await this.init();
    return new Promise((resolve) => {
      const job = { fen, depth, multipv, movetime, nodes, onInfo, resolve, lines: [], cancelled: false };
      if (priority) this.queue.unshift(job); else this.queue.push(job);
      this._next();
    });
  }

  /** Cancel queued jobs (they resolve as cancelled) and stop the running search. */
  cancelAll() {
    const q = this.queue.splice(0);
    for (const j of q) j.resolve({ fen: j.fen, bestmove: null, depth: 0, lines: [], cancelled: true });
    if (this.current) { this.current.cancelled = true; this.worker && this.worker.postMessage('stop'); }
  }

  newGame() { if (this.worker && !this.current) this.worker.postMessage('ucinewgame'); }
}

export const engine = new EngineManager();
