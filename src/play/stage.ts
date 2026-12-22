import * as THREE from 'three';
import { approachZ } from '../game/approach';
import { PAD_Y } from '../game/board';
import {
  animateAttack, createAlien, createRobot, disposeAlien, disposeRobot, launchRobot, markSurplus,
  type Alien, type Robot,
} from '../render/robots';
import type { SceneContext } from '../render/scene';

const SURFACE_Y = PAD_Y + 0.02;
const BARRIER_Z = -1.32;
const DEFAULT_SCALE = 0.85;
export const DIVE_MS = 490;

// Where a robot stands. The key identifies its cell while a selection changes.
export interface Place { key: number; x: number; z: number }

// The robots on the board and the squad of aliens approaching it.
export function createStage(ctx: SceneContext, reducedMotion: () => boolean) {
  const robots: Robot[] = [];
  const aliens: Alien[] = [];
  // Undefined when the mission sizes its own robots.
  let robotScale: number | undefined;
  // Only the survivors break formation and dive into the barrier.
  let strike: { attackers: Set<Alien>; start: number } | null = null;

  const diveAt = (alien: Alien, now: number) =>
    strike?.attackers.has(alien) ? Math.min(1, Math.max(0, (now - strike.start) / DIVE_MS)) : 0;

  function removeRobot(robot: Robot) {
    ctx.robotGroup.remove(robot.group);
    disposeRobot(robot);
  }

  function clearRobots() {
    robots.forEach(removeRobot);
    robots.length = 0;
  }

  function clearAliens() {
    for (const alien of aliens) {
      ctx.world.remove(alien.group);
      disposeAlien(alien);
    }
    aliens.length = 0;
    strike = null;
  }

  function addRobot() {
    const robot = createRobot();
    ctx.robotGroup.add(robot.group);
    robots.push(robot);
    return robot;
  }

  // Robots take these places in attack order.
  function arrange(places: Place[]) {
    // Retain robots on shared cells when a drag grows, shrinks or changes direction.
    const existing = new Map(robots.map(robot => [robot.group.userData.cell as number, robot]));
    robots.length = 0;
    for (const { key, x, z } of places) {
      const previous = existing.get(key);
      if (previous) {
        robots.push(previous);
        existing.delete(key);
        continue;
      }
      const robot = addRobot();
      robot.group.userData.cell = key;
      // Center the projected body over the cell, accounting for its height.
      robot.group.position.set(x, SURFACE_Y, z + 0.18);
      robot.baseY = SURFACE_Y;
      robot.group.scale.setScalar(reducedMotion() ? robotScale ?? DEFAULT_SCALE : 0.5);
      robot.group.userData.popIn = !reducedMotion();
    }
    existing.forEach(removeRobot);
  }

  // Fit even the 72-alien wave into the visible lane. Keep the early waves large.
  function spawnAliens(count: number, ranks?: number[]) {
    clearAliens();
    const cols = ranks?.[0] ?? Math.ceil(Math.sqrt(count * 2));
    const rowsCount = ranks?.length ?? Math.ceil(count / cols);
    const spacingX = Math.min(1.25, 10.4 / cols);
    const spacingZ = Math.min(1.15, 3.6 / rowsCount);
    const scale = Math.min(spacingX, spacingZ) * 0.94;
    for (let r = 0; r < rowsCount; r++) {
      const rowCount = ranks?.[r] ?? Math.min(cols, count - r * cols);
      const rowOffset = (cols - rowCount) / 2;
      for (let c = 0; c < rowCount; c++) {
        const alien = createAlien();
        alien.rowOffset = r * spacingZ;
        alien.group.position.set((c + rowOffset - (cols - 1) / 2) * spacingX, 0.22, ctx.spawnZ + alien.rowOffset);
        alien.group.rotation.y = -Math.PI / 2; // face +Z (toward grid/camera)
        alien.group.scale.setScalar(0.01);
        alien.group.userData.popIn = 1;
        alien.group.userData.popTargetScale = scale;
        alien.group.userData.popDelay = Math.min(0.45, aliens.length * 0.015);
        ctx.world.add(alien.group);
        aliens.push(alien);
      }
    }
  }

  function advanceAliens(progress: number, now: number) {
    const rear = approachZ(ctx.spawnZ, aliens.at(-1)?.rowOffset ?? 0, progress);
    for (const alien of aliens) {
      const dive = diveAt(alien, now);
      alien.group.position.z = THREE.MathUtils.lerp(rear + alien.rowOffset, BARRIER_Z, dive * dive);
    }
  }

  // Launch one robot per target. The rest have used shield power but cannot attack.
  function launch(targets: Alien[], slots: { x: number; z: number; scale: number; target: number }[], now: number) {
    robots.forEach((robot, i) => {
      robot.group.userData.popIn = false;
      if (robotScale !== undefined) robot.group.scale.setScalar(robotScale);
      if (i < targets.length) {
        launchRobot(robot, targets[slots[i].target], slots[i], now, i);
        return;
      }
      markSurplus(robot, true);
      robot.state = 'offline';
      robot.group.scale.multiplyScalar(0.8);
    });
  }

  // When the device rotates, move the firing line and targets together.
  function resize(progress: number, now: number) {
    const previous = aliens[0]?.group.position.z;
    advanceAliens(progress, now);
    if (previous === undefined) return;
    const delta = aliens[0].group.position.z - previous;
    for (const robot of robots) {
      if (robot.attack) {
        robot.attack.target.z += delta;
        robot.attack.destination.z += delta;
        robot.attack.origin.z += delta;
        animateAttack(robot, now, reducedMotion());
      } else if (robot.state === 'done') {
        robot.group.position.z += delta;
      }
    }
  }

  function animateRobots(now: number, dt: number) {
    const t = now / 1000;
    for (const robot of robots) {
      const g = robot.group;
      if (g.userData.popIn) {
        const target = robotScale ?? DEFAULT_SCALE;
        const s = g.scale.x + (target - g.scale.x) * Math.min(dt * 12, 1);
        g.userData.popIn = Math.abs(s - target) >= 0.01;
        g.scale.setScalar(g.userData.popIn ? s : target);
      } else if (robot.state === 'idle') {
        g.position.y = robot.baseY + Math.sin(t * 2.2 + robot.bobOffset) * 0.03;
        g.rotation.y = Math.sin(t * 1.2 + robot.bobOffset) * 0.08;
      } else if (robot.state === 'attacking') {
        animateAttack(robot, now, reducedMotion());
      } else if (robot.state === 'done') {
        g.rotation.y *= Math.exp(-dt * 4);
        robot.cannon.rotation.x += (-0.54 - robot.cannon.rotation.x) * Math.min(dt * 6, 1);
      }
    }
  }

  function animateAliens(now: number, dt: number) {
    const t = now / 1000;
    for (const alien of aliens) {
      const g = alien.group;
      if (g.userData.popIn) {
        g.userData.popDelay -= dt;
        if (g.userData.popDelay <= 0) {
          const target = g.userData.popTargetScale as number;
          const s = g.scale.x + (target - g.scale.x) * Math.min(dt * 10, 1);
          const settled = Math.abs(s - target) < 0.01;
          g.scale.setScalar(settled ? target : s);
          if (settled) g.userData.popIn = 0;
        }
      }
      if (!alien.alive || alien.state !== 'march') continue;
      const dive = diveAt(alien, now);
      g.position.y = 0.22 + Math.sin(t * 3 + alien.bobOffset) * 0.07 +
        (reducedMotion() ? 0 : Math.sin(dive * Math.PI) * 0.56);
      g.rotation.z = -dive * 0.7;
      g.rotation.y = -Math.PI / 2 + Math.sin(t * 2.4 + alien.bobOffset) * 0.12;
      const blink = Math.min(1, Math.abs(Math.sin(t * 0.8 + alien.bobOffset)) * 18);
      g.userData.eye.scale.y = reducedMotion() ? 1 : Math.max(0.07, blink);
      for (const { mesh, phase } of g.userData.tentacles as { mesh: THREE.Object3D; phase: number }[]) {
        mesh.rotation.x = Math.sin(t * 4 + phase + alien.bobOffset) * 0.32;
        mesh.rotation.z = Math.cos(t * 4 + phase + alien.bobOffset) * 0.22;
      }
    }
  }

  return {
    robots,
    aliens,
    addRobot,
    arrange,
    clearRobots,
    clearAliens,
    spawnAliens,
    advanceAliens,
    launch,
    resize,
    animateRobots,
    animateAliens,
    setRobotScale(scale: number | undefined) { robotScale = scale; },
    setStrike(attackers: Set<Alien> | null, start = 0) { strike = attackers && { attackers, start }; },
  };
}

export type Stage = ReturnType<typeof createStage>;
