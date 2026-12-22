import { sound } from '../game/sound';
import type { Timeline } from '../game/timeline';
import { byId } from './dom';

const EFFECT_MS = 950;

// The shield bar. It keeps its own value because a hit shows only on impact.
export function createShield(timeline: Timeline, reducedMotion: () => boolean) {
  const bar = byId('base-health');
  const fill = byId('shield-fill');
  const text = byId('shield-text');
  const risk = byId('shield-risk');
  const label = byId('shield-change');
  let shown = 100;
  let effectTimer: number | null = null;
  let pulse: Animation | null = null;

  function set(value: number) {
    shown = value;
    fill.style.width = `${value}%`;
    text.textContent = `${Math.round(value)}%`;
    fill.classList.toggle('low', value <= 35);
  }

  function clearEffect() {
    if (effectTimer !== null) timeline.cancel(effectTimer);
    effectTimer = null;
    pulse?.cancel();
    pulse = null;
    bar.classList.remove('hurt', 'healing');
    label.hidden = true;
    risk.style.width = '0%';
  }

  function change(value: number) {
    const previous = shown;
    const delta = value - previous;
    if (delta === 0) return;

    const damaged = delta < 0;
    set(value);
    bar.classList.toggle('hurt', damaged);
    bar.classList.toggle('healing', !damaged);
    risk.style.left = `${Math.min(previous, value)}%`;
    risk.style.width = `${Math.abs(delta)}%`;
    label.textContent = `${damaged ? '−' : '+'}${Math.abs(delta)}%`;
    label.hidden = false;
    if (damaged) sound.shield();

    pulse?.cancel();
    if (!reducedMotion()) {
      const glow = damaged ? '#ff806f65' : '#8bf5ab65';
      const shadow = 'inset 0 1px #ffffff18, 0 3px 6px #030816ab';
      pulse = bar.animate([
        { boxShadow: `${shadow}, 0 0 0 0 ${glow}, 0 0 15px ${glow}` },
        { boxShadow: `${shadow}, 0 0 0 4px #00000000, 0 0 15px #00000000` },
      ], { duration: 540, easing: 'ease-out' });
    }

    if (effectTimer !== null) timeline.cancel(effectTimer);
    effectTimer = timeline.after(EFFECT_MS, clearEffect);
  }

  return {
    change,
    reset() {
      clearEffect();
      set(100);
    },
    hurt: () => bar.classList.contains('hurt'),
  };
}

export type Shield = ReturnType<typeof createShield>;
