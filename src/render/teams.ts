import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { MAX_COLS, MAX_ROWS, PAD_CENTER_X, PAD_CENTER_Z, PAD_Y } from '../game/board';
import { maxTeams, maxTeamSize, teamSlot, ungroupedRows } from '../game/division';
import { createRobot, type Robot } from './robots';
import type { SceneContext } from './scene';

type Project = (col: number, row: number) => { x: number; y: number };
const colors = ['#65e0ff', '#ffd17c', '#b69bff', '#7fe4ac', '#ff99b8'];
const dockBottom = 5.32;
const dockTop = 2.64;
const flightMs = 410;
const roundMs = 105;

function position(col: number, row: number) {
  return new THREE.Vector3(PAD_CENTER_X + col - MAX_COLS / 2, PAD_Y + 0.02,
    PAD_CENTER_Z + row - MAX_ROWS / 2);
}

export function createTeams(ctx: SceneContext, project: Project, choose: (size: number) => void) {
  const labels = document.getElementById('hangars')!;
  const picker = document.getElementById('team-sizes')!;
  const decks = new THREE.Group();
  decks.visible = false;
  ctx.world.add(decks);
  const shape = new RoundedBoxGeometry(1, 0.12, 1, 2, 0.05);
  const navy = new THREE.Color(0x0b1c3e);
  const docks = colors.slice(0, maxTeams).map((color, i) => {
    const tint = new THREE.Color(color);
    const rim = new THREE.Mesh(shape, new THREE.MeshBasicMaterial({ color: tint.clone().lerp(navy, 0.6) }));
    const floor = new THREE.Mesh(shape, new THREE.MeshBasicMaterial({ color: navy.clone().lerp(tint, 0.045) }));
    decks.add(rim, floor);
    const label = document.createElement('span');
    label.style.setProperty('--team', color);
    label.textContent = String.fromCharCode(65 + i);
    const preview = document.createElement('div');
    preview.style.setProperty('--team', color);
    preview.textContent = '?';
    labels.append(label, preview);
    return { rim, floor, label, preview };
  });
  const buttons = Array.from({ length: maxTeamSize }, (_, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = String(index + 1);
    button.onclick = () => choose(index + 1);
    return picker.appendChild(button);
  });

  let count = 0;
  let size = 0;
  let started: number | null = null;
  let expansion = 0;
  const flights: { robot: Robot; origin: THREE.Vector3; scale: number; end: THREE.Vector3; delay: number }[] = [];

  function visible(active: boolean) {
    ctx.grid.visible = !active;
    decks.visible = active;
    picker.hidden = labels.hidden = !active;
    if (!active) {
      flights.length = 0;
      started = null;
    }
  }

  function layout() {
    const pitch = MAX_COLS / count;
    const top = THREE.MathUtils.lerp(dockTop, 0.12, expansion);
    const height = dockBottom - top;
    const width = pitch - 0.18;
    docks.forEach(({ rim, floor, label, preview }, i) => {
      rim.visible = floor.visible = i < count;
      label.hidden = i >= count;
      preview.hidden = i >= count || size > 0;
      if (i >= count) return;
      const col = pitch * (i + 0.5);
      rim.position.copy(position(col, top + height / 2));
      rim.position.y = PAD_Y - 0.022;
      rim.scale.set(width, 0.1, height);
      floor.position.copy(rim.position);
      floor.position.y += 0.012;
      floor.scale.set(width - 0.08, 0.1, height - 0.085);
      const badge = project(col, top + 0.42);
      label.style.left = badge.x + 'px';
      label.style.top = badge.y + 'px';
      if (!preview.hidden) {
        const center = project(col, top + 1.65);
        preview.style.left = center.x + 'px';
        preview.style.top = center.y + 'px';
      }
    });
  }

  function prepare(robots: Robot[], target: number, teams: number) {
    count = teams;
    size = 0;
    started = null;
    expansion = 0;
    flights.length = 0;
    const rows = ungroupedRows(target);
    const spacing = Math.min(1, 2.45 / rows.length);
    const pitch = Math.min(0.9, MAX_COLS / rows[0]);
    rows.forEach((width, line) => {
      const row = 1.43 + (line - (rows.length - 1) / 2) * spacing;
      for (let i = 0; i < width; i++) {
        const robot = createRobot();
        const col = MAX_COLS / 2 + (i - (width - 1) / 2) * pitch;
        robot.group.position.copy(position(col, row));
        robot.baseY = robot.group.position.y;
        robot.group.scale.setScalar(Math.min(0.8, spacing * 0.83, pitch * 0.9));
        robots.push(robot);
        ctx.robotGroup.add(robot.group);
      }
    });
    buttons.forEach(button => button.classList.remove('incorrect', 'correct'));
    layout();
  }

  // A miss marks only the submitted button. The hangars stay unfilled.
  function propose(amount: number, correct: boolean) {
    buttons.forEach((button, i) => {
      button.classList.toggle('incorrect', !correct && i + 1 === amount);
      button.classList.toggle('correct', correct && i + 1 === amount);
    });
  }

  function distribute(robots: Robot[], now: number, reduced: boolean) {
    started = now;
    size = robots.length / count;
    const pitch = MAX_COLS / count;
    const rows = Math.ceil(size / 2);
    const spacing = Math.min(1.05, 4.18 / rows);
    // Keep each flight over its own hangar. The nearest robots move first.
    const leftToRight = [...robots].sort((a, b) => a.group.position.x - b.group.position.x);
    const columns = docks.slice(0, count).map((_, team) =>
      leftToRight.slice(team * size, (team + 1) * size)
        .sort((a, b) => b.group.position.z - a.group.position.z));
    for (let i = 0; i < robots.length; i++) {
      const { team, round } = teamSlot(i, count);
      const robot = columns[team][round];
      const single = size % 2 === 1 && round === size - 1;
      const offset = single ? 0 : (round % 2 - 0.5) * Math.min(1.04, pitch * 0.45);
      const col = (team + 0.5) * pitch + offset;
      const row = 3.19 + ((rows - 1) / 2 - Math.floor(round / 2)) * spacing;
      flights.push({ robot, origin: robot.group.position.clone(), scale: robot.group.scale.x, end: position(col, row), delay: round * roundMs });
    }
    if (reduced) advance(now + flightMs + size * roundMs);
    return reduced ? 950 : flightMs + (size - 1) * roundMs + 1100;
  }

  function advance(now: number) {
    if (started === null) return;
    const elapsed = now - started;
    if (expansion < 1) {
      expansion = THREE.MathUtils.smoothstep(elapsed, 0, flightMs);
      layout();
    }
    for (const { robot, origin, scale, end, delay } of flights) {
      const fraction = THREE.MathUtils.smoothstep(elapsed - delay, 0, flightMs);
      robot.group.position.lerpVectors(origin, end, fraction);
      robot.group.position.y += Math.sin(fraction * Math.PI) * 0.4;
      robot.group.scale.setScalar(THREE.MathUtils.lerp(scale, count === 5 ? 0.71 : 0.83, fraction));
    }
    if (elapsed >= flightMs + (size - 1) * roundMs) {
      started = null;
      flights.length = 0;
    }
  }

  function lock(locked: boolean) {
    for (const button of buttons) button.disabled = locked;
  }

  return { visible, layout, prepare, propose, distribute, advance, lock };
}
