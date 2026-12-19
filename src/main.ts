import { divisionProblem } from './game/division';
import { createTeams } from './render/teams';
import { answerFeedback, durations, fixedRows, guidedRect, segmentProblem, additionThroughTens, framePosition, formationIndex, limit, type Mode } from './game/levels';
import { createSegments } from './render/segments';
import './style.css';
import { sound } from './game/sound';
import { approachProgress, approachZ } from './game/approach';
import { FIRE_MS, IMPACT_MS, RESOLVE_MS, planAttack } from './game/attack';
import { scoreWave, speedBonus, surplusDamage, comboMultiplier, WAVE_TIME, WRONG_ANSWER_COST } from './game/scoring';
import { Timeline } from './game/timeline';
import { createHandles } from './render/handles';
import {
  MAX_COLS, CELL_SIZE, PAD_CENTER_X, PAD_CENTER_Z, GRID_ORIGIN_X, GRID_FAR_Z, PAD_Y,
  cellAt, rectFromAnchor, isFormation, cornerCell, resizeFromCorner, type Corner, type PadCell, type Selection,
} from './game/board';
import * as THREE from 'three';
import { createScene } from './render/scene';
import { launchRobot, animateAttack, markSurplus, createRobot, createAlien, disposeRobot, disposeAlien, Robot, Alien } from './render/robots';
import { createWavePlan, createAdvancedWaves, WaveDef } from './game/missions';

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


function robotScale() { return mode === 'segments' ? 0.72 : 0.85; }
const SURFACE_Y = PAD_Y + 0.02;

const EMPTY: Selection = { startRow: 0, startCol: 0, rows: 0, cols: 0 };

const canvas = document.getElementById('game') as HTMLCanvasElement;
const ctx = createScene(canvas);
const handles = createHandles(ctx.camera);
const timeline = new Timeline();
const pauseDialog = document.querySelector<HTMLDialogElement>('#pause-dialog')!;

const robots: Robot[] = [];
const aliens: Alien[] = [];

// Multiplication advances through all 30 targets, then keeps the hardest group.
let wavePlan: WaveDef[] = createWavePlan();
function waveFor(waveNumber: number): WaveDef {
  while (wavePlan.length < waveNumber) {
    wavePlan.push(...createAdvancedWaves(wavePlan.length, wavePlan[wavePlan.length - 1].target));
  }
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
const baseHealth = document.getElementById('base-health')!;
const shieldChangeLabel = document.getElementById('shield-change')!;
const readout = document.getElementById('readout')!;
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
const hudEl = document.getElementById('hud')!;

let mode: Mode = 'free';
let duration: number = WAVE_TIME;
let fixed = 0;
let teamCount = 0;
let teamSize = 0;
let initial = 0;
let quantity = 0;
let missedAnswer = false;
let shieldEffectTimer: number | null = null;
let shieldPulse: Animation | null = null;
const panel = document.getElementById('segments')!;
const operator = equationEl.querySelector('.eq-op')!;
const selectedMode = () => document.querySelector<HTMLInputElement>('input[name=mode]:checked')!.value as Mode;
function explain() {
  const [lesson, example] = {
    division: ['Imparte robotii in echipe egale. Alege cati roboti intra in fiecare echipa.', 'Ai 18 roboti si 3 echipe? Alege 6. In fiecare echipa intra 6 roboti, iar 3 × 6 = 18.'],
    guided: ['Ai deja prima coloana. Apasa pe grila ca sa alegi numarul de coloane.', 'Pentru 6 extraterestri si 2 randuri, alege coloana 3. Ai 2 × 3 = 6 roboti.'],
    free: ['Trage pe diagonala. Da drumul ca sa verifici. Poti ajusta din colturi.', 'Pentru 6 extraterestri poti face 2 × 3 sau 3 × 2. Ai nevoie de cel putin 2 randuri si 2 coloane.'],
    segments: ['Alege pe grila de jos cate puncte adaugi sau scoti. Un rand are 10 puncte, cate 5 de fiecare parte.', 'Fiecare rand de sus are 10 locuri. Ai 8 roboti si vin 13? Alege 5 puncte jos. Doi roboti completeaza prima grupa si trei incep grupa urmatoare.'],
  }[selectedMode()];
  document.getElementById('lesson')!.textContent = lesson;
  document.getElementById('example')!.textContent = example;
  const penalty = document.getElementById('answer-penalty')!;
  penalty.textContent = `Fiecare alegere gresita costa ${WRONG_ANSWER_COST} puncte de scut. Un raspuns corect din prima repara scutul.`;
}
document.getElementById('modes')!.onchange = explain;
explain();
function total() {
  if (mode === 'division') return teamCount * teamSize;
  return mode === 'segments' ? quantity : state.rows * state.cols;
}

const teams = createTeams(ctx, handles.project, size => {
  if (mode !== 'division' || state.phase !== 'playing' || autoSendTimer || pauseDialog.open) return;
  const proposed = size * teamCount;
  const difference = state.wave.target - proposed;
  teams.propose(size, difference === 0);
  if (difference) {
    const reason = difference > 0 ? `Raman ${difference}` : `Lipsesc ${-difference}`;
    penalizeAnswer(`${teamCount} × ${size} = ${proposed} · ${reason}.`);
    return;
  }
  teamSize = size;
  confirmAnswer();
});

const renderSegments = createSegments(amount => {
  if (mode !== 'segments' || state.phase !== 'playing' || autoSendTimer || pauseDialog.open) return;
  const result = initial + (state.wave.target < initial ? -amount : amount);
  if (result < 1 || result > limit) {
    penalizeAnswer(result < 1 ? 'Pastreaza cel putin un robot.' : 'Ai doar 40 de locuri.');
    return;
  }
  quantity = result;
  rebuildRobots();
  sound.select(quantity, quantity > state.wave.target);
  confirmAnswer();
});
const marks = Array.from({ length: limit }, () => {
  const mark = document.createElement('span');
  mark.className = 'removed-unit';
  mark.textContent = '×';
  return panel.appendChild(mark);
});
function placeMath(rect: Selection | null) {
  if (!panel.hidden) {
    const top = handles.project(0, mode === 'division' ? 5.4 : 4.04).y;
    panel.style.top = top + 'px';
    panel.style.height = (handles.project(0, 8).y - top) + 'px';
    panel.style.width = Math.min(innerWidth - 12, Math.max(265, 2 * (handles.project(9, 4).x - innerWidth / 2))) + 'px';
    if (mode === 'division') {
      teams.layout();
      return;
    }
    marks.forEach((mark, i) => {
      mark.hidden = i < quantity || i >= initial;
      if (mark.hidden) return;
      const { col, row } = framePosition(i);
      const point = handles.project(col, row);
      mark.style.left = (point.x - innerWidth / 2) + 'px';
      mark.style.top = (point.y - top) + 'px';
    });
  } else handles.placeReadout(rect);
}
function clamp(v: number, min: number, max: number) { return Math.max(min, Math.min(max, v)); }
function showFeedback(message: string, kind: 'good' | 'warn' | 'bad') {
  feedbackEl.textContent = message;
  feedbackEl.className = `feedback ${kind}`;
}
function hideFeedback() { feedbackEl.classList.add('hidden'); }

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
function screenShake(amount = 0.35, duration = 180) {
  if (reduceMotion.matches) return;
  ctx.camera.userData.shakeAmount = amount;
  ctx.camera.userData.shakeUntil = timeline.now + duration;
}

const musicButton = document.getElementById('music-btn')!;
const soundButton = document.getElementById('sound-btn')!;
function updateAudioButtons() {
  soundButton.setAttribute('aria-pressed', String(!sound.muted));
  soundButton.title = sound.muted ? 'Porneste efectele sonore' : 'Opreste efectele sonore';
  musicButton.setAttribute('aria-pressed', String(!sound.musicMuted));
  musicButton.title = sound.musicMuted ? 'Porneste muzica' : 'Opreste muzica';
}
musicButton.addEventListener('click', () => {
  sound.toggleMusic();
  updateAudioButtons();
});
soundButton.addEventListener('click', () => {
  sound.toggle();
  updateAudioButtons();
});
updateAudioButtons();

function setShield(value: number) {
  state.shield = clamp(value, 0, 100);
  shieldFillEl.style.width = `${state.shield}%`;
  shieldTextEl.textContent = `${Math.round(state.shield)}%`;
  shieldFillEl.classList.toggle('low', state.shield <= 35);
}

function clearShieldEffect() {
  if (shieldEffectTimer !== null) timeline.cancel(shieldEffectTimer);
  shieldEffectTimer = null;
  shieldPulse?.cancel();
  shieldPulse = null;
  baseHealth.classList.remove('hurt', 'healing');
  shieldChangeLabel.hidden = true;
  syncShieldRisk();
}

function changeShield(value: number) {
  const previous = state.shield;
  const delta = value - previous;
  if (delta === 0) return;

  const damaged = delta < 0;
  setShield(value);
  baseHealth.classList.toggle('hurt', damaged);
  baseHealth.classList.toggle('healing', !damaged);
  baseHealth.classList.remove('at-risk');
  shieldRiskEl.style.left = `${Math.min(previous, value)}%`;
  shieldRiskEl.style.width = `${Math.abs(delta)}%`;
  shieldChangeLabel.textContent = `${damaged ? '−' : '+'}${Math.abs(delta)}%`;
  shieldChangeLabel.hidden = false;
  if (damaged) sound.shield();

  shieldPulse?.cancel();
  if (!reduceMotion.matches) {
    const glow = damaged ? '#ff806f65' : '#8bf5ab65';
    const shadow = 'inset 0 1px #ffffff18, 0 3px 6px #030816ab';
    shieldPulse = baseHealth.animate([
      { boxShadow: `${shadow}, 0 0 0 0 ${glow}, 0 0 15px ${glow}` },
      { boxShadow: `${shadow}, 0 0 0 4px #00000000, 0 0 15px #00000000` },
    ], { duration: 540, easing: 'ease-out' });
  }

  if (shieldEffectTimer !== null) timeline.cancel(shieldEffectTimer);
  shieldEffectTimer = timeline.after(950, clearShieldEffect);
}

function updateComboBadge() {
  if (state.combo >= 2) {
    const mult = comboMultiplier(state.combo);
    comboBadgeEl.dataset.multiplier = '×' + mult;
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
  const arithmetic = mode === 'segments';
  for (let i = 0; i < total(); i++) {
    const r = arithmetic ? 0 : state.startRow + Math.floor(i / state.cols);
    const c = arithmetic ? i : state.startCol + i % state.cols;
    const slot = arithmetic ? i : formationIndex(r - state.startRow, c - state.startCol, state.rows, state.cols, mode === 'guided');
    const key = r * MAX_COLS + c;
    const previous = existing.get(key);
    if (previous) {
      robots[slot] = previous;
      existing.delete(key);
      continue;
    }
    const robot = createRobot();
    const g = robot.group;
    g.userData.cell = key;
    if (arithmetic) {
      const frame = framePosition(i);
      g.position.copy(padCellPosition(frame.row - 0.5, frame.col - 0.5));
    } else g.position.copy(padCellPosition(r, c));
    // Center the projected body over the cell, accounting for its height.
    g.position.z += 0.18;
    robot.baseY = SURFACE_Y;
    g.scale.setScalar(reduceMotion.matches ? robotScale() : 0.5);
    g.userData.popIn = !reduceMotion.matches;
    ctx.robotGroup.add(g);
    robots[slot] = robot;
  }
  if (arithmetic) robots.forEach((robot, i) => markSurplus(robot, i >= state.wave.target));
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

// Only the survivors break formation and dive into the barrier.
let strike: { attackers: Set<Alien>; start: number } | null = null;
const DIVE_MS = 490;
function positionInvaders() {
  const depth = aliens.at(-1)?.rowOffset ?? 0;
  const progress = state.phase === 'start' ? 0 : approachProgress(state.waveNumber, WAVE_TIME * (1 - state.timeLeft / duration));
  const rear = approachZ(ctx.spawnZ, depth, progress);
  const dive = strike ? clamp((timeline.now - strike.start) / DIVE_MS, 0, 1) : 0;
  for (const alien of aliens) {
    const z = rear + alien.rowOffset;
    alien.group.position.z = strike?.attackers.has(alien)
      ? THREE.MathUtils.lerp(z, -1.32, dive * dive) : z;
  }
  return progress;
}

let autoSendTimer: number | null = null;
type Resize = { corner: Corner; offsetX: number; offsetZ: number };
let drag: { id: number; anchor: PadCell; current: PadCell; previous: Selection; resize?: Resize } | null = null;
let hoverCell: PadCell | null = null;

function draftRect() {
  if (!drag || mode !== 'free') return null;
  return drag.resize
    ? resizeFromCorner(drag.previous, drag.resize.corner, drag.current)
    : rectFromAnchor(drag.anchor, drag.current);
}

function boardRect() {
  if (!panel.hidden || state.phase === 'start') return null;
  return draftRect() ?? (total() ? state : mode === 'guided' ? guidedRect(fixed, 1) : null);
}

function feedbackForSelection() {
  const locked = autoSendTimer !== null || state.phase !== 'playing';
  return answerFeedback(mode, total(), state.wave.target, locked ? 'locked' : drag ? 'drawing' : 'choosing');
}

function updatePad(comparisonTarget = feedbackForSelection().comparisonTarget) {
  const rect = boardRect();
  const editable = mode === 'free' && state.phase === 'playing' && total() > 0 && (!drag || drag.resize) && autoSendTimer === null;
  handles.show(editable ? rect : null, drag?.resize?.corner);
  ctx.updatePad(rect, hoverCell, comparisonTarget, mode === 'segments' ? quantity : undefined, mode === 'guided', initial);
}

function syncTimer(extra = feedbackForSelection().extra) {
  // Avoid showing an extra second from floating-point drift at whole seconds.
  const seconds = Math.ceil(Math.round(state.timeLeft * 1000) / 1000);
  const label = `${seconds} s`;
  if (timerEl.textContent !== label) timerEl.textContent = label;
  const bonus = extra ? '+0' : '+' + speedBonus(state.timeLeft);
  if (bonusEl.textContent !== bonus) bonusEl.textContent = bonus;
  objectiveCardEl.classList.toggle('danger', seconds <= 4 && state.phase === 'playing' && !autoSendTimer);
}

function syncShieldRisk(extra = feedbackForSelection().extra) {
  if (shieldEffectTimer !== null) return;
  const risk = state.phase === 'playing' ? surplusDamage(extra, state.shield) : 0;
  shieldRiskEl.style.left = (state.shield - risk) + '%';
  shieldRiskEl.style.width = risk + '%';
  baseHealth.classList.toggle('at-risk', risk > 0);
  shieldTextEl.textContent = risk ? `${state.shield}% → ${state.shield - risk}%` : `${state.shield}%`;
}

function syncUI() {
  const t = total();
  const target = state.wave.target;
  const draft = draftRect();
  const incomplete = draft && !isFormation(draft);
  const resolving = state.phase === 'resolving';
  waveNameEl.textContent = String(state.waveNumber);
  scoreValueEl.textContent = String(state.score);
  const { visibleCount, progress, exact, extra, comparisonTarget } = feedbackForSelection();
  currentCountEl.textContent = visibleCount;
  targetCountEl.textContent = targetNumEl.textContent = String(target);
  progressFillEl.style.width = progress + '%';
  progressFillEl.classList.toggle('exact', exact);
  progressFillEl.classList.toggle('over', extra > 0);
  bonusBadge.classList.toggle('forfeit', extra > 0);
  syncShieldRisk(extra);
  readout.classList.toggle('hidden', !t && !incomplete && !resolving);
  readout.classList.toggle('under-attack', resolving && t < target);
  let hint = '';
  if (incomplete) {
    hint = draft.rows === 1 && draft.cols === 1 ? 'Minim 2 × 2.'
      : draft.rows === 1 ? 'Trage in sus sau in jos.' : 'Trage la stanga sau la dreapta.';
  } else if (draft) {
    hint = 'Da drumul ca sa verifici.';
  } else if (exact) {
    hint = 'La atac!';
  } else if (t) {
    hint = mode === 'free' ? 'Trage de colturi.' : 'Alege alta coloana.';
  }
  objectiveHintEl.textContent = hint;
  objectiveHintEl.classList.toggle('hidden', resolving);
  equationEl.classList.toggle('hidden', !t && !incomplete);
  equationEl.classList.toggle('inactive', !!incomplete);
  equationEl.classList.toggle('match', exact);
  equationEl.classList.toggle('over', extra > 0);
  eqRowsEl.textContent = String(draft?.rows ?? state.rows);
  eqColsEl.textContent = String(draft?.cols ?? state.cols);
  eqTotalEl.textContent = incomplete ? '–' : visibleCount;
  if (mode === 'division') {
    teams.lock(state.phase !== 'playing' || autoSendTimer !== null);
    readout.classList.remove('hidden');
    equationEl.classList.remove('hidden');
    operator.textContent = ':';
    eqRowsEl.textContent = String(target);
    eqColsEl.textContent = String(teamCount);
    const expired = state.timeLeft <= 0 && resolving;
    eqTotalEl.textContent = teamSize || expired ? String(target / teamCount) : '?';
    objectiveHintEl.classList.toggle('hidden', resolving || missedAnswer && !teamSize);
    objectiveHintEl.textContent = teamSize
      ? `${teamCount} echipe × ${teamSize} roboti = ${target}`
      : 'Cati roboti in fiecare echipa?';
  } else if (mode === 'guided' && !t && !resolving) {
    readout.classList.remove('hidden');
    equationEl.classList.remove('hidden', 'inactive');
    eqRowsEl.textContent = String(fixed);
    eqColsEl.textContent = '?';
    eqTotalEl.textContent = String(target);
    objectiveHintEl.textContent = 'Alege coloana →';
  } else if (mode === 'segments') {
    renderSegments(initial, t, target, state.phase !== 'playing' || autoSendTimer !== null);
    eqRowsEl.textContent = String(initial);
    const ask = t === initial && !resolving;
    operator.textContent = (ask ? target : t) < initial ? '−' : '+';
    eqColsEl.textContent = ask ? '?' : String(Math.abs(t - initial));
    eqTotalEl.textContent = String(ask ? target : t);
    equationEl.classList.toggle('over', !ask && t > target);
    const action = target > initial ? 'adaugi' : 'scoti';
    objectiveHintEl.textContent = ask ? 'Cate puncte ' + action + '?'
      : t === target ? 'Perfect!'
      : (t < target ? 'Prea putini' : 'Prea multi') + ' · Tinta ' + target;
  }
  updatePad(comparisonTarget);
  placeMath(boardRect());
  syncTimer(extra);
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
    if (total() && drag) sound.select();
  }
  syncUI();
}

// Lock the completed formation during the short beat before launch.
function maybeAutoSend() {
  if (state.phase !== 'playing' || total() !== state.wave.target || autoSendTimer !== null) return;
  canvas.style.cursor = 'default';
  sound.confirm();
  let delay = mode === 'segments' ? 850 : 420;
  if (mode === 'division') delay = teams.distribute(robots, timeline.now, reduceMotion.matches);
  autoSendTimer = timeline.after(delay, sendRobots);
}

function confirmAnswer() {
  if (total() === state.wave.target) {
    hideFeedback();
    maybeAutoSend();
    syncUI();
  } else {
    penalizeAnswer();
  }
}

function penalizeAnswer(message = 'Alegere gresita.') {
  missedAnswer = true;
  const damage = Math.min(state.shield, WRONG_ANSWER_COST);
  changeShield(state.shield - damage);
  showFeedback(`${message} Scut −${damage}%`, 'bad');
  if (state.shield === 0) {
    // Let the player see the final hit before opening the results.
    state.phase = 'resolving';
    timeline.after(950, endGame);
  }
  syncUI();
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
  state.phase = 'playing';
  state.timeLeft = duration;
  if (mode === 'division') {
    const problem = divisionProblem(waveNumber, waveNumber > 1 ? state.wave.target : undefined);
    teamCount = problem.teams;
    teamSize = 0;
    state.wave = { id: 'd' + waveNumber, bucket: problem.stage, target: problem.target, label: problem.target + ' extraterestri' };
  } else if (mode === 'segments') {
    const previous = waveNumber > 1 ? { initial, target: state.wave.target } : undefined;
    const problem = segmentProblem(waveNumber, previous);
    initial = quantity = problem.initial;
    state.wave = { id: 's' + waveNumber, bucket: 0, target: problem.target, label: problem.target + ' extraterestri' };
  } else {
    state.wave = waveFor(waveNumber);
    if (mode === 'guided') fixed = fixedRows(state.wave.target);
  }
  Object.assign(state, EMPTY);
  missedAnswer = false;
  hideFeedback();
  clearEffects();
  clearRobots();
  if (mode === 'segments') rebuildRobots();
  if (mode === 'division') teams.prepare(robots, state.wave.target, teamCount);
  spawnWaveAliens(state.wave.target);
  syncUI();
  announceWave();
  sound.wave();
}

function startRun() {
  cancelAutoSend();
  if (state.phase === 'gameover') sound.reset();
  sound.resume();
  last = performance.now();
  mode = selectedMode();
  duration = durations[document.querySelector<HTMLInputElement>('input[name=time]:checked')!.value as keyof typeof durations];
  panel.hidden = mode !== 'segments' && mode !== 'division';
  document.getElementById('progress-bar')!.hidden = mode === 'free' || mode === 'guided';
  panel.classList.toggle('division', mode === 'division');
  teams.visible(mode === 'division');
  document.getElementById('group-picker')!.hidden = mode === 'division';
  document.querySelector('.robot-label')!.textContent = mode === 'division' ? 'IN ECHIPE' : 'ROBOȚI';
  marks.forEach(mark => mark.hidden = true);
  document.getElementById('board-labels')!.hidden = !panel.hidden;
  (panel.hidden ? hudEl : document.getElementById('sum')!).append(readout);
  operator.textContent = '×';
  document.getElementById('dimensions')!.hidden = true;
  wavePlan = createWavePlan(); // fresh run: targets never repeat, easy -> hard
  state.score = 0;
  state.combo = 0;
  state.bestCombo = 0;
  state.perfectWaves = 0;
  clearShieldEffect();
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
  sound.endMusic();
  sound.gameOver();
}

function sendRobots() {
  if (state.phase !== 'playing') return;
  const t = total();
  const timedOut = state.timeLeft <= 0;
  // An empty grid can only be "sent" by the timer running out.
  if (t === 0 && !timedOut) return;
  cancelAutoSend();
  const target = state.wave.target;
  state.phase = 'resolving';
  releaseDrag();
  hoverCell = null;
  canvas.style.cursor = 'default';
  hideFeedback();
  if (t) sound.launch();

  const diff = t - target;
  const result = scoreWave(target, t, state.timeLeft, state.combo, state.shield, !missedAnswer);
  const damage = state.shield - result.shield;
  state.combo = result.combo;
  state.bestCombo = Math.max(state.bestCombo, state.combo);
  state.score += result.points;
  if (diff === 0) changeShield(result.shield);

  if (t === 0) {
    if (mode === 'division') {
      // Show the grouping after time runs out, without sending the robots.
      teams.propose(target / teamCount, true);
      teams.distribute(robots, timeline.now, reduceMotion.matches);
    }
    showFeedback('Baza e atacata!', 'bad');
  } else if (diff === 0) {
    state.perfectWaves += 1;
    const breakdown = mode === 'segments' ? additionThroughTens(initial, t) : '';
    if (breakdown) {
      showFeedback(breakdown, 'good');
    } else {
      showFeedback(`Perfect! +${result.points} puncte (${result.bonus} din viteza)`, 'good');
    }
  } else if (diff < 0) {
    showFeedback(`${diff === -1 ? 'Lipseste un robot' : 'Lipsesc ' + -diff} · +${result.points} puncte`, 'bad');
  } else {
    showFeedback(`${diff} fara tinta. Scut −${damage}% · 0 puncte`, 'bad');
  }
  syncUI();
  if (diff > 0) changeShield(result.shield);

  // Assign individual targets in the same order as the board preview.
  positionInvaders();
  const aliveAliens = aliens.filter(a => a.alive);
  const aliensToHit = Math.min(t, aliveAliens.length);
  // Pick the aliens closest to the base (frontmost) so the clash happens near the defense line.
  aliveAliens.sort((a, b) => b.group.position.z - a.group.position.z);
  const alienTargets = aliveAliens.slice(0, aliensToHit);

  let columns = state.cols;
  if (mode === 'segments') columns = 10;
  if (mode === 'division') columns = teamCount * 2;
  const slots = planAttack(robots.map(r => r.group.position), alienTargets.map(a => a.group.position), columns);
  for (let i = 0; i < t; i++) {
    const robot = robots[i];
    robot.group.userData.popIn = false;
    if (mode !== 'division') robot.group.scale.setScalar(robotScale());
    if (i >= aliensToHit) {
      // Unpaired units have used shield power but cannot attack.
      markSurplus(robot, true);
      robot.state = 'offline';
      robot.group.scale.setScalar(robotScale() * 0.8);
      continue;
    }
    const slot = slots[i];
    launchRobot(robot, alienTargets[slot.target], slot, timeline.now, i);
  }
  if (aliensToHit) timeline.after(FIRE_MS, () => sound.fire());

  // Collisions
  timeline.after(IMPACT_MS, () => {
    // A few local fragments instead of a flash or expanding light rings.
    const fragments = alienTargets.length > 24 ? 2 : 5;
    for (const alien of alienTargets) {
      alien.alive = false;
      alien.state = 'dead';
      alien.group.visible = false;
      spawnBurst(0xb589ec, alien.group.position.clone().add(new THREE.Vector3(0, 0.55, 0)), fragments, 2.8);
    }
    if (aliensToHit) sound.impact();
    if (diff === 0) timeline.after(175, () => sound.victory());
  });

  const attackers = new Set(aliveAliens.slice(aliensToHit));
  const strikeStart = aliensToHit ? IMPACT_MS : 0;
  if (attackers.size) {
    strike = { attackers, start: timeline.now + strikeStart };
    timeline.after(strikeStart, () => sound.dive());
  }

  timeline.after(attackers.size ? strikeStart + DIVE_MS : RESOLVE_MS, () => {
    if (attackers.size) {
      for (const a of attackers) {
        a.alive = false;
        a.group.visible = false;
        const contact = new THREE.Vector3(a.group.position.x, 0.41, -1.32);
        spawnBurst(0xff604f, contact, attackers.size > 24 ? 2 : 7, 3.2);
      }
      strike = null;
      screenShake(0.18, 160);
      changeShield(result.shield);
      showFeedback(`Baza lovita! Scut −${damage}%`, 'bad');
      placeMath(boardRect());
    }

    timeline.after(attackers.size ? 1200 : 650, () => {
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
  if (mode === 'free') applySelection(previous);
}

canvas.addEventListener('pointerdown', e => {
  if (!panel.hidden || pauseDialog.open || state.phase !== 'playing' || autoSendTimer || drag || e.button !== 0 || !e.isPrimary) return;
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
  if (mode === 'guided') return;
  hideFeedback();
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
  if (!panel.hidden || pauseDialog.open || state.phase !== 'playing' || autoSendTimer || !e.isPrimary || (drag && drag.id !== e.pointerId)) return;
  const cell = pointerCell(padPoint(e), !!drag);
  if (drag) {
    if (mode === 'guided') return;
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
    if (mode === 'free' && total()) handles.show(state, corner);
  }
});

canvas.addEventListener('pointerup', e => {
  if (!drag || drag.id !== e.pointerId) return;
  const point = padPoint(e);
  if (mode === 'guided') {
    const cell = pointerCell(point);
    const column = drag.anchor.col;
    releaseDrag();
    if (cell?.col !== column) return;
    if (column === 0) {
      penalizeAnswer('Alege cel putin 2 coloane.');
      return;
    }
    applySelection(guidedRect(fixed, column + 1));
    confirmAnswer();
    return;
  }
  drag.current = pointerCell(point, true) ?? drag.current;
  const rect = draftRect()!;
  const previous = drag.previous;
  const unchanged = drag.resize && rect.rows === previous.rows && rect.cols === previous.cols;
  releaseDrag();
  hoverCell = e.pointerType === 'mouse' ? pointerCell(point) : null;
  applySelection(isFormation(rect) ? rect : previous);
  cursor(handles.hit(e, hoverCell, state), hoverCell);
  if (isFormation(rect) && !unchanged) confirmAnswer();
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
  placeMath(boardRect());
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
  sound.pause();
}

function resume() {
  pauseDialog.close();
  last = performance.now();
  sound.resume();
}

function returnToMenu() {
  pauseDialog.close();
  cancelAutoSend();
  timeline.clear();
  strike = null;
  clearShieldEffect();
  ctx.camera.userData.shakeUntil = 0;
  sound.reset();
  clearEffects();
  clearRobots();
  clearAliens();
  state.phase = 'start';
  panel.hidden = true;
  teams.visible(false);
  document.getElementById('board-labels')!.hidden = false;
  mode = 'free';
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
  const hurt = baseHealth.classList.contains('hurt');
  defenseMat.emissiveIntensity = hurt ? 0.5 : 0.75 + Math.sin(t * 4) * 0.28 + pressure * 1.6;
  defenseMat.emissive.setHex(hurt ? 0xff173e : pressure > 0.65 ? 0xff5a3a : 0xff7a4a);
  (defenseCore.material as THREE.MeshBasicMaterial).color.setHex(hurt ? 0xff3d50 : 0xffe2b8);
  (defenseGlow.material as THREE.MeshBasicMaterial).opacity = 0.1 + pressure * 0.26 + Math.sin(t * 4) * 0.025;
  (defenseCore.material as THREE.MeshBasicMaterial).opacity = 0.75 + Math.sin(t * 5) * 0.12;

  // robots
  for (const robot of robots) {
    const g = robot.group;
    if (g.userData.popIn) {
      const s = g.scale.x + (robotScale() - g.scale.x) * Math.min(dt * 12, 1);
      g.userData.popIn = Math.abs(s - robotScale()) >= 0.01;
      g.scale.setScalar(g.userData.popIn ? s : robotScale());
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

  if (mode === 'division') teams.advance(now);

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
      const dive = strike?.attackers.has(alien) ? clamp((now - strike.start) / DIVE_MS, 0, 1) : 0;
      g.position.y = 0.22 + Math.sin(t * 3 + alien.bobOffset) * 0.07 +
        (reduceMotion.matches ? 0 : Math.sin(dive * Math.PI) * 0.56);
      g.rotation.z = -dive * 0.7;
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
    const vel = p.userData.vel as THREE.Vector3;
    vel.y -= dt * 5;
    p.position.addScaledVector(vel, dt);
    p.rotation.x += p.userData.spin.x * dt;
    p.rotation.y += p.userData.spin.y * dt;
    (p.material as THREE.MeshBasicMaterial).opacity = lifeRatio * 0.72;
    p.scale.setScalar(0.4 + lifeRatio * 0.4);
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
