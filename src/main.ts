import '@fontsource/fredoka/400.css';
import '@fontsource/fredoka/500.css';
import '@fontsource/fredoka/600.css';
import '@fontsource/fredoka/700.css';
import './style.css';
import { createProgress } from './game/progress';
import { sound } from './game/sound';
import { Timeline } from './game/timeline';
import { missions } from './missions';
import { createEffects } from './play/effects';
import { createLoop } from './play/loop';
import { createPointer } from './play/pointer';
import { createSession, type Session } from './play/session';
import { createStage } from './play/stage';
import { createHandles } from './render/handles';
import { createScene } from './render/scene';
import { setupAudioButtons } from './ui/audio';
import { byId } from './ui/dom';
import { createHud } from './ui/hud';
import { createMenu } from './ui/menu';
import { createPauseDialog } from './ui/pause';
import { createResults } from './ui/results';
import { createShield } from './ui/shield';

const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
const reducedMotion = () => motion.matches;

const canvas = byId<HTMLCanvasElement>('game');
const ctx = createScene(canvas);
const handles = createHandles(ctx.camera);
const timeline = new Timeline();
const stage = createStage(ctx, reducedMotion);
const effects = createEffects(ctx, reducedMotion);
const shield = createShield(timeline, reducedMotion);
const progress = createProgress(() => localStorage, missions);
const menu = createMenu(progress);

const pauseDialog = createPauseDialog({
  onResume() {
    loop.skip();
    sound.resume();
  },
  onMenu: showMenu,
});
const paused = pauseDialog.isOpen;
const pointer = createPointer(canvas, ctx.camera, handles, {
  board: () => session.board(),
  answering: () => session.answering(),
});
const session: Session = createSession({
  ctx, handles, timeline, stage, effects, shield, pointer, progress, paused, reducedMotion,
  hud: createHud(),
  results: createResults(),
});
const loop = createLoop({ ctx, timeline, session, stage, effects, shield, paused });

function start() {
  menu.hide();
  session.start(menu.selected());
  loop.skip();
}

function showMenu() {
  session.showMenu();
  menu.show();
}

function pause(confirmExit = false) {
  if (!session.active()) return;
  pointer.cancel();
  pauseDialog.show(session.status(), confirmExit);
  ctx.render();
  sound.pause();
}

setupAudioButtons();
byId('start-btn').addEventListener('click', start);
byId('next-btn').addEventListener('click', start);
byId('result-menu').addEventListener('click', showMenu);
byId('pause-btn').addEventListener('click', () => pause());
byId('home-btn').addEventListener('click', () => pause(true));
document.addEventListener('visibilitychange', () => {
  if (document.hidden && !paused()) pause();
});
window.addEventListener('keydown', e => {
  if (e.key !== 'Escape' || e.repeat || paused()) return;
  e.preventDefault();
  if (!pointer.cancel()) pause();
});
// Registered after the scene's own listener, which updates the camera first.
window.addEventListener('resize', () => {
  pointer.cancel();
  session.resize();
  ctx.render();
});

session.showMenu();
loop.start();
