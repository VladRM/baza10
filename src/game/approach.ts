import { WAVE_TIME } from './scoring.ts';

export const ALIEN_STOP_Z = -1.95;
const DRIFT_SECONDS = 12;
const HOVER_AT = 0.5;

// Keep the front rank's arrival tied to the wave clock, independent of lane length.
export function approachProgress(wave: number, elapsed: number) {
  const arrival = 11.3 - Math.min(wave * 0.08, 2);
  return Math.min(1, Math.max(0, elapsed / arrival));
}

// Without a timer the squad slows to a hover halfway down the lane.
export function driftProgress(elapsed: number) {
  const left = 1 - Math.min(1, Math.max(0, elapsed / DRIFT_SECONDS));
  return HOVER_AT * (1 - left * left);
}

// A null duration means the wave has no deadline.
export function waveProgress(wave: number, elapsed: number, duration: number | null) {
  return duration === null ? driftProgress(elapsed) : approachProgress(wave, WAVE_TIME * elapsed / duration);
}

export function approachZ(spawnZ: number, depth: number, progress: number) {
  return spawnZ + (ALIEN_STOP_Z - depth - spawnZ) * progress;
}
