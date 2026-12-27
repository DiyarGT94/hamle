/* UI strings — Türkçe & English */
const D = {
  tr: {
    nav_home: 'Ana Sayfa', nav_review: 'Analiz', nav_train: 'Antrenman', nav_play: 'Oyna', nav_profile: 'Profil', nav_studio: 'Atölye',
    tagline: 'Yapay zekâ satranç koçun',
    hero_kicker: 'Oyun incelemesi · Koç · Rakip analizi',
    hero_title: 'Her hamlenin bir hikâyesi var.',
    hero_sub: 'Oyununu yapıştır. Hamle her hamleyi nedeniyle açıklasın, hatalarını alternatif sonlarla göstersin ve rakibinin oyun tarzını çözsün.',
    paste_title: 'Oyununu yapıştır', paste_hint: 'chess.com / lichess PGN, hamle listesi ya da FEN',
    btn_analyze: 'Analiz et', btn_paste: 'Panodan yapıştır', btn_sample: 'Örnek oyunlar', btn_clear: 'Temizle',
    pgn_ok: '{w} – {b} · {n} hamle', pgn_illegal: '{ply}. yarım hamle ({mv}) geçersiz — o noktaya kadar analiz edilecek.', pgn_empty: 'Henüz bir şey yapıştırılmadı.', pgn_nomoves: 'Hamle bulunamadı. PGN’in tamamını yapıştırdığından emin ol.', pgn_badfen: 'FEN okunamadı.', pgn_position: 'Konum (FEN) — tek konum analizi',
    recent: 'Son oyunlar', see_all: 'Tümü', empty_library: 'Henüz oyun yok. İlk oyununu yapıştır!',
    streak: '{n} gün seri', streak_short: 'seri', daily_goal: 'Günlük hedef', level: 'Seviye {n}', xp: 'XP',
    f1_t: 'Nedenini anlatır', f1_d: '“?” işaretiyle bırakmaz: ne oynaman gerektiğini ve neden olduğunu söyler.',
    f2_t: 'Alternatif sonlar', f2_d: 'Hatanın yerine en iyi hamle oynansaydı oyun nasıl biterdi, adım adım.',
    f3_t: 'Rakip klonu', f3_d: 'Rakibinin tarzını öğrenir; aynı tarzda oynayan klonuna karşı tekrar dene.',
    f4_t: 'Kişisel antrenman', f4_d: 'Hataların bulmacaya, alışkanlıkların derse dönüşür.',
    fair_play: 'Adil oyun: Hamle’yi yalnızca biten oyunlarda kullan.',
    who_are_you: 'Bu oyunda hangisi sensin?', who_sub: 'Koç, açıklamaları senin bakış açından yapar. Bir kez seçmen yeterli.', spectator: 'İkisi de değil',
    engine_loading: 'Motor yükleniyor…', engine_ready: 'Motor hazır', engine_failed: 'Motor başlatılamadı',
    analyzing: 'Analiz ediliyor…', analyzing_sub: '{i}/{n} konum · derinlik {d}', analysis_done: 'Analiz tamamlandı', cancel: 'Vazgeç',
    tab_coach: 'Koç', tab_moves: 'Hamleler', tab_report: 'Rapor', tab_opponent: 'Rakip',
    start: 'Başlangıç', key_only: 'Kritik anlar', autoplay: 'Oynat', pause: 'Durdur', flip: 'Çevir',
    show_best: 'En iyi hamleyi göster', show_threat: 'Tehdidi göster', retry: 'Tekrar dene', alternatives: 'Alternatif sonlar', play_from_here: 'Buradan oyna', next_mistake: 'Sonraki hata',
    coach_intro: 'Merhaba! Ben Atlas. Oyununu birlikte inceleyelim. Oklarla ilerle ya da bir hamleye dokun.',
    coach_start_title: 'Oyun başlıyor', coach_end_title: 'Oyun bitti',
    retry_prompt: 'Daha iyi bir hamle bul. Taşı tahtada oynat.', retry_correct: 'Doğru! {san} en güçlü devamlardan biri.', retry_ok: 'Fena değil — {san} oyundakinden iyi, ama daha iyisi var.', retry_wrong: '{san} de iyi değil. Bir daha dene!', retry_solution: 'Çözümü göster', retry_hint: 'İpucu: {hint}',
    accuracy: 'Doğruluk', acpl: 'Ort. kayıp', opening: 'Açılış', middlegame: 'Oyun ortası', endgame: 'Oyun sonu', key_moments: 'Kilit anlar', lessons_from: 'Bu oyundan dersler', phase_perf: 'Aşamalara göre', classification: 'Hamle sınıflandırması', open_lesson: 'Derse git',
    opp_profile: 'Rakip profili', how_to_play: 'Ona karşı nasıl oynanır?', play_clone: 'Klonuna karşı oyna', m_checks: 'Şah çekme', m_forcing: 'Zorlayıcı hamle', m_punish: 'Hata cezalandırma', m_accuracy: 'Doğruluk', m_kingzone: 'Şah bölgesine baskı', games_vs: '{n} oyuna göre',
    alt_title: 'Alternatif sonlar', alt_sub: '{move} yerine {best} oynansaydı…', alt_engine: 'Koçun hattı', alt_engine_d: 'İki taraf da kusursuz oynarsa', alt_clone: '{name} karşısında', alt_clone_d: 'Rakibinin tarzıyla simüle edildi', alt_game: 'Oyunda olan', alt_game_d: 'Gerçekte yaşanan devam', simulating: 'Simüle ediliyor…', outcome: 'Sonuç', play_on_board: 'Tahtada oynat', try_yourself: 'Kendin dene',
    train_title: 'Öğrenme yolu', train_sub: 'Hatalarından üretilen bulmacalar ve kısa dersler.', your_mistakes: 'Senin hataların', your_mistakes_d: '{n} bulmaca analiz ettiğin oyunlardan', no_mistakes: 'Bir oyun analiz et; hataların burada bulmacaya dönüşsün.', start_lesson: 'Başla', continue: 'Devam et', check: 'Kontrol et', completed: 'Tamamlandı', locked: 'Kilitli', hearts: 'Can', lesson_done: 'Ders tamamlandı!', correct: 'Harika!', wrong: 'Olmadı', correct_answer: 'Doğru cevap', your_move: 'Hamleni yap', out_of_hearts: 'Canların bitti. Biraz dinlen, sonra tekrar dene.', practice_again: 'Tekrar çalış',
    play_title: 'Rakip klonuna karşı', play_sub: 'Analiz ettiğin rakiplerin tarzında oynayan bir bot. Her hamlende koç geri bildirim verir.', opponent: 'Rakip', strength: 'Güç', color: 'Renk', white: 'Beyaz', black: 'Siyah', random: 'Rastgele', new_game: 'Yeni oyun', hint: 'İpucu', takeback: 'Geri al', resign: 'Teslim ol', review_game: 'Oyunu analiz et', thinking: 'düşünüyor…', you_won: 'Kazandın!', you_lost: 'Kaybettin', draw: 'Berabere', full_strength: 'Stockfish · tam güç', generic_club: 'Kulüp oyuncusu (~1500)', generic_master: 'Usta (~2200)', coach_feedback: 'Koç geri bildirimi', start_pos: 'Başlangıç konumu',
    profile_title: 'Profil', stats: 'İstatistikler', avg_accuracy: 'Ortalama doğruluk', games_analysed: 'Analiz edilen oyun', habits: 'Tekrar eden alışkanlıklar', your_opponents: 'Rakiplerin', badges: 'Rozetler', library: 'Kütüphane', usernames: 'Kullanıcı adların', usernames_d: 'Oyunlarda seni otomatik tanımak için.', export: 'Dışa aktar', import: 'İçe aktar', reset: 'Tüm verileri sil', reset_confirm: 'Tüm oyunlar, ilerleme ve ayarlar silinecek. Emin misin?', delete: 'Sil', open: 'Aç', accuracy_trend: 'Doğruluk gelişimi', no_data: 'Veri yok', you: 'Sen',
    studio_title: 'Atölye', studio_sub: 'Tahtanı ve taşlarını kişiselleştir. Sahne hep aynı kalır, sadece ortadaki set değişir.', pieces: 'Taş seti', board: 'Tahta', frame: 'Çerçeve', camera: 'Kamera', view: 'Görünüm', sound: 'Ses', theme: 'Tema', language: 'Dil', engine: 'Motor', depth: 'Analiz derinliği', fast: 'Hızlı', standard: 'Standart', deep: 'Derin', shadows: 'Gölgeler', coords: 'Koordinatlar', anim_speed: 'Animasyon', auto_rotate: 'Otomatik dön', light: 'Açık', dark: 'Koyu', system: 'Sistem', volume: 'Ses düzeyi', test_sound: 'Dene', custom_colors: 'Özel renkler', light_sq: 'Açık kare', dark_sq: 'Koyu kare', engine_info: 'Aktif motor', quality: 'Kalite', high: 'Yüksek', low: 'Pil dostu',
    set_classic: 'Klasik', set_mascot: 'Maskotlar', set_soldiers: 'Askerler', set_landmarks: 'Ünlü yapılar', set_animals: 'Hayvanlar',
    set_classic_d: 'Staunton taşları', set_mascot_d: 'Duolingo tarzı karakterler', set_soldiers_d: 'Mızraklı, okçu, süvari…', set_landmarks_d: 'Ayasofya, Eyfel, Galata…', set_animals_d: 'Aslan, kartal, fil…',
    b_walnut: 'Ceviz', b_tournament: 'Turnuva', b_grass: 'Çim saha', b_concrete: 'Beton', b_marble: 'Mermer', b_cini: 'Çini', b_ice: 'Buz', b_midnight: 'Gece', b_sand: 'Kum', b_custom: 'Özel',
    fr_kutahya: 'Kütahya çinisi', fr_iznik: 'İznik', fr_wood: 'Ahşap', fr_none: 'Yok',
    cam_top: 'Tepeden', cam_diagonal: 'Çapraz', cam_corner: 'Köşe', cam_side: 'Yatay', cam_player: 'Oyuncu', cam_free: 'Serbest',
    toast_saved: 'Kaydedildi', toast_copied: 'Kopyalandı', toast_clip_denied: 'Panoya erişilemedi — metni kutuya yapıştır.', toast_xp: '+{n} XP', toast_level: 'Seviye atladın! Seviye {n}', toast_badge: 'Yeni rozet: {name}', toast_streak: '{n} günlük seri! 🔥',
    file_mode: 'Dosyadan açıldı: Stockfish gömülü sürümle çalışıyor.',
    badge_first_review: 'İlk analiz', badge_five_reviews: 'Analist', badge_brilliant: 'Muhteşem!', badge_streak3: '3 gün seri', badge_streak7: '7 gün seri', badge_lesson: 'Öğrenci', badge_perfect: 'Kusursuz ders', badge_clone: 'Klon avcısı', badge_retry: 'İkinci şans',
    eval: 'Değerlendirme', moves_n: '{n} hamle', loading: 'Yükleniyor…', close: 'Kapat', back: 'Geri', yes: 'Evet', no: 'Hayır', ok: 'Tamam', all: 'Tümü', none: 'Yok', or: 'veya'
  },
  en: {
    nav_home: 'Home', nav_review: 'Review', nav_train: 'Train', nav_play: 'Play', nav_profile: 'Profile', nav_studio: 'Studio',
    tagline: 'Your AI chess coach',
    hero_kicker: 'Game review · Coach · Opponent scouting',
    hero_title: 'Every move has a story.',
    hero_sub: 'Paste your game. Hamle explains every move, replays your mistakes as alternative endings and decodes your opponent’s style.',
    paste_title: 'Paste your game', paste_hint: 'PGN from chess.com / lichess, a move list, or a FEN',
    btn_analyze: 'Analyze', btn_paste: 'Paste from clipboard', btn_sample: 'Sample games', btn_clear: 'Clear',
    pgn_ok: '{w} – {b} · {n} moves', pgn_illegal: 'Half-move {ply} ({mv}) is illegal — analysing up to that point.', pgn_empty: 'Nothing pasted yet.', pgn_nomoves: 'No moves found. Make sure you pasted the whole PGN.', pgn_badfen: 'Could not read this FEN.', pgn_position: 'Position (FEN) — single position analysis',
    recent: 'Recent games', see_all: 'All', empty_library: 'No games yet. Paste your first one!',
    streak: '{n}-day streak', streak_short: 'streak', daily_goal: 'Daily goal', level: 'Level {n}', xp: 'XP',
    f1_t: 'Explains why', f1_d: 'Never just a “?”: it tells you what to play instead and why.',
    f2_t: 'Alternative endings', f2_d: 'How the game would have ended with the best move, step by step.',
    f3_t: 'Opponent clone', f3_d: 'Learns your opponent’s style; replay against a clone that plays like them.',
    f4_t: 'Personal training', f4_d: 'Your mistakes become puzzles, your habits become lessons.',
    fair_play: 'Fair play: only use Hamle on finished games.',
    who_are_you: 'Which player are you?', who_sub: 'The coach explains from your point of view. You only choose once.', spectator: 'Neither',
    engine_loading: 'Loading engine…', engine_ready: 'Engine ready', engine_failed: 'Engine could not start',
    analyzing: 'Analysing…', analyzing_sub: '{i}/{n} positions · depth {d}', analysis_done: 'Analysis complete', cancel: 'Cancel',
    tab_coach: 'Coach', tab_moves: 'Moves', tab_report: 'Report', tab_opponent: 'Opponent',
    start: 'Start', key_only: 'Key moments', autoplay: 'Play', pause: 'Pause', flip: 'Flip',
    show_best: 'Show best move', show_threat: 'Show threat', retry: 'Retry', alternatives: 'Alternative endings', play_from_here: 'Play from here', next_mistake: 'Next mistake',
    coach_intro: 'Hi! I’m Atlas. Let’s review your game together. Use the arrows or tap any move.',
    coach_start_title: 'The game begins', coach_end_title: 'Game over',
    retry_prompt: 'Find a better move. Play it on the board.', retry_correct: 'Correct! {san} is one of the strongest continuations.', retry_ok: 'Not bad — {san} is better than the game move, but there is more.', retry_wrong: '{san} isn’t good either. Try again!', retry_solution: 'Show solution', retry_hint: 'Hint: {hint}',
    accuracy: 'Accuracy', acpl: 'Avg. loss', opening: 'Opening', middlegame: 'Middlegame', endgame: 'Endgame', key_moments: 'Key moments', lessons_from: 'Lessons from this game', phase_perf: 'By phase', classification: 'Move classification', open_lesson: 'Open lesson',
    opp_profile: 'Opponent profile', how_to_play: 'How to play against them', play_clone: 'Play their clone', m_checks: 'Checks', m_forcing: 'Forcing moves', m_punish: 'Punish rate', m_accuracy: 'Accuracy', m_kingzone: 'King-zone pressure', games_vs: 'based on {n} game(s)',
    alt_title: 'Alternative endings', alt_sub: 'If {best} had been played instead of {move}…', alt_engine: 'Coach’s line', alt_engine_d: 'Both sides play perfectly', alt_clone: 'Against {name}', alt_clone_d: 'Simulated with your opponent’s style', alt_game: 'What happened', alt_game_d: 'The actual continuation', simulating: 'Simulating…', outcome: 'Outcome', play_on_board: 'Play on board', try_yourself: 'Try it yourself',
    train_title: 'Learning path', train_sub: 'Puzzles generated from your mistakes and short lessons.', your_mistakes: 'Your mistakes', your_mistakes_d: '{n} puzzles from your analysed games', no_mistakes: 'Analyse a game and your mistakes turn into puzzles here.', start_lesson: 'Start', continue: 'Continue', check: 'Check', completed: 'Completed', locked: 'Locked', hearts: 'Hearts', lesson_done: 'Lesson complete!', correct: 'Great!', wrong: 'Not quite', correct_answer: 'Correct answer', your_move: 'Your move', out_of_hearts: 'Out of hearts. Take a short break and try again.', practice_again: 'Practise again',
    play_title: 'Play the opponent clone', play_sub: 'A bot that plays in the style of opponents you analysed. The coach comments on every move you make.', opponent: 'Opponent', strength: 'Strength', color: 'Colour', white: 'White', black: 'Black', random: 'Random', new_game: 'New game', hint: 'Hint', takeback: 'Take back', resign: 'Resign', review_game: 'Review game', thinking: 'is thinking…', you_won: 'You won!', you_lost: 'You lost', draw: 'Draw', full_strength: 'Stockfish · full strength', generic_club: 'Club player (~1500)', generic_master: 'Master (~2200)', coach_feedback: 'Coach feedback', start_pos: 'Starting position',
    profile_title: 'Profile', stats: 'Statistics', avg_accuracy: 'Average accuracy', games_analysed: 'Games analysed', habits: 'Recurring habits', your_opponents: 'Your opponents', badges: 'Badges', library: 'Library', usernames: 'Your usernames', usernames_d: 'Used to recognise you in games automatically.', export: 'Export', import: 'Import', reset: 'Delete all data', reset_confirm: 'All games, progress and settings will be deleted. Are you sure?', delete: 'Delete', open: 'Open', accuracy_trend: 'Accuracy trend', no_data: 'No data', you: 'You',
    studio_title: 'Studio', studio_sub: 'Customise your board and pieces. The stage always stays the same — only the set in the middle changes.', pieces: 'Piece set', board: 'Board', frame: 'Frame', camera: 'Camera', view: 'View', sound: 'Sound', theme: 'Theme', language: 'Language', engine: 'Engine', depth: 'Analysis depth', fast: 'Fast', standard: 'Standard', deep: 'Deep', shadows: 'Shadows', coords: 'Coordinates', anim_speed: 'Animation', auto_rotate: 'Auto-rotate', light: 'Light', dark: 'Dark', system: 'System', volume: 'Volume', test_sound: 'Test', custom_colors: 'Custom colours', light_sq: 'Light square', dark_sq: 'Dark square', engine_info: 'Active engine', quality: 'Quality', high: 'High', low: 'Battery saver',
    set_classic: 'Classic', set_mascot: 'Mascots', set_soldiers: 'Soldiers', set_landmarks: 'Landmarks', set_animals: 'Animals',
    set_classic_d: 'Staunton pieces', set_mascot_d: 'Duolingo-style characters', set_soldiers_d: 'Spearman, archer, cavalry…', set_landmarks_d: 'Hagia Sophia, Eiffel, Galata…', set_animals_d: 'Lion, eagle, elephant…',
    b_walnut: 'Walnut', b_tournament: 'Tournament', b_grass: 'Grass pitch', b_concrete: 'Concrete', b_marble: 'Marble', b_cini: 'Çini tile', b_ice: 'Ice', b_midnight: 'Midnight', b_sand: 'Sand', b_custom: 'Custom',
    fr_kutahya: 'Kütahya tile', fr_iznik: 'İznik', fr_wood: 'Wood', fr_none: 'None',
    cam_top: 'Top', cam_diagonal: 'Diagonal', cam_corner: 'Corner', cam_side: 'Side', cam_player: 'Player', cam_free: 'Free',
    toast_saved: 'Saved', toast_copied: 'Copied', toast_clip_denied: 'Clipboard not available — paste into the box.', toast_xp: '+{n} XP', toast_level: 'Level up! Level {n}', toast_badge: 'New badge: {name}', toast_streak: '{n}-day streak! 🔥',
    file_mode: 'Opened from a file: Stockfish runs from the embedded copy.',
    badge_first_review: 'First review', badge_five_reviews: 'Analyst', badge_brilliant: 'Brilliant!', badge_streak3: '3-day streak', badge_streak7: '7-day streak', badge_lesson: 'Student', badge_perfect: 'Perfect lesson', badge_clone: 'Clone slayer', badge_retry: 'Second chance',
    eval: 'Evaluation', moves_n: '{n} moves', loading: 'Loading…', close: 'Close', back: 'Back', yes: 'Yes', no: 'No', ok: 'OK', all: 'All', none: 'None', or: 'or'
  }
};

// ---- v2 additions
Object.assign(D.tr, {
  find_best: 'En iyi hamleyi bul', solve_prompt: '{side} oynuyor. En iyi hamleyi tahtada bul — hamleyi sen yap.', show_solution: 'Çözümü göster', solution_is: 'En iyi hamle {san}.',
  step_line: 'Devamı adım adım izle', watch_on_board: 'Tahtada izle', back_to_game: 'Oyuna dön', var_line: 'Varyant', var_engine: 'Motor hattı',
  sim_failed: 'Simülasyon tamamlanamadı.', retry_sim: 'Tekrar dene', share_title: 'Paylaş', share_link: 'Bağlantıyı paylaş', copy_pgn: 'PGN’yi kopyala', copied: 'Kopyalandı', link_copied: 'Bağlantı kopyalandı',
  set_royal: 'Kraliyet', set_royal_d: 'Altın ve obsidyen', set_classic_d: 'Şimşir ve abanoz Staunton', set_soldiers_d: 'Mermer ve bronz ordular', set_landmarks_d: 'Ayasofya, Eyfel, Galata… taştan', set_animals_d: 'Aslan, kartal, fil… heykel',
  nav_account: 'Hesap', sign_in: 'Giriş yap', sign_up: 'Hesap aç', sign_out: 'Çıkış yap', guest: 'Misafir', leaderboard: 'Sıralama'
});
Object.assign(D.en, {
  find_best: 'Find the best move', solve_prompt: '{side} to move. Find the best move on the board — you make the move.', show_solution: 'Show solution', solution_is: 'The best move is {san}.',
  step_line: 'Step through the line', watch_on_board: 'Watch on board', back_to_game: 'Back to game', var_line: 'Line', var_engine: 'Engine line',
  sim_failed: 'The simulation could not finish.', retry_sim: 'Try again', share_title: 'Share', share_link: 'Share link', copy_pgn: 'Copy PGN', copied: 'Copied', link_copied: 'Link copied',
  set_royal: 'Royal', set_royal_d: 'Gold and obsidian', set_classic_d: 'Boxwood and ebony Staunton', set_soldiers_d: 'Marble and bronze armies', set_landmarks_d: 'Hagia Sophia, Eiffel, Galata… in stone', set_animals_d: 'Lion, eagle, elephant… statues',
  nav_account: 'Account', sign_in: 'Sign in', sign_up: 'Create account', sign_out: 'Sign out', guest: 'Guest', leaderboard: 'Leaderboard'
});

// ---- v2.1: piece gallery
Object.assign(D.tr, {
  nav_gallery: 'Taş galerisi', gal_open: 'Taşları yakından gör', gal_use: 'Tahtaya koy', gal_used: 'Tahtada',
  gal_title: 'Tahtada kim kimin yerinde?', gal_sub: 'Şah Ayasofya, vezir Eyfel. Ya da sultan, komutan ve kuşatma kulesi. Bütün taşlar kodla modellendi.'
});
Object.assign(D.en, {
  nav_gallery: 'Piece gallery', gal_open: 'See the pieces up close', gal_use: 'Put on the board', gal_used: 'On the board',
  gal_title: 'Who stands for whom', gal_sub: 'A king that is Hagia Sophia, a queen that is the Eiffel Tower. Or a sultan, his general and a siege tower. Every piece is modelled in code.'
});

let lang = 'tr';
export function setLang(l) { lang = l === 'en' ? 'en' : 'tr'; document.documentElement.lang = lang; }
export function getLang() { return lang; }
export function detectLang(pref) {
  if (pref === 'tr' || pref === 'en') return pref;
  const nav = (navigator.language || 'en').toLowerCase();
  return nav.startsWith('tr') ? 'tr' : 'en';
}
export function t(key, vars) {
  let s = (D[lang] && D[lang][key]) ?? D.en[key] ?? key;
  if (vars) for (const [k, v] of Object.entries(vars)) s = s.split('{' + k + '}').join(v);
  return s;
}
