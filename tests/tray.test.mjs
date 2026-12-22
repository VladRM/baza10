import test from 'node:test';
import assert from 'node:assert/strict';
import { CANCEL_MARGIN, unitAt } from '../src/game/tray.ts';

// Two rows of ten 27x29 buttons with 5 px column gaps and a 10 px row gap.
const rects = Array.from({ length: 20 }, (_, i) => {
  const left = (i % 10) * 32;
  const top = Math.floor(i / 10) * 39;
  return { left, top, right: left + 27, bottom: top + 29 };
});
const centre = i => [rects[i].left + 13.5, rects[i].top + 14.5];

test('every button centre maps to its own unit', () => {
  for (let i = 0; i < 20; i++) assert.equal(unitAt(...centre(i), rects), i + 1);
});

test('gaps resolve to the nearest unit', () => {
  assert.equal(unitAt(29, 10, rects), 1);
  assert.equal(unitAt(30, 10, rects), 2);
  assert.equal(unitAt(13, 33, rects), 1);
  assert.equal(unitAt(13, 36, rects), 11);
  assert.equal(unitAt(29, 34, rects), 1);
});

test('edges stay inside the tray', () => {
  assert.equal(unitAt(0, 0, rects), 1);
  assert.equal(unitAt(rects[9].right, rects[9].top, rects), 10);
  assert.equal(unitAt(rects[19].right, rects[19].bottom, rects), 20);
  assert.equal(unitAt(0, rects[10].bottom, rects), 11);
});

test('outside the tray within the margin still resolves to the nearest unit', () => {
  assert.equal(unitAt(-CANCEL_MARGIN, 10, rects), 1);
  assert.equal(unitAt(rects[19].right + CANCEL_MARGIN, 60, rects), 20);
  assert.equal(unitAt(rects[4].left + 5, -CANCEL_MARGIN, rects), 5);
  assert.equal(unitAt(rects[14].left + 5, rects[14].bottom + CANCEL_MARGIN, rects), 15);
});

test('beyond the cancel margin there is no unit', () => {
  assert.equal(unitAt(-CANCEL_MARGIN - 1, 10, rects), null);
  assert.equal(unitAt(100, rects[19].bottom + CANCEL_MARGIN + 1, rects), null);
  assert.equal(unitAt(100, -CANCEL_MARGIN - 1, rects), null);
  assert.equal(unitAt(-20, -20, rects), null);
});

test('a custom margin and empty rects are respected', () => {
  assert.equal(unitAt(-10, 10, rects, 5), null);
  assert.equal(unitAt(-5, 10, rects, 5), 1);
  assert.equal(unitAt(0, 0, []), null);
});
