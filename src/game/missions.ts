export interface WaveDef {
  id: string;
  target: number;
  label: string;
  bucket: number;
}

/**
 * Result values formable on the 8x9 pad with both factors >= 2, grouped into
 * difficulty buckets of increasing result size. Each bucket is sorted from
 * smaller to larger, and a run goes through the buckets in order, so the
 * child starts with easy tables (2x2, 2x3, ...) and progresses steadily.
 */
export const VALUE_BUCKETS: number[][] = [
  [4, 6, 8, 9, 10, 12],        // waves 1-6:   warm-up, results up to 12
  [14, 15, 16, 18, 20],        // waves 7-11:  results 14-20
  [21, 24, 25, 27, 28],        // waves 12-16: results 21-28
  [30, 32, 35, 36, 40],        // waves 17-21: results 30-40
  [42, 45, 48, 49, 54],        // waves 22-26: results 42-54
  [56, 63, 64, 72],            // waves 27-30: results 56-72
];

export const ALL_TARGETS: number[] = VALUE_BUCKETS.flat();

export function hasFactorPair(n: number): boolean {
  // Both factors must be at least 2, so every target is a real multiplication.
  for (let r = 2; r <= 8; r++) {
    if (n % r === 0) {
      const c = n / r;
      if (c >= 2 && c <= 9) return true;
    }
  }
  return false;
}

function makeWaveDef(waveNumber: number, target: number, bucket: number): WaveDef {
  return {
    id: `w${waveNumber}-${target}`,
    target,
    label: `${target} extratereștri`,
    bucket,
  };
}

function shuffle<T>(items: T[]): T[] {
  const arr = items.slice();
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * One full run: 30 waves, no repeating target values. The difficulty still
 * climbs bucket by bucket (small results first, large results last), but the
 * values inside each bucket are shuffled so the sequence never feels like a
 * predictable, ordered list. The very first wave is kept gentle (4 or 6).
 */
export function createWavePlan(): WaveDef[] {
  const plan: WaveDef[] = [];
  VALUE_BUCKETS.forEach((bucket, bucketIndex) => {
    let order = shuffle(bucket);
    if (bucketIndex === 0) {
      // Start the run with a small, easy value; shuffle the rest of the bucket.
      const starters = bucket.filter((v) => v === 4 || v === 6);
      const first = starters[Math.floor(Math.random() * starters.length)];
      order = [first, ...shuffle(bucket.filter((v) => v !== first))];
    }
    for (const target of order) {
      plan.push(makeWaveDef(plan.length + 1, target, bucketIndex));
    }
  });
  return plan;
}

export function createAdvancedWaves(completed: number, lastTarget: number): WaveDef[] {
  const bucket = VALUE_BUCKETS.length - 1;
  const targets = shuffle(VALUE_BUCKETS[bucket]);
  // Avoid repeating the last target on the boundary between groups.
  if (targets[0] === lastTarget) [targets[0], targets[1]] = [targets[1], targets[0]];
  return targets.map((target, i) => makeWaveDef(completed + i + 1, target, bucket));
}

/** Wave definition for an arbitrary wave number (cycles the plan after 30). */
export function makeWave(waveNumber: number): WaveDef {
  const cycleLength = ALL_TARGETS.length;
  const position = (Math.max(1, waveNumber) - 1) % cycleLength;
  let seen = 0;
  for (let b = 0; b < VALUE_BUCKETS.length; b++) {
    if (position < seen + VALUE_BUCKETS[b].length) {
      return makeWaveDef(waveNumber, VALUE_BUCKETS[b][position - seen], b);
    }
    seen += VALUE_BUCKETS[b].length;
  }
  return makeWaveDef(waveNumber, ALL_TARGETS[0], 0);
}

export function suggestFactors(target: number): { rows: number; cols: number } {
  // Start near but not exact.
  let best = { rows: 2, cols: 2, dist: 999 };
  for (let r = 2; r <= 8; r++) {
    for (let c = 2; c <= 9; c++) {
      const v = r * c;
      const dist = Math.abs(v - target);
      if (dist > 0 && dist < best.dist) best = { rows: r, cols: c, dist };
    }
  }
  // if very close, nudge off by 1 col/row
  let { rows, cols } = best;
  if (rows * cols === target) {
    if (cols > 1) cols--; else if (rows > 1) rows--;
  }
  return { rows, cols };
}
