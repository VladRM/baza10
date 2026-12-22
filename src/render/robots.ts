import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import * as THREE from 'three';
import { merge, place, Unit, type Batch } from './batches';
import { attackPhase, IMPACT_MS } from '../game/attack';

export interface Robot {
  group: THREE.Group;
  cannon: THREE.Group;
  muzzle: Unit;
  eyes: Unit[];
  glow: Unit;
  baseY: number;
  bobOffset: number;
  state: 'idle' | 'attacking' | 'offline' | 'done';
  attack?: {
    start: number;
    index: number;
    launch: THREE.Vector3;
    destination: THREE.Vector3;
    heading: number;
    launchScale: number;
    formationScale: number;
    facing: number;
    jets: THREE.Group;
    target: THREE.Vector3;
    origin: THREE.Vector3;
    bolt: THREE.Group;
  };
}

const shadowCanvas = document.createElement('canvas');
shadowCanvas.width = shadowCanvas.height = 64;
const ctx = shadowCanvas.getContext('2d')!;
const gradient = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
gradient.addColorStop(0, '#fff');
gradient.addColorStop(0.55, '#ffffffaa');
gradient.addColorStop(1, '#ffffff00');
ctx.fillStyle = gradient;
ctx.fillRect(0, 0, 64, 64);
const shadowMap = new THREE.CanvasTexture(shadowCanvas);

// Shared armor panels, optics and weapon parts. Faces point along local +Z.
const armor = (color: number, metalness = 0.4) =>
  new THREE.MeshStandardMaterial({ color, roughness: 0.28, metalness });
const cobalt = armor(0x1254cb);
const midnight = armor(0x111f41);
const ivory = armor(0xe2f3ff, 0.18);
const brass = armor(0xff9918, 0.24);
const glass = armor(0x020923, 0.2);
const jetMat = new THREE.MeshBasicMaterial({ color: 0xb9ffff, toneMapped: false });
const plasma = new THREE.MeshBasicMaterial({ color: 0x17f1ff, toneMapped: false });
// Eyes and muzzles take their color from the robot they belong to.
const signal = new THREE.MeshBasicMaterial({ toneMapped: false });
const ready = plasma.color;
const warning = new THREE.Color(0xff5238);
const shadow = new THREE.MeshBasicMaterial({ map: shadowMap, color: 0x061631, transparent: true, opacity: 0.68, depthWrite: false });
const box = (w: number, h: number, d: number, r: number) => new RoundedBoxGeometry(w, h, d, 2, r);
const chassis = box(0.42, 0.345, 0.31, 0.085);
const helmet = box(0.53, 0.36, 0.42, 0.095);
const visor = box(0.485, 0.225, 0.16, 0.065);
const slit = box(0.151, 0.056, 0.021, 0.01);
const crest = box(0.08, 0.058, 0.39, 0.025);
const fin = new THREE.ConeGeometry(0.07, 0.26, 4);
const guard = box(0.206, 0.189, 0.27, 0.045);
const boot = box(0.185, 0.16, 0.285, 0.045);
const joint = box(0.128, 0.145, 0.17, 0.035);
const plate = new THREE.CylinderGeometry(0.215, 0.2, 0.085, 6);
const badge = new THREE.CylinderGeometry(0.105, 0.095, 0.035, 6);
const barrel = new THREE.CylinderGeometry(0.124, 0.145, 0.35, 10);
const collar = new THREE.CylinderGeometry(0.142, 0.142, 0.075, 10);
const exhaust = new THREE.ConeGeometry(0.081, 1, 8);
const nozzle = new THREE.CircleGeometry(0.087, 16);
const shadowGeo = new THREE.CircleGeometry(0.47, 20);

const flat: [number, number, number] = [-Math.PI / 2, 0, 0];
const forward: [number, number, number] = [Math.PI / 2, 0, 0];
const mirrored = (make: (side: number) => THREE.BufferGeometry) => [make(-1), make(1)];

// The head never moves on its own, so its parts join the body.
const head = new THREE.Matrix4().makeRotationX(-0.74).setPosition(0, 0.615, 0);
const onHead = (...parts: THREE.BufferGeometry[]) => merge(...parts).applyMatrix4(head);
const shield = new THREE.Matrix4().compose(new THREE.Vector3(-0.326, 0.333, 0.145),
  new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.71, -0.34, 0)), new THREE.Vector3(0.82, 1, 1));
const onShield = (geometry: THREE.BufferGeometry, z: number, scale: [number, number, number] = [1, 1, 1]) =>
  place(geometry, { position: [0, 0, z], rotation: forward, scale }).applyMatrix4(shield);

const blobBatch: Batch = [{ geometry: place(shadowGeo, { rotation: flat }), material: shadow, renderOrder: 1 }];
const eyeBatch: Batch = [{ geometry: merge(slit), material: signal, tinted: true }];
const muzzleBatch: Batch = [{ geometry: nozzle, material: signal, tinted: true }];
const bodyBatch: Batch = [
  // Only the chassis and the helmet cast shadows.
  { geometry: merge(place(chassis, { position: [0, 0.325, 0] })), material: cobalt, castShadow: true },
  { geometry: onHead(helmet), material: ivory, castShadow: true },
  { geometry: onHead(place(visor, { position: [0, -0.018, 0.153] })), material: glass },
  {
    material: cobalt,
    geometry: merge(
      onHead(place(crest, { position: [0, 0.173, -0.03] }),
        ...mirrored(side => place(joint, { position: [side * 0.237, -0.015, 0] }))),
      onShield(plate, 0.038, [0.81, 0.55, 0.81]),
    ),
  },
  {
    material: ivory,
    geometry: merge(
      ...mirrored(side => place(guard, { position: [side * 0.276, 0.424, -0.013], rotation: [0, 0, -side * 0.18] })),
      onShield(badge, 0.068),
    ),
  },
  {
    material: brass,
    geometry: merge(
      onHead(...mirrored(side => place(fin, { position: [side * 0.247, 0.143, 0.01], rotation: [0, 0, -side * 0.46] }))),
      onShield(plate, 0),
    ),
  },
  {
    material: midnight,
    geometry: merge(
      ...mirrored(side => place(joint, { position: [side * 0.12, 0.172, 0] })),
      ...mirrored(side => place(boot, { position: [side * 0.135, 0.087, 0.052] })),
      // Twin thrusters are visible as the squad turns away from the player.
      ...mirrored(side => place(collar, { position: [side * 0.145, 0.34, -0.17], rotation: flat, scale: [0.78, 0.78, 0.78] })),
    ),
  },
  {
    material: plasma,
    geometry: merge(
      place(badge, { position: [0, 0.333, 0.16], rotation: forward }),
      ...mirrored(side => place(nozzle, { position: [side * 0.145, 0.34, -0.202], rotation: [0, Math.PI, 0] })),
    ),
  },
];
const cannonBatch: Batch = [
  { geometry: place(barrel, { position: [0, 0, 0.105], rotation: forward }), material: midnight },
  { geometry: place(collar, { position: [0, 0, 0.212], rotation: forward }), material: brass },
  { geometry: place(nozzle, { position: [0, 0, 0.284], scale: [0.52, 0.52, 0.52] }), material: jetMat },
];

function attach(parent: THREE.Object3D, batch: Batch, x: number, y: number, z: number) {
  const unit = new Unit(batch);
  unit.position.set(x, y, z);
  parent.add(unit);
  return unit;
}

export function createRobot(): Robot {
  const group = new Unit(bodyBatch);
  const glow = attach(group, blobBatch, 0, 0.016, 0);
  const face = new THREE.Group();
  face.applyMatrix4(head);
  group.add(face);
  const eyes = [-1, 1].map(side => {
    const eye = attach(face, eyeBatch, side * 0.105, -0.014, 0.235);
    eye.rotation.z = side * 0.31;
    return eye;
  });
  const cannon = attach(group, cannonBatch, 0.334, 0.32, 0.055);
  cannon.rotation.x = -0.54;
  const muzzle = attach(cannon, muzzleBatch, 0, 0, 0.282);

  const robot: Robot = { group, glow, cannon, muzzle, eyes, baseY: 0, bobOffset: Math.random() * Math.PI * 2, state: 'idle' };
  markSurplus(robot, false);
  return robot;
}

export function markSurplus(robot: Robot, surplus: boolean) {
  const tint = surplus ? warning : ready;
  for (const eye of robot.eyes) eye.tint = tint;
  robot.muzzle.tint = tint;
}

const boltCore = new THREE.CapsuleGeometry(0.041, 0.47, 3, 8);
const boltAura = new THREE.CapsuleGeometry(0.084, 0.56, 3, 8);
const aura = new THREE.MeshBasicMaterial({ color: 0x00bfff, transparent: true,
  opacity: 0.64, blending: THREE.AdditiveBlending, depthWrite: false });
const boltBatch: Batch = [
  { geometry: place(boltCore, { rotation: forward }), material: jetMat },
  { geometry: place(boltAura, { rotation: forward }), material: aura, renderOrder: 2 },
];
const jetBatch: Batch = [
  { geometry: merge(...mirrored(side => place(exhaust, { position: [side * 0.145, 0, -0.5], rotation: flat }))), material: plasma },
  {
    geometry: merge(...mirrored(side => place(exhaust, { position: [side * 0.145, 0, -0.5], rotation: flat, scale: [1.7, 1, 1.7] }))),
    material: aura, renderOrder: 2,
  },
];

export function launchRobot(robot: Robot, alien: Alien, slot: { x: number; z: number; scale: number }, start: number, index: number) {
  const bolt = new Unit(boltBatch);
  bolt.visible = false;
  robot.group.parent!.add(bolt);

  const jets = attach(robot.group, jetBatch, 0, 0.34, -0.2);
  jets.visible = false;

  const target = alien.group.position.clone();
  target.y += 0.5 * alien.group.scale.x;
  const launch = robot.group.position.clone();
  const destination = new THREE.Vector3(slot.x, robot.baseY + 0.09, slot.z);
  const heading = Math.atan2(slot.x - launch.x, slot.z - launch.z);
  // Keep the final aim on the same side of the +/- pi wrap as the approach.
  const facing = Math.sign(heading) * Math.PI - Math.atan2(target.x - slot.x, slot.z - target.z);
  robot.state = 'attacking';
  robot.attack = {
    start, index, launch, destination, heading, facing, jets,
    launchScale: robot.group.scale.x, formationScale: slot.scale,
    target, origin: new THREE.Vector3(), bolt,
  };
}

export function animateAttack(robot: Robot, now: number, reduced: boolean) {
  const { start, index, launch, destination, heading, facing, jets, target, origin, bolt } = robot.attack!;
  const { launchScale, formationScale } = robot.attack!;
  const elapsed = now - start;
  const { turn, advance, aim, shot } = attackPhase(elapsed, index);
  const thrust = reduced ? 0 : Math.sin(Math.PI * advance);
  const body = robot.group;
  body.scale.setScalar(launchScale * THREE.MathUtils.lerp(1, formationScale, advance));
  body.position.lerpVectors(launch, destination, advance);
  body.position.y += thrust * 0.54;
  body.rotation.y = reduced ? facing : heading * turn + (facing - heading) * aim;
  body.rotation.x = thrust * 0.21;
  jets.visible = thrust > 0.01;
  jets.scale.z = thrust * 1.05;
  robot.cannon.rotation.x = -0.54 + 0.45 * aim;
  if (elapsed >= IMPACT_MS) {
    jets.removeFromParent();
    bolt.removeFromParent();
    robot.attack = undefined;
    robot.state = 'done';
    return;
  }
  if (shot <= 0) return;
  if (!bolt.visible) {
    robot.muzzle.getWorldPosition(origin);
    bolt.position.copy(origin);
    bolt.lookAt(target);
    bolt.visible = true;
  }
  bolt.position.lerpVectors(origin, target, shot);
  if (!reduced) {
    bolt.position.y += Math.sin(Math.PI * shot) * 0.14;
    robot.cannon.rotation.x -= Math.sin(shot * Math.PI) * 0.46;
  }
}

// Aliens: floating, one-eyed, tentacled invaders (replaces the old bugs).
// ---------------------------------------------------------------------------
export interface Alien {
  group: THREE.Group;
  hover: THREE.Group;
  alive: boolean;
  hp: number;
  rowOffset: number;
  bobOffset: number;
  state: 'march' | 'hit' | 'dead';
}

const alienBodyGeo = new THREE.SphereGeometry(0.355, 20, 16);
const alienEarGeo = new THREE.SphereGeometry(0.09, 12, 10);
const alienScleraGeo = new THREE.SphereGeometry(0.198, 24, 16);
const alienIrisGeo = new THREE.SphereGeometry(0.134, 20, 14);
const alienPupilGeo = new THREE.SphereGeometry(0.089, 16, 12);
const alienLidGeo = new THREE.TorusGeometry(0.194, 0.026, 8, 28);
const alienAntennaStemGeo = new THREE.CylinderGeometry(0.015, 0.024, 0.195, 8);
const alienTipGeo = new THREE.SphereGeometry(0.055, 12, 10);
const alienTentacleGeo = new THREE.CapsuleGeometry(0.058, 0.14, 4, 8);
const alienTentacleTipGeo = new THREE.SphereGeometry(0.049, 10, 8);
const glintGeo = new THREE.SphereGeometry(0.032, 10, 8);
const alienHoverGeo = new THREE.CircleGeometry(0.46, 24);

const alienBodyMat = new THREE.MeshStandardMaterial({ color: 0x9939fa, roughness: 0.26, metalness: 0.14, emissive: 0x3a1266, emissiveIntensity: 0.38 });
const alienDarkMat = new THREE.MeshStandardMaterial({ color: 0x2b1d5e, roughness: 0.4, metalness: 0.5 });
const alienBellyMat = new THREE.MeshStandardMaterial({ color: 0xe4d4ff, roughness: 0.35, metalness: 0.2, emissive: 0x6a4bb0, emissiveIntensity: 0.18 });
const alienScleraMat = new THREE.MeshStandardMaterial({ color: 0xf6efff, roughness: 0.18, metalness: 0.1 });
const alienIrisMat = new THREE.MeshBasicMaterial({ color: 0x32ebbd });
const alienPupilMat = new THREE.MeshBasicMaterial({ color: 0x110b34 });
const alienTipMat = new THREE.MeshBasicMaterial({ color: 0xffb345 });
const alienHoverMat = new THREE.MeshBasicMaterial({ map: shadowMap, color: 0x0e032d, transparent: true, opacity: 0.83, depthWrite: false });

const onEye = (geometry: THREE.BufferGeometry, x: number, width: number) =>
  place(geometry, { position: [x, 0, 0], scale: [width, 1, 1] });

// The belly and the hover shadow stay level while the face tilts.
const alienBatch: Batch = [
  { geometry: place(alienBodyGeo, { position: [0, 0.36, 0], scale: [0.78, 0.5, 0.78] }), material: alienBellyMat },
];
const hoverBatch: Batch = [{ geometry: place(alienHoverGeo, { rotation: flat }), material: alienHoverMat, renderOrder: 1 }];
const faceBatch: Batch = [
  // Squashed dome body, the only part that casts a shadow
  { geometry: place(alienBodyGeo, { scale: [1.05, 0.92, 1] }), material: alienBodyMat, castShadow: true },
  {
    material: alienBodyMat,
    geometry: merge(...mirrored(side => place(alienEarGeo, {
      position: [0, 0.035, side * 0.35], rotation: [-side * 0.42, 0, 0], scale: [0.88, 0.64, 1.56],
    }))),
  },
  {
    material: alienDarkMat,
    geometry: merge(...mirrored(side => place(alienAntennaStemGeo, {
      position: [-0.02, 0.34, side * 0.145], rotation: [side * 0.5, 0, 0],
    }))),
  },
  { geometry: merge(...mirrored(side => place(alienTipGeo, { position: [-0.02, 0.433, side * 0.198] }))), material: alienTipMat },
];
// The whole eye squashes when the alien blinks.
const alienEyeBatch: Batch = [
  { geometry: onEye(alienScleraGeo, 0.301, 0.59), material: alienScleraMat },
  { geometry: onEye(alienIrisGeo, 0.37, 0.49), material: alienIrisMat },
  { geometry: onEye(alienPupilGeo, 0.406, 0.45), material: alienPupilMat },
  { geometry: place(glintGeo, { position: [0.444, 0.039, 0.035] }), material: jetMat },
  { geometry: place(alienLidGeo, { position: [0.301, 0, 0], rotation: [0, Math.PI / 2, 0] }), material: alienDarkMat },
];
// The glowing tip moves with the tentacle while it wiggles.
const tentacleBatches: Batch[] = [alienBodyMat, alienDarkMat].map(material => [
  { geometry: alienTentacleGeo, material },
  { geometry: place(alienTentacleTipGeo, { position: [0, -0.114, 0] }), material: alienTipMat },
]);

export function createAlien(): Alien {
  const group = new Unit(alienBatch);

  // Tilt the creature toward the camera. The fins, eye and antennae
  // share this pivot while the tentacles move freely underneath it.
  const face = attach(group, faceBatch, 0, 0.52, 0);
  face.rotation.z = 0.56;
  group.userData.eye = attach(face, alienEyeBatch, 0, 0, 0);

  // Six floating tentacles hanging under the body
  const tentacles: Array<{ mesh: THREE.Object3D; phase: number }> = [];
  for (let i = 0; i < 6; i++) {
    const angle = (i / 6) * Math.PI * 2;
    const tentacle = attach(group, tentacleBatches[i % 2], Math.cos(angle) * 0.198, 0.24, Math.sin(angle) * 0.206);
    tentacles.push({ mesh: tentacle, phase: angle });
  }

  // Soft shadow under the hovering body
  const hover = attach(group, hoverBatch, 0, 0.02, 0);

  group.userData.tentacles = tentacles;

  return {
    group,
    hover,
    alive: true,
    hp: 1,
    rowOffset: 0,
    bobOffset: Math.random() * Math.PI * 2,
    state: 'march',
  };
}

// Geometry and materials are shared across all instances, so there is nothing
// per-instance to free when a formation or wave is cleared.
export function disposeRobot(robot: Robot) { robot.attack?.bolt.removeFromParent(); }
export function disposeAlien(_alien: Alien) {}
