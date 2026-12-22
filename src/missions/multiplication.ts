import { cellCenter, isFormation, MAX_COLS, type Corner, type PadCell, type Selection } from '../game/board.ts';
import { formationIndex } from '../game/levels.ts';
import { createTargetSequence } from '../game/missions.ts';
import type { AnswerState, MissionHost } from './mission.ts';

export const EMPTY: Selection = { startRow: 0, startCol: 0, rows: 0, cols: 0 };

// The rectangle of robots shared by both multiplication missions.
export function createFormation({ ctx, handles, stage }: MissionHost, guided: boolean) {
  let selection = EMPTY;
  let hovered: PadCell | null = null;
  let comparisonTarget: number | null = null;
  let targetAt = createTargetSequence();

  const total = () => selection.rows * selection.cols;

  // Only a valid rectangle creates robots or counts towards the wave.
  // Returns whether the robots changed.
  function select(rect: Selection) {
    const { startRow, startCol, rows, cols } = isFormation(rect) ? rect : EMPTY;
    if (rows === selection.rows && cols === selection.cols &&
        startRow === selection.startRow && startCol === selection.startCol) return false;
    selection = { startRow, startCol, rows, cols };
    const places = [];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const row = startRow + r, col = startCol + c;
        places[formationIndex(r, c, rows, cols, guided)] = { key: row * MAX_COLS + col, ...cellCenter(row, col) };
      }
    }
    stage.arrange(places);
    return true;
  }

  function paint(rect: Selection | null) {
    ctx.updatePad(rect, hovered, comparisonTarget, undefined, guided);
  }

  return {
    get selection() { return selection; },
    total,
    select,
    paint,
    // Returns whether the highlighted cell changed.
    hover(cell: PadCell | null) {
      const changed = cell?.row !== hovered?.row || cell?.col !== hovered?.col;
      hovered = cell;
      return changed;
    },
    draw(state: AnswerState, rect: Selection | null, editable = false, corner?: Corner) {
      comparisonTarget = state.comparisonTarget;
      handles.show(editable ? rect : null, corner);
      paint(rect);
    },
    begin() {
      selection = EMPTY;
      hovered = null;
    },
    nextTarget: (step: number, previous?: number) => targetAt(step, previous),
    // The parts of the mission that do not depend on how the child draws.
    mission: {
      robotScale: 0.85,
      partialCredit: true,
      total,
      enter() { targetAt = createTargetSequence(); },
      leave() { handles.show(null); },
      launchDelay: () => 420,
      attackColumns: () => selection.cols,
    },
  };
}
