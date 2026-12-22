import { MAX_COLS, MAX_ROWS } from '../game/board.ts';
import { isWhole, type Exercise } from '../game/exercise.ts';
import { fixedRows, guidedRect } from '../game/levels.ts';
import type { MissionDefinition } from './mission.ts';
import { createFormation, EMPTY } from './multiplication.ts';

interface GuidedExercise extends Exercise { mode: 'guided'; rows: number }

const question = ({ rows, target }: GuidedExercise) => `${rows} × ${target / rows}`;

export const guided: MissionDefinition<GuidedExercise> = {
  lesson: 'Ai deja prima coloană. Apasă pe grilă ca să alegi numărul de coloane.',
  example: 'Pentru 6 extratereștri și 2 rânduri, alege coloana 3. Ai 2 × 3 = 6 roboți.',

  parse({ rows, target }) {
    if (!isWhole(rows, 2, MAX_ROWS) || !isWhole(target, 1, MAX_ROWS * MAX_COLS)) return null;
    return isWhole(target / rows, 2, MAX_COLS) ? { mode: 'guided', rows, target } : null;
  },
  question,
  solution: exercise => `${question(exercise)} = ${exercise.target}`,

  create(host) {
    const formation = createFormation(host, true);
    let rows = 0;
    let pressed: number | null = null;
    const rect = () => formation.total() ? formation.selection : guidedRect(rows, 1);

    return {
      ...formation.mission,
      next(step, previous) {
        const target = formation.nextTarget(step, previous?.target);
        return { mode: 'guided', rows: fixedRows(target), target };
      },
      begin(exercise) {
        rows = exercise.rows;
        pressed = null;
        formation.begin();
      },
      draw: state => formation.draw(state, rect()),
      readout({ target, visibleCount, exact, resolving }) {
        if (formation.total()) {
          const { rows: left, cols: right } = formation.selection;
          return {
            equation: { left, operator: '×', right, result: visibleCount },
            hint: exact ? 'La atac!' : 'Alege altă coloană.',
          };
        }
        if (resolving) return null;
        return { equation: { left: rows, operator: '×', right: '?', result: target }, hint: 'Alege coloana →' };
      },
      layout: () => host.handles.placeReadout(rect()),
      board: {
        selection: () => EMPTY,
        hover(cell) { if (formation.hover(cell)) formation.paint(rect()); },
        press(cell) {
          pressed = cell.col;
          formation.hover(null);
        },
        move() {},
        // Counts only when released over the column where the press started.
        release({ over, hover }) {
          const column = pressed;
          pressed = null;
          formation.hover(hover);
          if (column === null || over?.col !== column) return;
          if (column === 0) {
            host.reject('Alege cel puțin 2 coloane.');
            return;
          }
          formation.select(guidedRect(rows, column + 1));
          host.confirm();
        },
        cancel() {
          pressed = null;
          formation.hover(null);
          formation.paint(rect());
        },
        drop() {
          pressed = null;
          formation.hover(null);
        },
      },
    };
  },
};
