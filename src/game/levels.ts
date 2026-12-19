import { MAX_COLS, MAX_ROWS } from './board.ts';

export type Mode = 'guided' | 'free' | 'segments' | 'division';
export const durations = { easy: 30, medium: 15, hard: 10 };
export const limit = 40;
export const maxChange = 20;

// Each row is a ten, split into two groups of five.
export function framePosition(index: number) {
  const col = index % 10;
  return { col: col * 0.89 + (col < 5 ? 0.45 : 0.54), row: Math.floor(index / 10) + 0.5 };
}

// Show the additions needed to build each ten.
export function additionThroughTens(start: number, end: number) {
  const firstTen = (Math.floor(start / 10) + 1) * 10;
  if (end <= firstTen) return '';

  const steps = [];
  let previous = start;
  for (let ten = firstTen; ten < end; ten += 10) {
    steps.push(ten - previous);
    previous = ten;
  }
  steps.push(end - previous);
  return [start, ...steps].join(' + ') + ' = ' + end;
}

// A multiplication can still be edited after a miss. Keep the target out of
// the renderer until the answer is locked, even when the product is visible.
export function answerFeedback(mode: Mode, count: number, target: number, stage: 'drawing' | 'choosing' | 'locked') {
  const compare = stage === 'locked' || (mode !== 'free' && mode !== 'guided');
  return {
    visibleCount: mode === 'free' && stage === 'drawing' ? '?' : String(count),
    comparisonTarget: compare ? target : null,
    progress: compare ? Math.min(count / target, 1) * 100 : 0,
    exact: compare && count === target,
    extra: compare ? Math.max(0, count - target) : 0,
  };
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

type SegmentProblem = { initial: number; target: number };

const segmentStages = [
  { low: [2, 7], high: [4, 9], change: [2, 4], tens: 0 },
  { low: [5, 9], high: [11, 17], change: [4, 9], tens: 1 },
  { low: [11, 19], high: [21, 29], change: [8, 14], tens: 1 },
  { low: [12, 26], high: [27, limit], change: [14, maxChange], tens: 2 },
].map(({ low, high, change, tens }) => {
  const pairs: [number, number][] = [];
  for (let a = low[0]; a <= low[1]; a++) {
    for (let b = high[0]; b <= high[1]; b++) {
      if (b - a < change[0] || b - a > change[1]) continue;
      if (Math.floor(b / 10) - Math.floor(a / 10) === tens) pairs.push([a, b]);
    }
  }
  return pairs;
});

export function segmentProblem(wave: number, previous?: SegmentProblem): SegmentProblem {
  // Four waves per stage. Keep the final range once the board limit is reached.
  const stage = Math.min(segmentStages.length - 1, Math.floor((wave - 1) / 4));
  const options = segmentStages[stage].filter(([a, b]) =>
    !previous || a !== Math.min(previous.initial, previous.target)
      || b !== Math.max(previous.initial, previous.target));
  const [low, high] = options[Math.floor(Math.random() * options.length)];
  return wave % 2 ? { initial: low, target: high } : { initial: high, target: low };
}
