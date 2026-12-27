/*
 * Persistent app state: settings, learning progress (XP, streak, hearts,
 * badges) and the game library. Small things live in localStorage, game
 * analyses in IndexedDB (with a localStorage fallback).
 */
import { KV, today, daysBetween } from './util.js';

export const DEFAULT_SETTINGS = {
  lang: 'auto', theme: 'system', sound: true, volume: 0.6,
  render: '3d', pieceSet: 'classic', boardTheme: 'walnut', frame: 'kutahya', camera: 'diagonal', autoRotate: false,
  shadows: true, quality: 'high', coords: true, animSpeed: 1, depth: 'standard',
  customLight: '#E8E2F4', customDark: '#7A6AAE', myNames: []
};
const DEFAULT_PROGRESS = { xp: 0, todayXp: 0, day: '', streak: 0, lastDay: '', hearts: 5, heartsAt: 0, badges: {}, lessons: {}, puzzles: {}, reviews: 0, dailyGoal: 50, week: '', weekXp: 0 };
/** Monday of the current week (local time), used for the weekly leaderboard. */
export function weekKey(d = new Date()) { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`; }

const LEVELS = [0, 60, 150, 280, 450, 680, 960, 1300, 1700, 2200, 2800, 3500, 4300, 5200, 6200, 7400, 8800, 10400, 12200, 14200];
export function levelOf(xp) { let l = 1; for (let i = 0; i < LEVELS.length; i++) if (xp >= LEVELS[i]) l = i + 1; return l; }
export function levelRange(xp) { const l = levelOf(xp); return [LEVELS[l - 1] || 0, LEVELS[l] || LEVELS[LEVELS.length - 1] + 2000]; }

function load(key, def) { try { const v = JSON.parse(localStorage.getItem(key) || 'null'); return v ? { ...def, ...v } : { ...def }; } catch (e) { return { ...def }; } }
function save(key, v) { try { localStorage.setItem(key, JSON.stringify(v)); } catch (e) { /* noop */ } }

export class Store {
  constructor() {
    this.kv = new KV('hamle');
    this.settings = load('hamle.settings', DEFAULT_SETTINGS);
    this.progress = load('hamle.progress', DEFAULT_PROGRESS);
    this.library = (() => { try { return JSON.parse(localStorage.getItem('hamle.library') || '[]'); } catch (e) { return []; } })();
    if (this.settings.pieceSet === 'mascot') { this.settings.pieceSet = 'royal'; save('hamle.settings', this.settings); }
    this.listeners = new Set();
    this._rollDay();
    this._refillHearts();
  }
  on(fn) { this.listeners.add(fn); return () => this.listeners.delete(fn); }
  emit(what) { for (const fn of this.listeners) { try { fn(what); } catch (e) { console.error(e); } } }

  set(key, value) { this.settings[key] = value; save('hamle.settings', this.settings); this.emit({ type: 'settings', key }); }
  saveProgress() { save('hamle.progress', this.progress); this.emit({ type: 'progress' }); }

  _rollDay() {
    const d = today();
    if (this.progress.day !== d) { this.progress.day = d; this.progress.todayXp = 0; }
    if (this.progress.lastDay && daysBetween(this.progress.lastDay, d) > 1) this.progress.streak = 0;
  }
  _refillHearts() {
    const p = this.progress;
    if (p.hearts >= 5) return;
    const per = 20 * 60 * 1000;
    const gained = Math.floor((Date.now() - (p.heartsAt || 0)) / per);
    if (gained > 0) { p.hearts = Math.min(5, p.hearts + gained); p.heartsAt = Date.now(); save('hamle.progress', p); }
  }
  loseHeart() { const p = this.progress; if (p.hearts > 0) { p.hearts--; if (!p.heartsAt || p.hearts === 4) p.heartsAt = Date.now(); } this.saveProgress(); return p.hearts; }

  /** Add XP; returns events {levelUp, streakUp, badges[]} for celebration. */
  addXP(n) {
    this._rollDay();
    const p = this.progress;
    const before = levelOf(p.xp);
    p.xp += n; p.todayXp += n;
    const wk = weekKey(); if (p.week !== wk) { p.week = wk; p.weekXp = 0; } p.weekXp = (p.weekXp || 0) + n;
    const ev = { xp: n, levelUp: false, streakUp: false, badges: [] };
    const d = today();
    if (p.lastDay !== d) {
      p.streak = p.lastDay && daysBetween(p.lastDay, d) === 1 ? p.streak + 1 : 1;
      p.lastDay = d; ev.streakUp = true;
      if (p.streak >= 3) ev.badges.push(...this.award('streak3'));
      if (p.streak >= 7) ev.badges.push(...this.award('streak7'));
    }
    if (levelOf(p.xp) > before) { ev.levelUp = levelOf(p.xp); }
    this.saveProgress();
    return ev;
  }
  award(id) { if (this.progress.badges[id]) return []; this.progress.badges[id] = Date.now(); this.saveProgress(); return [id]; }

  // ---------- library ----------
  saveLibrary() { try { localStorage.setItem('hamle.library', JSON.stringify(this.library)); } catch (e) { /* noop */ } this.emit({ type: 'library' }); }
  async putGame(entry, data) {
    const i = this.library.findIndex((g) => g.id === entry.id);
    if (i >= 0) this.library[i] = { ...this.library[i], ...entry }; else this.library.unshift(entry);
    this.library = this.library.slice(0, 300);
    this.saveLibrary();
    if (data) await this.kv.set('game:' + entry.id, data);
  }
  getEntry(id) { return this.library.find((g) => g.id === id); }
  async getGame(id) { return this.kv.get('game:' + id); }
  async deleteGame(id) { this.library = this.library.filter((g) => g.id !== id); this.saveLibrary(); await this.kv.del('game:' + id); }
  isMe(name) { return !!name && this.settings.myNames.some((n) => n.toLowerCase() === String(name).toLowerCase()); }
  addMyName(name) { if (!name || this.isMe(name)) return; this.set('myNames', [...this.settings.myNames, name]); }

  async exportAll() {
    const games = {};
    for (const g of this.library) games[g.id] = await this.getGame(g.id);
    return { app: 'hamle', v: 1, exportedAt: new Date().toISOString(), settings: this.settings, progress: this.progress, library: this.library, games };
  }
  async importAll(data) {
    if (!data || data.app !== 'hamle') throw new Error('bad file');
    this.settings = { ...DEFAULT_SETTINGS, ...data.settings }; save('hamle.settings', this.settings);
    this.progress = { ...DEFAULT_PROGRESS, ...data.progress }; save('hamle.progress', this.progress);
    this.library = data.library || []; this.saveLibrary();
    for (const [id, g] of Object.entries(data.games || {})) if (g) await this.kv.set('game:' + id, g);
    this.emit({ type: 'all' });
  }
  async resetAll() {
    for (const g of this.library) await this.kv.del('game:' + g.id);
    localStorage.removeItem('hamle.settings'); localStorage.removeItem('hamle.progress'); localStorage.removeItem('hamle.library');
  }
}
