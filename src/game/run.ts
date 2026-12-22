import type { Exercise } from './exercise.ts';
import { ReviewQueue } from './review.ts';
import { scoreWave, WRONG_ANSWER_COST } from './scoring.ts';

interface RunOptions {
  // Regular exercises follow their own step count, unaffected by review waves.
  next: (step: number, previous?: Exercise) => Exercise;
  weak?: Exercise[];
  // Called once per wave: on the first miss, or on a first-try answer.
  onAnswer?: (exercise: Exercise, firstTry: boolean) => void;
}

// The rules and totals of one game, from the first wave to the last.
export class Run {
  wave = 0;
  score = 0;
  combo = 0;
  bestCombo = 0;
  shield = 100;
  perfectWaves = 0;
  survived = 0;
  reviewing = false;
  // The current wave already had a wrong answer or ran out of time.
  missed = false;
  exercise!: Exercise;
  private step = 0;
  private readonly review: ReviewQueue;
  private readonly options: RunOptions;

  constructor(options: RunOptions) {
    this.options = options;
    this.review = new ReviewQueue(options.weak);
  }

  get missedExercises(): readonly Exercise[] { return this.review.missed; }

  nextWave() {
    const previous = this.wave ? { exercise: this.exercise, reviewing: this.reviewing } : undefined;
    this.wave += 1;
    const review = this.review.due(this.wave, previous);
    this.reviewing = review !== null;
    this.exercise = review ?? this.options.next(++this.step, previous?.exercise);
    this.missed = false;
  }

  // Returns the shield actually lost.
  wrongAnswer() {
    this.miss();
    this.combo = 0;
    const damage = Math.min(this.shield, WRONG_ANSWER_COST);
    this.shield -= damage;
    return damage;
  }

  // The robots launch: the answer is exact, or time ran out.
  resolve(count: number, secondsLeft: number | null, partialCredit = false) {
    const { target } = this.exercise;
    const exact = count === target;
    if (!exact) this.miss();
    const before = this.shield;
    const { points, bonus, combo, shield } = scoreWave({
      target, count, secondsLeft, combo: this.combo, shield: before, firstTry: !this.missed, partialCredit,
    });
    this.score += points;
    this.combo = combo;
    this.bestCombo = Math.max(this.bestCombo, combo);
    this.shield = shield;
    if (exact && !this.missed) {
      this.perfectWaves += 1;
      this.record(true);
    }
    if (shield > 0) this.survived += 1;
    return { points, bonus, damage: Math.max(0, before - shield) };
  }

  private miss() {
    if (this.missed) return;
    this.missed = true;
    this.record(false);
  }

  private record(firstTry: boolean) {
    this.review.record(this.wave, this.exercise, firstTry);
    this.options.onAnswer?.(this.exercise, firstTry);
  }
}
