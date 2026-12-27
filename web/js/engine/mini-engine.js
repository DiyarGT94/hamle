/*
 * Hamle Mini — a compact UCI chess engine written in plain JavaScript.
 * It is the last link of the engine fallback chain: when WebAssembly
 * Stockfish cannot start (very old browser, blocked worker, etc.) the app
 * still analyses games with this engine. 0x88 board, alpha-beta (PVS),
 * quiescence, null-move pruning, transposition table, MultiPV.
 *
 * The whole engine lives inside ONE function so it can be turned into a
 * Blob worker with Function.prototype.toString() — this works even when
 * the page is opened directly from disk (file://).
 *
 * License: GPL-3.0-or-later (part of Hamle).
 */
export function miniEngineWorkerMain() {
  'use strict';
  const MATE = 30000, INF = 32000;
  const P = 1, N = 2, B = 3, R = 4, Q = 5, K = 6, BLACK = 8;
  const VAL = [0, 100, 320, 330, 500, 900, 0];
  const NDIR = [33, 31, 18, 14, -33, -31, -18, -14];
  const BDIR = [17, 15, -17, -15];
  const RDIR = [16, -16, 1, -1];
  const KDIR = [16, -16, 1, -1, 17, 15, -17, -15];
  // Michniewski piece-square tables (rank 8 first, white's view)
  const PST = [null,
    [0,0,0,0,0,0,0,0, 50,50,50,50,50,50,50,50, 10,10,20,30,30,20,10,10, 5,5,10,25,25,10,5,5, 0,0,0,20,20,0,0,0, 5,-5,-10,0,0,-10,-5,5, 5,10,10,-20,-20,10,10,5, 0,0,0,0,0,0,0,0],
    [-50,-40,-30,-30,-30,-30,-40,-50, -40,-20,0,0,0,0,-20,-40, -30,0,10,15,15,10,0,-30, -30,5,15,20,20,15,5,-30, -30,0,15,20,20,15,0,-30, -30,5,10,15,15,10,5,-30, -40,-20,0,5,5,0,-20,-40, -50,-40,-30,-30,-30,-30,-40,-50],
    [-20,-10,-10,-10,-10,-10,-10,-20, -10,0,0,0,0,0,0,-10, -10,0,5,10,10,5,0,-10, -10,5,5,10,10,5,5,-10, -10,0,10,10,10,10,0,-10, -10,10,10,10,10,10,10,-10, -10,5,0,0,0,0,5,-10, -20,-10,-10,-10,-10,-10,-10,-20],
    [0,0,0,0,0,0,0,0, 5,10,10,10,10,10,10,5, -5,0,0,0,0,0,0,-5, -5,0,0,0,0,0,0,-5, -5,0,0,0,0,0,0,-5, -5,0,0,0,0,0,0,-5, -5,0,0,0,0,0,0,-5, 0,0,0,5,5,0,0,0],
    [-20,-10,-10,-5,-5,-10,-10,-20, -10,0,0,0,0,0,0,-10, -10,0,5,5,5,5,0,-10, -5,0,5,5,5,5,0,-5, 0,0,5,5,5,5,0,-5, -10,5,5,5,5,5,0,-10, -10,0,5,0,0,0,0,-10, -20,-10,-10,-5,-5,-10,-10,-20],
    [-30,-40,-40,-50,-50,-40,-40,-30, -30,-40,-40,-50,-50,-40,-40,-30, -30,-40,-40,-50,-50,-40,-40,-30, -30,-40,-40,-50,-50,-40,-40,-30, -20,-30,-30,-40,-40,-30,-30,-20, -10,-20,-20,-20,-20,-20,-20,-10, 20,20,0,0,0,0,20,20, 20,30,10,0,0,10,30,20]
  ];
  const KEG = [-50,-40,-30,-20,-20,-30,-40,-50, -30,-20,-10,0,0,-10,-20,-30, -30,-10,20,30,30,20,-10,-30, -30,-10,30,40,40,30,-10,-30, -30,-10,30,40,40,30,-10,-30, -30,-10,20,30,30,20,-10,-30, -30,-30,0,0,0,0,-30,-30, -50,-30,-30,-30,-30,-30,-30,-50];
  const PASSED = [0, 5, 10, 20, 35, 60, 100, 0];

  // ---------- Zobrist ----------
  let seed = 1070372;
  function rnd() { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; return seed | 0; }
  const ZP_LO = new Int32Array(16 * 128), ZP_HI = new Int32Array(16 * 128);
  for (let i = 0; i < ZP_LO.length; i++) { ZP_LO[i] = rnd(); ZP_HI[i] = rnd(); }
  const ZS_LO = rnd(), ZS_HI = rnd();
  const ZC_LO = new Int32Array(16), ZC_HI = new Int32Array(16);
  for (let i = 0; i < 16; i++) { ZC_LO[i] = rnd(); ZC_HI[i] = rnd(); }
  const ZE_LO = new Int32Array(8), ZE_HI = new Int32Array(8);
  for (let i = 0; i < 8; i++) { ZE_LO[i] = rnd(); ZE_HI[i] = rnd(); }

  // ---------- Position ----------
  const board = new Int8Array(128);
  let side = 0, castle = 0, ep = -1, half = 0, full = 1;
  const kingSq = [4, 116];
  let hLo = 0, hHi = 0;
  const histLo = new Int32Array(1024), histHi = new Int32Array(1024);
  let histLen = 0;
  // castle mask per square: moving from/to these squares removes rights
  const CMASK = new Int8Array(128).fill(15);
  CMASK[0] = 15 & ~2; CMASK[7] = 15 & ~1; CMASK[4] = 15 & ~3;
  CMASK[112] = 15 & ~8; CMASK[119] = 15 & ~4; CMASK[116] = 15 & ~12;

  const sqName = (s) => 'abcdefgh'[s & 7] + ((s >> 4) + 1);
  const sqFrom = (n) => (n.charCodeAt(1) - 49) * 16 + (n.charCodeAt(0) - 97);

  function computeHash() {
    let lo = 0, hi = 0;
    for (let s = 0; s < 128; s++) { if (s & 0x88) { s += 7; continue; } const p = board[s]; if (p) { lo ^= ZP_LO[p * 128 + s]; hi ^= ZP_HI[p * 128 + s]; } }
    if (side) { lo ^= ZS_LO; hi ^= ZS_HI; }
    lo ^= ZC_LO[castle]; hi ^= ZC_HI[castle];
    if (ep >= 0) { lo ^= ZE_LO[ep & 7]; hi ^= ZE_HI[ep & 7]; }
    hLo = lo; hHi = hi;
  }

  function setFen(fen) {
    board.fill(0);
    const parts = fen.trim().split(/\s+/);
    let r = 7, f = 0;
    for (const ch of parts[0]) {
      if (ch === '/') { r--; f = 0; continue; }
      if (ch >= '1' && ch <= '8') { f += +ch; continue; }
      const lower = ch.toLowerCase();
      const t = 'xpnbrqk'.indexOf(lower);
      const p = t | (ch === lower ? BLACK : 0);
      const s = r * 16 + f;
      board[s] = p;
      if (t === K) kingSq[ch === lower ? 1 : 0] = s;
      f++;
    }
    side = parts[1] === 'b' ? BLACK : 0;
    castle = 0;
    const c = parts[2] || '-';
    if (c.includes('K')) castle |= 1; if (c.includes('Q')) castle |= 2;
    if (c.includes('k')) castle |= 4; if (c.includes('q')) castle |= 8;
    ep = (parts[3] && parts[3] !== '-') ? sqFrom(parts[3]) : -1;
    half = parseInt(parts[4] || '0', 10) || 0;
    full = parseInt(parts[5] || '1', 10) || 1;
    computeHash();
    histLen = 0;
  }

  function attacked(s, by) { // is square s attacked by side `by` (0 or 8)
    // pawns
    if (by === 0) {
      let a = s - 15; if (!(a & 0x88) && board[a] === P) return true;
      a = s - 17; if (!(a & 0x88) && board[a] === P) return true;
    } else {
      let a = s + 15; if (!(a & 0x88) && board[a] === (P | BLACK)) return true;
      a = s + 17; if (!(a & 0x88) && board[a] === (P | BLACK)) return true;
    }
    for (let i = 0; i < 8; i++) { const a = s + NDIR[i]; if (!(a & 0x88) && board[a] === (N | by)) return true; }
    for (let i = 0; i < 8; i++) { const a = s + KDIR[i]; if (!(a & 0x88) && board[a] === (K | by)) return true; }
    for (let i = 0; i < 4; i++) {
      const d = BDIR[i]; let a = s + d;
      while (!(a & 0x88)) { const p = board[a]; if (p) { if (p === (B | by) || p === (Q | by)) return true; break; } a += d; }
    }
    for (let i = 0; i < 4; i++) {
      const d = RDIR[i]; let a = s + d;
      while (!(a & 0x88)) { const p = board[a]; if (p) { if (p === (R | by) || p === (Q | by)) return true; break; } a += d; }
    }
    return false;
  }
  const inCheck = () => attacked(kingSq[side ? 1 : 0], side ^ BLACK);

  // move encoding
  const FROM = (m) => m & 127, TO = (m) => (m >> 7) & 127, PROMO = (m) => (m >> 14) & 7, FLAGS = (m) => (m >> 17);
  const F_CAP = 1, F_EP = 2, F_CASTLE = 4, F_DOUBLE = 8;
  const mk = (f, t, pr, fl) => f | (t << 7) | (pr << 14) | (fl << 17);

  function genMoves(list, capsOnly) {
    let n = 0;
    const us = side, them = side ^ BLACK;
    for (let s = 0; s < 128; s++) {
      if (s & 0x88) { s += 7; continue; }
      const p = board[s];
      if (!p || (p & BLACK) !== us) continue;
      const t = p & 7;
      if (t === P) {
        const dir = us ? -16 : 16, startRank = us ? 6 : 1, promoRank = us ? 0 : 7;
        const one = s + dir;
        if (!(one & 0x88) && !board[one]) {
          if ((one >> 4) === promoRank) { for (const pr of [Q, R, B, N]) list[n++] = mk(s, one, pr, 0); }
          else if (!capsOnly) {
            list[n++] = mk(s, one, 0, 0);
            const two = one + dir;
            if ((s >> 4) === startRank && !board[two]) list[n++] = mk(s, two, 0, F_DOUBLE);
          }
        }
        for (const dc of [-1, 1]) {
          const c = s + dir + dc;
          if (c & 0x88) continue;
          const q = board[c];
          if (q && (q & BLACK) === them) {
            if ((c >> 4) === promoRank) { for (const pr of [Q, R, B, N]) list[n++] = mk(s, c, pr, F_CAP); }
            else list[n++] = mk(s, c, 0, F_CAP);
          } else if (c === ep) list[n++] = mk(s, c, 0, F_CAP | F_EP);
        }
      } else if (t === N || t === K) {
        const dirs = t === N ? NDIR : KDIR;
        for (let i = 0; i < 8; i++) {
          const a = s + dirs[i];
          if (a & 0x88) continue;
          const q = board[a];
          if (!q) { if (!capsOnly) list[n++] = mk(s, a, 0, 0); }
          else if ((q & BLACK) === them) list[n++] = mk(s, a, 0, F_CAP);
        }
        if (t === K && !capsOnly) {
          if (us === 0 && s === 4) {
            if ((castle & 1) && !board[5] && !board[6] && board[7] === R && !attacked(4, them) && !attacked(5, them) && !attacked(6, them)) list[n++] = mk(4, 6, 0, F_CASTLE);
            if ((castle & 2) && !board[3] && !board[2] && !board[1] && board[0] === R && !attacked(4, them) && !attacked(3, them) && !attacked(2, them)) list[n++] = mk(4, 2, 0, F_CASTLE);
          } else if (us === BLACK && s === 116) {
            if ((castle & 4) && !board[117] && !board[118] && board[119] === (R | BLACK) && !attacked(116, them) && !attacked(117, them) && !attacked(118, them)) list[n++] = mk(116, 118, 0, F_CASTLE);
            if ((castle & 8) && !board[115] && !board[114] && !board[113] && board[112] === (R | BLACK) && !attacked(116, them) && !attacked(115, them) && !attacked(114, them)) list[n++] = mk(116, 114, 0, F_CASTLE);
          }
        }
      } else {
        const dirs = t === B ? BDIR : t === R ? RDIR : KDIR;
        for (let i = 0; i < dirs.length; i++) {
          const d = dirs[i]; let a = s + d;
          while (!(a & 0x88)) {
            const q = board[a];
            if (!q) { if (!capsOnly) list[n++] = mk(s, a, 0, 0); }
            else { if ((q & BLACK) === them) list[n++] = mk(s, a, 0, F_CAP); break; }
            a += d;
          }
        }
      }
    }
    return n;
  }

  // undo stack
  const U_CAP = new Int8Array(1024), U_CASTLE = new Int8Array(1024), U_EP = new Int16Array(1024), U_HALF = new Int16Array(1024);
  const U_LO = new Int32Array(1024), U_HI = new Int32Array(1024);
  let uTop = 0;

  function makeMove(m) {
    const f = FROM(m), t = TO(m), pr = PROMO(m), fl = FLAGS(m);
    const p = board[f];
    let cap = board[t];
    U_CAP[uTop] = cap; U_CASTLE[uTop] = castle; U_EP[uTop] = ep; U_HALF[uTop] = half; U_LO[uTop] = hLo; U_HI[uTop] = hHi; uTop++;
    histLo[histLen] = hLo; histHi[histLen] = hHi; histLen++;
    // hash out
    hLo ^= ZP_LO[p * 128 + f]; hHi ^= ZP_HI[p * 128 + f];
    if (cap) { hLo ^= ZP_LO[cap * 128 + t]; hHi ^= ZP_HI[cap * 128 + t]; }
    if (ep >= 0) { hLo ^= ZE_LO[ep & 7]; hHi ^= ZE_HI[ep & 7]; }
    hLo ^= ZC_LO[castle]; hHi ^= ZC_HI[castle];
    board[t] = pr ? (pr | side) : p;
    board[f] = 0;
    hLo ^= ZP_LO[board[t] * 128 + t]; hHi ^= ZP_HI[board[t] * 128 + t];
    if (fl & F_EP) {
      const cs = side ? t + 16 : t - 16;
      const cp = board[cs];
      hLo ^= ZP_LO[cp * 128 + cs]; hHi ^= ZP_HI[cp * 128 + cs];
      board[cs] = 0;
    }
    if (fl & F_CASTLE) {
      let rf, rt;
      if (t === 6) { rf = 7; rt = 5; } else if (t === 2) { rf = 0; rt = 3; } else if (t === 118) { rf = 119; rt = 117; } else { rf = 112; rt = 115; }
      const rp = board[rf];
      board[rt] = rp; board[rf] = 0;
      hLo ^= ZP_LO[rp * 128 + rf] ^ ZP_LO[rp * 128 + rt]; hHi ^= ZP_HI[rp * 128 + rf] ^ ZP_HI[rp * 128 + rt];
    }
    if ((p & 7) === K) kingSq[side ? 1 : 0] = t;
    castle &= CMASK[f] & CMASK[t];
    hLo ^= ZC_LO[castle]; hHi ^= ZC_HI[castle];
    ep = (fl & F_DOUBLE) ? (side ? f - 16 : f + 16) : -1;
    if (ep >= 0) { hLo ^= ZE_LO[ep & 7]; hHi ^= ZE_HI[ep & 7]; }
    half = ((p & 7) === P || cap || (fl & F_EP)) ? 0 : half + 1;
    if (side) full++;
    side ^= BLACK; hLo ^= ZS_LO; hHi ^= ZS_HI;
  }

  function unmakeMove(m) {
    side ^= BLACK;
    if (side) full--;
    uTop--; histLen--;
    const f = FROM(m), t = TO(m), pr = PROMO(m), fl = FLAGS(m);
    const moved = board[t];
    board[f] = pr ? (P | side) : moved;
    board[t] = U_CAP[uTop];
    if (fl & F_EP) { const cs = side ? t + 16 : t - 16; board[cs] = P | (side ^ BLACK); }
    if (fl & F_CASTLE) {
      let rf, rt;
      if (t === 6) { rf = 7; rt = 5; } else if (t === 2) { rf = 0; rt = 3; } else if (t === 118) { rf = 119; rt = 117; } else { rf = 112; rt = 115; }
      board[rf] = board[rt]; board[rt] = 0;
    }
    if ((board[f] & 7) === K) kingSq[side ? 1 : 0] = f;
    castle = U_CASTLE[uTop]; ep = U_EP[uTop]; half = U_HALF[uTop]; hLo = U_LO[uTop]; hHi = U_HI[uTop];
  }

  function makeNull() {
    U_EP[uTop] = ep; U_LO[uTop] = hLo; U_HI[uTop] = hHi; U_HALF[uTop] = half; uTop++;
    histLo[histLen] = hLo; histHi[histLen] = hHi; histLen++;
    if (ep >= 0) { hLo ^= ZE_LO[ep & 7]; hHi ^= ZE_HI[ep & 7]; }
    ep = -1; half++;
    side ^= BLACK; hLo ^= ZS_LO; hHi ^= ZS_HI;
  }
  function unmakeNull() { side ^= BLACK; uTop--; histLen--; ep = U_EP[uTop]; hLo = U_LO[uTop]; hHi = U_HI[uTop]; half = U_HALF[uTop]; }

  function isRepetition() {
    for (let i = histLen - 2; i >= 0 && i >= histLen - half - 1; i -= 2) {
      if (histLo[i] === hLo && histHi[i] === hHi) return true;
    }
    return false;
  }

  // ---------- Evaluation ----------
  function evaluate() {
    let mg = 0, eg = 0, phase = 0;
    const pawnFiles = [new Int8Array(8), new Int8Array(8)];
    let bishops0 = 0, bishops1 = 0;
    for (let s = 0; s < 128; s++) {
      if (s & 0x88) { s += 7; continue; }
      const p = board[s]; if (!p) continue;
      if ((p & 7) === P) pawnFiles[p & BLACK ? 1 : 0][s & 7]++;
    }
    for (let s = 0; s < 128; s++) {
      if (s & 0x88) { s += 7; continue; }
      const p = board[s]; if (!p) continue;
      const t = p & 7, black = (p & BLACK) !== 0;
      const r = s >> 4, f = s & 7;
      const idx = black ? r * 8 + f : (7 - r) * 8 + f;
      let vm, ve;
      if (t === K) { vm = PST[K][idx]; ve = KEG[idx]; }
      else { vm = ve = VAL[t] + PST[t][idx]; }
      if (t === N || t === B) phase += 1; else if (t === R) phase += 2; else if (t === Q) phase += 4;
      if (t === B) { if (black) bishops1++; else bishops0++; }
      if (t === P) {
        const own = pawnFiles[black ? 1 : 0], opp = pawnFiles[black ? 0 : 1];
        if (own[f] > 1) { vm -= 10; ve -= 15; }
        if ((f === 0 || !own[f - 1]) && (f === 7 || !own[f + 1])) { vm -= 10; ve -= 15; }
        // passed pawn
        let passed = true;
        const dir = black ? -16 : 16;
        for (let a = s + dir; !(a & 0x88) && passed; a += dir) {
          for (const df of [-1, 0, 1]) { const b = a + df; if (!(b & 0x88) && board[b] === (P | (black ? 0 : BLACK))) { passed = false; break; } }
        }
        if (passed) { const rel = black ? 7 - r : r; vm += PASSED[rel] >> 1; ve += PASSED[rel]; }
        void opp;
      }
      if (t === R) {
        const own = pawnFiles[black ? 1 : 0], opp = pawnFiles[black ? 0 : 1];
        if (!own[f]) { vm += opp[f] ? 8 : 15; ve += 6; }
      }
      if (black) { mg -= vm; eg -= ve; } else { mg += vm; eg += ve; }
    }
    if (bishops0 >= 2) { mg += 25; eg += 40; }
    if (bishops1 >= 2) { mg -= 25; eg -= 40; }
    if (phase > 24) phase = 24;
    let score = ((mg * phase) + (eg * (24 - phase))) / 24 | 0;
    score += side ? -10 : 10; // tempo
    return side ? -score : score;
  }

  function insufficient() {
    let minors = 0, other = 0;
    for (let s = 0; s < 128; s++) {
      if (s & 0x88) { s += 7; continue; }
      const t = board[s] & 7;
      if (!t || t === K) continue;
      if (t === N || t === B) minors++; else other++;
    }
    return other === 0 && minors <= 1;
  }

  // ---------- Transposition table ----------
  const TT_BITS = 18, TT_SIZE = 1 << TT_BITS, TT_MASK = TT_SIZE - 1;
  const ttLo = new Int32Array(TT_SIZE), ttHi = new Int32Array(TT_SIZE), ttMove = new Int32Array(TT_SIZE);
  const ttScore = new Int16Array(TT_SIZE), ttDepth = new Int8Array(TT_SIZE), ttFlag = new Int8Array(TT_SIZE);
  function ttClear() { ttLo.fill(0); ttHi.fill(0); ttMove.fill(0); ttDepth.fill(0); ttFlag.fill(0); }

  // ---------- Search ----------
  const MAXPLY = 64;
  const pvTable = Array.from({ length: MAXPLY + 1 }, () => new Int32Array(MAXPLY + 1));
  const pvLen = new Int32Array(MAXPLY + 1);
  const killers = Array.from({ length: MAXPLY + 1 }, () => new Int32Array(2));
  const history = new Int32Array(16 * 128);
  const moveBufs = Array.from({ length: MAXPLY + 2 }, () => new Int32Array(256));
  const scoreBufs = Array.from({ length: MAXPLY + 2 }, () => new Int32Array(256));
  let nodes = 0, stopFlag = false, deadline = Infinity, rootExclude = [];

  function scoreMoves(moves, scores, n, ply, ttm) {
    for (let i = 0; i < n; i++) {
      const m = moves[i];
      if (m === ttm) { scores[i] = 1 << 30; continue; }
      const fl = FLAGS(m);
      if (fl & F_CAP) {
        const victim = (fl & F_EP) ? P : (board[TO(m)] & 7);
        scores[i] = (1 << 20) + VAL[victim] * 10 - (board[FROM(m)] & 7);
      } else if (PROMO(m)) scores[i] = (1 << 19) + VAL[PROMO(m)];
      else if (killers[ply][0] === m) scores[i] = (1 << 18);
      else if (killers[ply][1] === m) scores[i] = (1 << 18) - 1;
      else scores[i] = history[board[FROM(m)] * 128 + TO(m)];
    }
  }
  function pick(moves, scores, n, i) {
    let best = i;
    for (let j = i + 1; j < n; j++) if (scores[j] > scores[best]) best = j;
    if (best !== i) { let t = moves[i]; moves[i] = moves[best]; moves[best] = t; t = scores[i]; scores[i] = scores[best]; scores[best] = t; }
    return moves[i];
  }

  function checkTime() { if ((nodes & 1023) === 0 && Date.now() > deadline) stopFlag = true; }

  function qsearch(alpha, beta, ply) {
    nodes++; checkTime();
    if (stopFlag) return 0;
    const stand = evaluate();
    if (ply >= MAXPLY) return stand;
    if (stand >= beta) return stand;
    if (stand > alpha) alpha = stand;
    const moves = moveBufs[ply], scores = scoreBufs[ply];
    const n = genMoves(moves, true);
    scoreMoves(moves, scores, n, ply, 0);
    let best = stand;
    for (let i = 0; i < n; i++) {
      const m = pick(moves, scores, n, i);
      // delta pruning
      const fl = FLAGS(m);
      const gain = (fl & F_EP) ? 100 : VAL[board[TO(m)] & 7] + (PROMO(m) ? 800 : 0);
      if (stand + gain + 200 < alpha && !PROMO(m)) continue;
      makeMove(m);
      if (attacked(kingSq[side ? 0 : 1], side)) { unmakeMove(m); continue; }
      const sc = -qsearch(-beta, -alpha, ply + 1);
      unmakeMove(m);
      if (stopFlag) return 0;
      if (sc > best) { best = sc; if (sc > alpha) { alpha = sc; if (sc >= beta) break; } }
    }
    return best;
  }

  function hasNonPawn(s) {
    for (let q = 0; q < 128; q++) { if (q & 0x88) { q += 7; continue; } const p = board[q]; if (p && (p & BLACK) === s) { const t = p & 7; if (t !== P && t !== K) return true; } }
    return false;
  }

  function search(depth, alpha, beta, ply, allowNull) {
    pvLen[ply] = ply;
    if (ply > 0) {
      if (half >= 100 || isRepetition() || insufficient()) return 0;
      // mate distance pruning
      const ma = -MATE + ply, mb = MATE - ply - 1;
      if (alpha < ma) alpha = ma; if (beta > mb) beta = mb; if (alpha >= beta) return alpha;
    }
    const check = inCheck();
    if (check) depth++;
    if (depth <= 0) return qsearch(alpha, beta, ply);
    if (ply >= MAXPLY) return evaluate();
    nodes++; checkTime();
    if (stopFlag) return 0;
    const isPv = beta - alpha > 1;
    // TT probe
    const ti = hLo & TT_MASK;
    let ttm = 0;
    if (ttLo[ti] === hLo && ttHi[ti] === hHi) {
      ttm = ttMove[ti];
      if (ply > 0 && !isPv && ttDepth[ti] >= depth) {
        let sc = ttScore[ti];
        if (sc > MATE - 500) sc -= ply; else if (sc < -MATE + 500) sc += ply;
        const fl = ttFlag[ti];
        if (fl === 1 || (fl === 2 && sc >= beta) || (fl === 3 && sc <= alpha)) return sc;
      }
    }
    // null move pruning
    if (allowNull && !check && !isPv && depth >= 3 && ply > 0 && hasNonPawn(side) && evaluate() >= beta) {
      makeNull();
      const sc = -search(depth - 3, -beta, -beta + 1, ply + 1, false);
      unmakeNull();
      if (stopFlag) return 0;
      if (sc >= beta) return beta;
    }
    const moves = moveBufs[ply], scores = scoreBufs[ply];
    const n = genMoves(moves, false);
    scoreMoves(moves, scores, n, ply, ttm);
    let best = -INF, bestMove = 0, legal = 0;
    const alpha0 = alpha;
    for (let i = 0; i < n; i++) {
      const m = pick(moves, scores, n, i);
      if (ply === 0 && rootExclude.includes(m)) continue;
      makeMove(m);
      if (attacked(kingSq[side ? 0 : 1], side)) { unmakeMove(m); continue; }
      legal++;
      let sc;
      const quiet = !(FLAGS(m) & F_CAP) && !PROMO(m);
      if (legal === 1) sc = -search(depth - 1, -beta, -alpha, ply + 1, true);
      else {
        let red = 0;
        if (quiet && depth >= 3 && legal > 4 && !check && !inCheck()) red = legal > 10 ? 2 : 1;
        sc = -search(depth - 1 - red, -alpha - 1, -alpha, ply + 1, true);
        if (red && sc > alpha) sc = -search(depth - 1, -alpha - 1, -alpha, ply + 1, true);
        if (sc > alpha && sc < beta) sc = -search(depth - 1, -beta, -alpha, ply + 1, true);
      }
      unmakeMove(m);
      if (stopFlag) return 0;
      if (sc > best) {
        best = sc; bestMove = m;
        if (sc > alpha) {
          alpha = sc;
          pvTable[ply][ply] = m;
          for (let j = ply + 1; j < pvLen[ply + 1]; j++) pvTable[ply][j] = pvTable[ply + 1][j];
          pvLen[ply] = pvLen[ply + 1];
          if (sc >= beta) {
            if (quiet) {
              if (killers[ply][0] !== m) { killers[ply][1] = killers[ply][0]; killers[ply][0] = m; }
              history[board[FROM(m)] * 128 + TO(m)] += depth * depth;
            }
            break;
          }
        }
      }
    }
    if (!legal) {
      if (ply === 0 && rootExclude.length) return -INF;
      return check ? -MATE + ply : 0;
    }
    // TT store
    let st = best;
    if (st > MATE - 500) st += ply; else if (st < -MATE + 500) st -= ply;
    ttLo[ti] = hLo; ttHi[ti] = hHi; ttMove[ti] = bestMove; ttScore[ti] = st; ttDepth[ti] = depth;
    ttFlag[ti] = best >= beta ? 2 : best <= alpha0 ? 3 : 1;
    return best;
  }

  function moveToUci(m) { const pr = PROMO(m); return sqName(FROM(m)) + sqName(TO(m)) + (pr ? 'xpnbrqk'[pr] : ''); }
  function legalMoves() {
    const buf = new Int32Array(256); const n = genMoves(buf, false); const out = [];
    for (let i = 0; i < n; i++) { const m = buf[i]; makeMove(m); if (!attacked(kingSq[side ? 0 : 1], side)) out.push(m); unmakeMove(m); }
    return out;
  }
  function parseUciMove(u) { return legalMoves().find((m) => moveToUci(m) === u) || 0; }

  function scoreStr(sc) {
    if (sc > MATE - 500) return 'mate ' + Math.ceil((MATE - sc) / 2);
    if (sc < -MATE + 500) return 'mate -' + Math.ceil((MATE + sc) / 2);
    return 'cp ' + sc;
  }

  let multiPV = 1;
  function go(opts, send) {
    const t0 = Date.now();
    const maxDepth = Math.min(opts.depth || 64, MAXPLY - 4);
    deadline = opts.movetime ? t0 + opts.movetime : (opts.depth ? t0 + 20000 : t0 + 3000);
    stopFlag = false; nodes = 0;
    history.fill(0);
    for (const k of killers) k.fill(0);
    const legal = legalMoves();
    if (!legal.length) { send('info depth 0 score ' + (inCheck() ? 'mate 0' : 'cp 0')); send('bestmove (none)'); return; }
    const k = Math.min(multiPV, legal.length);
    let results = [];
    for (let d = 1; d <= maxDepth; d++) {
      const iter = [];
      rootExclude = [];
      for (let pv = 0; pv < k; pv++) {
        const sc = search(d, -INF, INF, 0, false);
        if (stopFlag && (d > 1 || pv > 0)) break;
        if (pvLen[0] === 0) break;
        const line = []; for (let j = 0; j < pvLen[0]; j++) line.push(pvTable[0][j]);
        iter.push({ score: sc, pv: line });
        rootExclude.push(line[0]);
      }
      if (stopFlag && d > 1) break;
      if (iter.length) {
        iter.sort((a, b) => b.score - a.score);
        results = iter;
        const el = Date.now() - t0;
        iter.forEach((r, i) => send(`info depth ${d} seldepth ${d} multipv ${i + 1} score ${scoreStr(r.score)} nodes ${nodes} nps ${Math.round(nodes * 1000 / Math.max(1, el))} time ${el} pv ${r.pv.map(moveToUci).join(' ')}`));
        if (Math.abs(iter[0].score) > MATE - 500 && d > 4) break;
      }
      if (Date.now() > deadline) break;
    }
    rootExclude = [];
    const best = results.length ? results[0].pv[0] : legal[0];
    send('bestmove ' + moveToUci(best));
  }

  function handle(line, send) {
    const toks = line.trim().split(/\s+/);
    const cmd = toks[0];
    if (cmd === 'uci') { send('id name Hamle Mini 1.0'); send('id author Diyar Ozturk'); send('option name MultiPV type spin default 1 min 1 max 8'); send('uciok'); }
    else if (cmd === 'isready') send('readyok');
    else if (cmd === 'ucinewgame') { ttClear(); }
    else if (cmd === 'setoption') {
      const ni = toks.indexOf('name'), vi = toks.indexOf('value');
      const name = toks.slice(ni + 1, vi > 0 ? vi : undefined).join(' ').toLowerCase();
      const val = vi > 0 ? toks.slice(vi + 1).join(' ') : '';
      if (name === 'multipv') multiPV = Math.max(1, Math.min(8, parseInt(val, 10) || 1));
    } else if (cmd === 'position') {
      let i = 1;
      if (toks[1] === 'startpos') { setFen('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1'); i = 2; }
      else if (toks[1] === 'fen') { setFen(toks.slice(2, 8).join(' ')); i = 8; }
      if (toks[i] === 'moves') { for (let j = i + 1; j < toks.length; j++) { const m = parseUciMove(toks[j]); if (!m) break; makeMove(m); } }
      uTop = 0;
    } else if (cmd === 'go') {
      const o = {};
      for (let i = 1; i < toks.length; i++) { if (toks[i] === 'depth') o.depth = +toks[++i]; else if (toks[i] === 'movetime') o.movetime = +toks[++i]; else if (toks[i] === 'nodes') o.nodes = +toks[++i]; }
      go(o, send);
    } else if (cmd === 'perft') {
      const d = +toks[1] || 1;
      const perft = (dd) => { if (!dd) return 1; const buf = new Int32Array(256); const n = genMoves(buf, false); let c = 0; for (let i = 0; i < n; i++) { makeMove(buf[i]); if (!attacked(kingSq[side ? 0 : 1], side)) c += perft(dd - 1); unmakeMove(buf[i]); } return c; };
      send('perft ' + perft(d));
    } else if (cmd === 'stop') { stopFlag = true; }
  }

  setFen('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1');
  const send = (s) => postMessage(s);
  self.onmessage = (e) => handle(String(e.data), send);
}
