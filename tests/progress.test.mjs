import test from 'node:test';
import assert from 'node:assert/strict';
import { createProgress, MAX_WEAK, PROGRESS_KEY } from '../src/game/progress.ts';
import { missions } from '../src/missions/index.ts';

function memory(value = null) {
  return {
    value,
    getItem(key) { assert.equal(key, PROGRESS_KEY); return this.value; },
    setItem(key, next) { assert.equal(key, PROGRESS_KEY); this.value = next; },
  };
}
const open = store => createProgress(() => store, missions);
const free = target => ({ mode: 'free', target });

test('records are kept per mission and time, and survive a reload', () => {
  const store = memory();
  const progress = open(store);
  progress.saveBest('free', 'medium', { score: 500, wave: 4 });
  progress.saveBest('free', 'medium', { score: 300, wave: 6 });
  progress.saveBest('free', 'none', { score: 90, wave: 1 });
  const reloaded = open(store);
  assert.deepEqual(reloaded.best('free', 'medium'), { score: 500, wave: 6 });
  assert.deepEqual(reloaded.best('free', 'none'), { score: 90, wave: 1 });
  assert.equal(reloaded.best('free', 'easy'), null);
  assert.equal(reloaded.best('guided', 'medium'), null);
});

test('an empty run does not create a record', () => {
  const store = memory();
  open(store).saveBest('free', 'medium', { score: 0, wave: 0 });
  assert.equal(store.value, null);
});

test('misses add up and first-try answers remove them again', () => {
  const store = memory();
  const progress = open(store);
  progress.recordAnswer(free(42), true);
  assert.deepEqual(progress.weakest('free', 3), []);
  for (const target of [42, 42, 18]) progress.recordAnswer(free(target), false);
  assert.deepEqual(open(store).weakest('free', 3), [free(42), free(18)]);
  progress.recordAnswer(free(42), true);
  progress.recordAnswer(free(18), true);
  assert.deepEqual(open(store).weakest('free', 3), [free(42)]);
  progress.recordAnswer(free(42), true);
  assert.deepEqual(open(store).weakest('free', 3), []);
});

test('the weakest entry makes room for a new one at the limit', () => {
  const progress = open(memory());
  const targets = [4, 6, 8, 9, 10, 12, 14, 15, 16, 18, 20, 21];
  for (const target of targets) {
    progress.recordAnswer(free(target), false);
    if (target !== 9) progress.recordAnswer(free(target), false);
  }
  progress.recordAnswer(free(24), false);
  const kept = progress.weakest('free', 99).map(e => e.target);
  assert.equal(kept.length, MAX_WEAK);
  assert.ok(kept.includes(24) && !kept.includes(9));
});

test('missing, corrupt or misshapen storage starts empty and can be written again', () => {
  const broken = [null, '', '{', 'null', '7', '"text"', '[]', '{}', '{"version":2,"best":{"free":{"medium":{"score":9,"wave":9}}}}',
    '{"version":1}', '{"version":1,"best":7,"weak":[]}', '{"version":1,"best":{"free":null},"weak":{"free":{}}}',
    '{"version":1,"best":{"free":{"medium":{"score":"9","wave":1}}},"weak":{"free":[null,4,[],{"exercise":null,"misses":1}]}}',
    '{"version":1,"best":{"free":{"medium":{"score":-4,"wave":1e999}}}}'];
  for (const value of broken) {
    const store = memory(value);
    const progress = open(store);
    assert.equal(progress.best('free', 'medium'), null, value);
    assert.deepEqual(progress.weakest('free', 3), [], value);
    progress.recordAnswer(free(12), false);
    progress.saveBest('free', 'medium', { score: 10, wave: 1 });
    assert.deepEqual(open(store).weakest('free', 3), [free(12)]);
    assert.equal(open(store).best('free', 'medium').score, 10);
  }
});

test('valid saved exercises are kept when others cannot be played', () => {
  const store = memory(JSON.stringify({ version: 1, weak: { free: [
    { exercise: free(7), misses: 9 }, { exercise: free(12), misses: 0 }, { exercise: { ...free(20), extra: 1 }, misses: 2 },
    { exercise: { target: 36 }, misses: 1 }, { exercise: free(20), misses: 3 },
  ] } }));
  assert.deepEqual(open(store).weakest('free', 9), [free(20), free(36)]);
});

test('blocked storage keeps progress for the session', () => {
  const denied = () => { throw new DOMException('denied', 'SecurityError'); };
  for (const source of [denied, () => ({ getItem: denied, setItem: denied })]) {
    const progress = createProgress(source, missions);
    progress.saveBest('division', 'hard', { score: 200, wave: 2 });
    progress.recordAnswer(free(12), false);
    assert.deepEqual(progress.best('division', 'hard'), { score: 200, wave: 2 });
    assert.deepEqual(progress.weakest('free', 3), [free(12)]);
  }
});
