/*
 * Hamle — app shell: navigation, toasts, modals, celebrations, engine status.
 */
import { Store, levelOf } from './core/store.js';
import { t, setLang, detectLang, getLang } from './core/i18n.js';
import { sound } from './core/sound.js';
import { h, $, esc, on, confetti } from './core/util.js';
import { icon } from './ui/icons.js';
import { engine } from './engine/engine.js';
import { loadOpenings } from './chess/openings.js';
import * as Home from './screens/home.js';
import * as Review from './screens/review.js';
import * as Train from './screens/train.js';
import * as Play from './screens/play.js';
import * as Profile from './screens/profile.js';
import * as Studio from './screens/studio.js';
import * as Gallery from './screens/gallery.js';
import * as Account from './screens/account.js';
import { Cloud } from './cloud/cloud.js';
import { avatarSVG, monogramSVG } from './ui/mascots.js';

const SCREENS = { home: Home, review: Review, train: Train, play: Play, profile: Profile, studio: Studio, gallery: Gallery, account: Account };
const NAV = [['home', 'home'], ['review', 'review'], ['train', 'train'], ['play', 'play'], ['profile', 'profile'], ['studio', 'studio']];

export const LOGO = `<svg class="brand-mark" viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="lg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#3A74DA"/><stop offset="1" stop-color="#143A8A"/></linearGradient></defs><rect width="64" height="64" rx="15" fill="url(#lg)"/><circle cx="32" cy="32" r="25" fill="none" stroke="#E2B13C" stroke-opacity=".55" stroke-width="1.2" stroke-dasharray="2.2 3"/><g transform="translate(9 6) scale(.4)"><path d="M46 106 C45 93 48 84 55 76 C46 74 37 70 31 62 C27 56 28 48 34 44 L50 33 C52 25 58 19 66 16 L68 7 L75 15 C88 19 96 32 96 48 C96 66 90 82 87 106 Z" fill="#FFF7EC" stroke="#0F2457" stroke-width="4" stroke-linejoin="round"/><path d="M75 15 C86 22 92 34 91 48 C90 60 86 74 86 94 L80 94 C80 76 84 62 84 50 C84 36 80 26 72 18 Z" fill="#E5533D" stroke="#0F2457" stroke-width="3" stroke-linejoin="round"/><ellipse cx="57" cy="37" rx="8" ry="9" fill="#fff" stroke="#0F2457" stroke-width="3"/><circle cx="58" cy="38" r="4" fill="#0F2457"/><circle cx="34.5" cy="52.5" r="2.4" fill="#0F2457"/><path d="M26 117 Q26 108 37 106 L83 106 Q94 108 94 117 L94 121 Q94 128 86 128 L34 128 Q26 128 26 121 Z" fill="#FFF7EC" stroke="#0F2457" stroke-width="4"/></g></svg>`;

class App {
  constructor() {
    this.store = new Store();
    this.engine = engine;
    this.sound = sound;
    this.t = t;
    this.current = null;
    this.pending = null;
    this.viewportPromise = null;
    this._no3d = false;
    this.isAndroidApp = /HamleAndroid/i.test(navigator.userAgent);
    this.cloud = new Cloud(this);
  }

  get lang() { return getLang(); }

  start() {
    this.applyPrefs();
    this.renderShell();
    this.store.on((e) => {
      if (e.type === 'settings' && ['lang', 'theme', 'sound', 'volume'].includes(e.key)) { this.applyPrefs(); if (e.key === 'lang') this.renderShell(true); }
      if (e.type === 'progress' || e.type === 'all') this.updateStats();
    });
    window.addEventListener('hashchange', () => this.route());
    matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', () => this.applyPrefs());
    this.engine.onStatus(() => this.updateEngineChip());
    this.engine.init().catch((e) => console.warn(e));
    this.cloud.on(() => this.updateAccount());
    this.cloud.init().catch((e) => console.warn(e));
    loadOpenings();
    this.route();
    document.addEventListener('pointerdown', () => sound.ensure(), { once: true });
    if ('serviceWorker' in navigator && /^https?:/.test(location.protocol) && !this.isAndroidApp && location.hostname !== '127.0.0.1') {
      navigator.serviceWorker.register('sw.js').catch(() => {});
    }
  }

  applyPrefs() {
    const s = this.store.settings;
    setLang(detectLang(s.lang));
    const dark = s.theme === 'dark' || (s.theme === 'system' && matchMedia('(prefers-color-scheme: dark)').matches);
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
    const meta = document.querySelector('meta[name=theme-color]');
    if (meta) meta.content = dark ? '#0D0E12' : '#F5F5F7';
    sound.setEnabled(!!s.sound); sound.setVolume(s.volume ?? 0.6);
  }

  renderShell(keepScreen) {
    const root = $('#app');
    const nav = NAV.map(([k, ic]) => `<a class="nav-item" data-nav="${k}" href="#/${k === 'home' ? '' : k}">${icon(ic, 21)}<span>${t('nav_' + k)}</span></a>`).join('');
    const tabs = NAV.map(([k, ic]) => `<a data-nav="${k}" href="#/${k === 'home' ? '' : k}">${icon(ic, 23)}<span>${t('nav_' + k)}</span></a>`).join('');
    const stats = `<div class="mini-stat" title="${t('streak_short')}">${icon('flame', 18)}<span data-stat="streak">0</span></div><div class="mini-stat" title="XP">${icon('bolt', 18)}<span data-stat="xp">0</span></div>`;
    root.innerHTML = `
      <aside class="sidebar">
        <a class="brand" href="#/">${LOGO}<div><div class="brand-name">Hamle</div><div class="brand-sub">${t('tagline')}</div></div></a>
        <nav class="nav">${nav}</nav>
        <div class="side-foot"><a class="acct-chip" href="#/account" data-nav="account" title="${t('nav_account')}"></a><div class="mini-stats">${stats}</div><div class="engine-chip"><span class="dot wait"></span><span data-engine>${t('engine_loading')}</span></div></div>
      </aside>
      <header class="topbar"><a class="brand" href="#/">${LOGO}<div class="brand-name">Hamle</div></a><div class="spacer"></div>${stats}<a class="top-acct" href="#/account" title="${t('nav_account')}"></a></header>
      <main class="main" id="main"></main>
      <nav class="tabbar">${tabs}</nav>
      <div class="toasts" id="toasts"></div>`;
    this.updateStats();
    this.updateEngineChip();
    this.updateAccount();
    if (keepScreen) this.route(true);
  }

  updateStats() {
    const p = this.store.progress;
    document.querySelectorAll('[data-stat=streak]').forEach((e) => { e.textContent = p.streak || 0; });
    document.querySelectorAll('[data-stat=xp]').forEach((e) => { e.textContent = p.xp || 0; });
  }

  updateAccount() {
    const c = this.cloud;
    const signed = c && c.user;
    const name = signed ? (c.profile ? c.profile.display_name : (c.user.email || '').split('@')[0]) : (this.store.settings.myNames[0] || t('guest'));
    // a fresh SVG per element: gradient ids inside a hidden copy would not render
    const av = () => (signed && c.profile ? avatarSVG(c.profile.avatar, 30) : monogramSVG(name, { size: 30 }));
    document.querySelectorAll('.acct-chip').forEach((el) => { el.innerHTML = `${av()}<span>${signed ? name : (c && c.configured ? t('sign_in') : t('guest'))}</span>${signed ? `<i class="sync-dot ${c.syncing ? 'busy' : c.lastError ? 'err' : 'ok'}"></i>` : ''}`; });
    document.querySelectorAll('.top-acct').forEach((el) => { el.innerHTML = av(); });
  }

  /** Board screens on phones hide the global bars so the board can be as big as possible. */
  setImmersive(on) { const a = document.getElementById('app'); if (a) a.classList.toggle('immersive', !!on); }

  updateEngineChip() {
    const el = document.querySelector('[data-engine]'); if (!el) return;
    const dot = el.previousElementSibling;
    const st = this.engine.status;
    dot.className = 'dot ' + (st === 'ready' ? 'ok' : st === 'failed' ? 'err' : 'wait');
    el.textContent = st === 'ready' ? this.engine.name : st === 'failed' ? t('engine_failed') : t('engine_loading');
  }

  nav(path) { if (location.hash !== '#/' + path) location.hash = '#/' + path; else this.route(true); }

  route(force) {
    const hash = location.hash.replace(/^#\/?/, '');
    const [name0, ...rest] = hash.split('/');
    const name = SCREENS[name0] ? name0 : 'home';
    const params = rest.join('/');
    if (!force && this.current && this.current.name === name && this.current.params === params) return;
    if (this.current && this.current.inst && this.current.inst.destroy) { try { this.current.inst.destroy(); } catch (e) { console.error(e); } }
    this.setImmersive(false);
    document.querySelectorAll('[data-nav]').forEach((a) => a.classList.toggle('active', a.dataset.nav === (name === 'gallery' ? 'studio' : name)));
    const main = $('#main');
    main.innerHTML = '';
    const el = h(`<div class="screen scroll" data-screen="${name}"></div>`);
    main.appendChild(el);
    const inst = SCREENS[name].mount(this, el, params);
    this.current = { name, params, inst };
    document.title = name === 'home' ? 'Hamle — Chess Coach' : `${t('nav_' + name)} · Hamle`;
  }

  toast(msg, iconName = 'check', ms = 2400) {
    const box = $('#toasts'); if (!box) return;
    const el = h(`<div class="toast">${iconName ? icon(iconName, 18) : ''}<span>${msg}</span></div>`);
    box.appendChild(el);
    setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 320); }, ms);
  }

  modal(title, bodyEl, { size = '', onClose } = {}) {
    const ov = h(`<div class="overlay"><div class="modal ${size}"><div class="modal-head"><h3>${title}</h3><button class="icon-btn" data-close>${icon('close')}</button></div><div class="modal-body scroll"></div></div></div>`);
    const body = ov.querySelector('.modal-body');
    if (typeof bodyEl === 'string') body.innerHTML = bodyEl; else body.appendChild(bodyEl);
    const close = () => { ov.remove(); document.removeEventListener('keydown', esc_); if (onClose) onClose(); };
    const esc_ = (e) => { if (e.key === 'Escape') close(); };
    ov.addEventListener('pointerdown', (e) => { if (e.target === ov) close(); });
    ov.querySelector('[data-close]').onclick = close;
    document.addEventListener('keydown', esc_);
    document.body.appendChild(ov);
    return { el: ov, body, close };
  }

  confirm(text) {
    return new Promise((res) => {
      const body = h(`<div><p style="margin-bottom:18px">${esc(text)}</p><div class="row" style="justify-content:flex-end"><button class="btn btn-ghost" data-no>${t('no')}</button><button class="btn btn-bad" data-yes>${t('yes')}</button></div></div>`);
      const m = this.modal(t('ok'), body, { size: 'sm', onClose: () => res(false) });
      body.querySelector('[data-no]').onclick = () => { m.close(); res(false); };
      body.querySelector('[data-yes]').onclick = () => { res(true); m.close(); };
    });
  }

  /** Award XP and celebrate level-ups, streaks and badges. */
  reward(xp, badges = []) {
    const ev = this.store.addXP(xp);
    const all = [...(ev.badges || []), ...badges.flatMap((b) => this.store.award(b))];
    this.toast(t('toast_xp', { n: xp }), 'bolt', 1600);
    if (ev.streakUp && this.store.progress.streak > 1) setTimeout(() => this.toast(t('toast_streak', { n: this.store.progress.streak }), 'flame'), 500);
    if (ev.levelUp) { setTimeout(() => { this.toast(t('toast_level', { n: ev.levelUp }), 'star', 3000); confetti(); sound.play('xp'); }, 900); }
    for (const b of all) setTimeout(() => { this.toast(t('toast_badge', { name: t('badge_' + b) }), 'trophy', 3000); sound.play('xp'); }, 1300);
    return ev;
  }

  // ------------------- 3D viewport (lazy, shared)
  has3d() {
    if (this._no3d) return false;
    if (this._webgl == null) { try { const c = document.createElement('canvas'); this._webgl = !!(c.getContext('webgl2') || c.getContext('webgl')); } catch (e) { this._webgl = false; } }
    return this._webgl;
  }
  getViewport() {
    if (!this.viewportPromise) this.viewportPromise = import('./three/viewport.js').then((m) => m.createViewport(this));
    return this.viewportPromise;
  }
  async ensureSprites(set) {
    if (!this.has3d()) throw new Error('no webgl');
    const m = await import('./three/sprites.js');
    return m.ensureSprites(this, set);
  }
}

export const app = new App();
window.hamle = app;
app.start();
