// Romanian puts "de" after numbers whose last two digits are 0 or 20 to 99.
export function counted(count: number, one: string, many: string) {
  if (count === 1) return one;
  const rest = count % 100;
  return `${count} ${count !== 0 && (rest === 0 || rest >= 20) ? 'de ' : ''}${many}`;
}

export const wavesText = (count: number) => counted(count, 'un val', 'valuri');
export const pointsText = (count: number) => counted(count, 'un punct', 'puncte');

interface Outcome {
  target: number;
  count: number;
  points: number;
  bonus: number;
  damage: number;
  firstTry: boolean;
}

export function outcomeMessage({ target, count, points, bonus, damage, firstTry }: Outcome) {
  if (count === 0) return 'Baza e atacată!';
  if (count === target) {
    return `${firstTry ? 'Perfect!' : 'Corect!'} +${pointsText(points)}${bonus ? ` (${bonus} din viteză)` : ''}`;
  }
  if (count > target) return `${count - target} fără țintă. Scut −${damage}% · 0 puncte`;
  const missing = target - count;
  return (missing === 1 ? 'Lipsește un robot' : `Lipsesc ${missing}`) + (points ? ` · +${pointsText(points)}` : '');
}

export function survivalMessage(survived: number, perfectWaves: number) {
  if (!survived) return 'Baza a căzut în primul val. Mai încearcă!';
  return `Ai rezistat ${wavesText(survived)}. ${perfectWaves > 0 ? 'Data viitoare mai departe!' : 'Poți mai mult!'}`;
}
