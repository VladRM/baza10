import type * as THREE from 'three';
import type { Timeline } from '../game/timeline';
import type { SceneContext } from '../render/scene';
import type { Shield } from '../ui/shield';
import type { Effects } from './effects';
import type { Session } from './session';
import type { Stage } from './stage';

const MAX_FRAME_MS = 250;

interface LoopParts {
  ctx: SceneContext;
  timeline: Timeline;
  session: Session;
  stage: Stage;
  effects: Effects;
  shield: Shield;
  paused: () => boolean;
}

export function createLoop({ ctx, timeline, session, stage, effects, shield, paused }: LoopParts) {
  const { defenseLine, defenseGlow, defenseCore, accentLight } = ctx.world.userData as Record<string, THREE.Mesh>
    & { accentLight: THREE.PointLight };
  const line = defenseLine.material as THREE.MeshStandardMaterial;
  const glow = defenseGlow.material as THREE.MeshBasicMaterial;
  const core = defenseCore.material as THREE.MeshBasicMaterial;
  let last = 0;

  // The defense line heats up with the squad's actual progress.
  function animateBarrier(t: number, pressure: number) {
    const hurt = shield.hurt();
    accentLight.intensity = 8 + Math.sin(t * 1.8) * 2;
    line.emissiveIntensity = hurt ? 0.5 : 0.75 + Math.sin(t * 4) * 0.28 + pressure * 1.6;
    line.emissive.setHex(hurt ? 0xff173e : pressure > 0.65 ? 0xff5a3a : 0xff7a4a);
    core.color.setHex(hurt ? 0xff3d50 : 0xffe2b8);
    core.opacity = 0.75 + Math.sin(t * 5) * 0.12;
    glow.opacity = 0.1 + pressure * 0.26 + Math.sin(t * 4) * 0.025;
  }

  function frame() {
    requestAnimationFrame(frame);
    const time = performance.now();
    const elapsed = Math.min(time - last, MAX_FRAME_MS);
    last = time;
    if (paused()) return;
    const dt = elapsed / 1000;
    session.advance(elapsed);
    const { now } = timeline;
    const progress = session.approach();
    stage.advanceAliens(progress, now);
    animateBarrier(now / 1000, progress);
    stage.animateRobots(now, dt);
    session.animateMission(now);
    stage.animateAliens(now, dt);
    effects.animate(now, dt);
    ctx.render();
  }

  return {
    // Time spent before this moment does not count.
    skip() { last = performance.now(); },
    start() {
      last = performance.now();
      frame();
    },
  };
}
