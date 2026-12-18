import test from 'node:test';
import assert from 'node:assert/strict';
import { fixedRows, guidedRect, formationIndex, segmentProblem, throughTens, maxChange, limit, durations } from '../src/game/levels.ts';
import { ALL_TARGETS } from '../src/game/missions.ts';
import { scoreWave } from '../src/game/scoring.ts';

test('every guided problem can be solved from the bottom left within the board', () => {
  for (const n of ALL_TARGETS) {
    const rows = fixedRows(n);
    const rect = guidedRect(rows, n / rows);
    assert.ok(Number.isInteger(rect.cols) && rect.cols >= 2 && rect.cols <= 9);
    assert.ok(rect.startRow >= 0 && rect.startRow + rows === 8 && rows >= 2);
    assert.equal(rect.startCol, 0);
  }
  assert.throws(() => fixedRows(17));
});

test('segment problems alternate signs and stay reachable with two rows of ten', () => {
  for (let wave = 1; wave <= 100; wave++) {
    const { initial, target } = segmentProblem(wave);
    assert.ok(initial >= 1 && initial <= limit && target >= 1 && target <= limit);
    assert.ok(Math.abs(target - initial) <= maxChange);
    assert.ok(wave % 2 ? target > initial : target < initial);
  }
});

test('time bonus includes all remaining seconds on longer difficulties', () => {
  for (const seconds of Object.values(durations)) {
    assert.equal(scoreWave(6, 6, seconds - 1, 0, 100).bonus, (seconds - 1) * 10);
  }
});

test('guided surplus fills the fourth column when 3 × 4 defends against nine', () => {
  const surplus = [];
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 4; col++) {
      if (formationIndex(row, col, 3, 4, true) >= 9) surplus.push([row, col]);
      assert.equal(formationIndex(row, col, 3, 4, false), row * 4 + col);
    }
  }
  assert.deepEqual(surplus, [[0, 3], [1, 3], [2, 3]]);
});

test('higher waves use all four tens and both rows of selectable units', () => {
  const problems = Array.from({ length: 8 }, (_, i) => segmentProblem(i + 1));
  assert.ok(problems.some(p => p.target === 40));
  assert.ok(problems.some(p => p.initial - p.target === 20));
  assert.ok(problems.some(p => p.target - p.initial > 10));
});

test('breakdowns cross each intervening ten without redundant zero terms', () => {
  assert.equal(throughTens(24, 40), '24 + 6 + 10 = 40');
  assert.equal(throughTens(36, 16), '36 − 6 − 10 − 4 = 16');
  assert.equal(throughTens(10, 20), '');
  assert.equal(throughTens(8, 13), '8 + 2 + 3 = 13');
});
