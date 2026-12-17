export const FIRE_MS = 1030;
export const IMPACT_MS = FIRE_MS + 360;
export const RESOLVE_MS = IMPACT_MS + 300;

type Position = { x: number; z: number };

// Front ranks go first. Within each rank pair from left to right so the
// squad can fan out without flying through one another or through the aliens.
export function planAttack(starts: Position[], targets: Position[], columns: number) {
  const count = targets.length;
  if (!count) return [];
  const ranks = Math.ceil(count / 12);
  const width = Math.max(columns, Math.ceil(count / ranks));
  // Stay inside the numbered edges even on a full 8 x 9 board.
  const spacing = Math.min(1.13, 8.7 / width);
  const scale = Math.min(1, spacing / 0.96);
  const frontZ = Math.max(...targets.map(t => t.z)) + 1.47;
  const slots = [];
  for (let first = 0; first < count; first += width) {
    const size = Math.min(width, count - first);
    const indices = Array.from({ length: size }, (_, i) => first + i);
    const byTarget = [...indices].sort((a, b) => targets[a].x - targets[b].x);
    indices.sort((a, b) => starts[a].x - starts[b].x);
    for (let i = 0; i < size; i++) {
      slots[indices[i]] = {
        x: (i - (size - 1) / 2) * spacing,
        z: frontZ + first / width * 0.88 * scale,
        scale,
        target: byTarget[i],
      };
    }
  }
  return slots;
}

function smooth(t: number) {
  const p = Math.min(1, Math.max(0, t));
  return p * p * (3 - 2 * p);
}

export function attackPhase(elapsed: number, index: number) {
  const delay = (index % 5) * 22;
  const local = elapsed - delay;
  return {
    turn: smooth(local / 200),
    advance: smooth((local - 160) / 690),
    aim: smooth((local - 640) / 220),
    shot: Math.max(0, Math.min(1, (local - FIRE_MS) / (IMPACT_MS - FIRE_MS - delay))),
  };
}
