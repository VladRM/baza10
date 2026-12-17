import './style.css';
import { ALIEN_STOP_Z, approachProgress, approachZ } from './game/approach';
import { FIRE_MS, IMPACT_MS, RESOLVE_MS, planAttack } from './game/attack';
import { scoreWave, speedBonus, surplusDamage, comboMultiplier, WAVE_TIME } from './game/scoring';
import { Timeline } from './game/timeline';
import { createHandles } from './render/handles';
import {
  MAX_COLS, CELL_SIZE, PAD_CENTER_X, PAD_CENTER_Z, GRID_ORIGIN_X, GRID_FAR_Z, PAD_Y,
  cellAt, rectFromAnchor, isFormation, cornerCell, resizeFromCorner, type Corner, type PadCell, type Selection,
} from './game/board';
import * as THREE from 'three';
import { createScene } from './render/scene';
import { launchRobot, animateAttack, markSurplus, createRobot, createAlien, disposeRobot, disposeAlien, Robot, Alien } from './render/robots';
import { createWavePlan, WaveDef } from './game/missions';

type Phase = 'start' | 'playing' | 'resolving' | 'gameover';

interface GameState extends Selection {
  phase: Phase;
  wave: WaveDef;
  waveNumber: number;
  score: number;
  combo: number;
  bestCombo: number;
  shield: number; // 0-100
  perfectWaves: number;
  timeLeft: number;
}


const ROBOT_SCALE = 0.85;
const SURFACE_Y = PAD_Y + 0.02;

const EMPTY: Selection = { startRow: 0, startCol: 0, rows: 0, cols: 0 };

const canvas = document.getElementById('game') as HTMLCanvasElement;
const ctx = createScene(canvas);
const handles = createHandles(ctx.camera);
const timeline = new Timeline();
const pauseDialog = document.querySelector<HTMLDialogElement>('#pause-dialog')!;

const robots: Robot[] = [];
const aliens: Alien[] = [];

// Each run follows a wave plan: values never repeat (until the whole 30-value
// set is exhausted) and buckets grow progressively from 4 up to 72.
let wavePlan: WaveDef[] = createWavePlan();
function waveFor(waveNumber: number): WaveDef {
  while (wavePlan.length < waveNumber) wavePlan = wavePlan.concat(createWavePlan());
  return wavePlan[waveNumber - 1];
}

const state: GameState = {
  phase: 'start',
  wave: waveFor(1),
  waveNumber: 1,
  ...EMPTY,
  score: 0,
  combo: 0,
  bestCombo: 0,
  shield: 100,
  perfectWaves: 0,
  timeLeft: WAVE_TIME,
};

// UI refs
const waveNameEl = document.getElementById('wave-name')!;
const scoreValueEl = document.getElementById('score-value')!;
const objectiveCardEl = document.getElementById('objective-card')!;
const targetNumEl = document.getElementById('target-num')!;
const shieldRiskEl = document.getElementById('shield-risk')!;
const bonusEl = document.getElementById('time-bonus')!;
const bonusBadge = document.querySelector<HTMLElement>('.time-badge')!;
const timerEl = document.getElementById('timer')!;
const objectiveHintEl = document.getElementById('objective-hint')!;
const progressFillEl = document.getElementById('progress-fill') as HTMLElement;
const currentCountEl = document.getElementById('current-count')!;
const targetCountEl = document.getElementById('target-count')!;
const equationEl = document.getElementById('equation')!;
const eqRowsEl = document.getElementById('eq-rows')!;
const eqColsEl = document.getElementById('eq-cols')!;
const eqTotalEl = document.getElementById('eq-total')!;
const feedbackEl = document.getElementById('feedback')!;
const overlayEl = document.getElementById('result-overlay')!;
const resultEmojiEl = document.getElementById('result-emoji')!;
const resultTitleEl = document.getElementById('result-title')!;
const resultDetailEl = document.getElementById('result-detail')!;
const resultSubEl = document.getElementById('result-sub')!;
const resultStatsEl = document.getElementById('result-stats')!;
const nextBtn = document.getElementById('next-btn') as HTMLButtonElement;
const comboBadgeEl = document.getElementById('combo-badge')!;
const shieldFillEl = document.getElementById('shield-fill') as HTMLElement;
const shieldTextEl = document.getElementById('shield-text')!;
const startOverlayEl = document.getElementById('start-overlay')!;
const startBtn = document.getElementById('start-btn') as HTMLButtonElement;
const flashEl = document.getElementById('flash')!;
const hudEl = document.getElementById('hud')!;

function total() { return state.rows * state.cols; }
function clamp(v: number, min: number, max: number) { return Math.max(min, Math.min(max, v)); }
function showFeedback(message: string, kind: 'good' | 'warn' | 'bad') {
  feedbackEl.textContent = message;
  feedbackEl.className = `feedback ${kind}`;
}
function hideFeedback() { feedbackEl.classList.add('hidden'); }

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
function flash(kind: 'good' | 'bad' | 'hit' = 'hit') {
  if (reduceMotion.matches) return;
  flashEl.className = `flash show ${kind}`;
  timeline.after(90, () => { flashEl.className = 'flash'; });
}

function screenShake(amount = 0.35, duration = 180) {
  if (reduceMotion.matches) return;
  ctx.camera.userData.shakeAmount = amount;
  ctx.camera.userData.shakeUntil = timeline.now + duration;
}

// Tiny WebAudio beeps (no assets)
let audioCtx: AudioContext | null = null;
function ensureAudio() {
  if (!audioCtx) audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
  if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
}
function beep(freq = 440, dur = 0.08, type: OscillatorType = 'sine', vol = 0.05, slide = 0) {
  if (!audioCtx) return;
  const t0 = audioCtx.currentTime;
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), t0 + dur);
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain).connect(audioCtx.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}
function sfxClick() { beep(520, 0.05, 'square', 0.03, -120); }
function sfxSend() { beep(220, 0.08, 'sawtooth', 0.04, 180); beep(440, 0.12, 'triangle', 0.04, 120); }
function sfxHit() { beep(140, 0.08, 'square', 0.05, -60); }
function sfxPerfect() { beep(660, 0.08, 'sine', 0.05, 0); timeline.after(70, () => beep(990, 0.12, 'sine', 0.05, 0)); }
function sfxBad() { beep(180, 0.14, 'sawtooth', 0.04, -80); }
function sfxShield() { beep(90, 0.18, 'sawtooth', 0.06, -30); }

function setShield(value: number) {
  state.shield = clamp(value, 0, 100);
  shieldFillEl.style.width = `${state.shield}%`;
  shieldTextEl.textContent = `${Math.round(state.shield)}%`;
  shieldFillEl.classList.toggle('low', state.shield <= 35);
}

function updateComboBadge() {
  if (state.combo >= 2) {
    const mult = comboMultiplier(state.combo);
    comboBadgeEl.textContent = `COMBO x${mult}`;
    comboBadgeEl.classList.remove('hidden');
  } else {
    comboBadgeEl.classList.add('hidden');
  }
}

function announceWave() {
  objectiveCardEl.classList.remove('wave-in');
  void objectiveCardEl.offsetWidth;
  objectiveCardEl.classList.add('wave-in');
}

function padCellPosition(row: number, col: number): THREE.Vector3 {
  return new THREE.Vector3(
    PAD_CENTER_X + GRID_ORIGIN_X + col * CELL_SIZE,
    SURFACE_Y,
    PAD_CENTER_Z + GRID_FAR_Z + row * CELL_SIZE
  );
}

function clearRobots() {
  for (const r of robots) { ctx.robotGroup.remove(r.group); disposeRobot(r); }
  robots.length = 0;
}
function clearAliens() {
  for (const a of aliens) { ctx.world.remove(a.group); disposeAlien(a); }
  aliens.length = 0;
}
function clearEffects() {
  for (let i = ctx.effectsGroup.children.length - 1; i >= 0; i--) {
    const p = ctx.effectsGroup.children[i] as THREE.Mesh;
    ctx.effectsGroup.remove(p);
    if (p.geometry) p.geometry.dispose();
    if (p.material) (p.material as THREE.Material).dispose();
  }
}

function rebuildRobots() {
  // Retain robots on shared cells when a drag grows, shrinks or changes direction.
  const existing = new Map(robots.map(robot => [robot.group.userData.cell as number, robot]));
  robots.length = 0;
  for (let r = state.startRow; r < state.startRow + state.rows; r++) {
    for (let c = state.startCol; c < state.startCol + state.cols; c++) {
      const key = r * MAX_COLS + c;
      const previous = existing.get(key);
      if (previous) {
        robots.push(previous);
        existing.delete(key);
        continue;
      }
      const robot = createRobot();
      const g = robot.group;
      g.userData.cell = key;
      g.position.copy(padCellPosition(r, c));
      // Center the projected body over the cell, accounting for its height.
      g.position.z += 0.18;
      robot.baseY = SURFACE_Y;
      g.scale.setScalar(reduceMotion.matches ? ROBOT_SCALE : 0.5);
      g.userData.popIn = !reduceMotion.matches;
      ctx.robotGroup.add(g);
      robots.push(robot);
    }
  }
  robots.forEach((robot, i) => markSurplus(robot, i >= state.wave.target));
  for (const robot of existing.values()) {
    ctx.robotGroup.remove(robot.group);
    disposeRobot(robot);
  }
}

function spawnWaveAliens(count: number) {
  clearAliens();
  // Fit even the 72-alien wave into the visible lane. Keep the early waves large.
  const cols = Math.ceil(Math.sqrt(count * 2));
  const rowsCount = Math.ceil(count / cols);
  const spacingX = Math.min(1.25, 10.4 / cols);
  const spacingZ = Math.min(1.15, 3.6 / rowsCount);
  const scale = Math.min(spacingX, spacingZ) * 0.94;
  let placed = 0;
  for (let r = 0; r < rowsCount && placed < count; r++) {
    const rowCount = Math.min(cols, count - r * cols);
    const rowOffset = (cols - rowCount) / 2;
    for (let c = 0; c < rowCount; c++) {
      const alien = createAlien();
      const x = (c + rowOffset - (cols - 1) / 2) * spacingX;
      alien.rowOffset = r * spacingZ;
      alien.group.position.set(x, 0.22, ctx.spawnZ + alien.rowOffset);
      alien.group.rotation.y = -Math.PI / 2; // face +Z (toward grid/camera)
      alien.group.scale.setScalar(0.01);
      alien.group.userData.popIn = 1;
      alien.group.userData.popTargetScale = scale;
      alien.group.userData.popDelay = Math.min(0.45, placed * 0.015);
      ctx.world.add(alien.group);
      aliens.push(alien);
      placed++;
    }
  }
}

function positionInvaders() {
  const depth = aliens.at(-1)?.rowOffset ?? 0;
  const progress = state.phase === 'start' ? 0 : approachProgress(state.waveNumber, WAVE_TIME - state.timeLeft);
  const rear = approachZ(ctx.spawnZ, depth, progress);
  for (const alien of aliens) alien.group.position.z = rear + alien.rowOffset;
  return progress;
}

let autoSendTimer: number | null = null;
type Resize = { corner: Corner; offsetX: number; offsetZ: number };
let drag: { id: number; anchor: PadCell; current: PadCell; previous: Selection; resize?: Resize } | null = null;
let hoverCell: PadCell | null = null;

function draftRect() {
  if (!drag) return null;
  return drag.resize
    ? resizeFromCorner(drag.previous, drag.resize.corner, drag.current)
    : rectFromAnchor(drag.anchor, drag.current);
}

function updatePad() {
  const rect = draftRect() ?? (total() ? state : null);
  const editable = state.phase === 'playing' && total() > 0 && (!drag || drag.resize)
    && (total() !== state.wave.target || !!drag);
  handles.show(editable ? rect : null, drag?.resize?.corner);
  ctx.updatePad(rect, hoverCell, state.wave.target);
}

function syncTimer() {
  // Avoid showing an extra second from floating-point drift at whole seconds.
  const seconds = Math.ceil(Math.round(state.timeLeft * 1000) / 1000);
  const label = `${seconds} s`;
  if (timerEl.textContent !== label) timerEl.textContent = label;
  const bonus = total() > state.wave.target ? '+0' : '+' + speedBonus(state.timeLeft);
  if (bonusEl.textContent !== bonus) bonusEl.textContent = bonus;
  objectiveCardEl.classList.toggle('danger', seconds <= 4 && state.phase === 'playing' && !autoSendTimer);
}

function syncUI() {
  const t = total();
  const target = state.wave.target;
  const draft = draftRect();
  const incomplete = draft && !isFormation(draft);
  const resolving = state.phase === 'resolving';
  waveNameEl.textContent = String(state.waveNumber);
  scoreValueEl.textContent = String(state.score);
  currentCountEl.textContent = String(t);
  targetCountEl.textContent = targetNumEl.textContent = String(target);
  progressFillEl.style.width = `${Math.min(t / target, 1) * 100}%`;
  progressFillEl.classList.toggle('exact', t === target);
  progressFillEl.classList.toggle('over', t > target);

  const extra = Math.max(0, t - target);
  bonusBadge.classList.toggle('forfeit', extra > 0);
  const risk = resolving ? 0 : surplusDamage(extra, state.shield);
  shieldRiskEl.style.left = (state.shield - risk) + '%';
  shieldRiskEl.style.width = risk + '%';
  objectiveCardEl.classList.toggle('at-risk', risk > 0);
  shieldTextEl.textContent = risk ? `${state.shield}% → ${state.shield - risk}%` : `${state.shield}%`;
  let hint = `Ai nevoie de exact ${target} roboti. Trage pe diagonala.`;
  if (incomplete) {
    hint = draft.rows === 1 && draft.cols === 1 ? 'Trage pe diagonala.'
      : draft.rows === 1 ? 'Trage in sus sau in jos.' : 'Trage la stanga sau la dreapta.';
  } else if (t === target) {
    hint = drag ? 'Perfect! Da drumul pentru atac.' : 'La atac!';
  } else if (t > target) {
    hint = `${extra === 1 ? 'Un robot' : extra} in plus consuma ${risk}% din scut!`;
  } else if (t > 0) {
    hint = target - t === 1 ? 'Mai trebuie un robot.' : `Mai trebuie ${target - t} roboti.`;
  }
  if (t && t !== target && !drag && !resolving) hint += ' Trage de colturi.';
  objectiveHintEl.textContent = hint;
  objectiveHintEl.classList.toggle('hidden', resolving);
  equationEl.classList.toggle('hidden', !t && !incomplete);
  equationEl.classList.toggle('inactive', !!incomplete);
  equationEl.classList.toggle('match', t === target);
  equationEl.classList.toggle('over', t > target);
  eqRowsEl.textContent = String(draft?.rows ?? state.rows);
  eqColsEl.textContent = String(draft?.cols ?? state.cols);
  eqTotalEl.textContent = incomplete ? '–' : String(t);
  updatePad();
  syncTimer();
  updateComboBadge();
}

function cancelAutoSend() {
  if (autoSendTimer !== null) { timeline.cancel(autoSendTimer); autoSendTimer = null; }
}

function applySelection(rect: Selection) {
  // Only a valid rectangle creates robots or counts towards the wave.
  const next = isFormation(rect) ? rect : EMPTY;
  if (next.rows !== state.rows || next.cols !== state.cols ||
      next.startRow !== state.startRow || next.startCol !== state.startCol) {
    Object.assign(state, next);
    rebuildRobots();
    if (total()) sfxClick();
  }
  syncUI();
}

// Lock the completed formation during the short beat before launch.
function maybeAutoSend() {
  if (state.phase !== 'playing' || total() !== state.wave.target || autoSendTimer !== null) return;
  canvas.style.cursor = 'default';
  beep(760, 0.06, 'triangle', 0.04, 80);
  autoSendTimer = timeline.after(420, sendRobots);
}

function spawnRing(center: THREE.Vector3, color: number, maxRadius = 3.5, duration = 0.55) {
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.55, 0.72, 40),
    new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.set(center.x, PAD_Y + 0.01, center.z);
  ring.userData.kind = 'ring';
  ring.userData.life = duration;
  ring.userData.maxLife = duration;
  ring.userData.maxRadius = maxRadius;
  ring.userData.vel = new THREE.Vector3();
  ring.userData.spin = new THREE.Vector3();
  ctx.effectsGroup.add(ring);
}

function spawnBurst(color: number, center: THREE.Vector3, count = 24, speed = 4) {
  for (let i = 0; i < count; i++) {
    const geo = new THREE.BoxGeometry(0.18, 0.18, 0.18);
    const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.95 });
    const p = new THREE.Mesh(geo, mat);
    p.position.copy(center);
    p.position.x += (Math.random() - 0.5) * 0.6;
    p.position.y += (Math.random() - 0.5) * 0.4;
    p.position.z += (Math.random() - 0.5) * 0.6;
    p.userData.vel = new THREE.Vector3((Math.random() - 0.5) * speed, Math.random() * speed * 0.8 + 1.2, (Math.random() - 0.5) * speed);
    p.userData.life = 0.8 + Math.random() * 0.5;
    p.userData.maxLife = p.userData.life;
    p.userData.spin = new THREE.Vector3(Math.random() * 6, Math.random() * 6, Math.random() * 6);
    ctx.effectsGroup.add(p);
  }
}

function beginWave(waveNumber: number) {
  cancelAutoSend();
  state.waveNumber = waveNumber;
  state.wave = waveFor(waveNumber);
  state.phase = 'playing';
  state.timeLeft = WAVE_TIME;
  Object.assign(state, EMPTY);
  hideFeedback();
  clearEffects();
  clearRobots();
  spawnWaveAliens(state.wave.target);
  syncUI();
  announceWave();
}

function startRun() {
  cancelAutoSend();
  ensureAudio();
  last = performance.now();
  wavePlan = createWavePlan(); // fresh run: targets never repeat, easy -> hard
  state.score = 0;
  state.combo = 0;
  state.bestCombo = 0;
  state.perfectWaves = 0;
  setShield(100);
  overlayEl.classList.add('hidden');
  startOverlayEl.classList.add('hidden');
  hudEl.classList.remove('menu');
  hideFeedback();
  beginWave(1);
}

function endGame() {
  state.phase = 'gameover';
  syncUI();
  resultEmojiEl.textContent = state.score >= 600 ? '🏆' : '🤖';
  resultTitleEl.textContent = 'Baza a căzut!';
  resultDetailEl.textContent = `Scor: ${state.score}`;
  resultSubEl.textContent = state.perfectWaves > 0
    ? `Ai rezistat ${state.waveNumber} valuri. Data viitoare mai departe!`
    : `Ai rezistat ${state.waveNumber} valuri. Poți mai mult!`;
  resultStatsEl.innerHTML = `
    <div class="stat"><div class="stat-value">${state.waveNumber}</div><div class="stat-label">Valuri</div></div>
    <div class="stat"><div class="stat-value">${state.perfectWaves}</div><div class="stat-label">Perfecte</div></div>
    <div class="stat"><div class="stat-value">${state.bestCombo}</div><div class="stat-label">Combo max</div></div>
  `;
  overlayEl.classList.remove('hidden');
  hudEl.classList.add('menu');
  beep(120, 0.25, 'sawtooth', 0.05, -40);
}

function sendRobots() {
  if (state.phase !== 'playing') return;
  const t = total();
  const timedOut = state.timeLeft <= 0;
  // An empty grid can only be "sent" by the timer running out.
  if (t === 0 && !timedOut) return;
  cancelAutoSend();
  ensureAudio();
  const target = state.wave.target;
  state.phase = 'resolving';
  releaseDrag();
  hoverCell = null;
  canvas.style.cursor = 'default';
  hideFeedback();
  if (t) sfxSend();

  // Charge pulse under the formation.
  if (t > 0 && t <= target) {
    const lx = PAD_CENTER_X + GRID_ORIGIN_X + (state.startCol + state.cols / 2 - 0.5) * CELL_SIZE;
    const lz = PAD_CENTER_Z + GRID_FAR_Z + (state.startRow + state.rows / 2 - 0.5) * CELL_SIZE;
    const pulseRadius = Math.max(state.rows, state.cols) * CELL_SIZE * 0.85 + 0.9;
    spawnRing(new THREE.Vector3(lx, 0, lz), 0x55e6ff, pulseRadius, 0.45);
  }

  const diff = t - target;
  const result = scoreWave(target, t, state.timeLeft, state.combo, state.shield);
  const damage = state.shield - result.shield;
  state.combo = result.combo;
  state.bestCombo = Math.max(state.bestCombo, state.combo);
  state.score += result.points;
  setShield(result.shield);

  if (t === 0) {
    showFeedback(`Timpul a expirat! Scut −${damage}%`, 'bad');
    sfxBad();
  } else if (diff === 0) {
    state.perfectWaves += 1;
    showFeedback(`Perfect! +${result.points} puncte (${result.bonus} din viteza)`, 'good');
    sfxPerfect();
    flash('good');
  } else if (diff < 0) {
    showFeedback(`Scut −${damage}% · +${result.points} puncte`, 'bad');
    sfxBad();
  } else {
    showFeedback(`${diff} fara tinta. Scut −${damage}% · 0 puncte`, 'bad');
    sfxShield();
    flash('bad');
  }
  syncUI();

  // Assign individual targets in the same order as the board preview.
  positionInvaders();
  const aliveAliens = aliens.filter(a => a.alive);
  const aliensToHit = Math.min(t, aliveAliens.length);
  // Pick the aliens closest to the base (frontmost) so the clash happens near the defense line.
  const alienTargets = aliveAliens.slice().sort((a, b) => b.group.position.z - a.group.position.z).slice(0, aliensToHit);

  const slots = planAttack(robots.map(r => r.group.position), alienTargets.map(a => a.group.position), state.cols);
  for (let i = 0; i < robots.length; i++) {
    const robot = robots[i];
    robot.group.userData.popIn = false;
    robot.group.scale.setScalar(ROBOT_SCALE);
    if (i >= aliensToHit) {
      // Unpaired units have used shield power but cannot attack.
      robot.state = 'offline';
      robot.group.scale.setScalar(ROBOT_SCALE * 0.8);
      continue;
    }
    const slot = slots[i];
    launchRobot(robot, alienTargets[slot.target], slot, timeline.now, i);
  }
  if (aliensToHit) timeline.after(FIRE_MS, () => beep(1250, 0.22, 'triangle', 0.045, -1000));

  // Collisions
  timeline.after(IMPACT_MS, () => {
    let hits = 0;
    const impactCenter = new THREE.Vector3(0, 0.8, -1.5);
    if (alienTargets.length > 0) {
      impactCenter.set(0, 0, 0);
      for (const a of alienTargets) impactCenter.add(a.group.position);
      impactCenter.divideScalar(alienTargets.length);
      impactCenter.y = 0.8;
    }
    // Keep the particle count sane when a full 8x9 formation (72 robots) attacks.
    const hitBurst = diff > 0 ? 3 : alienTargets.length > 24 ? 4 : alienTargets.length > 12 ? 8 : 14;
    for (let i = 0; i < alienTargets.length; i++) {
      const a = alienTargets[i];
      if (!a.alive) continue;
      a.alive = false;
      a.state = 'dead';
      a.group.visible = false;
      spawnBurst(0xd67aff, a.group.position.clone().add(new THREE.Vector3(0, 0.55, 0)), hitBurst, 4.5);
      spawnBurst(0xffe45c, a.group.position.clone().add(new THREE.Vector3(0, 0.55, 0)), Math.max(3, Math.round(hitBurst * 0.6)), 3);
      hits++;
    }
    if (hits > 0 && diff <= 0) {
      spawnBurst(0x7dff9a, impactCenter, alienTargets.length > 24 ? 10 : 24, 5);
      spawnBurst(0x55e6ff, impactCenter.clone().add(new THREE.Vector3(0, -0.2, 0.6)), alienTargets.length > 24 ? 6 : 12, 4);
      screenShake(0.28, 170);
      flash('hit');
      sfxHit();
      const ringCenter = new THREE.Vector3(impactCenter.x, 0, impactCenter.z);
      spawnRing(ringCenter, 0xff8ae0, alienTargets.length > 24 ? 6.0 : 4.6, 0.55);
      spawnRing(ringCenter, 0x55e6ff, alienTargets.length > 24 ? 4.0 : 3.1, 0.45);
    }
  });

  // Resolve aftermath
  timeline.after(RESOLVE_MS, () => {
    // any remaining alive aliens are leaks (if we sent too few)
    const remaining = aliens.filter(a => a.alive);
    if (diff < 0 && remaining.length > 0) {
      for (const a of remaining) {
        a.alive = false;
        a.group.visible = false;
        spawnBurst(0xff6a9a, a.group.position.clone().add(new THREE.Vector3(0, 0.55, 0.4)), remaining.length > 24 ? 4 : 10, 3.2);
      }
      screenShake(0.45, 260);
      flash('bad');
      sfxShield();
      spawnRing(new THREE.Vector3(0, 0, ALIEN_STOP_Z), 0xff6a9a, 5.2, 0.6);
    } else {
      // clean any leftovers (shouldn't happen when exact/over)
      for (const a of remaining) { a.alive = false; a.group.visible = false; }
    }

    timeline.after(650, () => {
      clearAliens();
      clearRobots();
      clearEffects();
      if (state.shield <= 0) {
        endGame();
      } else {
        beginWave(state.waveNumber + 1);
      }
    });
  });
}

// --- Direct selection: 3D pad raycasting + drag rectangle ---
const raycaster = new THREE.Raycaster();
const pointerNdc = new THREE.Vector2();
const PAD_PLANE = new THREE.Plane(new THREE.Vector3(0, 1, 0), -PAD_Y);

function padPoint(e: PointerEvent) {
  const rect = canvas.getBoundingClientRect();
  pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
  pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(pointerNdc, ctx.camera);
  return raycaster.ray.intersectPlane(PAD_PLANE, new THREE.Vector3());
}

function pointerCell(point: THREE.Vector3 | null, resizing = false) {
  if (!point) return null;
  const offset = resizing && drag?.resize;
  return cellAt(point.x + (offset ? offset.offsetX : 0), point.z + (offset ? offset.offsetZ : 0), resizing);
}

function cursor(corner: Corner | undefined, cell: PadCell | null) {
  canvas.style.cursor = corner ? corner + '-resize' : cell ? 'crosshair' : 'default';
}

function releaseDrag() {
  const id = drag?.id;
  drag = null;
  if (id !== undefined && canvas.hasPointerCapture(id)) canvas.releasePointerCapture(id);
}

function cancelDrag(e?: PointerEvent) {
  if (e && e.pointerId !== drag?.id) return;
  if (!drag) {
    if (hoverCell) {
      hoverCell = null;
      canvas.style.cursor = 'default';
      updatePad();
    }
    return;
  }
  const previous = drag.previous;
  releaseDrag();
  hoverCell = null;
  canvas.style.cursor = 'default';
  applySelection(previous);
}

canvas.addEventListener('pointerdown', e => {
  if (pauseDialog.open || state.phase !== 'playing' || autoSendTimer || drag || e.button !== 0 || !e.isPrimary) return;
  const point = padPoint(e);
  if (!point) return;
  const cell = pointerCell(point);
  const corner = handles.hit(e, cell, state);
  const anchor = corner ? cornerCell(state, corner) : cell;
  if (!anchor) return;
  e.preventDefault();
  canvas.setPointerCapture(e.pointerId);
  const { startRow, startCol, rows, cols } = state;
  drag = { id: e.pointerId, anchor, current: anchor, previous: { startRow, startCol, rows, cols } };
  hoverCell = null;
  cursor(corner, anchor);
  if (corner) {
    // Grabbing the handle at its edge must not immediately add a row or column.
    const center = padCellPosition(anchor.row, anchor.col);
    drag.resize = { corner, offsetX: center.x - point.x, offsetZ: center.z - point.z };
    syncUI();
  } else {
    applySelection(EMPTY);
  }
});

canvas.addEventListener('pointermove', e => {
  if (pauseDialog.open || state.phase !== 'playing' || autoSendTimer || !e.isPrimary || (drag && drag.id !== e.pointerId)) return;
  const cell = pointerCell(padPoint(e), !!drag);
  if (drag) {
    if (!cell || (cell.row === drag.current.row && cell.col === drag.current.col)) return;
    drag.current = cell;
    applySelection(draftRect()!);
  } else {
    const corner = handles.hit(e, cell, state);
    cursor(corner, cell);
    if (cell?.row !== hoverCell?.row || cell?.col !== hoverCell?.col) {
      hoverCell = cell;
      updatePad();
    }
    if (total()) handles.show(state, corner);
  }
});

canvas.addEventListener('pointerup', e => {
  if (!drag || drag.id !== e.pointerId) return;
  const point = padPoint(e);
  drag.current = pointerCell(point, true) ?? drag.current;
  const rect = draftRect()!;
  const previous = drag.previous;
  releaseDrag();
  hoverCell = e.pointerType === 'mouse' ? pointerCell(point) : null;
  applySelection(isFormation(rect) ? rect : previous);
  cursor(handles.hit(e, hoverCell, state), hoverCell);
  if (isFormation(rect)) maybeAutoSend();
  else if (!total()) objectiveHintEl.textContent = 'Trage pe diagonala. Minim 2 × 2.';
});
canvas.addEventListener('pointerleave', () => {
  hoverCell = null;
  updatePad();
});
canvas.addEventListener('pointercancel', cancelDrag);
canvas.addEventListener('lostpointercapture', cancelDrag);
window.addEventListener('blur', () => cancelDrag());
window.addEventListener('resize', () => {
  cancelDrag();
  const previous = aliens[0]?.group.position.z;
  positionInvaders();
  if (state.phase === 'resolving' && previous !== undefined) {
    // When the device rotates, move the firing line and targets together.
    const delta = aliens[0].group.position.z - previous;
    for (const robot of robots) {
      if (robot.attack) {
        robot.attack.target.z += delta;
        robot.attack.destination.z += delta;
        robot.attack.origin.z += delta;
        animateAttack(robot, timeline.now, reduceMotion.matches);
      } else if (robot.state === 'done') {
        robot.group.position.z += delta;
      }
    }
  }
  updatePad();
  ctx.render();
});

function pause(confirmExit = false) {
  if (state.phase !== 'playing' && state.phase !== 'resolving') return;
  cancelDrag();
  document.getElementById('pause-heading')!.textContent = confirmExit ? 'Revii la meniu?' : 'Pauza';
  document.getElementById('pause-info')!.textContent = confirmExit
    ? 'Jocul curent se va incheia.' : `Valul ${state.waveNumber} · Scor ${state.score}`;
  document.getElementById('menu-btn')!.textContent = confirmExit ? 'Da, meniu principal' : 'Meniu principal';
  document.getElementById('resume-btn')!.textContent = confirmExit ? 'Inapoi la joc' : 'Continua';
  pauseDialog.showModal();
  ctx.render();
  audioCtx?.suspend().catch(() => {});
}

function resume() {
  pauseDialog.close();
  last = performance.now();
  ensureAudio();
}

function returnToMenu() {
  pauseDialog.close();
  cancelAutoSend();
  timeline.clear();
  ctx.camera.userData.shakeUntil = 0;
  flashEl.className = 'flash';
  clearEffects();
  clearRobots();
  clearAliens();
  state.phase = 'start';
  Object.assign(state, EMPTY);
  hudEl.classList.add('menu');
  overlayEl.classList.add('hidden');
  startOverlayEl.classList.remove('hidden');
  spawnWaveAliens(6);
  updatePad();
  startBtn.focus();
}

document.getElementById('pause-btn')!.addEventListener('click', () => pause());
document.getElementById('home-btn')!.addEventListener('click', () => pause(true));
document.getElementById('resume-btn')!.addEventListener('click', resume);
document.getElementById('menu-btn')!.addEventListener('click', returnToMenu);
document.getElementById('result-menu')!.addEventListener('click', returnToMenu);
pauseDialog.addEventListener('cancel', e => { e.preventDefault(); resume(); });
document.addEventListener('visibilitychange', () => {
  if (document.hidden && !pauseDialog.open) pause();
});
window.addEventListener('keydown', e => {
  if (e.key !== 'Escape' || e.repeat || pauseDialog.open) return;
  e.preventDefault();
  if (drag) cancelDrag();
  else pause();
});

// Input wiring
nextBtn.addEventListener('click', startRun);
startBtn.addEventListener('click', startRun);

// Animation
let last = performance.now();
function animate() {
  requestAnimationFrame(animate);
  const frameTime = performance.now();
  const elapsed = Math.min(frameTime - last, 250);
  last = frameTime;
  if (pauseDialog.open) return;
  const dt = elapsed / 1000;
  const waveBeforeTick = state.waveNumber;
  timeline.advance(elapsed);
  const now = timeline.now;
  const t = now / 1000;

  // countdown
  if (state.phase === 'playing') {
    // Lock the time bonus on release, before the launch animation.
    if (waveBeforeTick === state.waveNumber && autoSendTimer === null) state.timeLeft -= dt;
    if (Math.round(state.timeLeft * 1000) <= 0) {
      state.timeLeft = 0;
      // auto-send when time runs out (creates urgency)
      sendRobots();
    }
    syncTimer();
  }

  // camera + shake
  const shakeUntil = ctx.camera.userData.shakeUntil || 0;
  const shakeAmount = ctx.camera.userData.shakeAmount || 0;
  let shakeX = 0, shakeY = 0;
  if (now < shakeUntil) {
    const k = (shakeUntil - now) / 180;
    shakeX = (Math.random() - 0.5) * shakeAmount * k;
    shakeY = (Math.random() - 0.5) * shakeAmount * k;
  }
  ctx.shakeCamera(shakeX, shakeY);

  const defenseLine = ctx.world.userData.defenseLine as THREE.Mesh;
  const defenseGlow = ctx.world.userData.defenseGlow as THREE.Mesh;
  const defenseCore = ctx.world.userData.defenseCore as THREE.Mesh;
  const accentLight = ctx.world.userData.accentLight as THREE.PointLight;
  accentLight.intensity = 8 + Math.sin(t * 1.8) * 2;

  // The defense line heats up with the squad's actual progress.
  const pressure = positionInvaders();
  const defenseMat = defenseLine.material as THREE.MeshStandardMaterial;
  defenseMat.emissiveIntensity = 0.75 + Math.sin(t * 4) * 0.28 + pressure * 1.6;
  defenseMat.emissive.setHex(pressure > 0.65 ? 0xff5a3a : 0xff7a4a);
  (defenseGlow.material as THREE.MeshBasicMaterial).opacity = 0.1 + pressure * 0.26 + Math.sin(t * 4) * 0.025;
  (defenseCore.material as THREE.MeshBasicMaterial).opacity = 0.75 + Math.sin(t * 5) * 0.12;

  // robots
  for (const robot of robots) {
    const g = robot.group;
    if (g.userData.popIn) {
      const s = g.scale.x + (ROBOT_SCALE - g.scale.x) * Math.min(dt * 12, 1);
      g.userData.popIn = Math.abs(s - ROBOT_SCALE) >= 0.01;
      g.scale.setScalar(g.userData.popIn ? s : ROBOT_SCALE);
    } else if (robot.state === 'idle') {
      g.position.y = robot.baseY + Math.sin(t * 2.2 + robot.bobOffset) * 0.03;
      g.rotation.y = Math.sin(t * 1.2 + robot.bobOffset) * 0.08;
    } else if (robot.state === 'attacking') {
      animateAttack(robot, now, reduceMotion.matches);
    } else if (robot.state === 'done') {
      g.rotation.y *= Math.exp(-dt * 4);
      robot.cannon.rotation.x += (-0.54 - robot.cannon.rotation.x) * Math.min(dt * 6, 1);
    }
  }

  // aliens
  for (const alien of aliens) {
    const g = alien.group;
    if (g.userData.popIn) {
      g.userData.popDelay -= dt;
      if (g.userData.popDelay <= 0) {
        const targetS = (g.userData.popTargetScale as number) || 1;
        const s = g.scale.x + (targetS - g.scale.x) * Math.min(dt * 10, 1);
        g.scale.setScalar(s);
        if (Math.abs(s - targetS) < 0.01) { g.scale.setScalar(targetS); g.userData.popIn = 0; }
      }
    }
    if (!alien.alive) continue;
    if (alien.state === 'march') {
      // Float from the far top of the screen down (+Z) toward the defense line.
      g.position.y = 0.22 + Math.sin(t * 3 + alien.bobOffset) * 0.07;
      g.rotation.y = -Math.PI / 2 + Math.sin(t * 2.4 + alien.bobOffset) * 0.12;
      const blink = Math.min(1, Math.abs(Math.sin(t * 0.8 + alien.bobOffset)) * 18);
      g.userData.eye.scale.y = reduceMotion.matches ? 1 : Math.max(0.07, blink);
      const tentacles = (g.userData.tentacles || []) as Array<{ mesh: THREE.Mesh; phase: number }>;
      for (const tentacle of tentacles) {
        tentacle.mesh.rotation.x = Math.sin(t * 4 + tentacle.phase + alien.bobOffset) * 0.32;
        tentacle.mesh.rotation.z = Math.cos(t * 4 + tentacle.phase + alien.bobOffset) * 0.22;
      }
    }
  }

  // effects
  for (let i = ctx.effectsGroup.children.length - 1; i >= 0; i--) {
    const p = ctx.effectsGroup.children[i] as THREE.Mesh;
    p.userData.life -= dt;
    const lifeRatio = Math.max(p.userData.life / p.userData.maxLife, 0);
    if (p.userData.kind === 'ring') {
      // Expanding shockwave ring on the ground.
      const maxRadius = (p.userData.maxRadius as number) || 3;
      p.scale.setScalar(0.5 + (1 - lifeRatio) * (maxRadius / 0.72));
      (p.material as THREE.MeshBasicMaterial).opacity = lifeRatio * lifeRatio * 0.9;
    } else {
      const vel = p.userData.vel as THREE.Vector3;
      vel.y -= dt * 5;
      p.position.addScaledVector(vel, dt);
      p.rotation.x += p.userData.spin.x * dt;
      p.rotation.y += p.userData.spin.y * dt;
      (p.material as THREE.MeshBasicMaterial).opacity = lifeRatio * 0.9;
      p.scale.setScalar(0.5 + lifeRatio * 0.5);
    }
    if (p.userData.life <= 0) {
      ctx.effectsGroup.remove(p);
      p.geometry.dispose();
      (p.material as THREE.Material).dispose();
    }
  }

  ctx.render();
}

// Initial idle state behind start overlay (empty grid)
setShield(100);
spawnWaveAliens(state.wave.target);
syncUI();
animate();
