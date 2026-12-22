import * as THREE from 'three';
import type { SceneContext } from '../render/scene';

const FRAGMENT = new THREE.BoxGeometry(0.18, 0.18, 0.18);
const SHAKE_FADE_MS = 180;

// Impact fragments and camera shake.
export function createEffects({ effectsGroup, shakeCamera }: SceneContext, reducedMotion: () => boolean) {
  let shakeAmount = 0;
  let shakeUntil = 0;

  function remove(fragment: THREE.Mesh) {
    effectsGroup.remove(fragment);
    (fragment.material as THREE.Material).dispose();
  }

  function burst(color: number, center: THREE.Vector3, count: number, speed: number) {
    for (let i = 0; i < count; i++) {
      const fragment = new THREE.Mesh(FRAGMENT, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.95 }));
      fragment.position.copy(center);
      fragment.position.x += (Math.random() - 0.5) * 0.6;
      fragment.position.y += (Math.random() - 0.5) * 0.4;
      fragment.position.z += (Math.random() - 0.5) * 0.6;
      const life = 0.8 + Math.random() * 0.5;
      fragment.userData = {
        vel: new THREE.Vector3((Math.random() - 0.5) * speed, Math.random() * speed * 0.8 + 1.2, (Math.random() - 0.5) * speed),
        life, maxLife: life,
        spin: new THREE.Vector3(Math.random() * 6, Math.random() * 6, Math.random() * 6),
      };
      effectsGroup.add(fragment);
    }
  }

  function shake(now: number, amount: number, duration: number) {
    if (reducedMotion()) return;
    shakeAmount = amount;
    shakeUntil = now + duration;
  }

  function clear() {
    for (const fragment of [...effectsGroup.children]) remove(fragment as THREE.Mesh);
    shakeUntil = 0;
  }

  function animate(now: number, dt: number) {
    const force = now < shakeUntil ? shakeAmount * (shakeUntil - now) / SHAKE_FADE_MS : 0;
    shakeCamera((Math.random() - 0.5) * force, (Math.random() - 0.5) * force);

    for (const child of [...effectsGroup.children]) {
      const fragment = child as THREE.Mesh;
      const { vel, spin, maxLife } = fragment.userData;
      const life = fragment.userData.life -= dt;
      const lifeRatio = Math.max(life / maxLife, 0);
      vel.y -= dt * 5;
      fragment.position.addScaledVector(vel, dt);
      fragment.rotation.x += spin.x * dt;
      fragment.rotation.y += spin.y * dt;
      (fragment.material as THREE.MeshBasicMaterial).opacity = lifeRatio * 0.72;
      fragment.scale.setScalar(0.4 + lifeRatio * 0.4);
      if (life <= 0) remove(fragment);
    }
  }

  return { burst, shake, clear, animate };
}

export type Effects = ReturnType<typeof createEffects>;
