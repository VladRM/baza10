import { cellCenter } from '../game/board.ts';
import { isWhole, type Exercise } from '../game/exercise.ts';
import { additionThroughTens, framePosition, limit, maxChange, segmentProblem } from '../game/levels.ts';
import { sound } from '../game/sound.ts';
import { createSegments } from '../render/segments.ts';
import type { MissionDefinition } from './mission.ts';
import { closePanel, openPanel, placePanel } from './panel.ts';

interface SegmentsExercise extends Exercise { mode: 'segments'; initial: number }

const PANEL_ROW = 4.04;

const question = ({ initial, target }: SegmentsExercise) =>
  `${initial} ${target < initial ? '−' : '+'} ${Math.abs(target - initial)}`;

export const segments: MissionDefinition<SegmentsExercise> = {
  lesson: 'Alege pe grila de jos câte puncte adaugi sau scoți. Un rând are 10 puncte, câte 5 de fiecare parte.',
  example: 'Fiecare rând de sus are 10 locuri. Ai 8 roboți și vin 13? Alege 5 puncte jos. Doi roboți completează prima grupă și trei încep grupa următoare.',

  parse({ initial, target }) {
    if (!isWhole(initial, 1, limit) || !isWhole(target, 1, limit)) return null;
    return isWhole(Math.abs(target - initial), 1, maxChange) ? { mode: 'segments', initial, target } : null;
  },
  question,
  solution: exercise => `${question(exercise)} = ${exercise.target}`,

  create({ ctx, handles, stage, answering, confirm, reject, refresh }) {
    const panel = document.getElementById('segments')!;
    const marks = Array.from({ length: limit }, () => {
      const mark = document.createElement('span');
      mark.className = 'removed-unit';
      mark.textContent = '×';
      mark.hidden = true;
      return panel.appendChild(mark);
    });
    let initial = 0;
    let target = 0;
    let quantity = 0;
    // The amount under the finger, before it is released.
    let choosing: number | null = null;

    const renderTray = createSegments(amount => {
      if (!answering()) return;
      const result = initial + (target < initial ? -amount : amount);
      if (result < 1 || result > limit) {
        reject(result < 1 ? 'Păstrează cel puțin un robot.' : 'Ai doar 40 de locuri.');
        return;
      }
      setQuantity(result);
      sound.select();
      confirm();
    }, amount => {
      if (amount !== null && !answering()) return;
      choosing = amount;
      refresh();
    });

    function setQuantity(value: number) {
      quantity = value;
      stage.arrange(Array.from({ length: value }, (_, i) => {
        const { col, row } = framePosition(i);
        return { key: i, ...cellCenter(row - 0.5, col - 0.5) };
      }));
    }

    return {
      robotScale: 0.72,
      enter: () => openPanel(false),
      leave() {
        marks.forEach(mark => mark.hidden = true);
        closePanel();
      },
      next: (step, previous) => ({ mode: 'segments', ...segmentProblem(step, previous) }),
      begin(exercise) {
        ({ initial, target } = exercise);
        choosing = null;
        setQuantity(initial);
      },
      total: () => quantity,
      draw({ exact, locked, comparisonTarget }) {
        renderTray(initial, quantity, exact, locked);
        ctx.updatePad(null, null, comparisonTarget, quantity, false, initial);
      },
      readout({ exact, missed, resolving }) {
        const sign = (value: number) => value < initial ? '−' : '+';
        if (choosing !== null) {
          return {
            equation: { left: initial, operator: sign(target), right: choosing, result: '?' },
            hint: `Ținta ${target}`,
          };
        }
        if (quantity === initial) {
          return {
            // Show the solution once time has run out without an answer.
            equation: { left: initial, operator: sign(target), right: resolving ? Math.abs(target - initial) : '?', result: target },
            hint: `Câte puncte ${target > initial ? 'adaugi' : 'scoți'}?`,
          };
        }
        return {
          equation: { left: initial, operator: sign(quantity), right: Math.abs(quantity - initial), result: quantity },
          hint: exact ? (missed ? 'Corect!' : 'Perfect!') : `Ținta ${target}`,
        };
      },
      layout() {
        const top = placePanel(handles, PANEL_ROW);
        marks.forEach((mark, i) => {
          mark.hidden = i < quantity || i >= initial;
          if (mark.hidden) return;
          const { col, row } = framePosition(i);
          const point = handles.project(col, row);
          mark.style.left = (point.x - innerWidth / 2) + 'px';
          mark.style.top = (point.y - top) + 'px';
        });
      },
      launchDelay: () => 850,
      praise: () => additionThroughTens(initial, quantity),
      attackColumns: () => 10,
    };
  },
};
