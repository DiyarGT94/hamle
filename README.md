# Hamle: an explainable chess coach

[![Tests](https://github.com/DiyarGT94/hamle/actions/workflows/tests.yml/badge.svg)](https://github.com/DiyarGT94/hamle/actions/workflows/tests.yml)

**[Open the app](https://diyargt94.github.io/apps/hamle/)** · **[See the pieces in 3D](https://diyargt94.github.io/apps/hamle/pieces.html)** · **[Project page](https://diyargt94.github.io/p/2026-12-hamle-chess-coach/)** on [GT94](https://diyargt94.github.io), the portfolio of Diyar Öztürk · [Türkçe](KURULUM.md)

Paste a finished game. Hamle says why each move was good or bad, lets you look for the better move yourself, and shows how *this* opponent would probably have answered. Stockfish 19 runs inside the browser, so nothing leaves the device and no account is needed.

![Review of a game: the reason for a blunder, the better move and the engine's lines](docs/screenshots/review.jpg)

## By topic

| Topic | What it does | Where |
|---|---|---|
| **Reading a game** | Accepts a PGN from chess.com or lichess with clocks, comments, variations and stray text; names the exact move when something is impossible | [`chess/pgn.js`](web/js/chess/pgn.js) |
| **Engine** | Stockfish 19 Lite as WebAssembly in a worker; an embedded copy for `file://`, and a small engine written for this app if WebAssembly is blocked | [`engine/`](web/js/engine) |
| **Judging a move** | Evaluations become winning chances; the drop is the price of the move and sets one of 11 classes, from brilliant to blunder | [`analysis/classify.js`](web/js/analysis/classify.js), [`review.js`](web/js/analysis/review.js) |
| **Explaining it** | Forks, pins, hanging pieces, king walks and mates are recognised on the board and turned into sentences, in Turkish and English | [`analysis/coach.js`](web/js/analysis/coach.js), [`chess/board-utils.js`](web/js/chess/board-utils.js) |
| **The opponent** | A style profile built from their decisions, and a clone that plays on in that style | [`analysis/profile.js`](web/js/analysis/profile.js), [`clone.js`](web/js/analysis/clone.js) |
| **Training** | Lessons, and puzzles made from your own mistakes | [`analysis/lessons.js`](web/js/analysis/lessons.js), [`screens/train.js`](web/js/screens/train.js) |
| **Pieces and boards** | Five sets modelled entirely in code, without a single 3D file: landmarks, soldiers, animals, royal, classic | [`three/`](web/js/three) |
| **Sharing** | A whole game packed into a link, without a server | [`core/share.js`](web/js/core/share.js) |
| **Accounts, optional** | Sync, leaderboard and short links through your own Supabase project; switched off by default | [`cloud/`](web/js/cloud), [`docs/supabase/schema.sql`](docs/supabase/schema.sql) |
| **Android** | A small WebView shell, packaged without Gradle | [`android/`](android) |

<p>
<img src="docs/screenshots/pieces-landmarks.jpg" width="49%" alt="The landmarks set: Hagia Sophia is the king, the Eiffel Tower the queen">
<img src="docs/screenshots/pieces-soldiers.jpg" width="49%" alt="The soldiers set: a sultan, his general, siege towers, archers, cavalry and spearmen">
<img src="docs/screenshots/alternatives.jpg" width="49%" alt="Three ways the game could have gone on">
<img src="docs/screenshots/opponent.jpg" width="49%" alt="The style profile of an opponent">
</p>

## How a move gets its verdict

```mermaid
flowchart LR
  P[PGN] --> R[Reader] --> E[Stockfish 19<br>depth 14, three lines]
  E --> W[Winning chances] --> L[Loss of the move] --> C[Class and accuracy]
  R --> T[Board features<br>forks, pins, threats] --> S[Sentences TR / EN]
  C --> S
  C --> O[Style profile] --> K[Clone of the opponent]
```

1. Every position is evaluated by the engine. Decided positions are searched less deeply; a result that the next position contradicts is searched again, deeper.
2. An evaluation of *c* centipawns becomes the winning chance `W(c) = 1 / (1 + e^(−0.00368208·c))`, the model published by lichess.
3. The drop in W is the loss. Up to 0.02 is excellent, 0.05 good, 0.10 an inaccuracy, 0.20 a mistake, more a blunder. Sacrifices, only moves, and mates missed or allowed are judged by rules of their own.
4. Tactical features of the played move and of the better move are compared, and the ones that matter become the explanation.

The equations, case studies and measurements are in the [technical report](docs/Hamle_Report.pdf) (62 pages).

## Tests

`npm test` runs 23 tests in about ten seconds, with the same engine file that the app ships. Among them: Scholar's mate, where the move that allows it has to be called a blunder; and Morphy's Opera Game of 1858, where 16.Qb8+ has to be called brilliant. Another check builds the bundle and compares it with the one in this repository, so what you open is what the source says.

## Run it yourself

Any static host will do: the app is the folder [`web/`](web), already built. Opening `web/index.html` with a double click works too.

```bash
npm ci
npm run build     # web/js → web/dist, and the list of files kept for offline use
npm test
npm run serve     # http://localhost:8080
npm run apk       # release/Hamle.apk, on Ubuntu or Debian; see android/build-apk.sh
```

On a phone or a computer the [web address](https://diyargt94.github.io/apps/hamle/) can be installed as an app and then works offline: *Share → Add to Home Screen* on an iPhone, *Install* in Chrome and Edge, *File → Add to Dock* in Safari.

### Accounts

The app needs none. If you host your own copy and want them, create a project at [supabase.com](https://supabase.com), run [`schema.sql`](docs/supabase/schema.sql) in its SQL editor and put the project URL and the *anon public* key into [`web/config.js`](web/config.js). That key is public by design; row-level security keeps every private row to its owner. Never put the *service_role* key there.

## Fair play

Hamle is for finished games. Using any engine during a game that you are playing is cheating on every chess site.

## Credits and licences

An independent project by Diyar Öztürk, student of Geomatics Engineering at Istanbul Technical University; not a course assignment. The software and the report were made with the help of generative AI tools, among them Claude, as the report declares.

Hamle is free software under the [GNU GPL v3.0 or later](LICENSE), because it contains Stockfish.

| Component | Licence |
|---|---|
| [Stockfish 19](https://stockfishchess.org) (Lite, single-threaded WebAssembly build) | GPL-3.0 |
| [three.js](https://threejs.org) r187 | MIT |
| [chess.js](https://github.com/jhlywa/chess.js) 1.4.0 | BSD-2-Clause |
| [supabase-js](https://github.com/supabase/supabase-js) 2.120, loaded only when accounts are configured | MIT |
| [lichess chess-openings](https://github.com/lichess-org/chess-openings) | CC0 |
| cburnett piece images | GPL-2.0-or-later |
| [esbuild](https://esbuild.github.io), for building only | MIT |
