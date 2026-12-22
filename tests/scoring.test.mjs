import test from 'node:test';
import assert from 'node:assert/strict';
import { MAX_WAVE_DAMAGE, scoreWave, speedBonus, waveDamage, WAVE_TIME } from '../src/game/scoring.ts';
import { ALL_TARGETS } from '../src/game/missions.ts';
import { maxTeams, maxTeamSize } from '../src/game/division.ts';
import { limit, maxChange } from '../src/game/levels.ts';

const score = (target, count, secondsLeft, combo, shield, options) =>
  scoreWave({ target, count, secondsLeft, combo, shield, ...options });

test('a faster exact answer earns 10 points per second saved, independent of combo', () => {
  for (const streak of [0, 1, 2, 3, 10]) {
    const fast = score(12, 12, 9.5, streak, 98);
    const slow = score(12, 12, 2.5, streak, 98);
    assert.equal(fast.points - slow.points, 70);
    assert.equal(fast.bonus, 95);
    assert.equal(fast.combo, streak + 1);
    assert.equal(fast.shield, 100);
  }
  assert.equal(speedBonus(WAVE_TIME), 120);
  assert.deepEqual(score(4, 4, 0, 0, 70), { points: 116, bonus: 0, combo: 1, shield: 75 });
});

test('an exact answer without a timer earns the base points only', () => {
  assert.equal(speedBonus(null), 0);
  assert.deepEqual(score(4, 4, null, 0, 70), { points: 116, bonus: 0, combo: 1, shield: 75 });
});

test('overproducing costs shield, awards nothing and breaks the streak', () => {
  assert.deepEqual(score(6, 8, 0, 4, 100, { partialCredit: true }), { points: 0, bonus: 0, combo: 0, shield: 90 });
  assert.equal(score(8, 9, 0, 0, 50).shield, 45);
  assert.equal(score(4, 72, 0, 0, 100).shield, 60);
  assert.equal(score(4, 72, 0, 0, 20).shield, 0);
});

test('small shortages and empty formations keep their damage', () => {
  assert.deepEqual(score(8, 6, 0, 2, 100, { partialCredit: true }), { points: 24, bonus: 0, combo: 0, shield: 84 });
  assert.deepEqual(score(6, 0, 0, 2, 100, { partialCredit: true }), { points: 0, bonus: 0, combo: 0, shield: 77 });
});

test('no single wave costs more than the cap, for every reachable target in every mission', () => {
  const check = (target, count) => {
    const damage = waveDamage(target, count);
    assert.ok(damage > 0 && damage <= MAX_WAVE_DAMAGE, `${count} robots for ${target}: ${damage}`);
    assert.equal(score(target, count, 0, 3, 100).shield, 100 - damage);
    assert.ok(score(target, count, 0, 3, MAX_WAVE_DAMAGE + 1).shield >= 1);
  };
  assert.equal(MAX_WAVE_DAMAGE, 40);
  // Free and guided multiplication: every formation on the 8 × 9 board, and none.
  for (const target of ALL_TARGETS) {
    check(target, 0);
    for (let rows = 2; rows <= 8; rows++) {
      for (let cols = 2; cols <= 9; cols++) if (rows * cols !== target) check(target, rows * cols);
    }
  }
  // Addition and subtraction: any quantity the tray can produce.
  for (let initial = 1; initial <= limit; initial++) {
    for (let target = 1; target <= limit; target++) {
      if (target === initial || Math.abs(target - initial) > maxChange) continue;
      for (let count = 1; count <= limit; count++) if (count !== target) check(target, count);
    }
  }
  // Division never sends robots on timeout.
  for (let teams = 2; teams <= maxTeams; teams++) {
    for (let size = 2; size <= maxTeamSize; size++) check(teams * size, 0);
  }
});

test('only robots placed by the child earn points on timeout', () => {
  assert.equal(score(40, 20, 0, 0, 100).points, 0);
  assert.equal(score(40, 20, 0, 0, 100, { partialCredit: true }).points, 80);
  assert.equal(score(40, 0, 0, 0, 100, { partialCredit: true }).points, 0);
});

test('correcting a wrong answer earns normal points without repairing its shield loss', () => {
  const firstTry = score(8, 8, 10, 0, 95);
  const retry = score(8, 8, 10, 0, 95, { firstTry: false });
  assert.deepEqual(retry, { ...firstTry, shield: 95 });
  assert.equal(firstTry.shield, 100);
});
