import { Vector3, type PerspectiveCamera } from 'three';
import {
  CELL_SIZE, GRID_FAR_Z, GRID_ORIGIN_X, PAD_CENTER_X, PAD_CENTER_Z, PAD_Y,
  corners, cornerCell, isFormation, MAX_ROWS, MAX_COLS, type Corner, type PadCell, type Selection,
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

  const readout = document.getElementById('readout')!;
  const dimensions = document.getElementById('dimensions')!;
  const height = document.getElementById('height-count')!;
  const width = document.getElementById('width-count')!;

  function project(col: number, row: number) {
    const point = new Vector3(
      PAD_CENTER_X + GRID_ORIGIN_X + (col - 0.5) * CELL_SIZE, PAD_Y,
      PAD_CENTER_Z + GRID_FAR_Z + (row - 0.5) * CELL_SIZE,
    ).project(camera);
    return { x: (1 + point.x) * innerWidth / 2, y: (1 - point.y) * innerHeight / 2 };
  }

  function place(node: HTMLElement, x: number, y: number) {
    node.style.left = Math.round(x) + 'px';
    node.style.top = Math.round(y) + 'px';
  }

  function placeReadout(rect: Selection | null) {
    const top = project(0, 0).y;
    const bottom = project(0, MAX_ROWS).y;
    const { startCol: c, startRow: r, rows, cols } = rect ??
      { startCol: 0, startRow: 0, rows: 0, cols: MAX_COLS };
    const middle = project(c + cols / 2, r);
    const right = project(c + cols, r + rows / 2);
    const last = project(c + cols, r + rows);

    dimensions.hidden = !rect || !isFormation(rect);
    if (!dimensions.hidden) {
      height.textContent = String(rows);
      width.textContent = String(cols);
      place(height, right.x + 3, right.y);
      place(width, middle.x, middle.y - 3);
    }

    // Keep the formula beside the nearest edge on wider boards. Leave
    // room for the axis numbers, and never place it over a resize handle.
    const gap = Math.min(24, Math.max(16, innerHeight * 0.03));
    const nearTop = middle.y - top < 84;
    const leftEdge = project(0, r + rows).x;
    const rightEdge = project(MAX_COLS, r + rows).x;
    const axis = (bottom - top) / MAX_ROWS;
    const hasRoom = innerWidth - rightEdge > 225 + axis;
    const useSide = hasRoom && (!rect || nearTop || c < 2 || c + cols > MAX_COLS - 2);
    const left = !!rect && c + cols / 2 < MAX_COLS / 2;
    readout.classList.toggle('side', useSide);
    const w = readout.offsetWidth, h = readout.offsetHeight;
    let x = Math.max(leftEdge + 2, middle.x - w / 2);
    let y = middle.y - h - gap;
    if (useSide) {
      x = left ? leftEdge - axis - w - 12 : rightEdge + gap;
      y = Math.max(top, right.y - h / 2);
    } else if (rect && nearTop && last.y + h + gap < bottom) {
      y = last.y + gap;
    } else if (!rect || (nearTop && readout.classList.contains('under-attack'))) {
      y = top + gap;
    }
    place(readout, Math.max(6, Math.min(innerWidth - w - 6, x)), Math.max(4, y));
  }

  function show(rect: Selection | null, active?: Corner) {
    layer.hidden = !rect;
    if (!rect) return;
    const points = knobs.map(knob => {
      const { row, col } = cornerCell(rect, knob.corner);
      const point = project(col + (knob.corner[1] === 'w' ? 0 : 1), row + (knob.corner[0] === 'n' ? 0 : 1));
      knob.x = point.x;
      knob.y = point.y;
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

  return { show, hit, placeReadout, project };
}

export type Handles = ReturnType<typeof createHandles>;
