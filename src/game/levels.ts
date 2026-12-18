import { MAX_COLS, MAX_ROWS } from './board.ts';

export type Mode = 'guided' | 'free' | 'segments';
export const durations = { easy: 30, medium: 15, hard: 10 };
export const limit = 40;
export const maxChange = 20;

// Each row is a ten, split into two groups of five.
export function framePosition(index: number) {
  const col = index % 10;
  return { col: col * 0.89 + (col < 5 ? 0.45 : 0.54), row: Math.floor(index / 10) + 0.5 };
}

// Split at each intervening ten, in the direction of the operation.
export function throughTens(start: number, end: number) {
  const direction = Math.sign(end - start);
  const steps = [];
  let previous = start;
  for (let n = start + direction; n !== end; n += direction) {
    if (n % 10 === 0) {
      steps.push(Math.abs(n - previous));
      previous = n;
    }
  }
  if (!steps.length) return '';
  steps.push(Math.abs(end - previous));
  return [start, ...steps].join(direction > 0 ? ' + ' : ' − ') + ' = ' + end;
}

export function formationIndex(row: number, col: number, rows: number, cols: number, guided: boolean) {
  return guided ? col * rows + row : row * cols + col;
}

export function fixedRows(target: number) {
  const valid = Array.from({ length: MAX_ROWS - 1 }, (_, i) => i + 2)
    .filter(r => target % r === 0 && target / r >= 2 && target / r <= MAX_COLS);
  if (!valid.length) throw new Error('Unreachable target');
  return valid[Math.floor(Math.random() * valid.length)];
}

export function guidedRect(rows: number, cols: number) {
  return { startRow: MAX_ROWS - rows, startCol: 0, rows, cols };
}

// Start with groups of five, then practise making and breaking a ten.
export function segmentProblem(wave: number) {
  if (wave === 1) return { initial: 5, target: 8 };
  if (wave === 2) return { initial: 9, target: 5 };
  if (wave === 3) return { initial: 8, target: 13 };
  if (wave === 4) return { initial: 14, target: 8 };
  if (wave === 5) return { initial: 12, target: 25 };
  if (wave === 6) return { initial: 27, target: 15 };
  if (wave === 7) return { initial: 24, target: 40 };
  if (wave === 8) return { initial: 36, target: 16 };
  const change = 2 + Math.floor(Math.random() * (maxChange - 1));
  const low = 2 + Math.floor(Math.random() * (limit - change - 1));
  return wave % 2 ? { initial: low, target: low + change } : { initial: low + change, target: low };
}
