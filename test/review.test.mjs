// The whole review with the real engine: Stockfish 19 evaluates, Hamle judges and explains.
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startEngine } from './engine-node.mjs';

globalThis.window = globalThis;              // the opening book is a plain script that hangs on window
await import('../web/data/openings.js');
const { parseGame } = await import('../web/js/chess/pgn.js');
const { analyzeGame } = await import('../web/js/analysis/review.js');
const { explainMove } = await import('../web/js/analysis/coach.js');
const { CLASSES } = await import('../web/js/analysis/classify.js');

let eng;
before(async () => { eng = await startEngine().ready(); });
after(() => eng.stop());

const review = (pgn, depth = 12) => { const g = parseGame(pgn); assert.equal(g.error, null); return analyzeGame(g, eng, { depth }).then((r) => ({ g, r })); };

test('mate in one is found', async () => {
  const { lines } = await eng.analyze('6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1', { depth: 8 });
  assert.equal(lines[0].pv[0], 'd1d8'); assert.equal(lines[0].mate, 1);
});

test("Scholar's mate: the move that allows it is a blunder", async () => {
  const { r } = await review('1. e4 e5 2. Qh5 Nc6 3. Bc4 Nf6 4. Qxf7#');
  const nf6 = r.records[5], mate = r.records[6];
  assert.equal(nf6.san, 'Nf6'); assert.equal(nf6.cls, 'blunder'); assert.equal(nf6.allowsMate, 1);
  assert.equal(mate.loss, 0); assert.equal(mate.desc.mate, true);
});

test('The Opera Game, Morphy 1858: the queen sacrifice is brilliant and White plays better', async () => {
  const { r } = await review(`1. e4 e5 2. Nf3 d6 3. d4 Bg4 4. dxe5 Bxf3 5. Qxf3 dxe5 6. Bc4 Nf6 7. Qb3 Qe7 8. Nc3 c6 9. Bg5 b5
    10. Nxb5 cxb5 11. Bxb5+ Nbd7 12. O-O-O Rd8 13. Rxd7 Rxd7 14. Rd1 Qe6 15. Bxd7+ Nxd7 16. Qb8+ Nxb8 17. Rd8# 1-0`);
  const qb8 = r.records.find((x) => x.san === 'Qb8+');
  assert.equal(qb8.cls, 'brilliant');
  assert.equal(r.records.find((x) => x.san === 'Nxb8').cls, 'forced');
  assert.equal(r.records.at(-1).desc.mate, true);
  assert.ok(r.sides.w.accuracy > r.sides.b.accuracy + 5, `${r.sides.w.accuracy} against ${r.sides.b.accuracy}`);
  assert.match(JSON.stringify(r.opening), /Philidor/);
  for (const rec of r.records) {
    assert.ok(CLASSES.includes(rec.cls)); assert.ok(rec.loss >= 0 && rec.loss <= 1);
  }
});

test('every move of a review is explained in both languages', async () => {
  const { g, r } = await review('1. e4 e5 2. Nf3 Nc6 3. Bc4 Nd4 4. Nxe5 Qg5 5. Nxf7 Qxg2 6. Rf1 Qxe4+ 7. Be2 Nf3#', 10);
  for (const lang of ['tr', 'en']) for (let i = 0; i < r.records.length; i++) {
    const out = JSON.stringify(explainMove(r.records[i], { lang, review: r, game: g, index: i, you: 'w', records: r.records }));
    assert.ok(out.length > 20, `${lang} ${r.records[i].san}`);
    assert.doesNotMatch(out, /undefined|NaN|\[object/, `${lang} ${r.records[i].san}: ${out.slice(0, 300)}`);
  }
});
