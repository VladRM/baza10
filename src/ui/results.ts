import { pointsText, survivalMessage } from '../game/messages';
import { byId } from './dom';

const MAX_REVIEW = 6;

interface Results {
  score: number;
  best: number;
  newRecord: boolean;
  survived: number;
  perfectWaves: number;
  bestCombo: number;
  // Missed calculations with their answers, most recent first.
  missed: string[];
}

function node(tag: string, className: string, text: string | number) {
  const element = document.createElement(tag);
  element.className = className;
  element.textContent = String(text);
  return element;
}

export function createResults() {
  const overlay = byId('result-overlay');

  return {
    show({ score, best, newRecord, survived, perfectWaves, bestCombo, missed }: Results) {
      byId('result-emoji').textContent = score >= 600 ? '🏆' : '🤖';
      byId('result-detail').textContent = `Scor: ${score}`;
      const record = byId('result-best');
      record.textContent = newRecord ? 'Record nou!' : `Record: ${pointsText(best)}`;
      record.classList.toggle('new-record', newRecord);
      record.hidden = !best;
      byId('result-sub').textContent = survivalMessage(survived, perfectWaves);
      byId('result-stats').replaceChildren(...([
        [survived, 'Valuri'], [perfectWaves, 'Perfecte'], [bestCombo, 'Combo max'],
      ] as const).map(([value, label]) => {
        const stat = node('div', 'stat', '');
        stat.append(node('div', 'stat-value', value), node('div', 'stat-label', label));
        return stat;
      }));
      byId('result-review').hidden = !missed.length;
      byId('result-missed').replaceChildren(...missed.slice(0, MAX_REVIEW).map(text => node('li', '', text)));
      overlay.classList.remove('hidden');
      overlay.scrollTop = 0;
    },
    hide() { overlay.classList.add('hidden'); },
  };
}

export type ResultsScreen = ReturnType<typeof createResults>;
