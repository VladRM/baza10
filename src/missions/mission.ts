import type { answerFeedback } from '../game/levels.ts';
import type { Corner, PadCell, Selection } from '../game/board.ts';
import type { Exercise } from '../game/exercise.ts';
import type { Timeline } from '../game/timeline.ts';
import type { Handles } from '../render/handles.ts';
import type { SceneContext } from '../render/scene.ts';
import type { Stage } from '../play/stage.ts';

// What a mission may use from the running game.
export interface MissionHost {
  ctx: SceneContext;
  handles: Handles;
  stage: Stage;
  timeline: Timeline;
  reducedMotion(): boolean;
  // False while paused, launching or between waves.
  answering(): boolean;
  // Launches when the robots match the target, otherwise charges a wrong answer.
  confirm(): void;
  reject(message?: string): void;
  refresh(): void;
  hideFeedback(): void;
}

export interface AnswerState extends ReturnType<typeof answerFeedback> {
  target: number;
  // No more changes: the answer is in, or the wave is over.
  locked: boolean;
  resolving: boolean;
  // The wave already had a wrong answer.
  missed: boolean;
}

export interface Readout {
  equation: { left: number | string; operator: string; right: number | string; result: number | string; muted?: boolean };
  hint?: string;
}

// Gestures on the 3D board. Selections are kept by the mission.
export interface BoardInput {
  selection(): Selection;
  hover(cell: PadCell | null, corner?: Corner): void;
  press(cell: PadCell, corner?: Corner): void;
  move(cell: PadCell): void;
  // `cell` follows the drag and stays on the board, `over` is strictly under the pointer.
  release(at: { cell: PadCell | null; over: PadCell | null; hover: PadCell | null }): void;
  cancel(): void;
  drop(): void;
}

export interface Mission<E extends Exercise = Exercise> {
  // Surrounds a whole run.
  enter(): void;
  leave(): void;
  // The regular exercise for a step, different from the one just played.
  next(step: number, previous?: E): E;
  // Prepares the board and its robots for a wave.
  begin(exercise: E): void;
  // Robots currently chosen by the child.
  total(): number;
  drawing?(): boolean;
  draw(state: AnswerState): void;
  // Null while there is no calculation to show.
  readout(state: AnswerState): Readout | null;
  layout(): void;
  advance?(now: number): void;
  // Milliseconds between a correct answer and the launch.
  launchDelay(): number;
  // Shows the solution when time runs out with no robots sent.
  reveal?(): void;
  // Replaces the usual praise for a correct answer.
  praise?(): string;
  attackColumns(): number;
  alienRows?(count: number): number[];
  // Omitted when the mission sizes its own robots.
  robotScale?: number;
  // Whether robots short of the target earn points on timeout.
  partialCredit?: boolean;
  board?: BoardInput;
}

// Everything the game needs to know about a kind of mission.
export interface MissionDefinition<E extends Exercise = Exercise> {
  lesson: string;
  example: string;
  // Saved data to a playable exercise, or null.
  parse(data: Record<string, unknown>): E | null;
  question(exercise: E): string;
  solution(exercise: E): string;
  create(host: MissionHost): Mission<E>;
}
