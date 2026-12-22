import test from 'node:test';
import assert from 'node:assert/strict';
import { answerFeedback, fixedRows, guidedRect, formationIndex, segmentProblem, additionThroughTens, maxChange, limit, durations } from '../src/game/levels.ts';
import { ALL_TARGETS, createWavePlan, createAdvancedWaves, createTargetSequence, VALUE_BUCKETS } from '../src/game/missions.ts';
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
  for (const seconds of Object.values(durations).filter(Boolean)) {
    assert.equal(scoreWave({ target: 6, count: 6, secondsLeft: seconds - 1, combo: 0, shield: 100 }).bonus, (seconds - 1) * 10);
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

test('segment questions widen their range and avoid immediately reversing the same pair', () => {
  let previous;
  for (let wave = 1; wave <= 32; wave++) {
    const problem = segmentProblem(wave, previous);
    const low = Math.min(problem.initial, problem.target);
    const high = Math.max(problem.initial, problem.target);
    if (previous) assert.notEqual(low + ':' + high,
      Math.min(previous.initial, previous.target) + ':' + Math.max(previous.initial, previous.target));
    if (wave <= 4) assert.ok(high < 10 && high - low <= 4);
    else if (wave <= 8) assert.ok(low < 10 && high > 10 && high - low <= 9);
    else if (wave <= 12) assert.ok(low > 10 && low < 20 && high > 20 && high - low >= 8);
    else assert.ok(Math.floor(high / 10) - Math.floor(low / 10) === 2 && high - low >= 14);
    previous = problem;
  }
});

test('drawing from opposite ends of each stage produces different questions', t => {
  const random = t.mock.method(Math, 'random', () => 0);
  const waves = [1, 5, 9, 13];
  const first = waves.map(wave => segmentProblem(wave));
  random.mock.mockImplementation(() => 0.999999);
  const last = waves.map(wave => segmentProblem(wave));
  last.forEach((problem, i) => assert.notDeepEqual(problem, first[i]));
  assert.equal(last.at(-1).target, limit);
});

test('multiplication advances through all groups before staying in the final group', () => {
  const plan = createWavePlan();
  assert.equal(new Set(plan.map(w => w.target)).size, ALL_TARGETS.length);
  assert.deepEqual(plan.map(w => w.bucket),
    VALUE_BUCKETS.flatMap((values, i) => values.map(() => i)));
  const advanced = createAdvancedWaves(plan.length, plan.at(-1).target);
  assert.deepEqual(advanced.map(w => w.target).sort((a, b) => a - b), VALUE_BUCKETS.at(-1));
  assert.notEqual(advanced[0].target, plan.at(-1).target);
  assert.ok(advanced[0].id.startsWith('w31-'));
});

test('breakdowns cross each intervening ten without redundant zero terms', () => {
  assert.equal(additionThroughTens(24, 40), '24 + 6 + 10 = 40');
  assert.equal(additionThroughTens(31, 17), '');
  assert.equal(additionThroughTens(10, 20), '');
  assert.equal(additionThroughTens(8, 13), '8 + 2 + 3 = 13');
});

test('drawing or resizing across the target never reveals a match or a surplus', () => {
  for (const target of ALL_TARGETS) {
    for (let rows = 2; rows <= 8; rows++) {
      for (let cols = 2; cols <= 9; cols++) {
        assert.deepEqual(answerFeedback(rows * cols, target, 'drawing'), {
          visibleCount: '?', comparisonTarget: null, exact: false, extra: 0,
        });
      }
    }
  }
});

test('a wrong multiplication shows the chosen product without revealing the correct boundary', () => {
  for (const count of [6, 12, 27]) {
    assert.deepEqual(answerFeedback(count, 9, 'choosing'), {
      visibleCount: String(count), comparisonTarget: null, exact: false, extra: 0,
    });
  }
  assert.equal(answerFeedback(9, 9, 'locked').exact, true);
  const expired = answerFeedback(12, 9, 'locked');
  assert.equal(expired.comparisonTarget, 9);
  assert.equal(expired.extra, 3);
});

test('addition and subtraction show only the attempted quantity until the wave locks', () => {
  for (const [initial, target] of [[8, 13], [31, 17]]) {
    const sign = Math.sign(target - initial);
    for (let amount = 0; amount <= maxChange; amount++) {
      const current = initial + amount * sign;
      assert.deepEqual(answerFeedback(current, target, 'choosing'), {
        visibleCount: String(current), comparisonTarget: null, exact: false, extra: 0,
      });
    }
    assert.equal(answerFeedback(target, target, 'locked').exact, true);
    assert.equal(answerFeedback(target + 2, target, 'locked').extra, 2);
  }
});

test('team proposals cannot trigger a comparison before distribution', () => {
  for (const count of [0, 3, 6, 24]) {
    const view = answerFeedback(count, 6, 'choosing');
    assert.equal(view.comparisonTarget, null);
    assert.equal(view.exact, false);
    assert.equal(view.extra, 0);
  }
  assert.equal(answerFeedback(6, 6, 'locked').exact, true);
});

test('the target sequence postpones a target that a review has just used', () => {
  for (let i = 0; i < 50; i++) {
    const targetAt = createTargetSequence();
    const seen = [];
    let previous;
    for (let step = 1; step <= ALL_TARGETS.length; step++) {
      // The worst case: a review before every other step plays the planned target.
      if (step % 2) previous = targetAt(step);
      const target = targetAt(step, previous);
      assert.notEqual(target, previous);
      seen.push(target);
      previous = target;
    }
    assert.ok(seen.every(target => ALL_TARGETS.includes(target)));
    assert.ok(new Set(seen).size >= ALL_TARGETS.length - 1);
  }
});
