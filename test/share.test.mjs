import test from 'node:test';
import assert from 'node:assert/strict';
import { encodeShared, decodeShared } from '../web/js/core/share.js';
import { parseGame } from '../web/js/chess/pgn.js';
import { SAMPLES } from '../web/js/data/samples.js';

test('a shared link carries the whole game', () => {
  for (const s of SAMPLES) {
    const code = encodeShared(s.pgn);
    assert.match(code, /^[A-Za-z0-9_-]+$/);
    assert.ok(code.length < 1600, `${s.id}: ${code.length}`);
    const a = parseGame(s.pgn), b = parseGame(decodeShared(code));
    assert.deepEqual(b.moves.map((m) => m.uci), a.moves.map((m) => m.uci));
    assert.equal(b.headers.White, a.headers.White);
  }
});

test('Turkish letters survive, clock comments are dropped, nonsense is refused', () => {
  const back = decodeShared(encodeShared('[White "Şahin Öğüt"]\n[Black "İpek"]\n\n1. e4 {[%clk 0:05:00]} e5 *'));
  assert.match(back, /Şahin Öğüt/); assert.doesNotMatch(back, /clk/);
  assert.equal(decodeShared('%%%'), null);
});
