import {
  isFormation, MAX_COLS, MAX_ROWS, rectFromAnchor, resizeFromCorner,
  type Corner, type PadCell, type Selection,
} from '../game/board.ts';
import type { Exercise } from '../game/exercise.ts';
import { ALL_TARGETS } from '../game/missions.ts';
import { sound } from '../game/sound.ts';
import type { MissionDefinition } from './mission.ts';
import { createFormation, EMPTY } from './multiplication.ts';

interface FreeExercise extends Exercise { mode: 'free' }

// The most compact of the rectangles that solve the wave.
function factors(target: number) {
  let rows = Math.min(MAX_ROWS, Math.floor(Math.sqrt(target)));
  while (target % rows !== 0 || target / rows > MAX_COLS) rows--;
  return [rows, target / rows];
}

export const free: MissionDefinition<FreeExercise> = {
  lesson: 'Trage pe diagonală. Dă drumul ca să verifici. Poți ajusta din colțuri.',
  example: 'Pentru 6 extratereștri poți face 2 × 3 sau 3 × 2. Ai nevoie de cel puțin 2 rânduri și 2 coloane.',

  parse: ({ target }) => ALL_TARGETS.includes(target as number) ? { mode: 'free', target: target as number } : null,
  question: ({ target }) => String(target),
  solution: ({ target }) => `${factors(target).join(' × ')} = ${target}`,

  create(host) {
    const formation = createFormation(host, false);
    let draft: { anchor: PadCell; current: PadCell; previous: Selection; corner?: Corner } | null = null;

    function draftRect() {
      if (!draft) return null;
      return draft.corner
        ? resizeFromCorner(draft.previous, draft.corner, draft.current)
        : rectFromAnchor(draft.anchor, draft.current);
    }
    const rect = () => draftRect() ?? (formation.total() ? formation.selection : null);

    function apply(next: Selection) {
      if (formation.select(next) && formation.total() && draft) sound.select();
      host.refresh();
    }

    return {
      ...formation.mission,
      next: (step, previous) => ({ mode: 'free', target: formation.nextTarget(step, previous?.target) }),
      begin() {
        draft = null;
        formation.begin();
      },
      drawing: () => draft !== null,
      draw(state) {
        const editable = !state.locked && formation.total() > 0 && (!draft || !!draft.corner);
        formation.draw(state, rect(), editable, draft?.corner);
      },
      readout({ visibleCount, exact }) {
        const shape = draftRect();
        if (shape && !isFormation(shape)) {
          const { rows, cols } = shape;
          return {
            equation: { left: rows, operator: '×', right: cols, result: '–', muted: true },
            hint: rows === 1 && cols === 1 ? 'Minim 2 × 2.'
              : rows === 1 ? 'Trage în sus sau în jos.' : 'Trage la stânga sau la dreapta.',
          };
        }
        if (!formation.total()) return null;
        const { rows, cols } = shape ?? formation.selection;
        return {
          equation: { left: rows, operator: '×', right: cols, result: visibleCount },
          hint: shape ? 'Dă drumul ca să verifici.' : exact ? 'La atac!' : 'Trage de colțuri.',
        };
      },
      layout: () => host.handles.placeReadout(rect()),
      board: {
        selection: () => formation.selection,
        hover(cell, corner) {
          if (formation.hover(cell)) formation.paint(rect());
          if (formation.total() && host.answering()) host.handles.show(formation.selection, corner);
        },
        press(cell, corner) {
          host.hideFeedback();
          formation.hover(null);
          draft = { anchor: cell, current: cell, previous: formation.selection, corner };
          if (corner) host.refresh();
          else apply(EMPTY);
        },
        move(cell) {
          if (!draft || (cell.row === draft.current.row && cell.col === draft.current.col)) return;
          draft.current = cell;
          apply(draftRect()!);
        },
        release({ cell, hover }) {
          if (!draft) return;
          const { previous, corner } = draft;
          draft.current = cell ?? draft.current;
          const next = draftRect()!;
          const unchanged = corner && next.rows === previous.rows && next.cols === previous.cols;
          draft = null;
          formation.hover(hover);
          apply(isFormation(next) ? next : previous);
          if (isFormation(next) && !unchanged) host.confirm();
        },
        cancel() {
          const previous = draft?.previous;
          draft = null;
          formation.hover(null);
          if (previous) apply(previous);
        },
        drop() {
          draft = null;
          formation.hover(null);
        },
      },
    };
  },
};
