import * as THREE from 'three';
import { instanced } from './batches';

const capacity = 320;

// Draws the hit fragments in one call. The meshes in the effects group keep
// their motion, color and opacity, but the group itself is never rendered.
export function createFragments(scene: THREE.Scene, camera: THREE.Camera, effects: THREE.Group) {
  effects.visible = false;
  // Same cube as the fragments themselves.
  const geometry = new THREE.BoxGeometry(0.18, 0.18, 0.18);
  // Four components per color let every instance fade on its own.
  const colors = instanced(capacity, 4);
  geometry.setAttribute('color', colors);
  const mesh = new THREE.InstancedMesh(geometry,
    new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true }), 0);
  const matrices = mesh.instanceMatrix = instanced(capacity, 16);
  mesh.frustumCulled = false;
  mesh.renderOrder = 3;
  scene.add(mesh);

  const order: THREE.Mesh[] = [];
  const forward = new THREE.Vector3();
  // Instances blend in the order they are listed, so the farthest go first.
  const byDepth = (a: THREE.Mesh, b: THREE.Mesh) => forward.dot(b.position) - forward.dot(a.position);

  return function sync() {
    const count = mesh.count = Math.min(effects.children.length, capacity);
    mesh.visible = count > 0;
    if (!count) return;
    order.length = 0;
    for (const child of effects.children) order.push(child as THREE.Mesh);
    camera.getWorldDirection(forward);
    order.sort(byDepth);
    for (let i = 0; i < count; i++) {
      const { matrixWorld, material } = order[i];
      const { color, opacity } = material as THREE.MeshBasicMaterial;
      matrixWorld.toArray(matrices.array, i * 16);
      color.toArray(colors.array, i * 4);
      colors.array[i * 4 + 3] = opacity;
    }
    matrices.needsUpdate = true;
    colors.needsUpdate = true;
  };
}
