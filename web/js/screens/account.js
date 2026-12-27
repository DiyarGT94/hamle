/*
 * Account: sign up / sign in (Supabase), profile, sync status and the
 * public leaderboard. In guest mode (no configuration) the screen explains
 * that everything stays on this device.
 */
import { h, esc } from '../core/util.js';
import { t } from '../core/i18n.js';
import { icon } from '../ui/icons.js';
import { avatarSVG, AVATARS, mascotSVG, monogramSVG } from '../ui/mascots.js';
import { levelOf } from '../core/store.js';

const TX = {
  tr: {
    title: 'Hesap', sub: 'İlerlemen, oyunların ve ayarların tüm cihazlarında seninle olsun.',
    guestTitle: 'Misafir modundasın', guestText: 'Bu kurulumda bulut hesapları henüz açılmamış. Hamle tamamen çalışır; oyunların, ilerlemen ve ayarların yalnızca bu cihazda saklanır.',
    guestDev: 'Uygulamayı yayınlayan kişiysen: ücretsiz bir Supabase projesi aç, docs/supabase/schema.sql dosyasını çalıştır ve web/config.js dosyasına adresle anahtarı yaz. Adımlar KURULUM.md içinde.',
    loading: 'Bağlanıyor…', err: 'Sunucuya bağlanılamadı', email: 'E-posta', password: 'Şifre', name: 'Görünen ad',
    haveAcc: 'Hesabın var mı?', noAcc: 'Hesabın yok mu?', forgot: 'Şifremi unuttum', google: 'Google ile devam et',
    confirmSent: 'Onay bağlantısı e-postana gönderildi. Bağlantıya tıkladıktan sonra giriş yapabilirsin.', resetSent: 'Şifre sıfırlama bağlantısı gönderildi.',
    newPw: 'Yeni şifre', badEmail: 'Geçerli bir e-posta adresi yaz.', setPw: 'Şifreyi kaydet', pwSaved: 'Şifren güncellendi.', minPw: 'Şifre en az 8 karakter olmalı.',
    profile: 'Profil', avatar: 'Arma', save: 'Kaydet', saved: 'Kaydedildi', chessNames: 'chess.com / lichess kullanıcı adların', chessHint: 'Virgülle ayır. Oyunlarında seni otomatik tanır.',
    sync: 'Senkronizasyon', syncNow: 'Şimdi eşitle', synced: 'Son eşitleme', never: 'henüz yok', syncing: 'Eşitleniyor…',
    lbTitle: 'Sıralama', week: 'Bu hafta', all: 'Tüm zamanlar', lbEmpty: 'Henüz kimse yok — ilk sen ol!', showMe: 'Sıralamada görün',
    level: 'Seviye', streak: 'Seri', games: 'Oyun', you: 'sen', danger: 'Hesabı sil', dangerQ: 'Hesabın ve buluttaki tüm verilerin kalıcı olarak silinecek. Bu cihazdaki veriler kalır. Emin misin?', deleted: 'Hesap silindi.'
  },
  en: {
    title: 'Account', sub: 'Keep your progress, games and settings on all your devices.',
    guestTitle: 'You are in guest mode', guestText: 'Cloud accounts are not enabled in this installation yet. Hamle works fully; your games, progress and settings are stored only on this device.',
    guestDev: 'If you host this app: create a free Supabase project, run docs/supabase/schema.sql and put the project URL and key in web/config.js. See KURULUM.md.',
    loading: 'Connecting…', err: 'Could not reach the server', email: 'E-mail', password: 'Password', name: 'Display name',
    haveAcc: 'Already have an account?', noAcc: 'No account yet?', forgot: 'Forgot password', google: 'Continue with Google',
    confirmSent: 'We sent a confirmation link to your e-mail. Sign in after clicking it.', resetSent: 'Password reset link sent.',
    newPw: 'New password', badEmail: 'Enter a valid e-mail address.', setPw: 'Save password', pwSaved: 'Your password was updated.', minPw: 'The password needs at least 8 characters.',
    profile: 'Profile', avatar: 'Emblem', save: 'Save', saved: 'Saved', chessNames: 'Your chess.com / lichess usernames', chessHint: 'Separate with commas. Used to recognise you in games.',
    sync: 'Sync', syncNow: 'Sync now', synced: 'Last sync', never: 'not yet', syncing: 'Syncing…',
    lbTitle: 'Leaderboard', week: 'This week', all: 'All time', lbEmpty: 'Nobody yet — be the first!', showMe: 'Show me on the leaderboard',
    level: 'Level', streak: 'Streak', games: 'Games', you: 'you', danger: 'Delete account', dangerQ: 'Your account and all cloud data will be deleted permanently. Data on this device stays. Are you sure?', deleted: 'Account deleted.'
  }
};

export function mount(app, root) {
  const L = TX[app.lang] || TX.tr;
  const cloud = app.cloud;
  const S = { mode: 'in', busy: false, msg: null, lb: null, lbKind: 'week', lbErr: null, form: { name: '', email: '' } };
  root.innerHTML = `<div class="page acct"><div class="acct-head"><div><h1 class="h2">${L.title}</h1><p class="muted">${L.sub}</p></div></div><div id="acct"></div></div>`;
  const box = root.querySelector('#acct');

  function render() {
    if (!cloud || !cloud.configured) return renderGuest();
    if (cloud.status === 'loading') { box.innerHTML = `<div class="card card-pad acct-card"><div class="row">${icon('cloud', 20)}<b>${L.loading}</b></div></div>`; return; }
    if (cloud.status === 'error') { box.innerHTML = `<div class="card card-pad acct-card"><div class="row">${icon('info', 20)}<b>${L.err}</b></div><p class="muted">${esc(cloud.lastError || '')}</p></div>`; return; }
    if (cloud.recovery && cloud.user) return renderRecovery();
    if (!cloud.user) return renderAuth();
    renderSignedIn();
  }

  function renderGuest() {
    const p = app.store.progress;
    box.innerHTML = `<div class="card card-pad acct-card guest">${mascotSVG('k', { mood: 'calm', size: 64 })}<div><h3 class="h3">${L.guestTitle}</h3><p>${L.guestText}</p><p class="muted small">${L.guestDev}</p></div></div>
      ${statsHTML(p, app.store.library.length)}`;
  }

  function statsHTML(p, games) {
    return `<div class="acct-stats"><div><b>${levelOf(p.xp || 0)}</b><span>${L.level}</span></div><div><b>${p.xp || 0}</b><span>XP</span></div><div><b>${p.streak || 0}</b><span>${L.streak}</span></div><div><b>${games}</b><span>${L.games}</span></div></div>`;
  }

  function renderAuth() {
    const up = S.mode === 'up', reset = S.mode === 'reset';
    box.innerHTML = `<div class="card card-pad auth-card">
      <div class="seg auth-seg"><button data-mode="in" class="${S.mode === 'in' ? 'on' : ''}">${t('sign_in')}</button><button data-mode="up" class="${up ? 'on' : ''}">${t('sign_up')}</button></div>
      <form class="auth-form" novalidate>
        ${up ? `<label>${L.name}<input class="input" name="name" maxlength="32" autocomplete="nickname" required value="${esc(S.form.name)}"></label>` : ''}
        <label>${L.email}<input class="input" name="email" type="email" autocomplete="email" required value="${esc(S.form.email)}"></label>
        ${reset ? '' : `<label>${L.password}<input class="input" name="password" type="password" minlength="8" autocomplete="${up ? 'new-password' : 'current-password'}" required></label>`}
        ${S.msg ? `<div class="auth-msg ${S.msg.kind}">${esc(S.msg.text)}</div>` : ''}
        <button class="btn btn-primary btn-block" type="submit" ${S.busy ? 'disabled' : ''}>${reset ? L.forgot : up ? t('sign_up') : t('sign_in')}</button>
        ${cloud.config.googleAuth && !reset ? `<button class="btn btn-block" type="button" data-google>${googleG()}${L.google}</button>` : ''}
        <div class="auth-links">${reset ? `<a href="#" data-mode="in">${t('back')}</a>` : `<a href="#" data-mode="reset">${L.forgot}</a><a href="#" data-mode="${up ? 'in' : 'up'}">${up ? L.haveAcc : L.noAcc}</a>`}</div>
      </form></div>`;
    const f = box.querySelector('form');
    f.onsubmit = async (e) => {
      e.preventDefault();
      const fd = new FormData(f);
      const email = String(fd.get('email') || '').trim(), pw = String(fd.get('password') || ''), name = String(fd.get('name') || '').trim();
      S.form = { name, email };
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { S.msg = { kind: 'bad', text: L.badEmail }; return renderAuth(); }
      if (!reset && pw.length < 8) { S.msg = { kind: 'bad', text: L.minPw }; return renderAuth(); }
      S.busy = true; S.msg = null; renderAuth();
      try {
        if (reset) { await cloud.resetPassword(email); S.msg = { kind: 'ok', text: L.resetSent }; }
        else if (up) { const r = await cloud.signUp(email, pw, name || email.split('@')[0]); if (r.needsConfirm) { S.msg = { kind: 'ok', text: L.confirmSent }; S.mode = 'in'; } }
        else await cloud.signIn(email, pw);
      } catch (err) { S.msg = { kind: 'bad', text: err.message || String(err) }; }
      S.busy = false; render();
    };
    const g = box.querySelector('[data-google]'); if (g) g.onclick = () => cloud.signInWithGoogle().catch((err) => { S.msg = { kind: 'bad', text: err.message }; renderAuth(); });
  }

  function renderRecovery() {
    box.innerHTML = `<div class="card card-pad auth-card"><h3 class="h3">${L.newPw}</h3><form class="auth-form"><label>${L.newPw}<input class="input" name="pw" type="password" minlength="8" autocomplete="new-password"></label>${S.msg ? `<div class="auth-msg ${S.msg.kind}">${esc(S.msg.text)}</div>` : ''}<button class="btn btn-primary btn-block" type="submit">${L.setPw}</button></form></div>`;
    box.querySelector('form').onsubmit = async (e) => {
      e.preventDefault();
      const pw = String(new FormData(e.target).get('pw') || '');
      if (pw.length < 8) { S.msg = { kind: 'bad', text: L.minPw }; return renderRecovery(); }
      try { await cloud.updatePassword(pw); app.toast(L.pwSaved, 'check'); S.msg = null; render(); } catch (err) { S.msg = { kind: 'bad', text: err.message }; renderRecovery(); }
    };
  }

  function renderSignedIn() {
    const pr = cloud.profile || { display_name: cloud.user.email, avatar: 'n-calm' };
    const p = app.store.progress;
    const names = (app.store.settings.myNames || []).join(', ');
    const last = cloud.lastSync ? new Date(cloud.lastSync).toLocaleString(app.lang === 'tr' ? 'tr-TR' : 'en-GB', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: 'short' }) : L.never;
    box.innerHTML = `<div class="acct-grid">
      <div class="card card-pad acct-card me"><div class="me-head">${avatarSVG(pr.avatar, 64)}<div><h3 class="h3">${esc(pr.display_name)}</h3><p class="muted small">${esc(cloud.user.email || '')}</p></div><button class="btn btn-sm btn-ghost" data-out>${icon('logout', 16)}${t('sign_out')}</button></div>
        ${statsHTML(p, app.store.library.length)}
        <div class="sub-h">${L.profile}</div>
        <label class="fld">${L.name}<input class="input" id="dn" maxlength="32" value="${esc(pr.display_name)}"></label>
        <label class="fld">${L.chessNames}<input class="input" id="cn" value="${esc(names)}"><span class="muted small">${L.chessHint}</span></label>
        <div class="fld">${L.avatar}<div class="avatar-grid">${AVATARS.map((a) => `<button class="av-opt ${a === pr.avatar ? 'on' : ''}" data-av="${a}">${avatarSVG(a, 38)}</button>`).join('')}</div></div>
        <div class="opt-row"><span>${L.showMe}</span><button class="switch ${pr.show_on_leaderboard !== false ? 'on' : ''}" data-lbshow></button></div>
        <button class="btn btn-primary" data-save>${icon('check', 16)}${L.save}</button>
        <div class="sub-h">${L.sync}</div>
        <div class="row sync-row">${icon('cloud', 18)}<span>${cloud.syncing ? L.syncing : `${L.synced}: <b>${esc(last)}</b>`}</span><span class="spacer"></span><button class="btn btn-sm" data-sync ${cloud.syncing ? 'disabled' : ''}>${icon('refresh', 15)}${L.syncNow}</button></div>
        ${cloud.lastError ? `<p class="auth-msg bad">${esc(cloud.lastError)}</p>` : ''}
        <details class="danger"><summary>${L.danger}</summary><p class="muted small">${L.dangerQ}</p><button class="btn btn-sm btn-bad" data-del>${icon('trash', 15)}${L.danger}</button></details>
      </div>
      <div class="card card-pad acct-card lb"><div class="lb-head"><h3 class="h3">${icon('trophy', 20)}${L.lbTitle}</h3><div class="seg"><button data-lb="week" class="${S.lbKind === 'week' ? 'on' : ''}">${L.week}</button><button data-lb="all" class="${S.lbKind === 'all' ? 'on' : ''}">${L.all}</button></div></div>
        <div id="lb">${lbHTML()}</div></div>
    </div>`;
    if (!S.lb && !S.lbErr) loadLb();
  }

  function lbHTML() {
    if (S.lbErr) return `<p class="auth-msg bad">${esc(S.lbErr)}</p>`;
    if (!S.lb) return `<div class="skeleton" style="height:180px"></div>`;
    if (!S.lb.length) return `<p class="muted">${L.lbEmpty}</p>`;
    const me = cloud.user && cloud.user.id;
    return `<ol class="lb-list">${S.lb.map((r, i) => `<li class="${r.id === me ? 'me' : ''}"><span class="rk ${i < 3 ? 'top' + (i + 1) : ''}">${i + 1}</span>${avatarSVG(r.avatar, 32)}<span class="nm">${esc(r.display_name)}${r.id === me ? ` <small>(${L.you})</small>` : ''}</span><span class="lv">${L.level} ${r.level}</span><b class="xp">${S.lbKind === 'week' ? r.weekly_xp : r.xp} XP</b></li>`).join('')}</ol>`;
  }
  async function loadLb() {
    S.lbErr = null;
    try { S.lb = await cloud.leaderboard(S.lbKind); } catch (e) { S.lbErr = e.message || String(e); }
    const el = box.querySelector('#lb'); if (el) el.innerHTML = lbHTML();
  }

  // one delegated listener
  box.addEventListener('click', async (e) => {
    const el = e.target.closest('[data-mode],[data-out],[data-av],[data-save],[data-sync],[data-del],[data-lb],[data-lbshow]');
    if (!el) return;
    if (el.matches('[data-mode]')) { e.preventDefault(); S.mode = el.dataset.mode; S.msg = null; return renderAuth(); }
    if (el.matches('[data-out]')) { await cloud.signOut(); return render(); }
    if (el.matches('[data-av]')) { box.querySelectorAll('.av-opt').forEach((b) => b.classList.toggle('on', b === el)); return; }
    if (el.matches('[data-lbshow]')) { el.classList.toggle('on'); return; }
    if (el.matches('[data-save]')) {
      const dn = box.querySelector('#dn').value.trim().slice(0, 32) || (cloud.profile && cloud.profile.display_name) || 'Player';
      const names = box.querySelector('#cn').value.split(',').map((x) => x.trim()).filter(Boolean).slice(0, 8);
      const av = (box.querySelector('.av-opt.on') || {}).dataset?.av || 'n-calm';
      const show = box.querySelector('[data-lbshow]').classList.contains('on');
      app.store.set('myNames', names);
      try { await cloud.saveProfile({ display_name: dn, avatar: av, chess_names: names, show_on_leaderboard: show }); app.toast(L.saved, 'check'); S.lb = null; render(); } catch (err) { app.toast(esc(err.message), 'info'); }
      return;
    }
    if (el.matches('[data-sync]')) { try { await cloud.pull(); await cloud.push(); } catch (err) { cloud.lastError = err.message; } return render(); }
    if (el.matches('[data-lb]')) { S.lbKind = el.dataset.lb; S.lb = null; render(); return; }
    if (el.matches('[data-del]')) {
      if (!(await app.confirm(L.dangerQ))) return;
      try { await cloud.deleteAccount(); app.toast(L.deleted, 'check'); render(); } catch (err) { app.toast(esc(err.message), 'info'); }
    }
  });

  let seenSync = cloud ? cloud.lastSync : 0;
  const unsub = cloud ? cloud.on(() => { if (cloud.lastSync !== seenSync) { seenSync = cloud.lastSync; S.lb = null; } if (!box.contains(document.activeElement) || !document.activeElement.matches('input')) render(); }) : () => {};
  render();
  return { destroy() { unsub(); } };
}

function googleG() {
  return `<svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9 3.6l6.7-6.7C35.6 2.4 30.2 0 24 0 14.6 0 6.6 5.4 2.6 13.3l7.8 6.1C12.3 13.6 17.7 9.5 24 9.5z"/><path fill="#4285F4" d="M46.1 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.4c-.5 2.9-2.1 5.3-4.6 7l7.1 5.5c4.2-3.9 7.2-9.6 7.2-17z"/><path fill="#FBBC05" d="M10.4 28.6A14.5 14.5 0 0 1 9.5 24c0-1.6.3-3.1.8-4.6l-7.8-6.1A24 24 0 0 0 0 24c0 3.9.9 7.5 2.6 10.7l7.8-6.1z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.1-5.5c-2 1.4-4.6 2.3-8.8 2.3-6.3 0-11.7-4.1-13.6-9.9l-7.8 6.1C6.6 42.6 14.6 48 24 48z"/></svg>`;
}
