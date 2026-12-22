import test from 'node:test';
import assert from 'node:assert/strict';
import { exerciseKey } from '../src/game/exercise.ts';
import { ReviewQueue, REVIEW_DELAY } from '../src/game/review.ts';
import { Run } from '../src/game/run.ts';
import { missions } from '../src/missions/index.ts';

// Mission factories need a page, but the regular exercises can be drawn without one.
const element = () => new Proxy(function () {}, {
  get: (_, key) => key === Symbol.toPrimitive ? () => '' : element(), apply: () => element(), set: () => true,
});
globalThis.document = { getElementById: element, querySelector: element, createElement: element, body: element() };
const stubs = { ctx: element(), handles: element(), stage: element(), timeline: element() };
const instances = Object.fromEntries(Object.entries(missions).map(([mode, mission]) => [mode, mission.create(stubs)]));

const simple = target => ({ mode: 'free', target });
const regular = () => ({ next: step => simple(1000 + step) });
const answer = (run, right) => run.resolve(right ? run.exercise.target : 0, 5);

test('a wrong answer resets the combo at once and a corrected one starts a new streak', () => {
  const run = new Run(regular());
  for (let i = 0; i < 3; i++) {
    run.nextWave();
    answer(run, true);
  }
  assert.equal(run.combo, 3);
  run.nextWave();
  assert.equal(run.wrongAnswer(), 5);
  assert.equal(run.combo, 0);
  assert.equal(run.shield, 95);
  answer(run, true);
  assert.equal(run.combo, 1);
  assert.equal(run.bestCombo, 3);
  assert.equal(run.perfectWaves, 3);
  assert.equal(run.shield, 95);
  assert.equal(run.survived, 4);
});

test('each wave reports one result, however many mistakes it had', () => {
  const answers = [];
  const run = new Run({ ...regular(), onAnswer: (exercise, firstTry) => answers.push([exercise.target, firstTry]) });
  run.nextWave();
  run.wrongAnswer();
  run.wrongAnswer();
  answer(run, false);
  run.nextWave();
  answer(run, true);
  assert.deepEqual(answers, [[1001, false], [1002, true]]);
  assert.deepEqual(run.missedExercises, [simple(1001)]);
});

test('the lost wave is not survived', () => {
  const run = new Run(regular());
  for (let i = 0; i < 4 && run.shield; i++) {
    run.nextWave();
    run.resolve(0, 0);
  }
  assert.equal(run.wave, 3);
  assert.equal(run.shield, 0);
  assert.equal(run.survived, 2);
});

test('a missed exercise returns three waves later and leaves after a first-try answer', () => {
  const run = new Run(regular());
  const played = [];
  for (let wave = 1; wave <= 12; wave++) {
    run.nextWave();
    played.push(run.exercise.target);
    assert.equal(run.reviewing, wave === 5 || wave === 8);
    // Missed on waves 2 and 5, answered on wave 8.
    if (wave === 2 || wave === 5) run.wrongAnswer();
    answer(run, true);
  }
  assert.equal(REVIEW_DELAY, 3);
  // Reviews are inserted: no regular step is skipped or repeated.
  assert.deepEqual(played, [1001, 1002, 1003, 1004, 1002, 1005, 1006, 1002, 1007, 1008, 1009, 1010]);
});

test('weak exercises are planted around waves 4, 7 and 10 without duplicates', () => {
  const run = new Run({ ...regular(), weak: [simple(7), simple(7), simple(8), simple(9), simple(10)] });
  const reviews = [];
  for (let wave = 1; wave <= 15; wave++) {
    run.nextWave();
    if (run.reviewing) reviews.push([wave, run.exercise.target]);
    answer(run, true);
  }
  assert.deepEqual(reviews, [[4, 7], [7, 8], [10, 9]]);
});

test('an exercise missed in this run comes before a planted one due on the same wave', () => {
  const queue = new ReviewQueue([simple(8)]);
  queue.record(1, simple(6), false);
  assert.deepEqual(queue.due(4, { exercise: simple(5), reviewing: false }), simple(6));
  assert.deepEqual(queue.due(4, { exercise: simple(6), reviewing: false }), simple(8));
  assert.equal(queue.due(4, { exercise: simple(5), reviewing: true }), null);
});

test('missed exercises are listed once, most recent first', () => {
  const queue = new ReviewQueue();
  for (const [wave, target] of [[1, 4], [2, 6], [3, 8], [4, 4]]) queue.record(wave, simple(target), false);
  assert.deepEqual(queue.missed.map(e => e.target), [4, 8, 6]);
});

for (const mode of Object.keys(missions)) {
  test(`${mode}: a child who misses everything still progresses, without repeats in a row`, () => {
    for (let round = 0; round < 20; round++) {
      const steps = [];
      const weak = [];
      for (let step = 1; weak.length < 3; step++) weak.push(instances[mode].next(step, weak.at(-1)));
      const run = new Run({
        weak,
        next(step, previous) {
          steps.push(step);
          return instances[mode].next(step, previous);
        },
      });
      let last, reviewing = false, reviews = 0;
      for (let wave = 1; wave <= 80; wave++) {
        run.nextWave();
        const key = exerciseKey(run.exercise);
        assert.notEqual(key, last);
        assert.ok(!(reviewing && run.reviewing));
        assert.ok(missions[mode].parse(run.exercise), `unplayable ${key}`);
        run.resolve(run.exercise.target + 1, 0);
        run.shield = 100;
        last = key;
        reviewing = run.reviewing;
        reviews += Number(reviewing);
      }
      assert.deepEqual(steps, steps.map((_, i) => i + 1));
      assert.ok(steps.length >= 40 && reviews >= 30);
    }
  });
}

test('regular additions and subtractions keep alternating around reviews', () => {
  const run = new Run({ next: (step, previous) => instances.segments.next(step, previous) });
  const signs = [];
  for (let wave = 1; wave <= 30; wave++) {
    run.nextWave();
    const { initial, target } = run.exercise;
    if (!run.reviewing) signs.push(Math.sign(target - initial));
    if (wave % 4 === 0) run.wrongAnswer();
    answer(run, true);
  }
  assert.ok(signs.length < 30);
  assert.deepEqual(signs, signs.map((_, i) => i % 2 ? -1 : 1));
});
