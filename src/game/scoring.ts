export const WAVE_TIME = 12;
export const WRONG_ANSWER_COST = 5;
const POINTS_PER_SECOND = 10;
const SURPLUS_COST = 5;
const MAX_SURPLUS_DAMAGE = 40;

export function comboMultiplier(combo: number) {
  return 1 + Math.min(3, Math.max(0, combo - 1)) * 0.5;
}

export function speedBonus(secondsLeft: number) {
  return Math.round(Math.max(0, secondsLeft) * POINTS_PER_SECOND);
}

// Surplus is charged only when the formation launches at the deadline.
export function surplusDamage(extra: number, shield: number) {
  return Math.min(shield, MAX_SURPLUS_DAMAGE, Math.max(0, extra) * SURPLUS_COST);
}

export function scoreWave(target: number, count: number, secondsLeft: number, combo: number, shield: number, canRepair = true) {
  if (count === target) {
    const bonus = speedBonus(secondsLeft);
    const base = Math.round((100 + target * 4) * comboMultiplier(combo + 1));
    return { points: base + bonus, bonus, combo: combo + 1, shield: canRepair ? Math.min(100, shield + 5) : shield };
  }
  if (count > target) {
    return { points: 0, bonus: 0, combo: 0, shield: shield - surplusDamage(count - target, shield) };
  }

  const damage = count ? (target - count) * 8 : 14 + Math.round(target * 1.5);
  const points = count ? Math.max(10, count * 4) : 0;
  return { points, bonus: 0, combo: 0, shield: Math.max(0, shield - damage) };
}
