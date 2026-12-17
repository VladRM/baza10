import { Vector3, type PerspectiveCamera } from 'three';
import {
  CELL_SIZE, GRID_FAR_Z, GRID_ORIGIN_X, PAD_CENTER_X, PAD_CENTER_Z, PAD_Y,
  corners, cornerCell, type Corner, type PadCell, type Selection,
} from '../game/board';

export function createHandles(camera: PerspectiveCamera) {
  const layer = document.getElementById('resize-handles')!;
  const outline = layer.querySelector('polygon')!;
  const knobs = corners.map(corner => {
    const node = document.createElement('span');
    node.className = 'handle ' + corner;
    node.innerHTML = '<svg viewBox="0 0 24 24"><path d="M5 5h8M5 5v8M19 19h-8M19 19v-8M5 5l14 14"/></svg>';
    layer.append(node);
    return { corner, node, x: 0, y: 0 };
  });

  function show(rect: Selection | null, active?: Corner) {
    layer.hidden = !rect;
    if (!rect) return;
    const points = knobs.map(knob => {
      const { row, col } = cornerCell(rect, knob.corner);
      const x = col + (knob.corner[1] === 'w' ? -0.5 : 0.5);
      const z = row + (knob.corner[0] === 'n' ? -0.5 : 0.5);
      const point = new Vector3(
        PAD_CENTER_X + GRID_ORIGIN_X + x * CELL_SIZE, PAD_Y,
        PAD_CENTER_Z + GRID_FAR_Z + z * CELL_SIZE,
      ).project(camera);
      knob.x = (1 + point.x) * window.innerWidth / 2;
      knob.y = (1 - point.y) * window.innerHeight / 2;
      knob.node.style.left = knob.x + 'px';
      knob.node.style.top = knob.y + 'px';
      knob.node.classList.toggle('active', knob.corner === active);
      return knob.x + ',' + knob.y;
    });
    outline.setAttribute('points', points.join(' '));
  }

  function hit(e: PointerEvent, cell: PadCell | null, rect: Selection) {
    if (layer.hidden) return;
    // Include each entire corner cell as well as a generous touch target on the knob.
    const radius = e.pointerType === 'touch' ? 22 : 15;
    for (const knob of knobs) {
      const point = cornerCell(rect, knob.corner);
      if ((point.row === cell?.row && point.col === cell.col) ||
          Math.hypot(e.clientX - knob.x, e.clientY - knob.y) <= radius) return knob.corner;
    }
  }

  return { show, hit };
}
