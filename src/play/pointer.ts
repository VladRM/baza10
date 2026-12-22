import * as THREE from 'three';
import { cellAt, cellCenter, cornerCell, PAD_Y, type Corner, type PadCell } from '../game/board';
import type { BoardInput } from '../missions/mission';
import type { Handles } from '../render/handles';

const PAD_PLANE = new THREE.Plane(new THREE.Vector3(0, 1, 0), -PAD_Y);

interface Game {
  // The running mission's board, if it is played there.
  board(): BoardInput | undefined;
  // Whether an answer can be given now.
  answering(): boolean;
}

// Turns mouse and touch gestures on the 3D board into cells for the mission.
export function createPointer(canvas: HTMLCanvasElement, camera: THREE.Camera, handles: Handles, game: Game) {
  const raycaster = new THREE.Raycaster();
  let drag: { id: number; offsetX: number; offsetZ: number } | null = null;
  let hover: PadCell | null = null;

  function padPoint(e: PointerEvent) {
    const rect = canvas.getBoundingClientRect();
    raycaster.setFromCamera(new THREE.Vector2(
      ((e.clientX - rect.left) / rect.width) * 2 - 1,
      -((e.clientY - rect.top) / rect.height) * 2 + 1,
    ), camera);
    return raycaster.ray.intersectPlane(PAD_PLANE, new THREE.Vector3());
  }

  function setCursor(corner: Corner | undefined, cell: PadCell | null) {
    canvas.style.cursor = corner ? corner + '-resize' : cell ? 'crosshair' : 'default';
  }

  function release() {
    const id = drag?.id;
    drag = null;
    if (id !== undefined && canvas.hasPointerCapture(id)) canvas.releasePointerCapture(id);
  }

  // Returns whether a drag was in progress.
  function cancel(e?: PointerEvent) {
    if (e && e.pointerId !== drag?.id) return false;
    const dragging = drag !== null;
    if (!dragging && !hover) return false;
    release();
    hover = null;
    canvas.style.cursor = 'default';
    if (dragging) game.board()?.cancel();
    else game.board()?.hover(null);
    return dragging;
  }

  // The wave is over: forget the gesture without restoring the old selection.
  function drop() {
    release();
    hover = null;
    canvas.style.cursor = 'default';
    game.board()?.drop();
  }

  canvas.addEventListener('pointerdown', e => {
    const board = game.board();
    if (!board || !game.answering() || drag || e.button !== 0 || !e.isPrimary) return;
    const point = padPoint(e);
    if (!point) return;
    const cell = cellAt(point.x, point.z, false);
    const corner = handles.hit(e, cell, board.selection());
    const anchor = corner ? cornerCell(board.selection(), corner) : cell;
    if (!anchor) return;
    e.preventDefault();
    canvas.setPointerCapture(e.pointerId);
    // Grabbing the handle at its edge must not immediately add a row or column.
    const center = cellCenter(anchor.row, anchor.col);
    drag = { id: e.pointerId, offsetX: corner ? center.x - point.x : 0, offsetZ: corner ? center.z - point.z : 0 };
    hover = null;
    setCursor(corner, anchor);
    board.press(anchor, corner);
  });

  canvas.addEventListener('pointermove', e => {
    const board = game.board();
    if (!board || !game.answering() || !e.isPrimary || (drag && drag.id !== e.pointerId)) return;
    const point = padPoint(e);
    if (drag) {
      const cell = point && cellAt(point.x + drag.offsetX, point.z + drag.offsetZ, true);
      if (cell) board.move(cell);
      return;
    }
    hover = point && cellAt(point.x, point.z, false);
    const corner = handles.hit(e, hover, board.selection());
    setCursor(corner, hover);
    board.hover(hover, corner);
  });

  canvas.addEventListener('pointerup', e => {
    if (!drag || drag.id !== e.pointerId) return;
    const point = padPoint(e);
    const over = point && cellAt(point.x, point.z, false);
    const cell = point && cellAt(point.x + drag.offsetX, point.z + drag.offsetZ, true);
    release();
    hover = e.pointerType === 'mouse' ? over : null;
    const board = game.board();
    if (!board) return;
    board.release({ cell, over, hover });
    // A correct answer locks the board during the release.
    if (game.answering()) setCursor(handles.hit(e, hover, board.selection()), hover);
    else canvas.style.cursor = 'default';
  });

  canvas.addEventListener('pointerleave', () => {
    hover = null;
    game.board()?.hover(null);
  });
  canvas.addEventListener('pointercancel', cancel);
  canvas.addEventListener('lostpointercapture', cancel);
  window.addEventListener('blur', () => cancel());

  return { cancel, drop };
}

export type Pointer = ReturnType<typeof createPointer>;
