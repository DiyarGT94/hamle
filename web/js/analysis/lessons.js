/*
 * Curated micro-lessons (Duolingo-style) + puzzles generated from the
 * player's own mistakes. Every curated puzzle was verified with Stockfish
 * (tools/verify-lessons.mjs).
 *
 * Step types:
 *  info   — explanation card with a board, arrows and highlights
 *  quiz   — multiple choice (optionally on a board)
 *  puzzle — find the move(s); `line` alternates your move / scripted reply,
 *           `tolerance` accepts any engine-equivalent first move
 */
export const LESSONS = [
  {
    id: 'king-safety', unit: 1, color: '#1F56C3', dark: '#173F90', icon: 'crown', mascot: 'k',
    title: { tr: 'Şah güvenliği', en: 'King safety' },
    desc: { tr: 'Rok, piyon kalkanı ve şah yürüyüşlerinin bedeli', en: 'Castling, pawn shields and the price of king walks' },
    steps: [
      { type: 'info', fen: 'r1bqk2r/pppp1ppp/2n2n2/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4', arrows: [['e1', 'g1', '#14A39A']],
        text: { tr: 'Açılışta şahın en güvenli yeri, rok yaptıktan sonra piyonlarının arkasıdır. Rok hem şahı saklar hem de kaleyi oyuna sokar.', en: 'In the opening your king is safest behind its pawns after castling. Castling hides the king and brings the rook into play.' } },
      { type: 'quiz', fen: 'r1bqk2r/pppp1ppp/2n2n2/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4',
        q: { tr: 'Beyaz oynar. Şahı en güvenli hâle getiren hamle hangisi?', en: 'White to move. Which move makes the king safest?' },
        options: [{ tr: 'O-O (kısa rok)', en: 'O-O (castle short)' }, { tr: 'Kf1', en: 'Kf1' }, { tr: 'Ke2', en: 'Ke2' }], answer: 0,
        explain: { tr: 'Rok tek hamlede şahı köşeye taşır ve kaleyi merkeze bağlar. Kf1 rok hakkını kaybettirir, Ke2 ise şahı merkezde bırakır.', en: 'Castling moves the king to the corner and connects the rook in one move. Kf1 forfeits castling and Ke2 leaves the king in the centre.' } },
      { type: 'puzzle', fen: 'r4knr/pp1b1p2/3Np3/4P1Kp/3q1P2/3p2P1/P1nP2BP/2Q3NR b - - 0 19', orientation: 'b', line: ['f7f6', 'g5g6', 'h8h6'], exact: true,
        prompt: { tr: 'Senin oyunundan: Beyaz şah g5’e kadar yürüdü. Siyah oynar ve avı bitirir!', en: 'From your own game: White’s king walked all the way to g5. Black to move — finish the hunt!' },
        hint: { tr: 'Bir piyonla şah çek; şahın kaçacağı kareleri daralt.', en: 'Check with a pawn and take away the king’s escape squares.' },
        explain: { tr: '…f6+ ile şah g6’ya itiliyor ve …Rh6# matı geliyor. Vezirler tahtadayken şahı öne çıkarmak işte böyle cezalandırılır.', en: '…f6+ drives the king to g6 and …Rh6# follows. This is how a king walk is punished while queens are on the board.' } },
      { type: 'quiz', fen: 'r4knr/pp1b1p2/3Np3/4P1pp/3q1P1K/3p2P1/P1nP2BP/2Q3NR w - - 0 19',
        q: { tr: 'Oyunda Beyaz burada Kxg5 oynadı. Şah için en dikkatli devam hangisiydi?', en: 'In the game White played Kxg5 here. Which continuation was the most careful for the king?' },
        options: [{ tr: 'Kxg5 (piyonu al)', en: 'Kxg5 (grab the pawn)' }, { tr: 'Kxh5 (diğer piyonu al)', en: 'Kxh5 (take the other pawn)' }, { tr: 'fxg5 (piyonla al, şahı yerinde tut)', en: 'fxg5 (recapture with the pawn, keep the king put)' }], answer: 2,
        explain: { tr: 'fxg5 şahı saldırının merkezine sokmaz. Kxg5 sonrası …f6+ ve …Rh6# geldi.', en: 'fxg5 keeps the king out of the attack. After Kxg5 came …f6+ and …Rh6#.' } }
    ]
  },
  {
    id: 'hanging-pieces', unit: 2, color: '#14A39A', dark: '#0E7C75', icon: 'target', mascot: 'p',
    title: { tr: 'Asılı taşlar', en: 'Hanging pieces' },
    desc: { tr: 'Korumasız taşları görmek ve kurtarmak', en: 'Spotting and saving undefended pieces' },
    steps: [
      { type: 'info', fen: '8/5ppk/8/3r4/8/2N5/5PPP/6K1 w - - 0 1', arrows: [['c3', 'd5', '#E5533D']], marks: [['d5', 'wrong']],
        text: { tr: 'Bir taş saldırı altındaysa ve onu koruyan yoksa “asılı”dır. Her hamleden önce sor: “Hangi taşım korumasız? Rakibin hangi taşı korumasız?”', en: 'A piece that is attacked and not defended is “hanging”. Before every move ask: “Which of my pieces is loose? Which of theirs?”' } },
      { type: 'puzzle', fen: '8/5ppk/8/3r4/8/2N5/5PPP/6K1 w - - 0 1', line: ['c3d5'], exact: true,
        prompt: { tr: 'Beyaz oynar. Bedava materyali al!', en: 'White to move. Take the free material!' },
        hint: { tr: 'Atın saldırdığı karelere bak.', en: 'Look at the squares your knight attacks.' },
        explain: { tr: 'd5’teki kaleyi hiçbir siyah taş korumuyor: Nxd5 bir kale kazanır.', en: 'Nothing defends the rook on d5: Nxd5 wins a whole rook.' } },
      { type: 'puzzle', fen: 'rnbqkb1r/ppp2ppp/3p1n2/4N3/4P3/8/PPPP1PPP/RNBQKB1R w KQkq - 0 4', line: ['e5f3'], tolerance: 0.06,
        prompt: { tr: 'Beyaz oynar. e5’teki at saldırı altında. Onu güvenli ve iyi bir kareye çek.', en: 'White to move. The knight on e5 is attacked. Bring it to a safe, useful square.' },
        hint: { tr: 'Atı geri çek ama oyunun dışına atma.', en: 'Retreat the knight, but keep it in play.' },
        explain: { tr: 'Nf3 atı kurtarır ve merkezi kontrol etmeye devam eder. Bu, Petrov savunmasının ana hattıdır.', en: 'Nf3 saves the knight and keeps it controlling the centre — the main line of the Petrov Defence.' } },
      { type: 'quiz', fen: 'r1bqkbnr/pppp1ppp/2n5/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R b KQkq - 3 3',
        q: { tr: 'Siyah oynar. Hangi hamle bir taşı korumasız bırakır?', en: 'Black to move. Which move leaves a piece unprotected?' },
        options: [{ tr: '…Nf6', en: '…Nf6' }, { tr: '…Bc5', en: '…Bc5' }, { tr: '…Nd4 (Nxd4 sonrası e5 düşer)', en: '…Nd4 (after Nxd4 the e5 pawn falls)' }], answer: 2,
        explain: { tr: '…Nd4?! Nxd4 exd4 sonrası Siyah’ın merkezi zayıflar; …Nf6 ve …Bc5 ise sağlam gelişim hamleleridir.', en: '…Nd4?! Nxd4 exd4 weakens Black’s centre, while …Nf6 and …Bc5 are healthy developing moves.' } }
    ]
  },
  {
    id: 'forks-pins', unit: 3, color: '#E5533D', dark: '#B33C2A', icon: 'swords', mascot: 'n',
    title: { tr: 'Çatal ve açmaz', en: 'Forks & pins' },
    desc: { tr: 'Aynı anda iki hedefe saldırmak', en: 'Attacking two targets at once' },
    steps: [
      { type: 'info', fen: 'r3k2r/pp1n1ppp/2p5/3N4/8/8/PPP2PPP/R3K2R w KQkq - 0 1', arrows: [['d5', 'c7', '#E5533D'], ['c7', 'e8', '#E5533D'], ['c7', 'a8', '#E5533D']],
        text: { tr: 'Çatal, tek taşın iki hedefe birden saldırmasıdır. At çatalları özellikle tehlikelidir çünkü atın saldırısı araya taş koyarak engellenemez.', en: 'A fork is one piece attacking two targets. Knight forks are especially dangerous: a knight’s attack cannot be blocked.' } },
      { type: 'puzzle', fen: 'r3k2r/pp1n1ppp/2p5/3N4/8/8/PPP2PPP/R3K2R w KQkq - 0 1', line: ['d5c7'], exact: true,
        prompt: { tr: 'Beyaz oynar. Şaha ve kaleye aynı anda saldır!', en: 'White to move. Attack the king and the rook at the same time!' },
        hint: { tr: 'At, c7’den nerelere saldırır?', en: 'Where does a knight on c7 attack?' },
        explain: { tr: 'Nc7+ şah çeker ve a8’deki kaleye saldırır. Şah kaçınca kale gider.', en: 'Nc7+ checks the king and hits the rook on a8. Once the king moves, the rook falls.' } },
      { type: 'info', fen: '4k3/8/2n5/8/3P4/8/8/4KB2 w - - 0 1', arrows: [['f1', 'b5', '#1F56C3'], ['b5', 'e8', '#1F56C3']],
        text: { tr: 'Açmaz: arkasındaki daha değerli taş yüzünden kıpırdayamayan taş. Arkada şah varsa açmaz mutlaktır; o taş yasal olarak hareket edemez.', en: 'A pin: a piece that cannot move because a more valuable piece stands behind it. If the king is behind, the pin is absolute — the piece cannot legally move.' } },
      { type: 'puzzle', fen: '4k3/8/2n5/8/3P4/8/8/4KB2 w - - 0 1', line: ['f1b5', 'e8d7', 'd4d5'], tolerance: 0.05,
        prompt: { tr: 'Beyaz oynar. Atı açmaza al, sonra piyonla kazan.', en: 'White to move. Pin the knight, then win it with your pawn.' },
        hint: { tr: 'Fil, atı şaha bağlayabilir.', en: 'The bishop can pin the knight to the king.' },
        explain: { tr: 'Bb5 atı şaha bağlar; d5 ile kıpırdayamayan at kazanılır.', en: 'Bb5 pins the knight to the king; d5 then wins the stuck knight.' } }
    ]
  },
  {
    id: 'mating-patterns', unit: 4, color: '#7A4AC0', dark: '#5B3394', icon: 'trophy', mascot: 'q',
    title: { tr: 'Mat kalıpları', en: 'Mating patterns' },
    desc: { tr: 'Arka sıra, boğmaca ve aptal matı', en: 'Back rank, smothered and scholar’s mate' },
    steps: [
      { type: 'info', fen: '6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1', arrows: [['d1', 'd8', '#7A4AC0']],
        text: { tr: 'Arka sıra matı: Şahın önündeki piyonlar kaçış karelerini kapatır. Bir kale ya da vezir arka sıraya inince oyun biter. Önlem: zamanı gelince “luft” (h3/h6 gibi) aç.', en: 'Back-rank mate: the pawns in front of the king block its escape. A rook or queen landing on the back rank ends the game. Prevention: make “luft” (like h3/h6) in time.' } },
      { type: 'puzzle', fen: '6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1', line: ['d1d8'], exact: true,
        prompt: { tr: 'Beyaz oynar ve tek hamlede mat eder.', en: 'White to move and mate in one.' },
        hint: { tr: 'Siyah şahın kaçış karesi yok.', en: 'Black’s king has no escape square.' },
        explain: { tr: 'Rd8# — klasik arka sıra matı.', en: 'Rd8# — the classic back-rank mate.' } },
      { type: 'puzzle', fen: '6rk/6pp/8/6N1/8/8/8/6K1 w - - 0 1', line: ['g5f7'], exact: true,
        prompt: { tr: 'Beyaz oynar ve mat eder. Şah kendi taşlarıyla çevrili!', en: 'White to move and mate. The king is surrounded by its own pieces!' },
        hint: { tr: 'Atın f7’den saldırdığı kareleri düşün.', en: 'Think about the squares a knight on f7 attacks.' },
        explain: { tr: 'Nf7# — “boğmaca mat”: şah kendi kalesi ve piyonları yüzünden kaçamıyor.', en: 'Nf7# — a “smothered mate”: the king is trapped by its own rook and pawns.' } },
      { type: 'puzzle', fen: 'r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4', line: ['h5f7'], exact: true,
        prompt: { tr: 'Beyaz oynar ve mat eder. Siyah son hamlede bir hata yaptı.', en: 'White to move and mate. Black just made a mistake.' },
        hint: { tr: 'f7 karesini yalnızca şah koruyor.', en: 'Only the king defends f7.' },
        explain: { tr: 'Qxf7# — “aptal mat”. Fil c4 vezirin arkasını korur. Savunma: …Qe7 ya da …g6 ile f7’yi korumak.', en: 'Qxf7# — scholar’s mate. The bishop on c4 supports the queen. Defence: guard f7 with …Qe7 or …g6.' } }
    ]
  },
  {
    id: 'opening-principles', unit: 5, color: '#D9A62B', dark: '#A57B16', icon: 'book', mascot: 'b',
    title: { tr: 'Açılış prensipleri', en: 'Opening principles' },
    desc: { tr: 'Merkez, gelişim, rok — kenar piyonları değil', en: 'Centre, development, castling — not edge pawns' },
    steps: [
      { type: 'info', fen: 'rnbqkbnr/pppp1ppp/8/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R b KQkq - 1 2', arrows: [['g1', 'f3', '#3DAA55']],
        text: { tr: 'Açılışın üç altın kuralı: 1) Merkezi piyonlarla kontrol et, 2) at ve filleri geliştir, 3) erken rok yap. Kenar piyonları (a3, h4) ve erken vezir hamleleri genelde zaman kaybıdır.', en: 'Three golden rules: 1) control the centre with pawns, 2) develop knights and bishops, 3) castle early. Edge pawns (a3, h4) and early queen moves usually waste time.' } },
      { type: 'quiz', fen: 'rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2',
        q: { tr: '1.e4 e5 sonrası Beyaz için en prensipli hamle hangisi?', en: 'After 1.e4 e5, which move follows the principles best?' },
        options: [{ tr: 'Nf3 — gelişir ve e5’e saldırır', en: 'Nf3 — develops and attacks e5' }, { tr: 'h4 — kanat piyonu', en: 'h4 — edge pawn' }, { tr: 'Qh5 — erken vezir', en: 'Qh5 — early queen' }], answer: 0,
        explain: { tr: 'Nf3 hem bir taş geliştirir hem de e5 piyonuna baskı yapar. Qh5 tehditkâr görünür ama vezir sonra kovalanarak tempo kaybeder.', en: 'Nf3 develops and pressures e5. Qh5 looks scary but the queen gets chased and loses time.' } },
      { type: 'puzzle', fen: 'r1bqkbnr/pppp1ppp/2n5/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR b KQkq - 3 3', orientation: 'b', line: ['g7g6'], tolerance: 0.06,
        prompt: { tr: 'Siyah oynar. Beyaz vezir ve fil f7’ye nişan aldı. Tehdidi durdur!', en: 'Black to move. White’s queen and bishop aim at f7. Stop the threat!' },
        hint: { tr: 'Bir hamleyle hem f7’yi koru hem de vezire saldır.', en: 'Defend f7 and attack the queen in one move.' },
        explain: { tr: '…g6 mat tehdidini engeller ve tempo kazanarak vezire saldırır. …Qe7 de iyi bir savunmadır.', en: '…g6 stops the mate and gains time by hitting the queen. …Qe7 is also a fine defence.' } },
      { type: 'quiz', fen: 'r1bqk2r/ppppnpbp/2n3p1/4p3/2P5/P1N1P3/1PQP1PPP/R1B1KBNR w KQkq - 1 6',
        q: { tr: 'Randlor oyunundan: Siyah sağlam gelişti. Beyaz’ın 6.h4 hamlesi hakkında hangisi doğru?', en: 'From the Randlor game: Black developed soundly. What is true about White’s 6.h4?' },
        options: [{ tr: 'Gelişim hamlesidir', en: 'It is a developing move' }, { tr: 'Agresif bir kanat saldırısı; karşılığında merkezde ve gelişimde dikkatli olmalısın', en: 'An aggressive flank attack — you must answer with care in the centre and development' }, { tr: 'Tamamen yasal değil', en: 'It is illegal' }], answer: 1,
        explain: { tr: 'h4–h5 fikri g6 yapısına saldırır. Doğru cevap merkezi açmak ve taşları uyumlu tutmaktır; oyunda …Nf5–…Nh4 ile at kenara gitti ve kaybedildi.', en: 'The h4–h5 idea attacks the g6 structure. The right answer is to open the centre and keep pieces coordinated; in the game …Nf5–…Nh4 sent the knight to the rim and it was lost.' } }
    ]
  },
  {
    id: 'endgame-basics', unit: 6, color: '#2FA84F', dark: '#1F7E39', icon: 'flag', mascot: 'r',
    title: { tr: 'Oyun sonu temelleri', en: 'Endgame basics' },
    desc: { tr: 'Aktif şah, terfi ve muhalefet', en: 'Active king, promotion and opposition' },
    steps: [
      { type: 'info', fen: '8/8/8/3k4/8/3K4/3P4/8 w - - 0 1', arrows: [['d3', 'e4', '#2FA84F']],
        text: { tr: 'Oyun sonunda şah bir savaşçıdır: merkeze gel ve piyonuna yol aç. Şahların karşı karşıya olup sıranın rakipte olması “muhalefet”tir.', en: 'In the endgame the king is a fighter: centralise it and escort your pawn. Kings facing each other with the opponent to move is called “the opposition”.' } },
      { type: 'puzzle', fen: '8/P7/8/8/8/8/6k1/K7 w - - 0 1', line: ['a7a8q'], exact: true,
        prompt: { tr: 'Beyaz oynar. Piyonunu vezire çıkar!', en: 'White to move. Promote your pawn!' },
        hint: { tr: 'Piyon son sıraya ulaşınca dilediğin taşa dönüşür.', en: 'A pawn reaching the last rank becomes any piece you like.' },
        explain: { tr: 'a8=Q ile yeni bir vezir — artık kazanmak kolay.', en: 'a8=Q makes a new queen — now winning is easy.' } },
      { type: 'puzzle', fen: '3k4/8/8/3K4/3P4/8/8/8 w - - 0 1', line: ['d5c6'], tolerance: 0.03,
        prompt: { tr: 'Beyaz oynar. Şahını bir “anahtar kareye” getir: piyonun iki sıra önündeki c6, d6 ya da e6.', en: 'White to move. Bring your king to a “key square”: c6, d6 or e6, two ranks in front of the pawn.' },
        hint: { tr: 'Şah anahtar kareye ulaşırsa piyon, rakip ne yaparsa yapsın vezir olur.', en: 'Once your king stands on a key square, the pawn promotes whatever the opponent does.' },
        explain: { tr: 'Şah anahtar karede: siyah şah piyonu durduramaz. Oyun sonunda önce şah, sonra piyon yürür.', en: 'The king stands on a key square, so Black cannot stop the pawn. In the endgame the king leads and the pawn follows.' } }
    ]
  }
];

/** Puzzles from the player's own analysed games. */
export function mistakePuzzles(reviews) {
  const out = [];
  for (const { id, review, you, title } of reviews) {
    if (!you) continue;
    for (const r of review.records) {
      if (r.color !== you || !r.best || !['mistake', 'blunder', 'miss'].includes(r.cls)) continue;
      if (r.secondGap < 0.06 && r.loss < 0.15) continue;
      out.push({
        type: 'puzzle', pid: id + ':' + r.ply, fen: r.fenBefore, orientation: you, line: [r.best.uci], tolerance: 0.035,
        alts: r.alts, rec: r, gameTitle: title,
        prompt: null, hint: null, explain: null
      });
    }
  }
  return out;
}
