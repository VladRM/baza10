import type { TimeSetting } from '../game/levels';
import { pointsText } from '../game/messages';
import type { Progress } from '../game/progress';
import { MAX_PLANTED } from '../game/review';
import { WRONG_ANSWER_COST } from '../game/scoring';
import { missions, type Mode } from '../missions';
import type { MissionDefinition } from '../missions/mission';
import { byId } from './dom';

export interface Settings { mode: Mode; time: TimeSetting }

const checked = (name: string) => document.querySelector<HTMLInputElement>(`input[name=${name}]:checked`)!.value;

export function createMenu(progress: Progress) {
  const overlay = byId('start-overlay');
  const record = byId('menu-best');
  const practice = byId('menu-practice');
  const selected = (): Settings => ({ mode: checked('mode') as Mode, time: checked('time') as TimeSetting });

  function update() {
    const { mode, time } = selected();
    const mission: MissionDefinition = missions[mode];
    byId('lesson').textContent = mission.lesson;
    byId('example').textContent = mission.example;
    const best = progress.best(mode, time)?.score ?? 0;
    record.textContent = best ? `Record: ${pointsText(best)}` : '';
    record.hidden = !best;
    // The exercises that will come back in the next run.
    const weak = progress.weakest(mode, MAX_PLANTED);
    practice.textContent = `De exersat: ${weak.map(mission.question).join(', ')}`;
    practice.hidden = !weak.length;
  }

  byId('answer-penalty').textContent =
    `Fiecare alegere greșită costă ${WRONG_ANSWER_COST} puncte de scut. Un răspuns corect din prima repară scutul.`;
  byId('modes').addEventListener('change', update);
  byId('difficulty').addEventListener('change', update);
  update();

  return {
    selected,
    show() {
      update();
      overlay.classList.remove('hidden');
      byId('start-btn').focus();
    },
    hide() { overlay.classList.add('hidden'); },
  };
}
