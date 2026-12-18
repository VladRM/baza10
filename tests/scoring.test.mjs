import test from 'node:test';
import assert from 'node:assert/strict';
import { scoreWave, speedBonus, surplusDamage, WAVE_TIME } from '../src/game/scoring.ts';

test('a faster exact answer earns 10 points per second saved, independent of combo', () => {
  for (const streak of [0, 1, 2, 3, 10]) {
    const fast = scoreWave(12, 12, 9.5, streak, 98);
    const slow = scoreWave(12, 12, 2.5, streak, 98);
    assert.equal(fast.points - slow.points, 70);
    assert.equal(fast.bonus, 95);
    assert.equal(fast.combo, streak + 1);
    assert.equal(fast.shield, 100);
  }
  assert.equal(speedBonus(WAVE_TIME), 120);
  assert.deepEqual(scoreWave(4, 4, 0, 0, 70), { points: 116, bonus: 0, combo: 1, shield: 75 });
});

test('overproducing costs shield, awards nothing and breaks the streak', () => {
  assert.deepEqual(scoreWave(6, 8, 8, 4, 100), { points: 0, bonus: 0, combo: 0, shield: 90 });
  assert.equal(scoreWave(8, 9, 0, 0, 50).shield, 45);
  assert.equal(scoreWave(4, 72, 0, 0, 100).shield, 60);
  assert.equal(scoreWave(4, 72, 0, 0, 20).shield, 0);
  for (let extra = 1; extra <= 68; extra++) {
    assert.equal(31 - scoreWave(4, 4 + extra, 0, 1, 31).shield, surplusDamage(extra, 31));
  }
});

test('short and empty formations keep their usual damage without a speed bonus', () => {
  assert.deepEqual(scoreWave(8, 6, 0, 2, 100), { points: 24, bonus: 0, combo: 0, shield: 84 });
  assert.deepEqual(scoreWave(6, 0, 0, 2, 100), { points: 0, bonus: 0, combo: 0, shield: 77 });
});

test('correcting a wrong answer earns normal points without repairing its shield loss', () => {
  const firstTry = scoreWave(8, 8, 10, 0, 95);
  const retry = scoreWave(8, 8, 10, 0, 95, false);
  assert.deepEqual(retry, { ...firstTry, shield: 95 });
  assert.equal(firstTry.shield, 100);
});
