import { comboMultiplier, speedBonus } from '../game/scoring';
import type { AnswerState, Readout } from '../missions/mission';
import { byId } from './dom';

const URGENT_SECONDS = 4;

// Everything around the board except the shield.
export function createHud() {
  const hud = byId('hud');
  const card = byId('objective-card');
  const waveName = byId('wave-name');
  const reviewHint = byId('review-hint');
  const score = byId('score-value');
  const combo = byId('combo-badge');
  const timer = byId('timer');
  const bonusBadge = document.querySelector<HTMLElement>('.time-badge')!;
  const bonus = byId('time-bonus');
  const readout = byId('readout');
  const equation = byId('equation');
  const left = byId('eq-rows');
  const operator = equation.querySelector('.eq-op')!;
  const right = byId('eq-cols');
  const result = byId('eq-total');
  const hint = byId('objective-hint');
  const feedback = byId('feedback');

  return {
    setPlaying(playing: boolean) { hud.classList.toggle('menu', !playing); },

    announceWave(wave: number, reviewing: boolean) {
      waveName.textContent = String(wave);
      reviewHint.textContent = reviewing ? 'Mai încercăm o dată!' : '';
      card.classList.remove('wave-in');
      void card.offsetWidth;
      card.classList.add('wave-in');
    },

    setTotals(points: number, streak: number) {
      score.textContent = String(points);
      const multiplier = comboMultiplier(streak);
      combo.dataset.multiplier = '×' + multiplier;
      combo.textContent = `COMBO x${multiplier}`;
      combo.classList.toggle('hidden', streak < 2);
    },

    showAnswer({ target, visibleCount, exact, extra, resolving }: AnswerState, count: number, content: Readout | null) {
      byId('target-num').textContent = byId('target-count').textContent = String(target);
      byId('current-count').textContent = visibleCount;
      bonusBadge.classList.toggle('forfeit', extra > 0);
      readout.classList.toggle('hidden', !content && !resolving);
      readout.classList.toggle('under-attack', resolving && count < target);
      equation.classList.toggle('hidden', !content);
      equation.classList.toggle('match', exact);
      equation.classList.toggle('over', extra > 0);
      hint.textContent = content?.hint ?? '';
      hint.classList.toggle('hidden', resolving || !content?.hint);
      if (!content) return;
      equation.classList.toggle('inactive', !!content.equation.muted);
      left.textContent = String(content.equation.left);
      operator.textContent = content.equation.operator;
      right.textContent = String(content.equation.right);
      result.textContent = String(content.equation.result);
    },

    // Null seconds: the wave has no deadline. `running` is false once the answer is locked.
    showTime(secondsLeft: number | null, running: boolean, forfeited: boolean) {
      bonusBadge.classList.toggle('hidden', secondsLeft === null);
      // Avoid showing an extra second from floating-point drift at whole seconds.
      const seconds = secondsLeft === null ? null : Math.ceil(Math.round(secondsLeft * 1000) / 1000);
      const label = seconds === null ? '∞' : `${seconds} s`;
      if (timer.textContent !== label) {
        timer.textContent = label;
        if (seconds === null) timer.setAttribute('aria-label', 'Fără limită de timp');
        else timer.removeAttribute('aria-label');
      }
      const reward = '+' + (forfeited ? 0 : speedBonus(secondsLeft));
      if (bonus.textContent !== reward) bonus.textContent = reward;
      card.classList.toggle('danger', running && seconds !== null && seconds <= URGENT_SECONDS);
    },

    showFeedback(message: string, kind: 'good' | 'bad') {
      feedback.textContent = message;
      feedback.className = `feedback ${kind}`;
    },
    hideFeedback() { feedback.classList.add('hidden'); },
  };
}

export type Hud = ReturnType<typeof createHud>;
