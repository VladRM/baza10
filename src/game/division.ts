export const maxTeams = 5;
export const maxTeamSize = 8;

// Build problems from whole teams so every available robot has a place.
const stages = [9, 16, 25, maxTeams * maxTeamSize];
const problems = stages.map((ceiling, stage) => {
  const options = [];
  for (let teams = 2; teams <= maxTeams; teams++) {
    for (let size = 2; size <= maxTeamSize; size++) {
      const target = teams * size;
      if (target > (stages[stage - 1] ?? 0) && target <= ceiling) {
        options.push({ teams, target, stage });
      }
    }
  }
  return options;
});

export function divisionProblem(wave: number, previousTarget?: number) {
  const stage = Math.min(Math.floor((wave - 1) / 4), stages.length - 1);
  const choices = problems[stage].filter(problem => problem.target !== previousTarget);
  return choices[Math.floor(Math.random() * choices.length)];
}

// Deal one robot to each team before starting the next round.
export function teamSlot(index: number, teams: number) {
  return { team: index % teams, round: Math.floor(index / teams) };
}
