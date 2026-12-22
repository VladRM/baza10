import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

// One draw call of a batch: the parts of a unit that share a material and
// never move relative to each other. White tinted layers take the unit's tint.
export interface Layer {
  geometry: THREE.BufferGeometry;
  material: THREE.Material;
  castShadow?: boolean;
  // Whole batches cannot be depth sorted, so blended layers need a fixed order.
  renderOrder?: number;
  tinted?: boolean;
}

export type Batch = Layer[];

// A node that carries a transform but issues no draw calls of its own. Every
// visible unit found in the scene graph becomes one instance of its batch.
export class Unit extends THREE.Group {
  constructor(readonly batch: Batch, public tint?: THREE.Color) {
    super();
  }
}

export type Placement = {
  position?: [number, number, number];
  rotation?: [number, number, number];
  scale?: [number, number, number];
};

// Copy a part into the space of its unit.
export function place(geometry: THREE.BufferGeometry, { position = [0, 0, 0], rotation = [0, 0, 0], scale = [1, 1, 1] }: Placement = {}) {
  const matrix = new THREE.Matrix4().compose(new THREE.Vector3(...position),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(...rotation)), new THREE.Vector3(...scale));
  return geometry.clone().applyMatrix4(matrix);
}

// Rounded boxes come without an index, cylinders and spheres with one.
export function merge(...parts: THREE.BufferGeometry[]) {
  return mergeGeometries(parts.map(part => part.index ? part : mergeVertices(part)));
}

interface Pool {
  count: number;
  matrices: THREE.InstancedBufferAttribute;
  tints: THREE.InstancedBufferAttribute | null;
  meshes: THREE.InstancedMesh[];
}

export const instanced = (capacity: number, size: number) =>
  new THREE.InstancedBufferAttribute(new Float32Array(capacity * size), size).setUsage(THREE.DynamicDrawUsage);

// Draws the units of one scene. The pools are refilled from the scene graph on
// every sync, so hidden or removed units need no bookkeeping and cannot leak.
export function createBatches(scene: THREE.Scene, initial = 72) {
  const pools = new Map<Batch, Pool>();

  // The layers of a batch share their matrices, which upload once per frame.
  function allocate(pool: Pool, capacity: number) {
    const { matrices, tints } = pool;
    for (const mesh of pool.meshes) mesh.dispose();
    pool.matrices = instanced(capacity, 16);
    pool.matrices.array.set(matrices.array);
    if (tints) {
      pool.tints = instanced(capacity, 3);
      pool.tints.array.set(tints.array);
    }
    for (const mesh of pool.meshes) {
      mesh.instanceMatrix = pool.matrices;
      if (mesh.instanceColor) mesh.instanceColor = pool.tints;
    }
  }

  function createPool(batch: Batch) {
    const tints = batch.some(layer => layer.tinted) ? instanced(0, 3) : null;
    const pool: Pool = { count: 0, matrices: instanced(0, 16), tints, meshes: [] };
    for (const { geometry, material, castShadow = false, renderOrder = 0, tinted } of batch) {
      const mesh = new THREE.InstancedMesh(geometry, material, 0);
      mesh.castShadow = castShadow;
      mesh.renderOrder = renderOrder;
      // Instances move every frame, so cached bounds would cull them wrongly.
      mesh.frustumCulled = false;
      if (tinted) mesh.instanceColor = tints;
      pool.meshes.push(mesh);
      scene.add(mesh);
    }
    allocate(pool, initial);
    pools.set(batch, pool);
    return pool;
  }

  function collect(node: THREE.Object3D) {
    if (!node.visible) return;
    if (node instanceof Unit) {
      const pool = pools.get(node.batch) ?? createPool(node.batch);
      if (pool.count === pool.matrices.count) allocate(pool, pool.count * 2);
      node.matrixWorld.toArray(pool.matrices.array, pool.count * 16);
      if (pool.tints && node.tint) node.tint.toArray(pool.tints.array, pool.count * 3);
      pool.count++;
    }
    for (const child of node.children) collect(child);
  }

  // The world matrices are needed here first, so the renderer can skip them.
  scene.matrixWorldAutoUpdate = false;

  function sync(root: THREE.Object3D) {
    scene.updateMatrixWorld();
    for (const pool of pools.values()) pool.count = 0;
    collect(root);
    for (const { count, matrices, tints, meshes } of pools.values()) {
      for (const mesh of meshes) {
        mesh.count = count;
        mesh.visible = count > 0;
      }
      if (!count) continue;
      matrices.needsUpdate = true;
      if (tints) tints.needsUpdate = true;
    }
  }

  function dispose() {
    for (const { meshes } of pools.values()) {
      for (const mesh of meshes) mesh.removeFromParent().dispose();
    }
    pools.clear();
  }

  return { sync, dispose };
}
