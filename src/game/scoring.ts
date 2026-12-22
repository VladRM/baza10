export const WAVE_TIME = 12;
export const WRONG_ANSWER_COST = 5;
// No single wave can end a run that still has more shield than this.
export const MAX_WAVE_DAMAGE = 40;
const POINTS_PER_SECOND = 10;
const SURPLUS_COST = 5;
const SHORTAGE_COST = 8;
const REPAIR = 5;

export function comboMultiplier(combo: number) {
  return 1 + Math.min(3, Math.max(0, combo - 1)) * 0.5;
}

// Without a timer (null) there is no speed to reward.
export function speedBonus(secondsLeft: number | null) {
  return secondsLeft === null ? 0 : Math.round(Math.max(0, secondsLeft) * POINTS_PER_SECOND);
}

// Charged when the formation launches at the deadline.
export function waveDamage(target: number, count: number) {
  if (count === target) return 0;
  const cost = count > target ? (count - target) * SURPLUS_COST
    : count ? (target - count) * SHORTAGE_COST
      : 14 + Math.round(target * 1.5);
  return Math.min(MAX_WAVE_DAMAGE, cost);
}

export interface WaveInput {
  target: number;
  count: number;
  secondsLeft: number | null;
  combo: number;
  shield: number;
  // Only a first-try answer repairs the shield.
  firstTry?: boolean;
  // Robots short of the target earn points only when the child placed them.
  partialCredit?: boolean;
}

export function scoreWave({ target, count, secondsLeft, combo, shield, firstTry = true, partialCredit = false }: WaveInput) {
  if (count === target) {
    const bonus = speedBonus(secondsLeft);
    const base = Math.round((100 + target * 4) * comboMultiplier(combo + 1));
    return { points: base + bonus, bonus, combo: combo + 1, shield: firstTry ? Math.min(100, shield + REPAIR) : shield };
  }
  const points = partialCredit && count > 0 && count < target ? Math.max(10, count * 4) : 0;
  return { points, bonus: 0, combo: 0, shield: Math.max(0, shield - waveDamage(target, count)) };
}
