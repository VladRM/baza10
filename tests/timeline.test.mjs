import test from 'node:test';
import assert from 'node:assert/strict';
import { IMPACT_MS, RESOLVE_MS } from '../src/game/attack.ts';
import { Timeline } from '../src/game/timeline.ts';

test('launch, collision and resolution only progress with game time', () => {
  const clock = new Timeline();
  const events = [];
  clock.after(420, () => {
    events.push('launch');
    clock.after(IMPACT_MS, () => events.push('collision'));
    clock.after(RESOLVE_MS, () => events.push('resolution'));
  });
  clock.advance(419);
  assert.deepEqual(events, []);
  clock.advance(1);
  clock.advance(IMPACT_MS - 1);
  assert.deepEqual(events, ['launch']);
  clock.advance(1);
  assert.deepEqual(events, ['launch', 'collision']);
  clock.clear();
  clock.advance(3000);
  assert.deepEqual(events, ['launch', 'collision']);
});

test('a canceled auto-send does not fire during the next wave', () => {
  const clock = new Timeline();
  const id = clock.after(420, () => assert.fail('stale auto-send'));
  clock.cancel(id);
  clock.advance(500);
});
