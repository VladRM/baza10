import test from 'node:test';
import assert from 'node:assert/strict';
import { divisionProblem, maxTeams, maxTeamSize, teamSlot } from '../src/game/division.ts';

test('division stays exact, selectable and progressively harder at each stage', t => {
  const random = t.mock.method(Math, 'random');
  const limits = [9, 16, 25, 40];
  for (const wave of [1, 4, 5, 8, 9, 12, 13, 30, 100]) {
    const stage = Math.min(3, Math.floor((wave - 1) / 4));
    for (let i = 0; i < 50; i++) {
      random.mock.mockImplementation(() => i / 50);
      const { target, teams } = divisionProblem(wave);
      assert.ok(target > (limits[stage - 1] ?? 0) && target <= limits[stage]);
      assert.ok(teams >= 2 && teams <= maxTeams);
      assert.equal(target % teams, 0);
      assert.ok(target / teams >= 2 && target / teams <= maxTeamSize);
      assert.notEqual(divisionProblem(wave + 1, target).target, target);
    }
  }
});

test('each distribution round fills exactly one new place per team', () => {
  for (let teams = 2; teams <= maxTeams; teams++) {
    const counts = Array(teams).fill(0);
    for (let i = 0; i < maxTeamSize * teams; i++) {
      const { team, round } = teamSlot(i, teams);
      assert.equal(counts[team], round);
      counts[team]++;
      assert.ok(Math.max(...counts) - Math.min(...counts) <= 1);
    }
    assert.ok(counts.every(count => count === maxTeamSize));
  }
});
