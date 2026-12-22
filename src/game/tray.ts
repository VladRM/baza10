export type Rect = { left: number; top: number; right: number; bottom: number };

// How far outside the tray a finger may drift before the gesture counts as cancelled.
export const CANCEL_MARGIN = 24;

// Maps a pointer position to a unit amount (1-based, rects in unit order).
// Gaps resolve to the nearest unit; null means the pointer is outside the cancel margin.
export function unitAt(x: number, y: number, rects: Rect[], margin = CANCEL_MARGIN): number | null {
  if (rects.length === 0) return null;

  const bounds = rects.reduce((a, r) => ({
    left: Math.min(a.left, r.left), top: Math.min(a.top, r.top),
    right: Math.max(a.right, r.right), bottom: Math.max(a.bottom, r.bottom),
  }));
  if (Math.hypot(outside(x, bounds.left, bounds.right), outside(y, bounds.top, bounds.bottom)) > margin) return null;

  let best = 0;
  let bestDistance = Infinity;
  rects.forEach((r, i) => {
    const distance = Math.hypot(outside(x, r.left, r.right), outside(y, r.top, r.bottom));
    if (distance < bestDistance) {
      best = i;
      bestDistance = distance;
    }
  });
  return best + 1;
}

function outside(value: number, min: number, max: number) {
  return Math.max(min - value, 0, value - max);
}
