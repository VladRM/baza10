export const ALIEN_STOP_Z = -1.95;

// Keep the front rank's arrival tied to the wave clock, independent of lane length.
export function approachProgress(wave: number, elapsed: number) {
  const arrival = 11.3 - Math.min(wave * 0.08, 2);
  return Math.min(1, Math.max(0, elapsed / arrival));
}

export function approachZ(spawnZ: number, depth: number, progress: number) {
  return spawnZ + (ALIEN_STOP_Z - depth - spawnZ) * progress;
}
