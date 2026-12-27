/*
 * Forgiving PGN reader. Accepts what people actually paste:
 *  - chess.com exports (blank lines between headers, moves split across lines)
 *  - text around the PGN ("örnek kod: [Event …] … 0-1 iyi gibiydi")
 *  - comments {…}, clock tags, NAGs ($1), variations (…), annotations (!?)
 *  - plain move lists ("1. e4 e5 2. Nf3") and a bare FEN.
 */
import { Chess } from '../../vendor/chess.min.js';

export const START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
const FEN_RE = /^\s*([rnbqkpRNBQKP1-8]+\/){7}[rnbqkpRNBQKP1-8]+\s+[wb]\s+(-|[KQkq]{1,4})\s+(-|[a-h][36])(\s+\d+\s+\d+)?\s*$/;
const SAN_RE = /^(?:[NBRQK]?[a-h]?[1-8]?x?[a-h][1-8](?:=?[NBRQ])?|O-O(?:-O)?|0-0(?:-0)?)[+#]?$/;
const RESULT_RE = /^(1-0|0-1|1\/2-1\/2|½-½|\*)$/;

export function looksLikeFen(text) { return FEN_RE.test(text.trim()); }

function stripMovetext(s) {
  // remove {comments}, ; line comments, $NAGs
  s = s.replace(/\{[^}]*\}/g, ' ').replace(/;[^\n]*/g, ' ').replace(/\$\d+/g, ' ');
  // remove (variations) — possibly nested
  let prev;
  do { prev = s; s = s.replace(/\([^()]*\)/g, ' '); } while (s !== prev);
  return s;
}

export function parseGame(input) {
  const raw = String(input || '').replace(/\r\n?/g, '\n').replace(/﻿/g, '');
  const result = { headers: {}, startFen: START_FEN, moves: [], positions: [], result: '*', error: null, warnings: [] };
  if (!raw.trim()) { result.error = 'empty'; return result; }

  if (looksLikeFen(raw)) {
    const fen = raw.trim().split(/\s+/).length === 4 ? raw.trim() + ' 0 1' : raw.trim();
    try { new Chess(fen); } catch (e) { result.error = 'badfen'; return result; }
    result.startFen = fen; result.positions = [fen]; result.isPosition = true;
    return result;
  }

  // headers anywhere in the text
  const hdrRe = /\[\s*([A-Za-z0-9_]+)\s+"((?:[^"\\]|\\.)*)"\s*\]/g;
  let m, lastHeaderEnd = -1;
  while ((m = hdrRe.exec(raw))) { result.headers[m[1]] = m[2].replace(/\\"/g, '"'); lastHeaderEnd = hdrRe.lastIndex; }

  let body = lastHeaderEnd >= 0 ? raw.slice(lastHeaderEnd) : raw;
  body = stripMovetext(body);
  // find first move: "1." or "1..." followed by a move, otherwise the first SAN-looking token
  const firstMove = body.search(/(^|\s|[^\w])1\s*\.(\.\.)?\s*[a-hNBRQKO0]/);
  if (firstMove >= 0) body = body.slice(firstMove);

  if (result.headers.FEN && (result.headers.SetUp === '1' || looksLikeFen(result.headers.FEN))) result.startFen = result.headers.FEN.trim();

  let chess;
  try { chess = new Chess(result.startFen); } catch (e) { result.error = 'badfen'; return result; }
  result.positions.push(chess.fen());

  const tokens = body.replace(/(\d+)\.(\.\.)?/g, ' $1. ').replace(/\.\.\./g, ' ').split(/\s+/).filter(Boolean);
  let started = false;
  for (let tok of tokens) {
    if (/^\d+\.$/.test(tok) || tok === '..' || tok === '.') { started = true; continue; }
    if (RESULT_RE.test(tok)) { result.result = tok === '½-½' ? '1/2-1/2' : tok; break; }
    tok = tok.replace(/[!?]+$/, '').replace(/^0-0-0/, 'O-O-O').replace(/^0-0/, 'O-O').replace(/e\.p\.?$/, '');
    if (!tok) continue;
    if (!SAN_RE.test(tok)) {
      if (started && result.moves.length) break; // trailing prose after the moves
      continue; // prose before the moves
    }
    started = true;
    let mv;
    try { mv = chess.move(tok, { strict: false }); } catch (e) { mv = null; }
    if (!mv) {
      result.error = 'illegal';
      result.errorMove = tok;
      result.errorPly = result.moves.length + 1;
      break;
    }
    const ply = result.moves.length + 1;
    result.moves.push({
      ply, san: mv.san, uci: mv.from + mv.to + (mv.promotion || ''), from: mv.from, to: mv.to,
      piece: mv.piece, color: mv.color, captured: mv.captured || null, promotion: mv.promotion || null,
      flags: mv.flags, fenBefore: mv.before, fenAfter: mv.after,
      moveNumber: Math.ceil(ply / 2) + (result.startFen !== START_FEN ? 0 : 0)
    });
    result.positions.push(mv.after);
  }
  if (result.headers.Result && RESULT_RE.test(result.headers.Result)) result.result = result.headers.Result;
  if (!result.moves.length && !result.error) result.error = 'nomoves';
  // fix move numbers for games starting with black or from FEN
  const fullStart = parseInt(result.startFen.split(' ')[5] || '1', 10);
  const blackStarts = result.startFen.split(' ')[1] === 'b';
  result.moves.forEach((mv, i) => { const idx = i + (blackStarts ? 1 : 0); mv.moveNumber = fullStart + Math.floor(idx / 2); });
  result.final = chess;
  return result;
}

/** Summary for UI chips: "Diyar_GT94 (2008) – ExoticKhvtisss (2031) · 40 ply" */
export function gameTitle(g) {
  const h = g.headers || {};
  const w = h.White || 'White', b = h.Black || 'Black';
  return { white: w, black: b, whiteElo: h.WhiteElo || '', blackElo: h.BlackElo || '', date: h.Date || '', site: h.Site || '', result: g.result || h.Result || '*', timeControl: h.TimeControl || '', event: h.Event || '' };
}

export function hashGame(g) {
  const s = g.startFen + '|' + g.moves.map((m) => m.uci).join(' ');
  let h1 = 0x811c9dc5, h2 = 0x01000193;
  for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); h1 = Math.imul(h1 ^ c, 16777619); h2 = Math.imul(h2 + c, 2246822519) ^ (h2 >>> 13); }
  return ((h1 >>> 0).toString(36) + (h2 >>> 0).toString(36)).slice(0, 14);
}

export function timeControlLabel(tc, lang = 'en') {
  if (!tc || tc === '-') return '';
  if (/^1\/\d+$/.test(tc)) { const d = Math.round(+tc.split('/')[1] / 86400); return lang === 'tr' ? `Günlük · ${d} gün` : `Daily · ${d} day${d > 1 ? 's' : ''}`; }
  const [base, inc] = tc.split('+').map(Number);
  if (!base) return tc;
  const min = base / 60;
  const kind = base < 180 ? 'Bullet' : base < 600 ? 'Blitz' : base < 3600 ? (lang === 'tr' ? 'Hızlı' : 'Rapid') : (lang === 'tr' ? 'Klasik' : 'Classical');
  return `${kind} · ${min % 1 ? min.toFixed(1) : min}${inc ? '+' + inc : ''} ${lang === 'tr' ? 'dk' : 'min'}`;
}
