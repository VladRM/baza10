export const MAX_ROWS = 8;
export const MAX_COLS = 9;
export const CELL_SIZE = 1;
export const PAD_CENTER_X = 0;
export const PAD_CENTER_Z = 3.4;
export const GRID_ORIGIN_X = -((MAX_COLS - 1) * CELL_SIZE) / 2;
export const GRID_FAR_Z = -((MAX_ROWS - 1) * CELL_SIZE) / 2;
export const PAD_Y = 0.22;

export type PadCell = { row: number; col: number };
export type Selection = { startRow: number; startCol: number; rows: number; cols: number };

export function rectFromAnchor(anchor: PadCell, cell: PadCell): Selection {
  return {
    startRow: Math.min(anchor.row, cell.row),
    startCol: Math.min(anchor.col, cell.col),
    rows: Math.abs(anchor.row - cell.row) + 1,
    cols: Math.abs(anchor.col - cell.col) + 1,
  };
}

export function isFormation(rect: Selection) {
  return rect.rows >= 2 && rect.cols >= 2;
}

// Only an established drag can continue beyond the board.
export function cellAt(x: number, z: number, dragging: boolean): PadCell | null {
  const col = Math.round((x - PAD_CENTER_X - GRID_ORIGIN_X) / CELL_SIZE);
  const row = Math.round((z - PAD_CENTER_Z - GRID_FAR_Z) / CELL_SIZE);
  if (!dragging && (col < 0 || col >= MAX_COLS || row < 0 || row >= MAX_ROWS)) return null;
  return {
    row: Math.max(0, Math.min(row, MAX_ROWS - 1)),
    col: Math.max(0, Math.min(col, MAX_COLS - 1)),
  };
}

// World position of a cell's center on the board plane.
export function cellCenter(row: number, col: number) {
  return { x: PAD_CENTER_X + GRID_ORIGIN_X + col * CELL_SIZE, z: PAD_CENTER_Z + GRID_FAR_Z + row * CELL_SIZE };
}

export type Corner = 'nw' | 'ne' | 'se' | 'sw';
export const corners: Corner[] = ['nw', 'ne', 'se', 'sw'];

export function cornerCell(rect: Selection, corner: Corner): PadCell {
  return {
    row: rect.startRow + (corner[0] === 'n' ? 0 : rect.rows - 1),
    col: rect.startCol + (corner[1] === 'w' ? 0 : rect.cols - 1),
  };
}

// The opposite corner stays fixed. A resize never destroys the last valid 2×2.
export function resizeFromCorner(rect: Selection, corner: Corner, cell: PadCell): Selection {
  const opposite = cornerCell(rect, corners[(corners.indexOf(corner) + 2) % 4]);
  return rectFromAnchor(opposite, {
    row: corner[0] === 'n' ? Math.min(cell.row, opposite.row - 1) : Math.max(cell.row, opposite.row + 1),
    col: corner[1] === 'w' ? Math.min(cell.col, opposite.col - 1) : Math.max(cell.col, opposite.col + 1),
  });
}
