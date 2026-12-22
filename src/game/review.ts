import { exerciseKey, type Exercise } from './exercise.ts';

export const REVIEW_DELAY = 3;
export const MAX_PLANTED = 3;
const FIRST_PLANTED = 4;

interface Entry {
  exercise: Exercise;
  key: string;
  due: number;
  planted: boolean;
}

// Exercises waiting for another try within one run.
export class ReviewQueue {
  // Everything missed in this run, most recent first.
  readonly missed: Exercise[] = [];
  private queue: Entry[] = [];

  // Weak exercises from earlier runs are spread over the first waves.
  constructor(weak: Exercise[] = []) {
    const keys = new Set<string>();
    for (const exercise of weak) {
      const key = exerciseKey(exercise);
      if (keys.has(key) || keys.size === MAX_PLANTED) continue;
      this.queue.push({ exercise, key, due: FIRST_PLANTED + keys.size * REVIEW_DELAY, planted: true });
      keys.add(key);
    }
  }

  // The exercise to insert at this wave, if any. A regular wave always
  // separates two reviews, so the run progresses even when every answer is missed.
  due(wave: number, previous?: { exercise: Exercise; reviewing: boolean }): Exercise | null {
    if (previous?.reviewing) return null;
    const last = previous && exerciseKey(previous.exercise);
    const ready = this.queue
      .filter(entry => entry.due <= wave && entry.key !== last)
      .sort((a, b) => a.due - b.due || Number(a.planted) - Number(b.planted));
    return ready[0]?.exercise ?? null;
  }

  record(wave: number, exercise: Exercise, firstTry: boolean) {
    const key = exerciseKey(exercise);
    this.queue = this.queue.filter(entry => entry.key !== key);
    if (firstTry) return;
    this.queue.push({ exercise, key, due: wave + REVIEW_DELAY, planted: false });
    const seen = this.missed.findIndex(item => exerciseKey(item) === key);
    if (seen >= 0) this.missed.splice(seen, 1);
    this.missed.unshift(exercise);
  }
}
