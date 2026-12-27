/*
 * Optional cloud accounts (Supabase).
 *
 * Without configuration the app runs in guest mode and everything stays on the
 * device. When web/config.js contains a Supabase URL and public (anon) key,
 * people can create accounts: learning progress, settings and analysed games
 * are synchronised between devices, a public leaderboard appears, and reviews
 * can be shared with short links. Row-level security in the database
 * (docs/supabase/schema.sql) guarantees that every user can only read and
 * write their own private rows.
 */
import { levelOf, weekKey } from '../core/store.js';

const DEVICE_ONLY = ['quality', 'shadows', 'render']; // depend on the device, not on the person

function loadScript(src) {
  return new Promise((res, rej) => {
    if (document.querySelector(`script[data-src="${src}"]`)) return res();
    const s = document.createElement('script');
    s.src = src; s.async = true; s.dataset.src = src;
    s.onload = () => res(); s.onerror = () => rej(new Error('script ' + src));
    document.head.appendChild(s);
  });
}
const nowIso = () => new Date().toISOString();
const errMsg = (e) => (e && (e.message || e.error_description || e.msg)) || String(e);

export class Cloud {
  constructor(app) {
    this.app = app;
    this.enabled = false; this.client = null; this.user = null; this.profile = null;
    this.status = 'off'; // off | loading | ready | error
    this.syncing = false; this.lastSync = 0; this.lastError = null;
    this.listeners = new Set();
    this._timer = null; this._muted = false;
  }
  get config() { return window.HAMLE_CONFIG || {}; }
  get configured() { const c = this.config; return !!(c.supabaseUrl && c.supabaseAnonKey); }
  get redirectTo() { return this.config.siteUrl || (location.origin + location.pathname); }
  on(fn) { this.listeners.add(fn); return () => this.listeners.delete(fn); }
  emit() { for (const f of this.listeners) { try { f(this); } catch (e) { console.error(e); } } }

  async init() {
    if (!this.configured) { this.status = 'off'; this.emit(); return; }
    this.status = 'loading'; this.emit();
    try {
      if (!window.supabase) await loadScript('vendor/supabase/supabase.js');
      if (!window.supabase || !window.supabase.createClient) throw new Error('supabase-js missing');
      const c = this.config;
      this.client = window.supabase.createClient(c.supabaseUrl, c.supabaseAnonKey, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, storageKey: 'hamle.auth' } });
      this.enabled = true; this.status = 'ready';
      const { data } = await this.client.auth.getSession();
      await this._setUser(data && data.session ? data.session.user : null);
      this.client.auth.onAuthStateChange((event, session) => {
        if (event === 'PASSWORD_RECOVERY') this.recovery = true;
        setTimeout(() => this._setUser(session ? session.user : null), 0);
      });
      this.app.store.on((e) => { if (this.user && !this._muted && ['progress', 'settings', 'library', 'all'].includes(e.type)) this.scheduleSync(); });
      window.addEventListener('online', () => { if (this.user) this.scheduleSync(500); });
    } catch (e) {
      console.warn('cloud init failed', e);
      this.status = 'error'; this.lastError = errMsg(e); this.enabled = false;
    }
    this.emit();
  }

  async _setUser(user) {
    const prev = this.user && this.user.id;
    this.user = user || null;
    if (!this.user) { this.profile = null; this.emit(); return; }
    if (prev !== this.user.id) {
      try { await this.loadProfile(); await this.pull(); await this.push(); } catch (e) { console.warn(e); this.lastError = errMsg(e); }
    }
    this.emit();
  }

  // ------------------------------------------------------------ auth
  _need() { if (!this.client) throw new Error(this.app.lang === 'tr' ? 'Hesaplar bu kurulumda açık değil.' : 'Accounts are not enabled in this installation.'); }
  async signUp(email, password, displayName) {
    this._need();
    const { data, error } = await this.client.auth.signUp({ email, password, options: { data: { display_name: displayName }, emailRedirectTo: this.redirectTo } });
    if (error) throw error;
    return { needsConfirm: !data.session };
  }
  async signIn(email, password) {
    this._need();
    const { error } = await this.client.auth.signInWithPassword({ email, password });
    if (error) throw error;
  }
  async signInWithGoogle() {
    this._need();
    const { error } = await this.client.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: this.redirectTo } });
    if (error) throw error;
  }
  async resetPassword(email) {
    this._need();
    const { error } = await this.client.auth.resetPasswordForEmail(email, { redirectTo: this.redirectTo });
    if (error) throw error;
  }
  async updatePassword(password) {
    this._need();
    const { error } = await this.client.auth.updateUser({ password });
    if (error) throw error;
    this.recovery = false;
  }
  async signOut() {
    if (!this.client) return;
    try { await this.push(); } catch (e) { /* best effort */ }
    await this.client.auth.signOut();
    this.user = null; this.profile = null; this.emit();
  }
  async deleteAccount() {
    this._need();
    const { error } = await this.client.rpc('delete_my_account');
    if (error) throw error;
    await this.client.auth.signOut();
    this.user = null; this.profile = null; this.emit();
  }

  // ------------------------------------------------------------ profile
  async loadProfile() {
    const { data, error } = await this.client.from('profiles').select('*').eq('id', this.user.id).maybeSingle();
    if (error) throw error;
    if (data) { this.profile = data; return data; }
    const meta = this.user.user_metadata || {};
    const fallback = { id: this.user.id, display_name: (meta.display_name || meta.full_name || (this.user.email || 'player').split('@')[0]).slice(0, 32), avatar: 'n-calm' };
    const ins = await this.client.from('profiles').upsert(fallback).select().maybeSingle();
    if (ins.error) throw ins.error;
    this.profile = ins.data || fallback;
    return this.profile;
  }
  async saveProfile(patch) {
    this._need();
    const row = { id: this.user.id, ...patch, updated_at: nowIso() };
    const { data, error } = await this.client.from('profiles').upsert(row).select().maybeSingle();
    if (error) throw error;
    this.profile = data || { ...this.profile, ...row };
    this.emit();
    return this.profile;
  }

  // ------------------------------------------------------------ sync
  scheduleSync(ms = 2500) { clearTimeout(this._timer); this._timer = setTimeout(() => this.push().catch((e) => { this.lastError = errMsg(e); this.emit(); }), ms); }

  /** Upload progress, settings, leaderboard stats and games that changed. */
  async push() {
    if (!this.user || !this.client || this.syncing) return;
    this.syncing = true; this.emit();
    const st = this.app.store;
    try {
      const settings = { ...st.settings }; for (const k of DEVICE_ONLY) delete settings[k];
      let r = await this.client.from('user_state').upsert({ user_id: this.user.id, progress: st.progress, settings, updated_at: nowIso() });
      if (r.error) throw r.error;
      const p = st.progress, wk = weekKey();
      r = await this.client.from('profiles').update({ xp: p.xp || 0, level: levelOf(p.xp || 0), streak: p.streak || 0, weekly_xp: p.week === wk ? (p.weekXp || 0) : 0, week_start: wk, games: st.library.length, updated_at: nowIso() }).eq('id', this.user.id);
      if (r.error) throw r.error;
      const dirty = st.library.filter((e) => !e.syncedAt || (e.analyzedAt || 0) > e.syncedAt).slice(0, 40);
      for (const e of dirty) {
        const d = await st.getGame(e.id); if (!d) continue;
        const { syncedAt, ...meta } = e;
        const g = await this.client.from('games').upsert({ user_id: this.user.id, id: e.id, meta, pgn: d.pgn || '', evals: d.evals || null, depth: d.depth || null, engine: d.engine || null, updated_at: nowIso() });
        if (g.error) throw g.error;
        e.syncedAt = Date.now();
      }
      if (dirty.length) { this._muted = true; st.saveLibrary(); this._muted = false; }
      this.lastSync = Date.now(); this.lastError = null;
    } finally { this.syncing = false; this.emit(); }
  }

  /** Download state and games from the account and merge them with this device. */
  async pull() {
    if (!this.user || !this.client) return;
    const st = this.app.store;
    this._muted = true;
    try {
      const { data, error } = await this.client.from('user_state').select('*').eq('user_id', this.user.id).maybeSingle();
      if (error) throw error;
      if (data) {
        const rp = data.progress || {}, lp = st.progress;
        // merge: keep the larger counters, union of badges/lessons/puzzles
        const merged = { ...lp, ...rp };
        for (const k of ['xp', 'reviews', 'streak']) merged[k] = Math.max(lp[k] || 0, rp[k] || 0);
        merged.weekXp = (lp.week === rp.week) ? Math.max(lp.weekXp || 0, rp.weekXp || 0) : (lp.week > (rp.week || '') ? lp.weekXp : rp.weekXp) || 0;
        merged.week = lp.week > (rp.week || '') ? lp.week : rp.week || lp.week;
        merged.lastDay = (lp.lastDay || '') > (rp.lastDay || '') ? lp.lastDay : rp.lastDay;
        for (const k of ['badges', 'lessons', 'puzzles']) merged[k] = { ...(rp[k] || {}), ...(lp[k] || {}) };
        st.progress = merged; st.saveProgress();
        const rs = data.settings || {};
        for (const [k, v] of Object.entries(rs)) { if (DEVICE_ONLY.includes(k)) continue; if (k === 'myNames') { const all = [...new Set([...(st.settings.myNames || []), ...(v || [])])]; st.settings.myNames = all; } else st.settings[k] = v; }
        st.set('myNames', st.settings.myNames);
        this.app.applyPrefs && this.app.applyPrefs();
      }
      const gl = await this.client.from('games').select('id, meta, updated_at').eq('user_id', this.user.id).order('updated_at', { ascending: false }).limit(300);
      if (gl.error) throw gl.error;
      const have = new Set(st.library.map((e) => e.id));
      for (const row of gl.data || []) {
        if (have.has(row.id)) continue;
        const full = await this.client.from('games').select('pgn, evals, depth, engine').eq('user_id', this.user.id).eq('id', row.id).maybeSingle();
        if (full.error || !full.data) continue;
        await st.putGame({ ...(row.meta || {}), id: row.id, syncedAt: Date.now() }, { pgn: full.data.pgn, evals: full.data.evals, depth: full.data.depth, engine: full.data.engine, savedAt: Date.now() });
      }
      this.lastSync = Date.now();
    } finally { this._muted = false; this.emit(); }
  }

  async deleteRemoteGame(id) { if (this.user && this.client) await this.client.from('games').delete().eq('user_id', this.user.id).eq('id', id); }

  // ------------------------------------------------------------ community
  async leaderboard(kind = 'all') {
    this._need();
    let q = this.client.from('profiles').select('id, display_name, avatar, xp, level, weekly_xp, week_start, streak');
    if (kind === 'week') q = q.eq('week_start', weekKey()).order('weekly_xp', { ascending: false });
    else q = q.order('xp', { ascending: false });
    const { data, error } = await q.limit(50);
    if (error) throw error;
    return data || [];
  }
  async shareGame(title, pgn) {
    this._need();
    if (!this.user) throw new Error('sign in');
    const { data, error } = await this.client.from('shared_games').insert({ owner: this.user.id, title: `${title.white} – ${title.black}`, pgn }).select('id').single();
    if (error) throw error;
    return data.id;
  }
  async getShared(id) {
    this._need();
    const { data, error } = await this.client.from('shared_games').select('title, pgn, created_at').eq('id', id).maybeSingle();
    if (error) throw error;
    return data;
  }
}
