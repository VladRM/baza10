import { framePosition, formationIndex, limit } from '../game/levels';
import { createBatches } from './batches';
import { createFragments } from './fragments';
import { renderPortraits } from './portraits';
import { buildStation } from './station';
import { lightFalloff, tileFinish } from './finishes';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {
  MAX_ROWS, MAX_COLS, CELL_SIZE, PAD_CENTER_X, PAD_CENTER_Z, GRID_ORIGIN_X, GRID_FAR_Z, PAD_Y,
  type Selection, type PadCell, isFormation,
} from '../game/board';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

export interface SceneContext {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  renderer: THREE.WebGLRenderer;
  world: THREE.Group;
  readonly spawnZ: number;
  grid: THREE.Group;
  robotGroup: THREE.Group;
  effectsGroup: THREE.Group;
  updatePad: (rect: Selection | null, hover: PadCell | null, target: number | null, quantity?: number, guided?: boolean, initial?: number) => void;
  shakeCamera: (x: number, y: number) => void;
  render: () => void;
  resize: () => void;
  dispose: () => void;
}

export function createScene(canvas: HTMLCanvasElement): SceneContext {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.setClearColor(0, 0);

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x152045, 0.008);

  // A fixed pitch keeps the pointer aligned with the grid, even at the far edge.
  const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 220);
  const center = new THREE.Vector3(PAD_CENTER_X, PAD_Y, PAD_CENTER_Z);
  const eye = center.clone().add(new THREE.Vector3(0, 20, 12));
  camera.position.copy(eye);
  camera.lookAt(center);
  camera.updateMatrixWorld();

  // Soft image-based reflections so metal/glass parts read as polished.
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
  scene.environment = envRT.texture;
  scene.environmentIntensity = 0.54;
  pmrem.dispose();
  renderPortraits(renderer, envRT.texture);

  // ---- Lights ----
  const ambient = new THREE.AmbientLight(0x9fb4ff, 0.5);
  scene.add(ambient);

  const hemi = new THREE.HemisphereLight(0x8fc2ff, 0x2a1636, 0.55);
  scene.add(hemi);

  const key = new THREE.DirectionalLight(0xfff1e7, 2.15);
  key.position.set(-7, 15, 8);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.camera.left = -11;
  key.shadow.camera.right = 11;
  key.shadow.camera.top = 11;
  key.shadow.camera.bottom = -11;
  key.shadow.camera.near = 1;
  key.shadow.camera.far = 60;
  key.shadow.bias = -0.0005;
  scene.add(key);

  const fill = new THREE.DirectionalLight(0x8ddaff, 1.05);
  fill.position.set(8, 6, -6);
  scene.add(fill);

  const rim = new THREE.PointLight(0x55e6ff, 22, 42, 2);
  rim.position.set(-8, 6, -6);
  scene.add(rim);

  const warm = new THREE.PointLight(0xffb46a, 12, 30, 2);
  warm.position.set(8, 3, 7);
  scene.add(warm);

  const accentLight = new THREE.PointLight(0x55e6ff, 9, 24, 2);
  accentLight.position.set(0, 2.2, -3.5);
  scene.add(accentLight);

  const world = new THREE.Group();
  scene.add(world);

  const setBayStart = buildStation(world);
  let spawnZ: number;

  // The defense line intensifies as the aliens get close.
  const defenseLine = new THREE.Mesh(
    new THREE.BoxGeometry(11.15, 0.065, 0.115),
    new THREE.MeshStandardMaterial({ color: 0xffb07a, emissive: 0xff7a4a, emissiveIntensity: 1.0, roughness: 0.35, metalness: 0.2 })
  );
  defenseLine.position.set(0, 0.21, -1.35);
  world.add(defenseLine);

  const defenseCore = new THREE.Mesh(
    new THREE.BoxGeometry(11.15, 0.025, 0.042),
    new THREE.MeshBasicMaterial({ color: 0xffe2b8, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false })
  );
  defenseCore.position.set(0, 0.26, -1.35);
  world.add(defenseCore);

  const defenseGlow = new THREE.Mesh(
    new THREE.PlaneGeometry(11.3, 0.94),
    new THREE.MeshBasicMaterial({
      color: 0xff773f,
      map: lightFalloff(),
      transparent: true,
      opacity: 0.14,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  defenseGlow.rotation.x = -Math.PI / 2;
  defenseGlow.position.set(0, 0.207, -1.35);
  world.add(defenseGlow);

  // ---- Cloning pad grid (big, bottom of the screen) ----
  const padGroup = new THREE.Group();
  padGroup.position.set(PAD_CENTER_X, 0, PAD_CENTER_Z);
  world.add(padGroup);

  // A single opaque backing separates the playable grid from the scenery.
  const width = MAX_COLS * CELL_SIZE;
  const depth = MAX_ROWS * CELL_SIZE;
  const padRim = new THREE.Mesh(
    new RoundedBoxGeometry(width + 0.38, 0.25, depth + 0.38, 3, 0.11),
    new THREE.MeshStandardMaterial({ color: 0x487199, roughness: 0.32, metalness: 0.46 })
  );
  padRim.position.y = PAD_Y - 0.19;
  padRim.castShadow = true;
  padGroup.add(padRim);
  const base = new THREE.Mesh(
    new RoundedBoxGeometry(width + 0.2, 0.12, depth + 0.2, 2, 0.06),
    new THREE.MeshBasicMaterial({ color: 0x071429, fog: false })
  );
  base.position.y = PAD_Y - 0.10;
  padGroup.add(base);

  // Gently crowned keys with a shared satin finish on all selection states.
  const tile = new RoundedBoxGeometry(CELL_SIZE * 0.94, CELL_SIZE * 0.94, 0.24, 3, 0.12);
  tile.scale(1, 1, 0.17 / 0.24);
  const surface = tileFinish();
  const tileMaterial = (color: number) => new THREE.MeshStandardMaterial({ color, map: surface, metalness: 0.19, roughness: 0.48, emissive: color, emissiveIntensity: 0.12 });
  const idle = tileMaterial(0x2a406f);
  const hovered = tileMaterial(0x5c80aa);
  const preview = tileMaterial(0x777e89);
  const selected = tileMaterial(0x08679e);
  const exact = tileMaterial(0x128051);
  const over = tileMaterial(0xbb301b);
  const kept = tileMaterial(0xb4731b);
  const added = tileMaterial(0x008eaa);
  const removed = tileMaterial(0x873944);
  const grid = new THREE.Group();
  padGroup.add(grid);
  const frames = Array.from({ length: limit }, (_, index) => {
    const { col, row } = framePosition(index);
    const cell = new THREE.Mesh(tile, idle);
    cell.rotation.x = -Math.PI / 2;
    cell.scale.set(0.89, 0.77, 1);
    cell.position.set(col - MAX_COLS / 2, PAD_Y - 0.085, row - MAX_ROWS / 2);
    grid.add(cell);
    return cell;
  });
  const cells: THREE.Mesh<RoundedBoxGeometry, THREE.MeshStandardMaterial>[] = [];
  for (let r = 0; r < MAX_ROWS; r++) {
    for (let c = 0; c < MAX_COLS; c++) {
      const cell = new THREE.Mesh(tile, idle);
      cell.rotation.x = -Math.PI / 2;
      cell.position.set(GRID_ORIGIN_X + c * CELL_SIZE, PAD_Y - 0.085, GRID_FAR_Z + r * CELL_SIZE);
      grid.add(cell);
      cells.push(cell);
    }
  }

  // Draw numbers in screen space, independent of perspective, bloom and lighting.
  const labels = document.getElementById('board-labels')!;
  function makeLabel(value: number, axis: string) {
    const label = document.createElement('span');
    label.className = axis;
    label.textContent = String(value);
    labels.append(label);
    return label;
  }
  const rowLabels = Array.from({ length: MAX_ROWS }, (_, r) => makeLabel(MAX_ROWS - r, 'row'));
  const colLabels = Array.from({ length: MAX_COLS }, (_, c) => makeLabel(c + 1, 'col'));
  const project = (x: number, z: number) =>
    new THREE.Vector3(PAD_CENTER_X + x, PAD_Y, PAD_CENTER_Z + z).project(camera);

  function placeLabels(w: number, h: number) {
    const step = (project(0, -depth / 2).y - project(0, -depth / 2 + CELL_SIZE).y) * h / 2;
    const size = Math.min(42, step * 0.92);
    labels.style.setProperty('--diameter', size + 'px');
    labels.style.fontSize = Math.min(26, Math.max(14, size * 0.68)) + 'px';
    rowLabels.forEach((label, r) => {
      const point = project(-width / 2 - 0.2, GRID_FAR_Z + r * CELL_SIZE);
      label.style.left = ((point.x + 1) * w / 2 - size * 0.72) + 'px';
      label.style.top = ((1 - point.y) * h / 2) + 'px';
    });
    colLabels.forEach((label, c) => {
      const point = project(GRID_ORIGIN_X + c * CELL_SIZE, depth / 2 + 0.18);
      label.style.left = ((point.x + 1) * w / 2) + 'px';
      label.style.top = ((1 - point.y) * h / 2 + size * 0.77) + 'px';
    });
  }

  function updatePad(rect: Selection | null, hover: PadCell | null, target: number | null, quantity?: number, guided?: boolean, initial?: number) {
    frames.forEach((cell, index) => {
      cell.visible = quantity !== undefined;
      if (quantity !== undefined && initial !== undefined) {
        cell.material = index < quantity ? (index < initial ? kept : added)
          : index < initial ? removed : idle;
      }
    });
    const count = rect ? rect.rows * rect.cols : 0;
    const active = rect && !isFormation(rect) ? preview
      : count === target ? exact : selected;
    const inRow = (r: number) => !!rect && r >= rect.startRow && r < rect.startRow + rect.rows;
    const inCol = (c: number) => !!rect && c >= rect.startCol && c < rect.startCol + rect.cols;
    rowLabels.forEach((label, r) => label.classList.toggle('lit', inRow(r)));
    colLabels.forEach((label, c) => label.classList.toggle('lit', inCol(c)));
    cells.forEach((cell, i) => {
      const r = Math.floor(i / MAX_COLS);
      const c = i % MAX_COLS;
      cell.visible = quantity === undefined;
      if (!cell.visible) return;
      if (guided && c === 0 && inRow(r) && count !== target) {
        cell.material = selected;
        return;
      }
      // Guided play adds whole columns. Free play fills rows.
      const surplus = target !== null && rect && isFormation(rect) && formationIndex(r - rect.startRow, c - rect.startCol, rect.rows, rect.cols, !!guided) >= target;
      cell.material = inRow(r) && inCol(c) ? (surplus ? over : active)
        : hover?.row === r && hover.col === c ? hovered : idle;
    });
  }

  const robotGroup = new THREE.Group();
  world.add(robotGroup);

  const effectsGroup = new THREE.Group();
  world.add(effectsGroup);

  const batches = createBatches(scene);
  const syncFragments = createFragments(scene, camera, effectsGroup);

  // Render to the antialiased drawing buffer so narrow tile edges stay smooth.
  function render() {
    batches.sync(world);
    syncFragments();
    renderer.render(scene, camera);
  }

  function shakeCamera(x: number, y: number) {
    camera.position.set(eye.x + x, eye.y + y, eye.z);
    camera.lookAt(center);
  }

  function resize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    // A longer lens on tall screens keeps distant invaders readable.
    eye.set(0, 20, 12).multiplyScalar(Math.max(1, h / w)).add(center);
    camera.aspect = w / h;
    camera.zoom = 1;
    camera.clearViewOffset();
    shakeCamera(0, 0);
    camera.updateMatrixWorld();

    // Fit the near corners (widest part) before anchoring the station to the bottom.
    const top = project(0, -depth / 2).y;
    const bottom = project(0, depth / 2).y;
    const nearWidth = project(width / 2, depth / 2).x;
    const header = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--hud-space'));
    const available = h - header;
    // Preserve the pad scale, including on short landscape screens.
    const maxHeight = Math.max(1, header ? available * 0.51 : Math.min(h * 0.5, (h - 84) / 1.79));
    // Apply the margin after fitting both axes. Preserve small touch targets,
    // then give the station breathing room as the available space grows.
    const fit = Math.min(0.82 / nearWidth, 2 * maxHeight / h / (top - bottom));
    const fittedHeight = (top - bottom) * h * fit / 2;
    const inset = THREE.MathUtils.smoothstep(fittedHeight, 205, 350) * 0.21;
    camera.zoom = fit * (1 - inset);
    camera.updateProjectionMatrix();
    const margin = h < 540 ? 24 : Math.max(34, h * 0.038);
    const base = new THREE.Vector3(0, -1.04, 8.63).project(camera);
    const offsetY = (1 - base.y) * h / 2 - (h - margin);
    camera.setViewOffset(w, h, 0, offsetY, w, h);

    // Project the upper margin onto the runway instead of assuming a fixed
    // length. Leave headroom for the antennae of the last row.
    const ray = new THREE.Raycaster();
    const upperEdge = header || (h <= 540 ? 42 : 61);
    ray.setFromCamera(new THREE.Vector2(0, 1 - 2 * upperEdge / h), camera);
    const farZ = ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.16), new THREE.Vector3())?.z ?? -7.3;
    const bayStart = Math.min(-7.3, farZ);
    setBayStart(bayStart);
    spawnZ = bayStart + 1.8;
    placeLabels(w, h);
    renderer.setSize(w, h);
  }
  resize();
  window.addEventListener('resize', resize);

  world.userData.defenseLine = defenseLine;
  world.userData.defenseGlow = defenseGlow;
  world.userData.defenseCore = defenseCore;
  world.userData.accentLight = accentLight;

  function dispose() {
    window.removeEventListener('resize', resize);
    batches.dispose();
    envRT.dispose();
    renderer.dispose();
  }

  return {
    scene,
    camera,
    renderer,
    world,
    get spawnZ() { return spawnZ; },
    grid,
    robotGroup,
    effectsGroup,
    updatePad,
    shakeCamera,
    render,
    resize,
    dispose,
  };
}
