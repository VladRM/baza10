import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { runwayFinish, turbineFinish, reactorGlow, emblemFinish } from './finishes';

// The grid chassis and runway are independent so the bay can stretch to the
// top of the viewport without distorting the number rails or the side pods.
export function buildStation(world: THREE.Group) {
  const alloy = (color: number, metalness = 0.45) =>
    new THREE.MeshStandardMaterial({ color, roughness: 0.34, metalness });
  const lamp = (color: number) => new THREE.MeshBasicMaterial({ color, fog: false, toneMapped: false });
  const navy = alloy(0x121f3c);
  const dark = alloy(0x060e23, 0.18);
  const steel = alloy(0x354e7a);
  const silver = alloy(0x8ba9d5, 0.36);
  const trim = alloy(0x4777a4);
  const cyan = lamp(0x75edff);
  const blue = lamp(0x228cc8);
  const amber = lamp(0xffaf52);
  const violet = lamp(0xb79aff);
  const bay = new THREE.Group();
  world.add(bay);

  // Batch repeated mechanical details by shape and finish.
  const shapes = new Map<string, THREE.BufferGeometry>();
  const batches = new Map<string, { parent: THREE.Group; shape: THREE.BufferGeometry; material: THREE.Material; matrices: THREE.Matrix4[] }>();
  function block(x: number, y: number, z: number, w: number, h: number, d: number,
    material: THREE.Material, bevel = 0.05, parent = world) {
    const key = [w, h, d, bevel].join('/');
    if (!shapes.has(key)) {
      // Flatten a full-radius shell to keep soft corners on shallow panels.
      const height = Math.max(h, bevel * 2);
      const shell = new RoundedBoxGeometry(w, height, d, bevel > 0.2 ? 4 : 2, bevel);
      shapes.set(key, shell.scale(1, h / height, 1));
    }
    const batch = [parent.id, key, material.id].join('/');
    if (!batches.has(batch)) batches.set(batch, { parent, material, shape: shapes.get(key)!, matrices: [] });
    batches.get(batch)!.matrices.push(new THREE.Matrix4().makeTranslation(x, y, z));
  }

  const deck = new THREE.Mesh(new THREE.PlaneGeometry(11.02, 5.99),
    new THREE.MeshBasicMaterial({ map: runwayFinish(), toneMapped: false }));
  deck.rotation.x = -Math.PI / 2;
  deck.position.set(0, 0.13, -4.34);
  bay.add(deck);
  // Keep the emblem's aspect ratio when the length of the runway changes.
  const insignia = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 2.1),
    new THREE.MeshBasicMaterial({ map: emblemFinish(), transparent: true, depthWrite: false, toneMapped: false }));
  insignia.rotation.x = -Math.PI / 2;
  world.add(insignia);
  block(0, -0.26, -4.25, 11.6, 0.65, 6.7, navy, 0.28, bay);
  block(0, 0.055, -4.34, 11.17, 0.13, 6.13, steel, 0.05, bay);

  // A thin illuminated seam separates the floating deck from its lower hull.
  block(0, -0.58, 3.65, 11.42, 0.89, 9.91, dark, 0.42);
  block(0, -0.31, 3.65, 11.49, 0.08, 9.96, blue, 0.48);
  block(0, -0.085, 3.65, 11.6, 0.36, 10.02, steel, 0.48);
  block(0, 0.052, 3.65, 11.4, 0.105, 9.8, navy, 0.38);
  block(0, 0.091, 3.4, 9.57, 0.06, 8.57, dark);
  block(0, 0.113, 3.4, 9.47, 0.04, 8.47, blue, 0.02);
  block(0, 0.125, -1.32, 11.56, 0.14, 0.39, dark);
  block(0, 0.112, 8.42, 9.28, 0.04, 0.058, steel);
  block(0, 0.138, 8.42, 1.28, 0.025, 0.038, cyan);
  const lens = new THREE.MeshBasicMaterial({ map: turbineFinish(), toneMapped: false });
  const bezel = new THREE.CylinderGeometry(0.39, 0.42, 0.13, 48);
  const recess = new THREE.CylinderGeometry(0.35, 0.365, 0.08, 48);
  const face = new THREE.CircleGeometry(0.32, 48);
  const glowPlane = new THREE.PlaneGeometry(1.47, 1.47);
  const glow = new THREE.MeshBasicMaterial({
    map: reactorGlow(), color: 0x37dfff, blending: THREE.AdditiveBlending,
    depthWrite: false, transparent: true, toneMapped: false,
  });

  for (const sign of [-1, 1]) {
    const x = (n: number) => sign * n;
    // Violet light guides sit in a narrow channel along each side of the bay.
    block(x(5.62), 0.095, -4.32, 0.3, 0.22, 6.18, steel, 0.065, bay);
    block(x(5.51), 0.205, -4.32, 0.038, 0.026, 6.06, violet, 0.012, bay);
    for (let i = 0; i < 8; i++) {
      const z = -1.78 - i * 0.74;
      block(x(5.74), 0.21, z, 0.32, 0.165, 0.715, navy, 0.05, bay);
      block(x(5.74), 0.29, z, 0.155, 0.035, 0.47, dark, 0.016, bay);
      block(x(5.74), 0.308, z, 0.075, 0.024, 0.305, violet, 0.012, bay);
      block(x(5.74), 0.31, z - 0.21, 0.075, 0.024, 0.04, silver, 0.01, bay);
    }
    // Ceramic end caps clasp the light barrier.
    block(x(5.61), 0.235, -1.33, 0.76, 0.35, 0.61, steel, 0.21);
    block(x(5.64), 0.41, -1.33, 0.56, 0.13, 0.4, silver, 0.145);
    block(x(5.64), 0.478, -1.33, 0.43, 0.065, 0.25, dark, 0.1);
    block(x(5.64), 0.51, -1.33, 0.31, 0.043, 0.115, amber);

    // Recessed spine between the number rail and the two tapered nacelles.
    block(x(5.74), 0.03, 3.47, 0.45, 0.245, 9.26, steel, 0.12);
    block(x(5.72), 0.147, 3.47, 0.21, 0.05, 8.96, dark);
    block(x(5.72), 0.177, 3.47, 0.045, 0.026, 8.81, blue);
    block(x(5.99), -0.17, 3.44, 0.53, 0.51, 6.28, navy, 0.2);
    for (const z of [-0.38, 3.44, 7.26]) {
      block(x(5.85), 0.145, z, 0.48, 0.14, 0.78, trim);
      block(x(5.85), 0.218, z, 0.36, 0.05, 0.7, dark);
      for (let i = -2; i <= 2; i++) block(x(5.85), 0.247, z + i * 0.125, 0.27, 0.048, 0.058, steel);
    }

    for (const z of [1.52, 5.36]) {
      const cx = x(6.035);
      block(cx, -0.34, z, 1.15, 0.98, 3.35, dark, 0.49);
      block(cx, -0.075, z, 1.19, 0.68, 3.22, steel, 0.59);
      block(cx, 0.11, z, 1.06, 0.58, 2.98, silver, 0.525);
      block(cx, 0.275, z, 0.92, 0.36, 2.57, navy, 0.455);
      block(cx, 0.43, z, 0.84, 0.1, 1.2, steel, 0.4);
      block(x(6.59), -0.012, z, 0.09, 0.13, 2.38, cyan);
      for (const end of [-1, 1]) {
        block(cx, 0.44, z + end * 0.84, 0.56, 0.08, 0.4, dark, 0.19);
        block(cx, 0.48, z + end * 0.84, 0.085, 0.04, 0.26, cyan);
        for (const side of [-1, 1]) {
          block(cx + side * 0.147, 0.48, z + end * 0.84, 0.066, 0.04, 0.18, blue);
        }
        block(cx, 0.395, z + end * 1.235, 0.22, 0.04, 0.058, amber);
      }
      const rim = new THREE.Mesh(bezel, silver);
      const well = new THREE.Mesh(recess, dark);
      const core = new THREE.Mesh(face, lens);
      rim.position.set(cx, 0.52, z);
      well.position.set(cx, 0.582, z);
      core.position.set(cx, 0.626, z);
      core.rotation.x = -Math.PI / 2;
      const light = new THREE.Mesh(glowPlane, glow);
      light.rotation.x = -Math.PI / 2;
      light.position.set(cx, 0.64, z);
      world.add(rim, well, core, light);
    }

    // Small position lamps on the front lip, clear of the column numbers.
    block(x(5.12), 0.12, 8, 0.87, 0.12, 0.49, steel, 0.18);
    block(x(5.12), 0.177, 8, 0.71, 0.04, 0.25, dark, 0.1);
    for (let i = -1; i <= 1; i++) block(x(5.12 + i * 0.19), 0.196, 8, 0.11, 0.04, 0.104, i === 1 ? amber : cyan);
  }

  for (const { parent, shape, material, matrices } of batches.values()) {
    const mesh = new THREE.InstancedMesh(shape, material, matrices.length);
    matrices.forEach((matrix, i) => mesh.setMatrixAt(i, matrix));
    parent.add(mesh);
  }

  return function setBayStart(z: number) {
    const lineZ = -1.35;
    insignia.position.set(0, 0.14, (lineZ + z) / 2);
    bay.scale.z = (lineZ - z) / (lineZ + 7.6);
    bay.position.z = lineZ * (1 - bay.scale.z);
  };
}
