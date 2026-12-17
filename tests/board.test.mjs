import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MAX_COLS, MAX_ROWS, CELL_SIZE, GRID_FAR_Z, GRID_ORIGIN_X, PAD_CENTER_X, PAD_CENTER_Z,
  cellAt, isFormation, rectFromAnchor, resizeFromCorner, cornerCell,
} from '../src/game/board.ts';

const firstX = GRID_ORIGIN_X + PAD_CENTER_X;
const firstZ = GRID_FAR_Z + PAD_CENTER_Z;
const lastX = firstX + (MAX_COLS - 1) * CELL_SIZE;
const lastZ = firstZ + (MAX_ROWS - 1) * CELL_SIZE;

test('all 72 cell centers map to their own row and column', () => {
  for (let row = 0; row < MAX_ROWS; row++) {
    for (let col = 0; col < MAX_COLS; col++) {
      assert.deepEqual(cellAt(firstX + col * CELL_SIZE, firstZ + row * CELL_SIZE, false), { row, col });
    }
  }
});

test('a pointer outside cannot start a formation, but an active drag reaches each edge', () => {
  for (const [x, z, row, col] of [
    [firstX - 1, firstZ, 0, 0],
    [lastX + 1, firstZ, 0, 8],
    [firstX, firstZ - 1, 0, 0],
    [lastX, lastZ + 1, 7, 8],
    [firstX - 10, lastZ + 10, 7, 0],
  ]) {
    assert.equal(cellAt(x, z, false), null);
    assert.deepEqual(cellAt(x, z, true), { row, col });
  }
});

test('a point or line remains a preview, including after collapsing a rectangle', () => {
  const anchor = { row: 3, col: 5 };
  for (const [row, col, rows, cols, valid] of [
    [3, 5, 1, 1, false],
    [3, 2, 1, 4, false],
    [2, 2, 2, 4, true],
    [2, 5, 2, 1, false],
    [4, 6, 2, 2, true],
  ]) {
    const rect = rectFromAnchor(anchor, { row, col });
    assert.equal(rect.rows, rows);
    assert.equal(rect.cols, cols);
    assert.equal(isFormation(rect), valid);
  }
});

test('drawing corner to corner in any direction fills the entire board', () => {
  for (const row of [0, 7]) {
    for (const col of [0, 8]) {
      const selection = rectFromAnchor({ row, col }, { row: 7 - row, col: 8 - col });
      assert.deepEqual(selection, { startRow: 0, startCol: 0, rows: 8, cols: 9 });
    }
  }
});

test('all four corners can shrink and expand without shifting the opposite cell', () => {
  const rect = { startRow: 2, startCol: 2, rows: 4, cols: 4 };
  for (const [corner, fixed, row, col] of [
    ['nw', 'se', 0, 0],
    ['ne', 'sw', 0, 8],
    ['sw', 'ne', 7, 0],
    ['se', 'nw', 7, 8],
  ]) {
    const anchor = cornerCell(rect, fixed);
    const expanded = resizeFromCorner(rect, corner, { row, col });
    assert.deepEqual(expanded, rectFromAnchor(anchor, { row, col }));
    const smallest = resizeFromCorner(expanded, corner, anchor);
    assert.deepEqual(cornerCell(smallest, fixed), anchor);
    assert.equal(smallest.rows, 2);
    assert.equal(smallest.cols, 2);
    assert.deepEqual(resizeFromCorner(smallest, corner, cornerCell(rect, corner)), rect);
  }
});

test('resizing past the opposite corner cannot invert or erase the rectangle', () => {
  const rect = { startRow: 1, startCol: 2, rows: 3, cols: 4 };
  assert.deepEqual(resizeFromCorner(rect, 'nw', { row: 7, col: 8 }),
    { startRow: 2, startCol: 4, rows: 2, cols: 2 });
});
