import test from 'node:test';
import assert from 'node:assert/strict';
import { approachProgress, approachZ, waveProgress, ALIEN_STOP_Z } from '../src/game/approach.ts';

test('the front rank reaches the defense line at the same time on every screen', () => {
  for (const spawn of [-5.5, -12, -20]) {
    for (const depth of [1.15, 3]) {
      const front = time => approachZ(spawn, depth, approachProgress(1, time)) + depth;
      assert.equal(front(0), spawn + depth);
      assert.ok(front(0) < front(5) && front(5) < front(11));
      assert.ok(front(11) < ALIEN_STOP_Z);
      assert.ok(Math.abs(front(11.22) - ALIEN_STOP_Z) < 1e-10);
      assert.equal(front(12), front(11.22));
    }
  }
});

test('resizing preserves progress, including the faster approach in later waves', () => {
  const progress = approachProgress(30, 4.65);
  assert.equal(progress, 0.5);
  assert.ok(progress > approachProgress(1, 4.65));
  const displacement = approachZ(-18, 3, progress) - approachZ(-10, 3, progress);
  assert.ok(Math.abs(displacement + 4) < 1e-10);
  assert.equal(approachProgress(30, 9.3), 1);
});

test('timed waves cover the same lane at every speed', () => {
  for (const duration of [30, 15, 10]) {
    assert.equal(waveProgress(1, 0, duration), 0);
    assert.equal(waveProgress(1, duration, duration), 1);
  }
});

test('without a timer the aliens drift halfway and hover there', () => {
  let previous = 0;
  for (let second = 1; second <= 12; second++) {
    const progress = waveProgress(5, second, null);
    assert.ok(progress > previous && progress <= 0.5);
    previous = progress;
  }
  assert.equal(previous, 0.5);
  assert.equal(waveProgress(5, 3600, null), 0.5);
  assert.equal(waveProgress(5, 0, null), 0);
});
