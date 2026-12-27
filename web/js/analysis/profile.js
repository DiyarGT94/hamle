/*
 * Player / opponent style profiling from reviewed games.
 * Produces interpretable metrics and labels ("King hunter", "Opportunist")
 * that feed the coach and the opponent clone.
 */
const GOOD = ['best', 'excellent', 'great', 'brilliant', 'book', 'forced'];

export function profileFromReview(game, review, color) {
  const recs = review.records.filter((r) => r.color === color);
  const opp = color === 'w' ? 'b' : 'w';
  const n = Math.max(1, recs.length);
  const checks = recs.filter((r) => /[+#]/.test(r.san)).length;
  const captures = recs.filter((r) => r.san.includes('x')).length;
  const kingZone = recs.filter((r) => r.desc && r.desc.attacksKingZone).length;
  const pawnMoves = recs.filter((r) => r.piece === 'p').length;
  const queenMoves = recs.filter((r) => r.piece === 'q').length;
  const castle = recs.find((r) => r.desc && r.desc.castle);
  const oppErrors = review.records.filter((r) => r.color === opp && ['mistake', 'blunder', 'miss'].includes(r.cls));
  const punished = oppErrors.filter((e) => { const nx = review.records[e.ply]; return nx && GOOD.includes(nx.cls); }).length;
  const counts = review.sides[color].counts || {};
  const name = (game.headers && game.headers[color === 'w' ? 'White' : 'Black']) || (color === 'w' ? 'White' : 'Black');
  const elo = parseInt(game.headers && game.headers[color === 'w' ? 'WhiteElo' : 'BlackElo'], 10) || null;
  const m = {
    games: 1, moves: recs.length,
    checksRate: checks / n, capturesRate: captures / n, forcingRate: (checks + captures) / n,
    kingPressure: kingZone / n, pawnRate: pawnMoves / n, queenRate: queenMoves / n,
    castlePly: castle ? castle.ply : null,
    accuracy: review.sides[color].accuracy, acpl: review.sides[color].acpl,
    punishRate: oppErrors.length ? punished / oppErrors.length : null, oppErrors: oppErrors.length,
    blunders: (counts.blunder || 0), mistakes: (counts.mistake || 0), sharp: (counts.great || 0) + (counts.brilliant || 0),
    tags: { ...review.sides[color].tags }
  };
  return finalize({ name, elo, color, metrics: m, openings: review.opening ? [review.opening.name] : [] });
}

export function mergeProfiles(list) {
  if (!list.length) return null;
  if (list.length === 1) return list[0];
  const tot = list.reduce((s, p) => s + p.metrics.moves, 0) || 1;
  const wavg = (k) => list.reduce((s, p) => s + (p.metrics[k] || 0) * p.metrics.moves, 0) / tot;
  const accs = list.map((p) => p.metrics.accuracy).filter((x) => x != null);
  const pr = list.filter((p) => p.metrics.punishRate != null);
  const tags = {};
  for (const p of list) for (const [k, v] of Object.entries(p.metrics.tags || {})) tags[k] = (tags[k] || 0) + v;
  const m = {
    games: list.length, moves: tot,
    checksRate: wavg('checksRate'), capturesRate: wavg('capturesRate'), forcingRate: wavg('forcingRate'),
    kingPressure: wavg('kingPressure'), pawnRate: wavg('pawnRate'), queenRate: wavg('queenRate'),
    castlePly: null,
    accuracy: accs.length ? Math.round((accs.reduce((s, x) => s + x, 0) / accs.length) * 10) / 10 : null,
    acpl: Math.round(wavg('acpl')),
    punishRate: pr.length ? pr.reduce((s, p) => s + p.metrics.punishRate * p.metrics.oppErrors, 0) / Math.max(1, pr.reduce((s, p) => s + p.metrics.oppErrors, 0)) : null,
    oppErrors: pr.reduce((s, p) => s + p.metrics.oppErrors, 0),
    blunders: list.reduce((s, p) => s + p.metrics.blunders, 0), mistakes: list.reduce((s, p) => s + p.metrics.mistakes, 0), sharp: list.reduce((s, p) => s + p.metrics.sharp, 0),
    tags
  };
  const elos = list.map((p) => p.elo).filter(Boolean);
  return finalize({ name: list[list.length - 1].name, elo: elos.length ? elos[elos.length - 1] : null, color: null, metrics: m, openings: [...new Set(list.flatMap((p) => p.openings))].slice(0, 5) });
}

function pct(x) { return Math.round((x || 0) * 100) + '%'; }

function finalize(p) {
  const m = p.metrics;
  const L = [];
  if (m.checksRate >= 0.14 && m.kingPressure >= 0.12) L.push({ key: 'king_hunter', stat: pct(m.checksRate) });
  else if (m.forcingRate >= 0.38) L.push({ key: 'attacker', stat: pct(m.forcingRate) });
  if (m.punishRate != null && m.oppErrors >= 2 && m.punishRate >= 0.6) L.push({ key: 'opportunist', stat: pct(m.punishRate) });
  if (m.sharp >= 1 && (m.accuracy || 0) >= 85) L.push({ key: 'tactician', stat: m.sharp + '×' });
  if (!m.blunders && (m.accuracy || 0) >= 86) L.push({ key: 'solid', stat: (m.accuracy || 0) + '%' });
  if (m.forcingRate < 0.22 && (m.accuracy || 0) >= 80) L.push({ key: 'positional', stat: pct(1 - m.forcingRate) });
  if ((m.tags.king_walk || 0) >= 2) L.push({ key: 'king_walker', stat: m.tags.king_walk + '×' });
  if (m.blunders >= 2 * m.games) L.push({ key: 'risky', stat: m.blunders + '×' });
  if (m.queenRate >= 0.25) L.push({ key: 'queen_lover', stat: pct(m.queenRate) });
  if (!L.length) L.push({ key: 'balanced', stat: (m.accuracy || 0) + '%' });
  p.labels = L.slice(0, 3);
  // style weights for the clone policy
  p.style = {
    aggression: Math.min(1, m.forcingRate / 0.45),
    checkLove: Math.min(1, m.checksRate / 0.2),
    accuracy: m.accuracy || 75
  };
  return p;
}

export const LABEL_TEXT = {
  en: {
    king_hunter: ['King hunter', 'Chases the king with checks and pieces around it.'],
    attacker: ['Attacker', 'Plays many forcing moves: checks and captures.'],
    opportunist: ['Opportunist', 'Rarely lets an opponent mistake go unpunished.'],
    tactician: ['Tactician', 'Finds only-moves and sharp shots.'],
    solid: ['Rock solid', 'Accurate and blunder-free.'],
    positional: ['Positional', 'Prefers quiet improving moves.'],
    king_walker: ['King walker', 'Moves the king early — a recurring risk.'],
    risky: ['Risk taker', 'Plays fast and loose; blunders appear.'],
    queen_lover: ['Queen lover', 'Moves the queen a lot.'],
    balanced: ['Balanced', 'No single dominant habit yet.']
  },
  tr: {
    king_hunter: ['Şah avcısı', 'Şahlarla ve şahın etrafına taş yığarak saldırır.'],
    attacker: ['Saldırgan', 'Çok sayıda zorlayıcı hamle oynar: şah ve alma.'],
    opportunist: ['Fırsatçı', 'Rakip hatasını nadiren cezasız bırakır.'],
    tactician: ['Taktisyen', 'Tek hamleleri ve keskin vuruşları bulur.'],
    solid: ['Kaya gibi sağlam', 'İsabetli ve gafsız oynar.'],
    positional: ['Pozisyonel', 'Sakin, pozisyonu iyileştiren hamleleri sever.'],
    king_walker: ['Şah gezdirici', 'Şahı erken oynatır — tekrar eden bir risk.'],
    risky: ['Riskçi', 'Hızlı ve gevşek oynar; gaflar çıkar.'],
    queen_lover: ['Vezir tutkunu', 'Veziri çok oynatır.'],
    balanced: ['Dengeli', 'Henüz baskın bir alışkanlık yok.']
  }
};

/** Practical advice for playing against this profile. */
export function adviceAgainst(p, lang) {
  const tr = lang === 'tr';
  const keys = p.labels.map((l) => l.key);
  const A = [];
  if (keys.includes('king_hunter') || keys.includes('attacker')) A.push(tr ? 'Şahını erken rok ile güvene al; şah çekebileceği kareleri önceden kapat.' : 'Castle early and cover the squares they can check from.');
  if (keys.includes('opportunist')) A.push(tr ? 'Her hamleden önce korumasız taşlarını kontrol et — hatanı cezalandıracak.' : 'Blunder-check every move — they will punish loose pieces.');
  if (keys.includes('positional') || keys.includes('solid')) A.push(tr ? 'Pozisyonu açıp taktik karmaşaya sokmak, sakin oyunda ona üstünlük bırakmamak için iyi bir yol.' : 'Open the position and create tactical chaos rather than a slow manoeuvring game.');
  if (keys.includes('risky') || keys.includes('king_walker')) A.push(tr ? 'Sabırlı ol: sağlam kal, onun riskli hamlelerini bekle ve fırsatı kaçırma.' : 'Stay patient and solid — their risky moves will offer chances.');
  if (keys.includes('queen_lover')) A.push(tr ? 'Veziri erken çıkarsa gelişim hamleleriyle ona saldırıp tempo kazan.' : 'If the queen comes out early, gain tempi by developing with threats against it.');
  if (!A.length) A.push(tr ? 'Açılışı sağlam oyna, oyun ortasında merkezi kontrol et ve kilit anlarda zaman ayır.' : 'Play a solid opening, control the centre and spend time on critical moments.');
  return A;
}
