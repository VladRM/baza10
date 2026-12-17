import test from 'node:test';
import assert from 'node:assert/strict';
import { attackPhase, FIRE_MS, IMPACT_MS, RESOLVE_MS, planAttack } from '../src/game/attack.ts';

test('even the last robot finishes its approach before the first shot', () => {
  for (let i = 0; i < 72; i++) {
    assert.equal(attackPhase(0, i).advance, 0);
    const mid = attackPhase(550, i);
    assert.ok(mid.advance > 0 && mid.advance < 1);
    assert.equal(mid.shot, 0);
    const ready = attackPhase(FIRE_MS, i);
    assert.equal(ready.advance, 1);
    assert.equal(ready.aim, 1);
    assert.equal(ready.shot, 0);
    const firing = attackPhase(IMPACT_MS - 120, i);
    assert.ok(firing.shot > 0 && firing.shot < 1);
    assert.equal(attackPhase(IMPACT_MS, i).shot, 1);
  }
  assert.ok(RESOLVE_MS > IMPACT_MS);
});

test('each active robot advances to a distinct slot between the labels, with one target', () => {
  for (let cols = 2; cols <= 9; cols++) {
    const starts = Array.from({ length: 8 * cols }, (_, i) =>
      ({ x: i % cols - 4, z: 0.08 + Math.floor(i / cols) }));
    for (let count = 0; count <= starts.length; count++) {
      const targets = Array.from({ length: count }, (_, i) =>
        ({ x: 5 - i % 12, z: -1.95 - Math.floor(i / 12) }));
      const slots = planAttack(starts, targets, cols);
      assert.equal(slots.length, count);
      assert.equal(new Set(slots.map(s => s.x + ',' + s.z)).size, count);
      assert.deepEqual(slots.map(s => s.target).sort((a, b) => a - b), targets.map((_, i) => i));
      slots.forEach((s, i) => {
        assert.ok(s.z < starts[i].z && s.z > -1.95);
        assert.ok(Math.abs(s.x) + 0.45 * s.scale <= 4.5);
      });
    }
  }
});
