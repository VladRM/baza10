import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

// Layered armor, recessed panel seams and paired reactor pods frame the play area.
// All detailing is outside the numbered pad.
export function buildStation(world: THREE.Group) {
  const alloy = (color: number, metalness = 0.45) =>
    new THREE.MeshStandardMaterial({ color, roughness: 0.37, metalness });
  const lamp = (color: number) => new THREE.MeshBasicMaterial({ color, fog: false, toneMapped: false });
  const navy = alloy(0x111f39);
  const dark = alloy(0x050c1f);
  const steel = alloy(0x344c72);
  const silver = alloy(0x7499ba);
  const gold = alloy(0xfaa03e, 0.28);
  const cyan = lamp(0x6eedff);
  const white = lamp(0xe3ffff);
  const amber = lamp(0xffaf4f);
  const violet = lamp(0xc285ff);
  const cache = new Map<string, THREE.BufferGeometry>();

  function block(x: number, y: number, z: number, w: number, h: number, d: number, mat: THREE.Material, bevel = 0.05) {
    const key = [w, h, d, bevel].join('/');
    if (!cache.has(key)) cache.set(key, new RoundedBoxGeometry(w, h, d, 2, bevel));
    const part = new THREE.Mesh(cache.get(key)!, mat);
    part.position.set(x, y, z);
    world.add(part);
    return part;
  }
  function disk(x: number, y: number, z: number, r: number, h: number, mat: THREE.Material) {
    const part = new THREE.Mesh(new THREE.CylinderGeometry(r, r + 0.03, h, 32), mat);
    part.position.set(x, y, z);
    world.add(part);
  }

  // Local additive halos keep the lights soft without blurring the grid.
  const source = document.createElement('canvas');
  source.width = source.height = 128;
  const g = source.getContext('2d')!;
  const glow = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  glow.addColorStop(0, '#fff');
  glow.addColorStop(0.35, '#ffffff55');
  glow.addColorStop(1, '#ffffff00');
  g.fillStyle = glow;
  g.fillRect(0, 0, 128, 128);
  const halo = new THREE.SpriteMaterial({
    map: new THREE.CanvasTexture(source), color: 0x0ccfff,
    blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0.72,
  });

  // Dark landing bay for incoming waves.
  block(0, -0.26, -4.25, 11.6, 0.65, 6.7, navy, 0.28);
  const runway = alloy(0x211c42, 0.22);
  runway.roughness = 0.8;
  const lane = block(0, 0.075, -4.2, 11.1, 0.1, 6.24, runway);
  lane.receiveShadow = true;
  block(0, -0.55, 3.65, 11.5, 0.98, 9.95, dark, 0.46);
  block(0, -0.24, 3.65, 11.58, 0.12, 9.98, cyan);
  block(0, -0.06, 3.65, 11.62, 0.31, 10.02, navy, 0.15);
  block(0, 0.065, 3.4, 9.66, 0.1, 8.67, dark);
  block(0, 0.116, 3.4, 9.51, 0.036, 8.51, cyan);
  block(0, 0.125, -1.32, 11.8, 0.14, 0.44, dark);
  block(0, 0.09, 8.45, 8.9, 0.11, 0.1, steel);

  for (const sign of [-1, 1]) {
    const x = (n: number) => sign * n;
    // Illuminated rails and paired end stops on the defense line.
    block(x(5.61), 0.11, -4.32, 0.22, 0.28, 6.2, steel);
    block(x(5.49), 0.24, -4.32, 0.045, 0.04, 6, violet);
    for (let i = 0; i < 4; i++) {
      const z = -2.13 - i * 1.46;
      block(x(5.78), 0.22, z, 0.38, 0.28, 1.33, navy);
      block(x(5.79), 0.36, z, 0.11, 0.04, 0.74, violet);
    }
    block(x(5.75), 0.25, -1.33, 0.59, 0.56, 0.82, steel, 0.13);
    block(x(5.75), 0.54, -1.33, 0.41, 0.07, 0.51, dark);
    block(x(5.75), 0.59, -1.33, 0.26, 0.05, 0.32, amber);

    // Armor strips around the labels, vents and warning paint.
    block(x(5.7), 0.09, 3.65, 0.17, 0.15, 9.12, steel);
    for (const z of [0.12, 3.48, 6.84]) {
      block(x(5.74), 0.14, z, 0.11, 0.085, 1.76, cyan);
    }
    for (const z of [-0.46, 7.65]) {
      block(x(5.7), 0.13, z, 0.55, 0.42, 1.44, steel, 0.12);
      block(x(5.7), 0.35, z, 0.32, 0.04, 0.97, dark);
      for (let i = -1; i <= 1; i++) block(x(5.7), 0.38, z + i * 0.27, 0.31, 0.04, 0.13, gold).rotation.y = sign * 0.36;
    }
    for (let i = 0; i < 3; i++) {
      block(x(5.16), 0.12, 7.8 + i * 0.17, 0.63, 0.045, 0.075, steel);
    }
    // Side-mounted power units with layered ceramic housings and luminous cores.
    for (const z of [1.32, 5.38]) {
      const cx = x(6.14);
      block(cx, -0.46, z, 1.56, 0.89, 2.92, dark, 0.32);
      block(cx, -0.06, z, 1.45, 0.46, 2.71, steel, 0.19);
      block(cx, 0.09, z, 1.27, 0.28, 2.41, navy, 0.13);
      block(x(6.82), -0.01, z, 0.095, 0.13, 1.85, cyan);
      for (const dz of [-1, 1]) {
        block(cx, 0.17, z + dz * 0.99, 1.09, 0.29, 0.42, silver, 0.12);
        block(cx, 0.32, z + dz * 0.99, 0.5, 0.04, 0.16, dark);
        block(cx, 0.35, z + dz * 0.99, 0.32, 0.03, 0.07, amber);
      }
      disk(cx, 0.29, z, 0.66, 0.23, dark);
      disk(cx, 0.415, z, 0.58, 0.07, silver);
      disk(cx, 0.48, z, 0.52, 0.08, navy);
      disk(cx, 0.53, z, 0.43, 0.04, cyan);
      disk(cx, 0.56, z, 0.355, 0.06, dark);
      disk(cx, 0.6, z, 0.26, 0.055, cyan);
      disk(cx, 0.64, z, 0.19, 0.06, white);
      const light = new THREE.Sprite(halo);
      light.scale.setScalar(2.4);
      light.position.set(cx, 0.73, z);
      world.add(light);
    }
    block(x(6.04), -0.22, 3.35, 0.59, 0.48, 1.69, dark);
    for (let i = 0; i < 6; i++) block(x(6.04), 0.04, 2.8 + i * 0.22, 0.56, 0.1, 0.09, steel);
  }
}
