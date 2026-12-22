import type { Handles } from '../render/handles.ts';

// The flat panel that replaces the multiplication board. Segments and teams share it.
const element = (id: string) => document.getElementById(id)!;

export function openPanel(division: boolean) {
  const panel = element('segments');
  panel.hidden = false;
  panel.classList.toggle('division', division);
  element('group-picker').hidden = division;
  element('board-labels').hidden = true;
  element('dimensions').hidden = true;
  element('sum').append(element('readout'));
}

export function closePanel() {
  element('segments').hidden = true;
  element('board-labels').hidden = false;
  element('hud').append(element('readout'));
}

// Covers the board from the given row down. Returns the top edge in pixels.
export function placePanel(handles: Handles, row: number) {
  const { style } = element('segments');
  const top = handles.project(0, row).y;
  style.top = top + 'px';
  style.height = (handles.project(0, 8).y - top) + 'px';
  style.width = Math.min(innerWidth - 12, Math.max(265, 2 * (handles.project(9, 4).x - innerWidth / 2))) + 'px';
  return top;
}
