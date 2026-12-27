import test from 'node:test';
import assert from 'node:assert/strict';
import { parseGame, looksLikeFen, timeControlLabel, hashGame, START_FEN } from '../web/js/chess/pgn.js';
import { SAMPLES } from '../web/js/data/samples.js';

test('a chess.com export: headers, clocks, comments, variations and marks', () => {
  const g = parseGame(`[Event "Live Chess"]\n[White "A"]\n[Black "B"]\n[Result "1-0"]\n[TimeControl "600"]\n\n1. e4 {[%clk 0:09:58]} 1... e5 {[%clk 0:09:57]} 2. Qh5?! (2. Nf3 Nc6 (2... d6)) 2... Nc6 $6 3. Bc4 Nf6??\n4. Qxf7# {mate} 1-0`);
  assert.equal(g.error, null);
  assert.deepEqual(g.moves.map((m) => m.san), ['e4', 'e5', 'Qh5', 'Nc6', 'Bc4', 'Nf6', 'Qxf7#']);
  assert.equal(g.result, '1-0');
  assert.equal(g.positions.length, 8);
  assert.equal(g.moves[6].moveNumber, 4);
});

test('text around the moves and castling written with zeros', () => {
  const g = parseGame('Look at this game!\n1. e4 e5 2. Nf3 Nc6 3. Bb5 a6 4. Ba4 Nf6 5. 0-0 Be7\nWhat do you think?');
  assert.equal(g.moves.length, 10);
  assert.equal(g.moves[8].san, 'O-O');
});

test('an impossible move is reported where it stands', () => {
  const g = parseGame('1. e4 e5 2. Ke3 Nc6');
  assert.equal(g.error, 'illegal');
  assert.equal(g.errorMove, 'Ke3');
  assert.equal(g.errorPly, 3);
  assert.equal(g.moves.length, 2);
});

test('a position on its own, and a game that starts from one with Black to move', () => {
  const fen = '6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1';
  assert.ok(looksLikeFen(fen));
  assert.equal(parseGame(fen).isPosition, true);
  assert.equal(parseGame('6k1/5ppp/8/8/8/8/5PPP/3R2K9 w - - 0 1').error !== null, true);
  const g = parseGame('[SetUp "1"]\n[FEN "rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 7"]\n\n7... c5 8. Nf3 *');
  assert.deepEqual(g.moves.map((m) => [m.color, m.moveNumber]), [['b', 7], ['w', 8]]);
});

test('nothing to read', () => {
  assert.equal(parseGame('').error, 'empty');
  assert.equal(parseGame('hello there').error, 'nomoves');
});

test('every sample game in the app can be played to its end', () => {
  for (const s of SAMPLES) {
    const g = parseGame(s.pgn);
    assert.equal(g.error, null, s.id);
    assert.ok(g.moves.length > 10, s.id);
    assert.equal(g.positions[0], g.startFen === START_FEN ? START_FEN : g.startFen);
    if (g.final.isCheckmate()) assert.equal(g.result, g.final.turn() === 'w' ? '0-1' : '1-0', s.id);
  }
  assert.equal(new Set(SAMPLES.map((s) => hashGame(parseGame(s.pgn)))).size, SAMPLES.length);
});

test('time controls in words', () => {
  assert.equal(timeControlLabel('600'), 'Rapid · 10 min');
  assert.equal(timeControlLabel('180+2'), 'Blitz · 3+2 min');
  assert.equal(timeControlLabel('60', 'tr'), 'Bullet · 1 dk');
  assert.equal(timeControlLabel('1/86400'), 'Daily · 1 day');
  assert.equal(timeControlLabel('-'), '');
});
