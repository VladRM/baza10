// A question that can come back later. Each mission adds its own operands.
export interface Exercise {
  mode: string;
  target: number;
}

// Independent of property order, so saved and generated exercises match.
export function exerciseKey({ mode, ...operands }: Exercise) {
  return [mode, ...Object.entries(operands).sort(([a], [b]) => a < b ? -1 : 1).map(([, value]) => value)].join(':');
}

export function isWhole(value: unknown, min: number, max: number): value is number {
  return Number.isInteger(value) && (value as number) >= min && (value as number) <= max;
}
