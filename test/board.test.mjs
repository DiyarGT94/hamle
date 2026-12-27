import test from 'node:test';
import assert from 'node:assert/strict';
import { parseBoard, see, sqIndex, sqName, attackersOf, hangingPieces, pinsAgainst, material, inCheck, uciLineToSan, describeMove, phaseOf } from '../web/js/chess/board-utils.js';

const board = (fen) => parseBoard(fen).sq;
const at = sqIndex;

test('squares and their names', () => {
  assert.equal(at('a1'), 0); assert.equal(at('h8'), 63);
  for (let i = 0; i < 64; i++) assert.equal(at(sqName(i)), i);
});

test('static exchange: what a capture really wins', () => {
  assert.equal(see(board('4k3/8/8/3n4/8/8/8/3RK3 w - - 0 1'), at('d1'), at('d5')), 3);          // a free knight
  assert.equal(see(board('4k3/8/4p3/3n4/8/8/8/3RK3 w - - 0 1'), at('d1'), at('d5')), -2);       // knight for rook
  assert.equal(see(board('4k3/8/4p3/3p4/8/8/8/3QK3 w - - 0 1'), at('d1'), at('d5')), -8);       // queen for pawn
  assert.ok(see(board('3rk3/8/4p3/3p4/4P3/8/8/3RK3 w - - 0 1'), at('e4'), at('d5')) === 0);        // pawns are traded
});

test('hanging pieces, attackers and pins', () => {
  const b = board('4k3/8/8/3n4/8/8/8/3RK3 w - - 0 1');
  assert.deepEqual(hangingPieces(b, 'b').map((x) => [sqName(x.sq), x.gain]), [['d5', 3]]);
  assert.deepEqual(attackersOf(b, at('d5'), 'w').map(sqName), ['d1']);
  const pin = pinsAgainst(board('4k3/8/8/4n3/8/8/8/4RK2 w - - 0 1'), 'b');
  assert.equal(pin.length, 1); assert.equal(pin[0].absolute, true); assert.equal(sqName(pin[0].pinned), 'e5');
  assert.equal(inCheck(board('4k3/8/8/8/8/8/8/4RK2 b - - 0 1'), 'b'), true);
});

test('material and the phase of the game', () => {
  const start = board('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1');
  assert.deepEqual(material(start), { w: 39, b: 39 });
  assert.equal(phaseOf(start, 1), 'opening');
  assert.equal(phaseOf(board('4k3/pp3ppp/8/8/8/8/PP3PPP/3RK3 w - - 0 1'), 60), 'endgame');
});

test('engine lines in the notation of players', () => {
  assert.deepEqual(uciLineToSan('8/P6k/8/8/8/8/8/K7 w - - 0 1', ['a7a8q', 'h7g7', 'a8a7']), ['a8=Q', 'Kg7', 'Qa7+']);
  assert.deepEqual(uciLineToSan('8/P6k/8/8/8/8/8/K7 w - - 0 1', ['a7a8q', 'h7h1']), ['a8=Q']);   // stops at an illegal move
});

test('a move described: capture, mate, castling', () => {
  const mate = describeMove('r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4', 'h5f7', 7);
  assert.equal(mate.san, 'Qxf7#'); assert.equal(mate.mate, true); assert.equal(mate.capture, 'p');
  const castle = describeMove('r1bqk1nr/pppp1ppp/2n5/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4', 'e1g1', 7);
  assert.equal(castle.castle, 'short');
  assert.equal(describeMove('4k3/8/8/8/8/8/8/4K3 w - - 0 1', 'e1e5'), null);
});
