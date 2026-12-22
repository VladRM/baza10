import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { exerciseKey } from '../src/game/exercise.ts';
import { ALL_TARGETS } from '../src/game/missions.ts';
import { durations } from '../src/game/levels.ts';
import { missions } from '../src/missions/index.ts';

test('the menu offers exactly the registered missions and times', () => {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const values = name => [...html.matchAll(new RegExp(`name="${name}" value="(\\w+)"`, 'g'))].map(match => match[1]);
  assert.deepEqual(values('mode'), Object.keys(missions));
  assert.deepEqual(values('time'), Object.keys(durations));
});

test('questions hide the answer and solutions show it', () => {
  const cases = [
    [{ mode: 'segments', initial: 20, target: 40 }, '20 + 20', '20 + 20 = 40'],
    [{ mode: 'segments', initial: 35, target: 20 }, '35 − 15', '35 − 15 = 20'],
    [{ mode: 'guided', rows: 6, target: 42 }, '6 × 7', '6 × 7 = 42'],
    [{ mode: 'free', target: 42 }, '42', '6 × 7 = 42'],
    [{ mode: 'division', teams: 3, target: 18 }, '18 : 3', '18 : 3 = 6'],
  ];
  for (const [exercise, question, solution] of cases) {
    const { parse, question: ask, solution: solve } = missions[exercise.mode];
    assert.deepEqual(parse(exercise), exercise);
    assert.equal(ask(exercise), question);
    assert.equal(solve(exercise), solution);
  }
});

test('every free multiplication target has a solution on the board', () => {
  for (const target of ALL_TARGETS) {
    const [rows, cols, result] = missions.free.solution({ mode: 'free', target }).match(/\d+/g).map(Number);
    assert.equal(rows * cols, result);
    assert.ok(result === target && rows >= 2 && rows <= 8 && cols >= 2 && cols <= 9);
  }
});

test('exercises that do not fit on the board are rejected', () => {
  const invalid = {
    segments: [{}, { initial: 10, target: 10 }, { initial: 5, target: 41 }, { initial: 1, target: 30 }, { initial: 0, target: 4 },
      { initial: '5', target: 8 }, { initial: 2.5, target: 5 }],
    guided: [{}, { rows: 1, target: 5 }, { rows: 9, target: 18 }, { rows: 4, target: 10 }, { rows: 2, target: 20 }, { rows: 2, target: Infinity }],
    free: [{}, { target: 7 }, { target: 81 }, { target: '12' }, { target: null }],
    division: [{}, { teams: 6, target: 12 }, { teams: 0, target: 0 }, { teams: 5, target: 45 }, { teams: 4, target: 10 }, { teams: 3, target: 3 }],
  };
  for (const [mode, items] of Object.entries(invalid)) {
    for (const item of items) assert.equal(missions[mode].parse(item), null, `${mode} ${JSON.stringify(item)}`);
  }
});

test('keys ignore property order and separate missions', () => {
  assert.equal(exerciseKey({ target: 40, initial: 20, mode: 'segments' }), exerciseKey({ mode: 'segments', initial: 20, target: 40 }));
  assert.notEqual(exerciseKey({ mode: 'guided', rows: 3, target: 18 }), exerciseKey({ mode: 'division', teams: 3, target: 18 }));
  assert.notEqual(exerciseKey({ mode: 'segments', initial: 20, target: 40 }), exerciseKey({ mode: 'segments', initial: 40, target: 20 }));
});
