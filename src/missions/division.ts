import { divisionProblem, maxTeams, maxTeamSize, ungroupedRows } from '../game/division.ts';
import { isWhole, type Exercise } from '../game/exercise.ts';
import { createTeams } from '../render/teams.ts';
import type { MissionDefinition } from './mission.ts';
import { closePanel, openPanel, placePanel } from './panel.ts';

interface DivisionExercise extends Exercise { mode: 'division'; teams: number }

const PANEL_ROW = 5.4;

const question = ({ teams, target }: DivisionExercise) => `${target} : ${teams}`;

export const division: MissionDefinition<DivisionExercise> = {
  lesson: 'Împarte roboții în echipe egale. Alege câți roboți intră în fiecare echipă.',
  example: 'Ai 18 roboți și 3 echipe? Alege 6. În fiecare echipă intră 6 roboți, iar 3 × 6 = 18.',

  parse({ teams, target }) {
    if (!isWhole(teams, 2, maxTeams) || !isWhole(target, 1, maxTeams * maxTeamSize)) return null;
    return isWhole(target / teams, 2, maxTeamSize) ? { mode: 'division', teams, target } : null;
  },
  question,
  solution: exercise => `${question(exercise)} = ${exercise.target / exercise.teams}`,

  create({ ctx, handles, stage, timeline, reducedMotion, answering, confirm, reject }) {
    const robotLabel = document.querySelector('.robot-label')!;
    let teams = 0;
    let target = 0;
    let teamSize = 0;
    let revealed = false;

    const hangars = createTeams(ctx, handles.project, size => {
      if (!answering()) return;
      const proposed = size * teams;
      const correct = proposed === target;
      hangars.propose(size, correct);
      if (!correct) {
        reject(`${teams} × ${size} = ${proposed}.`);
        return;
      }
      teamSize = size;
      confirm();
    });
    const distribute = () => hangars.distribute(stage.robots, timeline.now, reducedMotion());

    return {
      enter() {
        openPanel(true);
        hangars.visible(true);
        robotLabel.textContent = 'ÎN ECHIPE';
      },
      leave() {
        hangars.visible(false);
        robotLabel.textContent = 'ROBOȚI';
        closePanel();
      },
      next(step, previous) {
        const problem = divisionProblem(step, previous?.target);
        return { mode: 'division', teams: problem.teams, target: problem.target };
      },
      begin(exercise) {
        ({ teams, target } = exercise);
        teamSize = 0;
        revealed = false;
        hangars.prepare(stage.addRobot, target, teams);
      },
      total: () => teams * teamSize,
      draw: ({ locked }) => hangars.lock(locked),
      readout({ missed }) {
        const hint = teamSize ? `${teams} echipe × ${teamSize} roboți = ${target}` : 'Câți roboți în fiecare echipă?';
        return {
          equation: { left: target, operator: ':', right: teams, result: teamSize || revealed ? target / teams : '?' },
          // Leave the room to the feedback after a miss.
          hint: missed && !teamSize ? undefined : hint,
        };
      },
      layout() {
        placePanel(handles, PANEL_ROW);
        hangars.layout();
      },
      advance: hangars.advance,
      launchDelay: distribute,
      // Shows the grouping without sending the robots.
      reveal() {
        revealed = true;
        hangars.propose(target / teams, true);
        distribute();
      },
      attackColumns: () => teams * 2,
      alienRows: ungroupedRows,
    };
  },
};
