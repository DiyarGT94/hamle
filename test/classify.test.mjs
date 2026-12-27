import test from 'node:test';
import assert from 'node:assert/strict';
import { cpToWin, winWhite, cpWhite, baseClass, moveAccuracy, gameAccuracy, CLASSES, CLASS_META } from '../web/js/analysis/classify.js';

test('winning chances: even at zero, symmetric, capped at ten pawns', () => {
  assert.equal(cpToWin(0), 0.5);
  for (const cp of [25, 100, 350, 900]) { assert.ok(Math.abs(cpToWin(cp) + cpToWin(-cp) - 1) < 1e-12); assert.ok(cpToWin(cp) > 0.5); }
  assert.equal(cpToWin(5000), cpToWin(1000));
  assert.ok(Math.abs(cpToWin(100) - 0.591) < 0.001);
});

test('mate and draw count as certain', () => {
  assert.equal(winWhite({ mate: 3 }), 1); assert.equal(winWhite({ mate: -1 }), 0);
  assert.equal(winWhite({ terminal: 'mate', winner: 'b' }), 0); assert.equal(winWhite({ terminal: 'draw' }), 0.5);
  assert.equal(cpWhite({ mate: -4 }), -1000); assert.equal(cpWhite({ cp: 2400 }), 1000);
});

test('the bands of expected points', () => {
  const bands = [[0, 'best'], [0.02, 'excellent'], [0.05, 'good'], [0.1, 'inaccuracy'], [0.2, 'mistake'], [0.21, 'blunder'], [1, 'blunder']];
  for (const [loss, cls] of bands) assert.equal(baseClass(loss), cls);
  assert.deepEqual(Object.keys(CLASS_META).sort(), [...CLASSES].sort());
});

test('accuracy falls as the loss grows and stays between 0 and 100', () => {
  let last = 101;                    // it reaches zero at a loss of about 80 points and stays there
  for (let d = 0; d <= 100; d += 5) { const a = moveAccuracy(100, 100 - d); assert.ok((a < last || (a === 0 && last === 0)) && a >= 0 && a <= 100); last = a; }
  assert.ok(moveAccuracy(50, 50) > 99.9);
  assert.equal(gameAccuracy([], 'w', [0.5]), null);
});
