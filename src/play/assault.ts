import * as THREE from 'three';
import { FIRE_MS, IMPACT_MS, RESOLVE_MS, planAttack } from '../game/attack';
import { sound } from '../game/sound';
import type { Timeline } from '../game/timeline';
import type { Effects } from './effects';
import { DIVE_MS, type Stage } from './stage';

interface Assault {
  count: number;
  columns: number;
  exact: boolean;
  onBreach: () => void;
  onDone: () => void;
}

// Plays one launch: the squad fires, then the surviving aliens hit the barrier.
export function launchAssault(stage: Stage, effects: Effects, timeline: Timeline, { count, columns, exact, onBreach, onDone }: Assault) {
  // Pick the aliens closest to the base so the clash happens near the defense line.
  const squad = stage.aliens.filter(alien => alien.alive)
    .sort((a, b) => b.group.position.z - a.group.position.z);
  const targets = squad.slice(0, count);
  const attackers = new Set(squad.slice(count));

  if (count) {
    stage.launch(targets, planAttack(stage.robots.map(r => r.group.position), targets.map(a => a.group.position), columns), timeline.now);
    timeline.after(FIRE_MS, () => sound.fire());
  }

  timeline.after(IMPACT_MS, () => {
    // A few local fragments instead of a flash or expanding light rings.
    for (const alien of targets) {
      alien.alive = false;
      alien.state = 'dead';
      alien.group.visible = false;
      effects.burst(0xb589ec, alien.group.position.clone().add(new THREE.Vector3(0, 0.55, 0)), targets.length > 24 ? 2 : 5, 2.8);
    }
    if (count) sound.impact();
    if (exact) timeline.after(175, () => sound.victory());
  });

  const strikeStart = count ? IMPACT_MS : 0;
  if (attackers.size) {
    stage.setStrike(attackers, timeline.now + strikeStart);
    timeline.after(strikeStart, () => sound.dive());
  }

  timeline.after(attackers.size ? strikeStart + DIVE_MS : RESOLVE_MS, () => {
    if (attackers.size) {
      for (const alien of attackers) {
        alien.alive = false;
        alien.group.visible = false;
        effects.burst(0xff604f, new THREE.Vector3(alien.group.position.x, 0.41, -1.32), attackers.size > 24 ? 2 : 7, 3.2);
      }
      stage.setStrike(null);
      effects.shake(timeline.now, 0.18, 160);
      onBreach();
    }
    timeline.after(attackers.size ? 1200 : 650, onDone);
  });
}
