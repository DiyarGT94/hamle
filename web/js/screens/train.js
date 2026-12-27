/* Train: Duolingo-style learning path, lessons, and puzzles from your own mistakes. */
import { Chess } from '../../vendor/chess.min.js';
import { h, esc, on, sleep, confetti } from '../core/util.js';
import { t } from '../core/i18n.js';
import { icon } from '../ui/icons.js';
import { mascotSVG } from '../ui/mascots.js';
import { BoardView } from '../ui/boardview.js';
import { LESSONS, mistakePuzzles } from '../analysis/lessons.js';
import { buildReview, evaluatePosition } from '../analysis/review.js';
import { winWhite } from '../analysis/classify.js';
import { explainMove, chip } from '../analysis/coach.js';
import { parseGame, gameTitle } from '../chess/pgn.js';
import { loadOpenings } from '../chess/openings.js';

const ZIG = [50, 30, 62, 74, 44, 22];

async function loadMistakes(app) {
  await loadOpenings();
  const out = [];
  for (const e of app.store.library.slice(0, 12)) {
    if (!e.you) continue;
    const d = await app.store.getGame(e.id);
    if (!d || !d.evals) continue;
    const g = parseGame(d.pgn);
    if (g.positions.length !== d.evals.length) continue;
    out.push({ id: e.id, review: buildReview(g, d.evals, {}), you: e.you, title: `${e.white} – ${e.black}` });
  }
  return mistakePuzzles(out);
}

export function mount(app, root) {
  const lang = app.lang;
  let lessonEl = null;
  let mistakes = [];
  const prog = app.store.progress;

  const render = () => {
    const done = (id) => prog.lessons[id] && prog.lessons[id].done;
    const firstOpen = LESSONS.find((l) => !done(l.id));
    let path = '';
    path += `<div class="unit" style="background:linear-gradient(135deg,#1F56C3,#14A39A)">${mascotSVG('n', { mood: 'think', size: 56 })}<div><h3>${t('your_mistakes')}</h3><p id="mk-sub">${t('loading')}</p></div><span class="spacer"></span><button class="btn btn-sm" style="--c:#fff;--cd:rgba(0,0,0,.2);--t:#1F56C3" id="mk-go">${icon('target', 16)}${t('start_lesson')}</button></div>`;
    LESSONS.forEach((L, ui) => {
      path += `<div class="unit" style="background:${L.color};box-shadow:0 4px 0 ${L.dark}">${mascotSVG(L.mascot, { mood: done(L.id) ? 'happy' : 'calm', size: 56 })}<div><h3>${esc(L.title[lang])}</h3><p>${esc(L.desc[lang])}</p></div></div>`;
      const nodes = [
        { kind: 'lesson', ic: done(L.id) ? 'check' : L.icon, label: t('start_lesson') },
        { kind: 'practice', ic: 'target', label: t('practice_again') },
        { kind: 'trophy', ic: 'trophy', label: done(L.id) ? t('completed') : t('locked') }
      ];
      nodes.forEach((n, ni) => {
        const x = ZIG[(ui * 3 + ni) % ZIG.length];
        const cls = n.kind === 'trophy' ? (done(L.id) ? 'done' : 'locked') : done(L.id) && n.kind === 'lesson' ? 'done' : '';
        const cur = firstOpen && firstOpen.id === L.id && n.kind === 'lesson' ? 'cur' : '';
        path += `<div class="node-wrap"><button class="node ${cls} ${cur}" style="left:calc(${x}% - 37px);--nc:${L.color};--nd:${L.dark}" data-lesson="${L.id}" data-kind="${n.kind}">${icon(n.ic, 30)}</button><span class="node-label" style="left:${x}%">${esc(n.label)}</span></div>`;
      });
    });
    root.innerHTML = `<div class="page"><div class="train-head"><div style="flex:1"><div class="kicker">${t('nav_train')}</div><h1 class="h2" style="margin-top:6px">${t('train_title')}</h1><p class="muted">${t('train_sub')}</p></div>
      <span class="chip bad">${icon('heart', 16)}${prog.hearts}</span><span class="chip gold">${icon('bolt', 16)}${prog.xp} XP</span><span class="chip" style="color:#FF8A1F">${icon('flame', 16)}${prog.streak}</span></div>
      <div class="path">${path}</div></div>`;
    on(root, 'click', '[data-lesson]', (e, b) => {
      const L = LESSONS.find((x) => x.id === b.dataset.lesson);
      if (b.dataset.kind === 'trophy') { if (done(L.id)) { confetti(); app.sound.play('xp'); } return; }
      startSession(b.dataset.kind === 'practice' ? practiceSteps(L) : L.steps, L.title[lang], L);
    });
    root.querySelector('#mk-go').onclick = () => {
      if (!mistakes.length) { app.toast(t('no_mistakes'), 'info', 3200); return; }
      const pick = mistakes.slice().sort(() => Math.random() - 0.5).slice(0, 6);
      startSession(pick, t('your_mistakes'), null);
    };
    loadMistakes(app).then((m) => { mistakes = m; const s = root.querySelector('#mk-sub'); if (s) s.textContent = m.length ? t('your_mistakes_d', { n: m.length }) : t('no_mistakes'); });
  };

  const practiceSteps = (L) => L.steps.filter((s) => s.type !== 'info');

  // ----------------------------------------------------------- lesson session
  function startSession(steps0, title, lesson) {
    if (prog.hearts <= 0) { app.toast(t('out_of_hearts'), 'heart', 3500); return; }
    const queue = steps0.map((s) => ({ ...s }));
    const total = queue.length;
    let idx = 0, correctCount = 0, wrongCount = 0, board = null;
    lessonEl = h(`<div class="lesson"><div class="lesson-top"><button class="icon-btn" data-x>${icon('close', 24)}</button><div class="lprog"><div style="width:0%"></div></div><span class="hearts">${icon('heart', 22)}<span data-h>${prog.hearts}</span></span></div><div class="lesson-body scroll"></div><div class="lesson-foot"><div class="lesson-foot-inner"><div class="fb"></div><button class="btn btn-lg btn-ok" data-next>${t('check')}</button></div></div></div>`);
    root.closest('.main').appendChild(lessonEl);
    const body = lessonEl.querySelector('.lesson-body');
    const foot = lessonEl.querySelector('.lesson-foot');
    const fb = lessonEl.querySelector('.fb');
    const btn = lessonEl.querySelector('[data-next]');
    lessonEl.querySelector('[data-x]').onclick = () => close();
    const close = () => { if (board) board.destroy(); board = null; lessonEl.remove(); lessonEl = null; render(); };
    let state = null;

    const setProgress = () => { lessonEl.querySelector('.lprog div').style.width = Math.round((Math.min(idx, total) / total) * 100) + '%'; lessonEl.querySelector('[data-h]').textContent = prog.hearts; };
    const footer = (kind, title, text) => {
      foot.className = 'lesson-foot ' + (kind || '');
      fb.innerHTML = kind ? `<div class="big">${icon(kind === 'right' ? 'check' : 'x', 30)}</div><div><b>${esc(title)}</b><span>${text || ''}</span></div>` : '';
    };

    const show = () => {
      setProgress();
      if (board) { board.destroy(); board = null; }
      footer(null);
      if (idx >= queue.length) return finish();
      const s = queue[idx];
      state = { s, answered: false, ok: false, ply: 0 };
      const T = (o) => (o ? o[lang] || o.en : '');
      if (s.type === 'info') {
        body.innerHTML = `<div class="lesson-inner"><div><div class="lesson-prompt">${mascotSVG(lesson ? lesson.mascot : 'n', { mood: 'happy', size: 86 })}<div class="bubble"><p>${esc(T(s.text))}</p></div></div></div><div class="lb"></div></div>`;
        btn.textContent = t('continue'); btn.className = 'btn btn-lg btn-primary';
        state.answered = true; state.ok = true;
      } else if (s.type === 'quiz') {
        body.innerHTML = `<div class="lesson-inner ${s.fen ? '' : 'single'}"><div><div class="lesson-prompt">${mascotSVG(lesson ? lesson.mascot : 'n', { mood: 'think', size: 86 })}<div><h2>${esc(T(s.q))}</h2></div></div><div class="options">${s.options.map((o, i) => `<button class="option" data-o="${i}">${esc(T(o))}</button>`).join('')}</div></div>${s.fen ? '<div class="lb"></div>' : ''}</div>`;
        btn.textContent = t('check'); btn.className = 'btn btn-lg btn-ok'; btn.disabled = true;
        on(body, 'click', '[data-o]', (e, o) => { if (state.answered) return; body.querySelectorAll('.option').forEach((x) => x.classList.remove('sel')); o.classList.add('sel'); state.choice = +o.dataset.o; btn.disabled = false; app.sound.play('tap'); });
      } else {
        const fromGame = !!s.rec;
        const r = s.rec;
        const prompt = fromGame
          ? (lang === 'tr' ? `${esc(s.gameTitle)} oyununda ${r.moveNumber}${r.color === 'w' ? '.' : '…'} ${esc(r.san)} oynadın. Daha iyi bir hamle bul!` : `In ${esc(s.gameTitle)} you played ${r.moveNumber}${r.color === 'w' ? '.' : '…'} ${esc(r.san)}. Find a better move!`)
          : esc(T(s.prompt));
        body.innerHTML = `<div class="lesson-inner"><div><div class="lesson-prompt">${mascotSVG(lesson ? lesson.mascot : 'n', { mood: 'think', size: 86 })}<div><h2>${t('your_move')}</h2><p class="muted" style="font-size:15.5px">${prompt}</p></div></div><div class="coach-actions" style="margin-top:16px"><button class="btn btn-sm" data-hint>${icon('bulb', 16)}${t('hint')}</button></div><p class="muted" data-hinttext style="margin-top:10px"></p></div><div class="lb"></div></div>`;
        btn.textContent = t('check'); btn.className = 'btn btn-lg btn-ghost'; btn.disabled = true;
        body.querySelector('[data-hint]').onclick = () => {
          const ht = fromGame ? (lang === 'tr' ? 'İşaretli taşa bak.' : 'Look at the highlighted piece.') : T(s.hint);
          body.querySelector('[data-hinttext]').textContent = ht;
          if (board) board.setMarks([{ sq: s.line[state.ply].slice(0, 2), kind: 'hint' }]);
        };
      }
      const lb = body.querySelector('.lb');
      if (lb && s.fen) {
        const turn = s.fen.split(' ')[1];
        board = new BoardView(app, lb, { orientation: s.orientation || turn, interactive: s.type === 'puzzle', movable: turn, onMove: (m) => onMove(m) });
        board.setPosition(s.fen, { animate: false });
        if (s.arrows) board.setArrows(s.arrows.map(([f, to, c]) => ({ from: f, to, color: c })));
        if (s.marks) board.setMarks(s.marks.map(([sq, kind]) => ({ sq, kind })));
      }
    };

    const markWrong = (title, text) => {
      wrongCount++; app.sound.play('wrong');
      app.store.loseHeart(); setProgress();
      footer('wrong', title, text);
      btn.disabled = false; btn.textContent = t('continue'); btn.className = 'btn btn-lg btn-bad';
      if (!state.s._requeued) queue.push({ ...state.s, _requeued: true });
      state.answered = true;
      if (prog.hearts <= 0) { btn.textContent = t('close'); state.outOfHearts = true; }
    };
    const markRight = (text) => {
      correctCount++; app.sound.play('correct');
      footer('right', t('correct'), text);
      btn.disabled = false; btn.textContent = t('continue'); btn.className = 'btn btn-lg btn-ok';
      state.answered = true; state.ok = true;
    };

    async function onMove(m) {
      const s = state.s; if (state.answered) return false;
      const c = new Chess(board.state.fen);
      let mv; try { mv = c.move(m); } catch (e) { return false; }
      if (!mv) return false;
      const uci = mv.from + mv.to + (mv.promotion || '');
      board.setPosition(c.fen(), { lastMove: { from: mv.from, to: mv.to }, animate: false });
      app.sound.forMove(mv);
      const expected = s.line[state.ply];
      let ok = uci === expected;
      if (!ok && !s.exact) {
        // accept engine-equivalent moves
        const fenBefore = new Chess(board.state.fen); void fenBefore;
        const before = s.alts && state.ply === 0 ? s.alts : null;
        let bestWin, myWin;
        const turn = mv.color;
        if (before) { bestWin = before[0].win; const a = before.find((x) => x.uci === uci); myWin = a ? a.win : null; }
        if (myWin == null) {
          const prevFen = state.ply === 0 ? s.fen : state.prevFen;
          if (bestWin == null) { const evb = await evaluatePosition(app.engine, prevFen, { depth: 12, multipv: 1, priority: true }); const sc = evb.terminal || evb.best; bestWin = turn === 'w' ? winWhite(sc) : 1 - winWhite(sc); }
          const eva = await evaluatePosition(app.engine, c.fen(), { depth: 12, multipv: 1, priority: true }); const sa = eva.terminal || eva.best;
          myWin = turn === 'w' ? winWhite(sa) : 1 - winWhite(sa);
        }
        ok = myWin >= bestWin - (s.tolerance || 0.03);
      }
      if (!ok) {
        board.flash(mv.to, 'wrong');
        board.setInteractive(false);
        const right = s.rec ? s.rec.best.san : (() => { const cc = new Chess(state.ply === 0 ? s.fen : state.prevFen); try { return cc.move({ from: expected.slice(0, 2), to: expected.slice(2, 4), promotion: expected[4] }).san; } catch (e) { return expected; } })();
        const expl = s.rec ? explainMove({ ...s.rec, cls: 'mistake' }, { lang, you: s.rec.color, names: { w: '', b: '' } }).parts.filter((p) => /Instead|Bunun yerine|mat/.test(p)).join(' ') : esc((s.explain || {})[lang] || '');
        markWrong(t('wrong'), `${t('correct_answer')}: <b>${esc(right)}</b>. ${expl}`);
        setTimeout(() => { if (board) board.setArrows([{ from: expected.slice(0, 2), to: expected.slice(2, 4), color: '#3DAA55' }]); }, 300);
        return true;
      }
      board.flash(mv.to, 'good');
      state.ply++;
      if (state.ply < s.line.length) {
        // scripted reply
        state.prevFen = c.fen();
        await sleep(450);
        const u = s.line[state.ply];
        const r = c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] || undefined });
        board.setPosition(c.fen(), { lastMove: { from: r.from, to: r.to }, animate: true });
        app.sound.forMove(r);
        state.ply++;
        state.prevFen = c.fen();
        if (state.ply >= s.line.length) { markRight(''); return true; }
        return true;
      }
      board.setInteractive(false);
      const expl = s.rec ? explainMove({ ...s.rec, cls: 'mistake' }, { lang, you: s.rec.color, names: { w: '', b: '' } }).parts.filter((p) => /Instead|Bunun yerine/.test(p)).join(' ') : esc((s.explain || {})[lang] || '');
      markRight(expl);
      return true;
    }

    btn.onclick = () => {
      if (state && state.outOfHearts) { close(); app.toast(t('out_of_hearts'), 'heart', 3500); return; }
      const s = state.s;
      if (!state.answered && s.type === 'quiz') {
        const ok = state.choice === s.answer;
        body.querySelectorAll('.option').forEach((o, i) => { if (i === s.answer) o.classList.add('right'); else if (i === state.choice) o.classList.add('wrong'); });
        const ex = esc((s.explain || {})[lang] || '');
        if (ok) markRight(ex); else markWrong(t('wrong'), `${t('correct_answer')}: <b>${esc(s.options[s.answer][lang])}</b>. ${ex}`);
        return;
      }
      if (!state.answered) return;
      idx++;
      show();
    };

    const finish = () => {
      const perfect = wrongCount === 0;
      const xp = 10 + correctCount * 2 + (perfect ? 5 : 0);
      if (lesson) { prog.lessons[lesson.id] = { done: true, at: Date.now(), perfect: perfect || (prog.lessons[lesson.id] && prog.lessons[lesson.id].perfect) }; app.store.saveProgress(); }
      const badges = lesson ? ['lesson'] : [];
      if (perfect && lesson) badges.push('perfect');
      app.reward(xp, badges);
      confetti();
      lessonEl.querySelector('.lprog div').style.width = '100%';
      footer(null);
      const acc = Math.round((correctCount / Math.max(1, correctCount + wrongCount)) * 100);
      body.innerHTML = `<div class="lesson-done">${mascotSVG(lesson ? lesson.mascot : 'n', { mood: 'wow', size: 150 })}<h1 class="h2">${t('lesson_done')}</h1><p class="muted">${esc(title)}</p><div class="reward"><div>${icon('bolt', 18)} +${xp} XP</div><div style="border-color:var(--ok);color:var(--ok-d)">${icon('target', 18)} ${acc}%</div></div></div>`;
      btn.textContent = t('continue'); btn.className = 'btn btn-lg btn-ok'; btn.disabled = false;
      btn.onclick = () => close();
    };
    show();
  }

  render();
  return { destroy() { if (lessonEl) lessonEl.remove(); } };
}
