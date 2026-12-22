import { exerciseKey, isWhole, type Exercise } from './exercise.ts';
import { durations, type TimeSetting } from './levels.ts';

export const PROGRESS_KEY = 'baza10-progress';
export const MAX_WEAK = 12;
const VERSION = 1;

export interface Best { score: number; wave: number }
interface Weak { exercise: Exercise; misses: number }
type Store = Pick<Storage, 'getItem' | 'setItem'>;
// Turns saved data into an exercise that fits on the board, or null.
type Parsers = Record<string, { parse(data: Record<string, unknown>): Exercise | null }>;

function record(value: unknown): Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value) ? value as Record<string, unknown> : {};
}

// `open` may throw: reading localStorage itself fails when storage is blocked.
export function createProgress(open: () => Store, missions: Parsers) {
  const best = new Map<string, Best>();
  const weak = new Map<string, Weak[]>();
  const slot = (mode: string, time: string) => `${mode}/${time}`;

  function load() {
    let saved: Record<string, unknown>;
    try { saved = record(JSON.parse(open().getItem(PROGRESS_KEY) ?? 'null')); } catch { return; }
    if (saved.version !== VERSION) return;
    for (const [mode, { parse }] of Object.entries(missions)) {
      const scores = record(record(saved.best)[mode]);
      for (const time of Object.keys(durations)) {
        const { score, wave } = record(scores[time]);
        if (isWhole(score, 0, Number.MAX_SAFE_INTEGER) && isWhole(wave, 0, Number.MAX_SAFE_INTEGER)) {
          best.set(slot(mode, time), { score, wave });
        }
      }
      const items = record(saved.weak)[mode];
      const valid = new Map<string, Weak>();
      for (const item of Array.isArray(items) ? items : []) {
        const { exercise: data, misses } = record(item);
        const exercise = parse(record(data));
        if (exercise && isWhole(misses, 1, Number.MAX_SAFE_INTEGER)) valid.set(exerciseKey(exercise), { exercise, misses });
      }
      weak.set(mode, [...valid.values()].slice(-MAX_WEAK));
    }
  }

  function save() {
    const data = {
      version: VERSION,
      best: Object.fromEntries(Object.keys(missions).map(mode => [mode, Object.fromEntries(
        Object.keys(durations).flatMap(time => {
          const value = best.get(slot(mode, time));
          return value ? [[time, value]] : [];
        }),
      )])),
      weak: Object.fromEntries(weak),
    };
    try { open().setItem(PROGRESS_KEY, JSON.stringify(data)); } catch { /* This session only */ }
  }

  load();

  return {
    best(mode: string, time: TimeSetting): Best | null {
      return best.get(slot(mode, time)) ?? null;
    },

    // Score and wave are separate records and may come from different runs.
    saveBest(mode: string, time: TimeSetting, { score, wave }: Best) {
      const previous = best.get(slot(mode, time)) ?? { score: 0, wave: 0 };
      if (score <= previous.score && wave <= previous.wave) return;
      best.set(slot(mode, time), { score: Math.max(score, previous.score), wave: Math.max(wave, previous.wave) });
      save();
    },

    // Most often missed first, then most recent.
    weakest(mode: string, count: number): Exercise[] {
      return [...weak.get(mode) ?? []].reverse()
        .sort((a, b) => b.misses - a.misses).slice(0, count).map(item => item.exercise);
    },

    recordAnswer(exercise: Exercise, firstTry: boolean) {
      const key = exerciseKey(exercise);
      const items = weak.get(exercise.mode) ?? [];
      const known = items.find(item => exerciseKey(item.exercise) === key);
      if (!known && firstTry) return;
      const rest = items.filter(item => item !== known);
      const misses = (known?.misses ?? 0) + (firstTry ? -1 : 1);
      if (misses > 0) {
        // Make room among the older entries, so a new miss can still build up.
        if (rest.length === MAX_WEAK) {
          const fewest = Math.min(...rest.map(item => item.misses));
          rest.splice(rest.findIndex(item => item.misses === fewest), 1);
        }
        rest.push({ exercise, misses });
      }
      weak.set(exercise.mode, rest);
      save();
    },
  };
}

export type Progress = ReturnType<typeof createProgress>;
