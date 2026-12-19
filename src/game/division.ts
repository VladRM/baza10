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

// Keep the reserve and the incoming wave independent of the requested
// teams. Uneven ranks avoid displaying a ready-made division array.
export function ungroupedRows(total: number) {
  const lines = Math.max(2, Math.ceil(total / 10));
  const rows = Array.from({ length: lines }, (_, i) =>
    Math.floor(total / lines) + (i < total % lines ? 1 : 0));
  if (rows[0] === rows[lines - 1]) {
    // Put a robot on the centerline rather than splitting neatly in half.
    const shift = lines === 2 && rows[0] % 2 === 1 ? 2 : 1;
    rows[0] += shift;
    rows[lines - 1] -= shift;
  }
  return rows;
}

// Deal one robot to each team before starting the next round.
export function teamSlot(index: number, teams: number) {
  return { team: index % teams, round: Math.floor(index / teams) };
}
