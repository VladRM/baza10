import { waveProgress } from '../game/approach';
import { answerFeedback, durations } from '../game/levels';
import { outcomeMessage } from '../game/messages';
import type { Progress } from '../game/progress';
import { MAX_PLANTED } from '../game/review';
import { Run } from '../game/run';
import { sound } from '../game/sound';
import type { Timeline } from '../game/timeline';
import { missions, type Mode } from '../missions';
import type { AnswerState, Mission, MissionDefinition, MissionHost } from '../missions/mission';
import type { Handles } from '../render/handles';
import type { SceneContext } from '../render/scene';
import type { Hud } from '../ui/hud';
import type { Settings } from '../ui/menu';
import type { ResultsScreen } from '../ui/results';
import type { Shield } from '../ui/shield';
import { launchAssault } from './assault';
import type { Effects } from './effects';
import type { Pointer } from './pointer';
import type { Stage } from './stage';

const MENU_ALIENS = 6;
// Let the player see the final hit before opening the results.
const LAST_HIT_MS = 950;

interface SessionParts {
  ctx: SceneContext;
  handles: Handles;
  timeline: Timeline;
  stage: Stage;
  effects: Effects;
  hud: Hud;
  shield: Shield;
  results: ResultsScreen;
  pointer: Pointer;
  progress: Progress;
  paused: () => boolean;
  reducedMotion: () => boolean;
}

interface Game extends Settings {
  run: Run;
  mission: Mission;
  // Seconds per wave, or null without a timer.
  duration: number | null;
  previousBest: number;
}

// The flow of a game: waves, answers, launches, and the way in and out.
export function createSession(parts: SessionParts) {
  const { ctx, handles, timeline, stage, effects, hud, shield, results, pointer, progress, paused, reducedMotion } = parts;
  let phase: 'menu' | 'playing' | 'resolving' | 'gameover' = 'menu';
  let game: Game | null = null;
  // Seconds of the current wave. Stops while a correct answer waits to launch.
  let elapsed = 0;
  let pendingLaunch: number | null = null;

  const host: MissionHost = {
    ctx, handles, stage, timeline, reducedMotion,
    answering, confirm, reject, refresh,
    hideFeedback: hud.hideFeedback,
  };
  const created = Object.fromEntries(Object.entries(missions)
    .map(([mode, mission]) => [mode, mission.create(host)])) as Record<Mode, Mission>;

  function answering() {
    return phase === 'playing' && pendingLaunch === null && !paused();
  }

  function secondsLeft() {
    const duration = game?.duration ?? null;
    return duration === null ? null : Math.max(0, duration - elapsed);
  }

  function answerState({ run, mission }: Game): AnswerState {
    const locked = phase !== 'playing' || pendingLaunch !== null;
    const { target } = run.exercise;
    return {
      ...answerFeedback(mission.total(), target, locked ? 'locked' : mission.drawing?.() ? 'drawing' : 'choosing'),
      target, locked, resolving: phase === 'resolving', missed: run.missed,
    };
  }

  function showTime(forfeited: boolean) {
    hud.showTime(secondsLeft(), phase === 'playing' && pendingLaunch === null, forfeited);
  }

  function refresh() {
    if (!game) return;
    const { mission, run } = game;
    const state = answerState(game);
    mission.draw(state);
    hud.showAnswer(state, mission.total(), mission.readout(state));
    mission.layout();
    showTime(state.extra > 0);
    hud.setTotals(run.score, run.combo);
  }

  function saveBest() {
    if (game) progress.saveBest(game.mode, game.time, { score: game.run.score, wave: game.run.survived });
  }

  function start({ mode, time }: Settings) {
    if (phase === 'gameover') sound.reset();
    sound.resume();
    game?.mission.leave();
    const mission = created[mode];
    game = {
      mode, time, mission,
      duration: durations[time],
      previousBest: progress.best(mode, time)?.score ?? 0,
      run: new Run({
        next: (step, previous) => mission.next(step, previous),
        weak: progress.weakest(mode, MAX_PLANTED),
        onAnswer: progress.recordAnswer,
      }),
    };
    stage.setRobotScale(mission.robotScale);
    mission.enter();
    shield.reset();
    results.hide();
    hud.setPlaying(true);
    beginWave();
  }

  function beginWave() {
    const { run, mission } = game!;
    run.nextWave();
    phase = 'playing';
    elapsed = 0;
    hud.hideFeedback();
    effects.clear();
    stage.clearRobots();
    mission.begin(run.exercise);
    const { target } = run.exercise;
    stage.spawnAliens(target, mission.alienRows?.(target));
    refresh();
    hud.announceWave(run.wave, run.reviewing);
    sound.wave();
  }

  function confirm() {
    const { mission, run } = game!;
    if (mission.total() !== run.exercise.target) {
      reject();
      return;
    }
    // Lock the completed formation during the short beat before launch.
    hud.hideFeedback();
    sound.confirm();
    pendingLaunch = timeline.after(mission.launchDelay(), launch);
    refresh();
  }

  function reject(message = 'Alegere greșită.') {
    const { run } = game!;
    const damage = run.wrongAnswer();
    shield.change(run.shield);
    hud.showFeedback(`${message} Scut −${damage}%`, 'bad');
    if (run.shield === 0) {
      phase = 'resolving';
      timeline.after(LAST_HIT_MS, endGame);
    }
    refresh();
  }

  // The robots leave when the answer is exact, or whatever they are when time runs out.
  function launch() {
    const { run, mission } = game!;
    pendingLaunch = null;
    phase = 'resolving';
    pointer.drop();
    const count = mission.total();
    const { target } = run.exercise;
    const exact = count === target;
    if (count) sound.launch();

    const { points, bonus, damage } = run.resolve(count, secondsLeft(), mission.partialCredit);
    saveBest();
    if (!count) mission.reveal?.();
    const praise = exact && mission.praise?.();
    hud.showFeedback(praise || outcomeMessage({ target, count, points, bonus, damage, firstTry: !run.missed }), exact ? 'good' : 'bad');
    refresh();
    // Surplus drains the shield at launch. Surviving aliens hit it on impact.
    if (count >= target) shield.change(run.shield);

    stage.advanceAliens(approach(), timeline.now);
    launchAssault(stage, effects, timeline, {
      count, exact,
      columns: mission.attackColumns(),
      onBreach() {
        shield.change(run.shield);
        hud.showFeedback(`Baza lovită! Scut −${damage}%`, 'bad');
        mission.layout();
      },
      onDone() {
        stage.clearAliens();
        stage.clearRobots();
        effects.clear();
        if (run.shield <= 0) endGame();
        else beginWave();
      },
    });
  }

  function endGame() {
    const { run, mode, time, previousBest } = game!;
    const definition: MissionDefinition = missions[mode];
    phase = 'gameover';
    refresh();
    saveBest();
    results.show({
      score: run.score,
      best: progress.best(mode, time)?.score ?? 0,
      newRecord: run.score > previousBest,
      survived: run.survived,
      perfectWaves: run.perfectWaves,
      bestCombo: run.bestCombo,
      missed: run.missedExercises.map(definition.solution),
    });
    hud.setPlaying(false);
    sound.endMusic();
    sound.gameOver();
  }

  // The idle scene behind the menu.
  function showMenu() {
    saveBest();
    timeline.clear();
    pendingLaunch = null;
    pointer.drop();
    shield.reset();
    sound.reset();
    effects.clear();
    stage.clearRobots();
    stage.spawnAliens(MENU_ALIENS);
    game?.mission.leave();
    game = null;
    phase = 'menu';
    results.hide();
    hud.setPlaying(false);
    ctx.updatePad(null, null, null);
  }

  // How far the aliens have come, from 0 to 1.
  function approach() {
    return game && phase !== 'menu' ? waveProgress(game.run.wave, elapsed, game.duration) : 0;
  }

  function advance(ms: number) {
    const wave = game?.run.wave;
    timeline.advance(ms);
    if (!game || phase !== 'playing') return;
    // A wave that began during this frame has not used any of it.
    if (game.run.wave === wave && pendingLaunch === null) elapsed += ms / 1000;
    if (game.duration !== null && Math.round((game.duration - elapsed) * 1000) <= 0) {
      elapsed = game.duration;
      launch();
    }
    showTime(answerState(game).extra > 0);
  }

  function resize() {
    stage.resize(approach(), timeline.now);
    if (game) {
      game.mission.draw(answerState(game));
      game.mission.layout();
    }
  }

  return {
    start, showMenu, advance, approach, resize, answering,
    active: () => phase === 'playing' || phase === 'resolving',
    board: () => game?.mission.board,
    animateMission: (now: number) => game?.mission.advance?.(now),
    status: () => game ? `Valul ${game.run.wave} · Scor ${game.run.score}` : '',
  };
}

export type Session = ReturnType<typeof createSession>;
