import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import * as THREE from 'three';
import { attackPhase, IMPACT_MS } from '../game/attack';

export interface Robot {
  group: THREE.Group;
  cannon: THREE.Group;
  muzzle: THREE.Mesh;
  eyes: THREE.Mesh[];
  glow: THREE.Mesh;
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
const warning = new THREE.MeshBasicMaterial({ color: 0xff5238, toneMapped: false });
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

function part(parent: THREE.Object3D, geometry: THREE.BufferGeometry, mat: THREE.Material, x: number, y: number, z: number) {
  const mesh = new THREE.Mesh(geometry, mat);
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
}

export function createRobot(): Robot {
  const group = new THREE.Group();
  const glow = part(group, shadowGeo, shadow, 0, 0.016, 0);
  glow.rotation.x = -Math.PI / 2;
  part(group, chassis, cobalt, 0, 0.325, 0).castShadow = true;
  const core = part(group, badge, plasma, 0, 0.333, 0.16);
  core.rotation.x = Math.PI / 2;
  const face = new THREE.Group();
  group.add(face);
  face.position.y = 0.615;
  face.rotation.x = -0.74;
  part(face, helmet, ivory, 0, 0, 0).castShadow = true;
  part(face, crest, cobalt, 0, 0.173, -0.03);
  part(face, visor, glass, 0, -0.018, 0.153);
  const eyes = [];
  for (const side of [-1, 1]) {
    const eye = part(face, slit, plasma, side * 0.105, -0.014, 0.235);
    eye.rotation.z = side * 0.31;
    eyes.push(eye);
    const horn = part(face, fin, brass, side * 0.247, 0.143, 0.01);
    horn.rotation.z = -side * 0.46;
    part(face, joint, cobalt, side * 0.237, -0.015, 0);
    part(group, guard, ivory, side * 0.276, 0.424, -0.013).rotation.z = -side * 0.18;
    part(group, joint, midnight, side * 0.12, 0.172, 0);
    part(group, boot, midnight, side * 0.135, 0.087, 0.052);
  }

  // Twin thrusters are visible as the squad turns away from the player.
  for (const side of [-1, 1]) {
    const pod = part(group, collar, midnight, side * 0.145, 0.34, -0.17);
    pod.scale.setScalar(0.78);
    pod.rotation.x = -Math.PI / 2;
    part(group, nozzle, plasma, side * 0.145, 0.34, -0.202).rotation.y = Math.PI;
  }
  const shield = new THREE.Group();
  group.add(shield);
  shield.position.set(-0.326, 0.333, 0.145);
  shield.rotation.set(-0.71, -0.34, 0);
  shield.scale.x = 0.82;
  part(shield, plate, brass, 0, 0, 0).rotation.x = Math.PI / 2;
  const inset = part(shield, plate, cobalt, 0, 0, 0.038);
  inset.rotation.x = Math.PI / 2;
  inset.scale.set(0.81, 0.55, 0.81);
  part(shield, badge, ivory, 0, 0, 0.068).rotation.x = Math.PI / 2;

  const cannon = new THREE.Group();
  group.add(cannon);
  cannon.position.set(0.334, 0.32, 0.055);
  cannon.rotation.x = -0.54;
  part(cannon, barrel, midnight, 0, 0, 0.105).rotation.x = Math.PI / 2;
  part(cannon, collar, brass, 0, 0, 0.212).rotation.x = Math.PI / 2;
  const muzzle = part(cannon, nozzle, plasma, 0, 0, 0.282);
  part(cannon, nozzle, jetMat, 0, 0, 0.284).scale.setScalar(0.52);

  return { group, glow, cannon, muzzle, eyes, baseY: 0, bobOffset: Math.random() * Math.PI * 2, state: 'idle' };
}

export function markSurplus(robot: Robot, surplus: boolean) {
  for (const eye of robot.eyes) eye.material = surplus ? warning : plasma;
  robot.muzzle.material = surplus ? warning : plasma;
}

const boltCore = new THREE.CapsuleGeometry(0.041, 0.47, 3, 8);
const boltAura = new THREE.CapsuleGeometry(0.084, 0.56, 3, 8);
const aura = new THREE.MeshBasicMaterial({ color: 0x00bfff, transparent: true,
  opacity: 0.64, blending: THREE.AdditiveBlending, depthWrite: false });

export function launchRobot(robot: Robot, alien: Alien, slot: { x: number; z: number; scale: number }, start: number, index: number) {
  const bolt = new THREE.Group();
  part(bolt, boltCore, jetMat, 0, 0, 0).rotation.x = Math.PI / 2;
  part(bolt, boltAura, aura, 0, 0, 0).rotation.x = Math.PI / 2;
  bolt.visible = false;
  robot.group.parent!.add(bolt);

  const jets = new THREE.Group();
  jets.position.set(0, 0.34, -0.2);
  for (const side of [-1, 1]) {
    part(jets, exhaust, plasma, side * 0.145, 0, -0.5).rotation.x = -Math.PI / 2;
    const plume = part(jets, exhaust, aura, side * 0.145, 0, -0.5);
    plume.rotation.x = -Math.PI / 2;
    plume.scale.set(1.7, 1, 1.7);
  }
  jets.visible = false;
  robot.group.add(jets);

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
  alive: boolean;
  hp: number;
  speed: number;
  bobOffset: number;
  stopZ: number;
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

export function createAlien(): Alien {
  const group = new THREE.Group();

  // Tilt the creature toward the camera. The fins, eye and antennae
  // share this pivot while the tentacles move freely underneath it.
  const face = new THREE.Group();
  face.position.y = 0.52;
  face.rotation.z = 0.56;
  group.add(face);
  // Squashed dome body
  const body = new THREE.Mesh(alienBodyGeo, alienBodyMat);
  body.scale.set(1.05, 0.92, 1.0);
  body.position.y = 0;
  body.castShadow = true;
  face.add(body);

  // Lighter belly patch under the body
  const belly = new THREE.Mesh(alienBodyGeo, alienBellyMat);
  belly.scale.set(0.78, 0.5, 0.78);
  belly.position.y = 0.36;
  group.add(belly);

  const eye = new THREE.Group();
  face.add(eye);
  group.userData.eye = eye;
  const sclera = new THREE.Mesh(alienScleraGeo, alienScleraMat);
  sclera.scale.x = 0.59;
  sclera.position.x = 0.301;
  eye.add(sclera);
  const iris = new THREE.Mesh(alienIrisGeo, alienIrisMat);
  iris.scale.x = 0.49;
  iris.position.x = 0.37;
  eye.add(iris);
  const pupil = new THREE.Mesh(alienPupilGeo, alienPupilMat);
  pupil.scale.x = 0.45;
  pupil.position.x = 0.406;
  eye.add(pupil);
  const glint = new THREE.Mesh(glintGeo, jetMat);
  glint.position.set(0.444, 0.039, 0.035);
  eye.add(glint);
  const lid = new THREE.Mesh(alienLidGeo, alienDarkMat);
  lid.rotation.y = Math.PI / 2;
  lid.position.x = 0.301;
  eye.add(lid);

  for (const side of [-1, 1]) {
    const ear = new THREE.Mesh(alienEarGeo, alienBodyMat);
    ear.scale.set(0.88, 0.64, 1.56);
    ear.rotation.x = -side * 0.42;
    ear.position.set(0, 0.035, side * 0.35);
    face.add(ear);
    const stem = new THREE.Mesh(alienAntennaStemGeo, alienDarkMat);
    stem.rotation.x = side * 0.5;
    stem.position.set(-0.02, 0.34, side * 0.145);
    face.add(stem);
    const tip = new THREE.Mesh(alienTipGeo, alienTipMat);
    tip.position.set(-0.02, 0.433, side * 0.198);
    face.add(tip);
  }

  // Six floating tentacles hanging under the body
  const tentacles: Array<{ mesh: THREE.Mesh; phase: number }> = [];
  for (let i = 0; i < 6; i++) {
    const angle = (i / 6) * Math.PI * 2;
    const tx = Math.cos(angle) * 0.198;
    const tz = Math.sin(angle) * 0.206;
    const tentacle = new THREE.Mesh(alienTentacleGeo, i % 2 === 0 ? alienBodyMat : alienDarkMat);
    tentacle.position.set(tx, 0.24, tz);
    const tip = new THREE.Mesh(alienTentacleTipGeo, alienTipMat);
    tip.position.set(0, -0.114, 0);
    tentacle.add(tip); // moves with the tentacle while it wiggles
    group.add(tentacle);
    tentacles.push({ mesh: tentacle, phase: angle });
  }

  // Soft shadow under the hovering body
  const hover = new THREE.Mesh(alienHoverGeo, alienHoverMat);
  hover.rotation.x = -Math.PI / 2;
  hover.position.y = 0.02;
  group.add(hover);

  group.userData.tentacles = tentacles;

  return {
    group,
    alive: true,
    hp: 1,
    speed: 0.45 + Math.random() * 0.2,
    bobOffset: Math.random() * Math.PI * 2,
    stopZ: -2.2,
    state: 'march',
  };
}

// Geometry and materials are shared across all instances, so there is nothing
// per-instance to free when a formation or wave is cleared.
export function disposeRobot(robot: Robot) { robot.attack?.bolt.removeFromParent(); }
export function disposeAlien(_alien: Alien) {}
