/*
 * Coach — turns engine numbers + board features into human explanations
 * ("why was this bad, what should I have played, what would happen next").
 * Rule-based natural-language generation in Turkish and English.
 */
import { describeMove, sqIndex, VAL } from '../chess/board-utils.js';
import { bookMoves } from '../chess/openings.js';

const PN = {
  en: { p: 'pawn', n: 'knight', b: 'bishop', r: 'rook', q: 'queen', k: 'king' },
  // tr forms: nom, your-nom, your-acc, the-acc
  tr: {
    p: ['piyon', 'piyonun', 'piyonunu', 'piyonu'], n: ['at', 'atın', 'atını', 'atı'], b: ['fil', 'filin', 'filini', 'fili'],
    r: ['kale', 'kalen', 'kaleni', 'kaleyi'], q: ['vezir', 'vezirin', 'vezirini', 'veziri'], k: ['şah', 'şahın', 'şahını', 'şahı']
  }
};
const TR_DAT = { p: 'piyona', n: 'ata', b: 'file', r: 'kaleye', q: 'vezire', k: 'şaha' };
const LOC = { 1: 'de', 2: 'de', 3: 'te', 4: 'te', 5: 'te', 6: 'da', 7: 'de', 8: 'de' };
function forkText(targets, lang) {
  const ts = targets.filter((t) => t.king || VAL[t.piece] >= 3).slice(0, 2);
  if (lang === 'tr') return ts.length >= 2 ? `${PN.tr[ts[0].piece][0]} ile ${TR_DAT[ts[1].piece]} çatal atıyor` : 'çatal atıyor';
  return `forks the ${ts.map((t) => PN.en[t.piece]).join(' and ')}`;
}
const trLoc = (sq) => `${sq}'${LOC[sq[1]]}`;

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export const chip = (san, uci, fen) => `<b class="san" data-uci="${uci || ''}" data-fen="${fen ? esc(fen) : ''}">${esc(san)}</b>`;
const line = (sans, fen, ucis) => sans.map((s, i) => chip(s, ucis ? ucis[i] : '', i === 0 ? fen : '')).join(' ');
const pick = (arr, seed) => arr[Math.abs(seed) % arr.length];

export function formatEval(s, pov = 'w') {
  if (!s) return '0.00';
  if (s.terminal === 'mate') return s.winner === 'w' ? '1-0' : '0-1';
  if (s.terminal === 'draw') return '½-½';
  if (s.mate != null) { const m = pov === 'w' ? s.mate : -s.mate; return (m > 0 ? '' : '−') + 'M' + Math.abs(m); }
  const v = ((pov === 'w' ? s.cp : -s.cp) || 0) / 100;
  return (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v).toFixed(2);
}

function verdict(win, lang) {
  const t = lang === 'tr'
    ? [[0.9, 'kazanan durumdasın'], [0.7, 'açık üstünlüktesin'], [0.57, 'biraz daha iyisin'], [0.43, 'denge var'], [0.3, 'biraz daha kötüsün'], [0.1, 'ciddi sıkıntıdasın'], [0, 'kaybeden durumdasın']]
    : [[0.9, 'you are winning'], [0.7, 'you are clearly better'], [0.57, 'you are slightly better'], [0.43, 'the position is balanced'], [0.3, 'you are slightly worse'], [0.1, 'you are in serious trouble'], [0, 'you are losing']];
  for (const [th, s] of t) if (win >= th) return s;
  return t[t.length - 1][1];
}

const MOOD = { brilliant: 'wow', great: 'wow', best: 'happy', excellent: 'happy', good: 'calm', book: 'calm', forced: 'calm', inaccuracy: 'think', mistake: 'worried', miss: 'worried', blunder: 'shock' };

export const CLASS_LABEL = {
  en: { brilliant: 'Brilliant', great: 'Great move', best: 'Best move', excellent: 'Excellent', good: 'Good', book: 'Book move', forced: 'Forced', inaccuracy: 'Inaccuracy', mistake: 'Mistake', miss: 'Missed win', blunder: 'Blunder' },
  tr: { brilliant: 'Muhteşem', great: 'Harika hamle', best: 'En iyi hamle', excellent: 'Mükemmel', good: 'İyi', book: 'Kitap hamlesi', forced: 'Zorunlu', inaccuracy: 'Kusurlu', mistake: 'Hata', miss: 'Kaçan fırsat', blunder: 'Gaf' }
};

/** What does a (best) move achieve? Returns a short clause. */
function whyGood(fen, uci, san, ply, lang, scoreObj, moverColor, playedDesc, winAfter) {
  const d = describeMove(fen, uci, ply);
  if (!d) return '';
  const tr = lang === 'tr';
  const mateN = scoreObj && scoreObj.mate != null && ((scoreObj.mate > 0) === (moverColor === 'w')) ? Math.abs(scoreObj.mate) : 0;
  if (d.mate) return tr ? 'doğrudan mat ediyor!' : 'is checkmate!';
  if (mateN) return tr ? `${mateN} hamlede zorunlu mata götürüyor` : `forces checkmate in ${mateN}`;
  if (d.fork) return forkText(d.forkTargets, lang);
  if (d.capture && d.captureGain >= 2) return tr ? `${PN.tr[d.capture][3]} kazanıyor` : `wins the ${PN.en[d.capture]}`;
  if (d.savedPieces.length) { const s = d.savedPieces[0]; return tr ? `${trLoc(sqNameOf(s.sq))} saldırı altındaki ${PN.tr[s.piece][2]} kurtarıyor` : `saves your ${PN.en[s.piece]} on ${sqNameOf(s.sq)}`; }
  if (playedDesc && playedDesc.newlyHanging && playedDesc.newlyHanging.length && !d.newlyHanging.length) return tr ? 'taşlarını korunaklı tutuyor' : 'keeps all your pieces protected';
  if (d.pinsCreated.length) { const p = d.pinsCreated[0]; return tr ? `${PN.tr[p.pinnedPiece][3]} açmaza alıyor` : `pins the ${PN.en[p.pinnedPiece]}`; }
  if (d.castle) return tr ? 'rok yapıp şahı güvene alıyor' : 'castles and tucks the king away';
  if (d.createsThreats.length) { const t = d.createsThreats[0]; return tr ? `${trLoc(sqNameOf(t.sq))}ki ${PN.tr[t.piece][3]} tehdit ediyor` : `attacks the ${PN.en[t.piece]} on ${sqNameOf(t.sq)}`; }
  if (d.capture && typeof winAfter === 'number' && winAfter < 0.3) return tr ? 'geri alıp zararı sınırlıyor' : 'recaptures and limits the damage';
  if (d.capture) return tr ? 'materyal dengesini koruyarak alıyor' : 'recaptures and keeps material level';
  if (d.check) return tr ? 'şah çekerek inisiyatifi alıyor' : 'gives check and seizes the initiative';
  if (d.develops) return tr ? 'yeni bir taşı oyuna sokuyor' : 'develops a new piece';
  if (d.passedPush) return tr ? 'geçer piyonu ilerletiyor' : 'pushes the passed pawn';
  if (d.rookOpenFile) return tr ? 'kaleyi açık hatta yerleştiriyor' : 'puts the rook on an open file';
  if (d.centre) return tr ? 'merkezi kontrol ediyor' : 'controls the centre';
  if (d.attacksKingZone) return tr ? 'rakip şahın etrafına baskı kuruyor' : 'builds pressure around the enemy king';
  if (d.inCheckBefore) return tr ? (d.piece === 'k' ? 'şahı şahtan kurtarıyor' : 'araya taş koyarak şahı kapatıyor') : (d.piece === 'k' ? 'gets the king out of check' : 'blocks the check');
  if (d.piece === 'k' && d.phase === 'endgame') return tr ? 'şahı aktifleştiriyor (oyun sonunda şah güçlü bir taştır)' : 'activates the king (a strong piece in the endgame)';
  const w = winAfter == null ? 0.5 : winAfter;
  if (w >= 0.75) return tr ? 'üstünlüğünü güvenle koruyor' : 'keeps your advantage safely';
  if (w >= 0.42) return tr ? 'dengeyi koruyor ve planlı oynuyor' : 'keeps the balance with a sound plan';
  if (w >= 0.15) return tr ? 'zararı en aza indiriyor' : 'limits the damage';
  return tr ? 'direnmeyi en uzun sürdüren yol' : 'puts up the most resistance';
}
const sqNameOf = (i) => 'abcdefgh'[i & 7] + ((i >> 3) + 1);

/**
 * Explain one move record.
 * ctx: { lang, you:'w'|'b'|null, names:{w,b}, records, oppProfile }
 */
export function explainMove(rec, ctx) {
  const lang = ctx.lang === 'tr' ? 'tr' : 'en';
  const tr = lang === 'tr';
  const mine = ctx.you ? rec.color === ctx.you : true;
  const who = ctx.names ? ctx.names[rec.color] : '';
  const oppName = ctx.names ? ctx.names[rec.color === 'w' ? 'b' : 'w'] : '';
  const d = rec.desc || {};
  const out = { cls: rec.cls, title: '', parts: [], mood: MOOD[rec.cls] || 'calm', bestLine: null, threatLine: null, tips: [] };
  const sanC = chip(rec.san, rec.uci, rec.fenBefore);
  const bestC = rec.best ? chip(rec.best.san, rec.best.uci, rec.fenBefore) : '';
  const seed = rec.ply * 7 + rec.san.length;
  const label = CLASS_LABEL[lang][rec.cls];
  out.title = `${rec.moveNumber}${rec.color === 'w' ? '.' : '...'} ${rec.san} · ${label}`;
  const you = (en, trs) => (tr ? trs : en);
  const subj = mine ? '' : `${esc(who)} `;
  const evB = formatEval(rec.evalBefore), evA = formatEval(rec.evalAfter);
  const P = out.parts;

  // ---------- good moves ----------
  if (rec.cls === 'book') {
    const name = rec.opening ? rec.opening.name : '';
    P.push(tr ? `${sanC} bilinen bir açılış hamlesi${name ? ` — <i>${esc(name)}</i>` : ''}.` : `${sanC} is a known opening move${name ? ` — <i>${esc(name)}</i>` : ''}.`);
    const alts = bookMoves(rec.fenBefore).filter((b) => b.san !== rec.san).slice(0, 3);
    if (alts.length) P.push((tr ? 'Bu konumda oynanan diğer ana yollar: ' : 'Other main lines here: ') + alts.map((a) => `${chip(a.san, '', rec.fenBefore)} <span class="muted">(${esc(a.name.split(':').slice(-1)[0].trim())})</span>`).join(', ') + '.');
    if (rec.loss > 0.05 && rec.best) P.push(tr ? `Motor burada ${bestC} hamlesini biraz daha çok beğeniyor.` : `The engine slightly prefers ${bestC} here.`);
    return out;
  }
  if (rec.cls === 'forced') { P.push(tr ? `${sanC} tek yasal hamleydi.` : `${sanC} was the only legal move.`); return out; }
  if (rec.cls === 'brilliant') {
    const why = whyGood(rec.fenBefore, rec.uci, rec.san, rec.ply, lang, rec.best && rec.best.score, rec.color, null, rec.winAfter);
    P.push(tr ? `${pick(['Muhteşem!', 'İnanılmaz bir hamle!', 'Usta işi!'], seed)} ${sanC} ile bir taş feda ediliyor ve bu hamle ${why}.` : `${pick(['Brilliant!', 'What a move!', 'Masterful!'], seed)} ${sanC} sacrifices material and ${why}.`);
    if (rec.best && rec.best.pv.length > 1) { P.push((tr ? 'Devamı: ' : 'The point: ') + line(rec.best.pv.slice(0, 6), rec.fenBefore, rec.best.pvUci) + '.'); }
    return out;
  }
  if (rec.cls === 'great') {
    const why = whyGood(rec.fenBefore, rec.uci, rec.san, rec.ply, lang, rec.best && rec.best.score, rec.color);
    const sec = rec.alts && rec.alts[1];
    P.push(tr ? (mine ? `Harika! ${sanC} bu konumdaki tek güçlü hamle ve ${why}.` : `Rakip harika oynadı: ${sanC} bu konumdaki tek güçlü hamle ve ${why}.`) : (mine ? `Great find! ${sanC} is the only strong move here and ${why}.` : `Great find by ${esc(who)}: ${sanC} is the only strong move here and ${why}.`));
    if (sec) P.push(tr ? `Diğer hamleler zemin kaybettiriyordu; örneğin ${chip(sec.san, sec.uci, rec.fenBefore)} ile kazanma şansı %${Math.round(rec.winBefore * 100)} → %${Math.round(sec.win * 100)} olurdu.` : `Everything else gives ground — e.g. ${chip(sec.san, sec.uci, rec.fenBefore)} would drop the winning chances from ${Math.round(rec.winBefore * 100)}% to ${Math.round(sec.win * 100)}%.`);
    return out;
  }
  if (rec.cls === 'best' || rec.cls === 'excellent' || rec.cls === 'good') {
    const why = whyGood(rec.fenBefore, rec.uci, rec.san, rec.ply, lang, rec.cls === 'best' ? rec.best && rec.best.score : null, rec.color, null, rec.winAfter);
    if (rec.cls === 'best') P.push(tr ? `${pick(['En iyi hamle!', 'Tam isabet!', 'Motorun seçimiyle aynı!'], seed)} ${sanC} ${why}.` : `${pick(['Best move!', 'Spot on!', 'Exactly what the engine wanted!'], seed)} ${sanC} ${why}.`);
    else {
      P.push(tr ? `${rec.cls === 'excellent' ? 'Çok iyi.' : 'İyi bir hamle.'} ${sanC} ${why}.` : `${rec.cls === 'excellent' ? 'Excellent.' : 'Good move.'} ${sanC} ${why}.`);
      if (rec.best && rec.best.uci !== rec.uci) {
        const bw = whyGood(rec.fenBefore, rec.best.uci, rec.best.san, rec.ply, lang, rec.best.score, rec.color, null, rec.winBefore);
        if (bw === why) P.push(tr ? `Motor ${bestC} hamlesini çok az farkla daha iyi buluyor.` : `The engine rates ${bestC} marginally higher.`);
        else P.push(tr ? `Motorun ilk tercihi ${bestC} idi; o hamle ${bw}.` : `The engine's top choice was ${bestC}, which ${bw}.`);
      }
    }
    if (rec.missedMate) P.push(tr ? `Not: ${bestC} ile ${rec.missedMate} hamlede mat vardı!` : `Note: ${bestC} had mate in ${rec.missedMate}!`);
    if (d.kingWalk && mine) out.tips.push(tr ? 'Şahın öne çıktı. Vezirler tahtadayken şahı merkezden uzak ve piyonların arkasında tutmak çok daha güvenli.' : 'Your king stepped forward. With queens on the board the king is safest behind its pawns, away from the centre.');
    return out;
  }

  // ---------- bad moves ----------
  const reasons = [];
  const replyC = rec.reply ? chip(rec.reply.san, rec.reply.uci, rec.fenAfter) : '';
  const replyLine = rec.reply ? line(rec.reply.pv.slice(0, 5), rec.fenAfter, rec.reply.pvUci) : '';
  const pd = rec.reply ? describeMove(rec.fenAfter, rec.reply.uci, rec.ply + 1) : null;
  if (rec.cls === 'miss') {
    reasons.push(tr ? `Kaçan fırsat! ${mine ? 'Rakibin' : esc(oppName) + ' adlı oyuncunun'} bir önceki hamlesi hataydı ama ${sanC} bu şansı değerlendirmiyor.` : `Missed opportunity! ${mine ? 'Your opponent' : esc(oppName)} had just made a mistake, but ${sanC} lets the chance slip.`);
  }
  if (rec.allowsMate) {
    reasons.push(tr ? `${sanC} rakibe ${rec.allowsMate === 1 ? 'tek hamlede' : rec.allowsMate + ' hamlede'} mat imkânı veriyor: ${replyLine}.` : `${sanC} allows checkmate in ${rec.allowsMate}: ${replyLine}.`);
  } else if (rec.missedMate) {
    reasons.push(tr ? `${bestC} ile ${rec.missedMate} hamlede mat vardı: ${line(rec.best.pv.slice(0, rec.missedMate * 2), rec.fenBefore, rec.best.pvUci)}.` : `You had checkmate in ${rec.missedMate} with ${bestC}: ${line(rec.best.pv.slice(0, rec.missedMate * 2), rec.fenBefore, rec.best.pvUci)}.`);
  }
  const hang = d.movedPieceHangs || (d.newlyHanging && d.newlyHanging[0]);
  if (!rec.allowsMate && hang && hang.gain >= 1) {
    const sq = sqNameOf(hang.sq);
    const replyTakes = pd && pd.to === sq;
    if (hang.piece === 'p') reasons.push(tr ? `${sanC} bir piyon kaybettiriyor${replyTakes ? `: ${replyC} ile alınıyor` : ''}.` : `${sanC} drops a pawn${replyTakes ? ` — ${replyC} simply takes it` : ''}.`);
    else if (tr) reasons.push(`${sanC} sonrası ${trLoc(sq)}ki ${PN.tr[hang.piece][0]} korumasız kalıyor${replyTakes ? ` ve ${replyC} ile alınabiliyor` : ''}.`);
    else reasons.push(`${sanC} leaves the ${PN.en[hang.piece]} on ${sq} loose${replyTakes ? ` — it can be taken with ${replyC}` : ''}.`);
  }
  if (!rec.allowsMate && pd && pd.fork) {
    reasons.push(tr ? `Rakip ${replyC} oynayıp ${forkText(pd.forkTargets, lang)}.` : `The reply ${replyC} ${forkText(pd.forkTargets, lang)}.`);
  } else if (!rec.allowsMate && rec.reply && rec.reply.pvUci.length >= 3) {
    // look one move deeper: does the opponent's follow-up create a fork or a mate threat?
    let fen2 = null;
    try { fen2 = describeMove(rec.fenAfter, rec.reply.pvUci[0], rec.ply + 1); fen2 = fen2 && describeMove(fen2.fenAfter, rec.reply.pvUci[1], rec.ply + 2); } catch (e) { fen2 = null; }
    const fd = fen2 ? describeMove(fen2.fenAfter, rec.reply.pvUci[2], rec.ply + 3) : null;
    if (fd && fd.fork) reasons.push(tr ? `Sonrasında ${chip(rec.reply.pv[2], rec.reply.pvUci[2], fen2.fenAfter)} ile ${forkText(fd.forkTargets, lang)} tehdidi doğuyor.` : `It also prepares ${chip(rec.reply.pv[2], rec.reply.pvUci[2], fen2.fenAfter)}, which ${forkText(fd.forkTargets, lang)}.`);
  }
  if (!rec.allowsMate && d.ignoredThreats && d.ignoredThreats.length && !hang) {
    const t = d.ignoredThreats[0];
    reasons.push(tr ? `${trLoc(sqNameOf(t.sq))}ki ${PN.tr[t.piece][0]} zaten saldırı altındaydı ve hâlâ korunmuyor.` : `The ${PN.en[t.piece]} on ${sqNameOf(t.sq)} was already attacked and is still hanging.`);
  }
  if (d.kingWalk) reasons.push(tr ? `Şah öne yürüyor. Vezirler tahtadayken bu çok riskli; şah, şahlarla ve çatallarla avlanabilir.` : `The king walks forward. With queens on the board this is very risky — it can be hunted with checks and forks.`);
  if (rec.phase === 'opening' && !reasons.length) {
    if (d.earlyQueen) reasons.push(tr ? 'Vezir erken oyuna giriyor; rakip gelişirken vezirine saldırıp tempo kazanabilir.' : 'The queen comes out early; the opponent can gain time by attacking it while developing.');
    else if (d.flankPawn) reasons.push(tr ? `Kenar piyonu hamlesi (${sanC}) gelişime yardım etmiyor. Açılışta önce merkez, taş gelişimi ve rok.` : `An edge-pawn move (${sanC}) does nothing for development. In the opening: centre, pieces, castle.`);
  }
  if (rec.best && !rec.missedMate) {
    const bw = whyGood(rec.fenBefore, rec.best.uci, rec.best.san, rec.ply, lang, rec.best.score, rec.color, d, rec.winBefore);
    reasons.push(tr ? `Bunun yerine ${bestC} oynanmalıydı; bu hamle ${bw}.` : `Instead, ${bestC} was the move — it ${bw}.`);
  }
  // consequences
  if (rec.reply && !rec.allowsMate && rec.loss >= 0.1) {
    reasons.push(tr ? `Oyundaki hamleden sonra rakibin en iyi devamı: ${replyLine}.` : `After the game move, the opponent's best continuation is ${replyLine}.`);
  }
  const winAfter = rec.winAfter;
  if (rec.loss >= 0.05) reasons.push(tr ? `Değerlendirme ${evB} → ${evA}; artık ${verdict(winAfter, lang)}${mine ? '' : ` (${esc(who)} için)`}.` : `Evaluation ${evB} → ${evA}; ${mine ? verdict(winAfter, lang) : `${esc(who)}: ${verdict(winAfter, lang)}`}.`);
  // opponent-style aware tip
  if (mine && ctx.oppProfile && ctx.oppProfile.labels && ctx.oppProfile.labels.length && rec.loss >= 0.1) {
    const lab = ctx.oppProfile.labels[0];
    if (lab.key === 'king_hunter' || lab.key === 'attacker') out.tips.push(tr ? `${esc(oppName)} şah saldırısını seviyor (${lab.stat}). Ona karşı şah güvenliğini her hamlede kontrol et.` : `${esc(oppName)} loves attacking the king (${lab.stat}). Against them, check your king's safety every move.`);
    else if (lab.key === 'opportunist') out.tips.push(tr ? `${esc(oppName)} hataları cezalandırmada çok iyi (${lab.stat}). Hamleden önce "korumasız taşım var mı?" diye sor.` : `${esc(oppName)} punishes errors well (${lab.stat}). Before each move ask: "is anything of mine loose?"`);
  }
  if (rec.tags.includes('hanging_piece') && mine) out.tips.push(tr ? 'Kontrol listesi: Hamleden önce her taşının korunup korunmadığına ve rakibin şah-alma-tehdit hamlelerine bak.' : 'Checklist: before moving, scan for undefended pieces and for the opponent\'s checks, captures and threats.');
  if (rec.tags.includes('king_walk') && mine) out.tips.push(tr ? 'Şah güvenliği: rok yap, şahın önündeki piyonları koru, vezirler varken şahı merkeze çıkarma.' : 'King safety: castle early, keep the pawn shield, never march the king out while queens are on.');
  P.push(...reasons);
  if (rec.best) out.bestLine = { san: rec.best.pv.slice(0, 8), uci: rec.best.pvUci.slice(0, 8), fen: rec.fenBefore };
  if (rec.reply) out.threatLine = { san: rec.reply.pv.slice(0, 6), uci: rec.reply.pvUci.slice(0, 6), fen: rec.fenAfter };
  return out;
}

/** Game-level coaching summary for the player. */
export function gameLessons(review, you, lang) {
  const tr = lang === 'tr';
  if (!you) return [];
  const side = review.sides[you];
  const L = [];
  const tags = side.tags || {};
  const firstPly = (tag) => { const r = review.records.find((x) => x.color === you && x.tags.includes(tag)); return r ? `${r.moveNumber}${r.color === 'w' ? '.' : '...'}${r.san}` : ''; };
  if (tags.king_walk) L.push({ key: 'king_safety', icon: 'king', title: tr ? 'Şah güvenliği' : 'King safety', text: tr ? `Şahın ${tags.king_walk} kez öne çıktı (ilk: ${firstPly('king_walk')}). Vezirler tahtadayken şahı piyon kalkanının arkasında tut.` : `Your king stepped out ${tags.king_walk} times (first: ${firstPly('king_walk')}). Keep it behind the pawn shield while queens are on.`, lesson: 'king-safety' });
  if (tags.allowed_mate) L.push({ key: 'mate_threats', icon: 'mate', title: tr ? 'Mat tehditleri' : 'Mating threats', text: tr ? `Bir hamlede (${firstPly('allowed_mate')}) rakibe mat şansı verdin. Her hamleden önce rakibin şah çekişlerini kontrol et.` : `At ${firstPly('allowed_mate')} you allowed a mate. Before every move check the opponent's checks.`, lesson: 'mating-patterns' });
  if (tags.hanging_piece || tags.ignored_threat) L.push({ key: 'loose_pieces', icon: 'hang', title: tr ? 'Korumasız taşlar' : 'Loose pieces', text: tr ? `${(tags.hanging_piece || 0) + (tags.ignored_threat || 0)} kez taşın korumasız kaldı (ilk: ${firstPly('hanging_piece') || firstPly('ignored_threat')}). "Bu taşı kim koruyor?" alışkanlığı kazan.` : `${(tags.hanging_piece || 0) + (tags.ignored_threat || 0)} times a piece was left loose (first: ${firstPly('hanging_piece') || firstPly('ignored_threat')}). Build the habit: "who defends this piece?"`, lesson: 'hanging-pieces' });
  if (tags.allowed_fork || tags.missed_fork) L.push({ key: 'forks', icon: 'fork', title: tr ? 'Çatallar' : 'Forks', text: tr ? 'Atın ve vezirin çatal karelerine dikkat: şah ile kale/vezir aynı atın erişiminde olmasın.' : 'Watch knight and queen fork squares: keep king and rook/queen off the same knight jumps.', lesson: 'forks-pins' });
  if (tags.flank_pawns || tags.early_queen || tags.slow_development) L.push({ key: 'opening', icon: 'open', title: tr ? 'Açılış prensipleri' : 'Opening principles', text: tr ? 'Açılışta kenar piyonları ve erken vezir yerine merkez + gelişim + rok.' : 'In the opening prefer centre + development + castling over edge pawns and early queen moves.', lesson: 'opening-principles' });
  if (tags.missed_material || tags.missed_mate) L.push({ key: 'tactics', icon: 'target', title: tr ? 'Kaçan taktikler' : 'Missed tactics', text: tr ? 'Rakip hata yaptığında önce şah-alma-tehdit hamlelerini tara; kazanç çoğu zaman oradadır.' : 'When the opponent errs, scan checks, captures and threats first — the win is usually there.', lesson: 'mating-patterns' });
  if (!L.length) L.push({ key: 'solid', icon: 'star', title: tr ? 'Sağlam oyun' : 'Solid game', text: tr ? 'Bu oyunda tekrarlayan büyük bir hata kalıbı yok. Kilit anlara bakıp daha keskin devamları çalış.' : 'No recurring error pattern in this game. Study the key moments for sharper continuations.', lesson: 'endgame-basics' });
  return L.slice(0, 4);
}
