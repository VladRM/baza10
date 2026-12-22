import * as THREE from 'three';
import { createBatches } from './batches';
import { createAlien, createRobot } from './robots';

// Reuse the in-game models for the menu artwork and the target icon. Draw
// each portrait once, before the first frame, on the same WebGL context.
export function renderPortraits(renderer: THREE.WebGLRenderer, environment: THREE.Texture) {
  const size = renderer.getSize(new THREE.Vector2());
  renderer.setSize(300, 300, false);
  const scene = new THREE.Scene();
  scene.environment = environment;
  scene.environmentIntensity = 0.62;
  const camera = new THREE.OrthographicCamera(-0.65, 0.65, 0.65, -0.65, 0.1, 10);
  camera.position.set(0, 2.45, 3.5);
  camera.lookAt(0, 0.48, 0);
  const key = new THREE.DirectionalLight(0xffefd7, 2.4);
  key.position.set(-3, 5, 4);
  const rim = new THREE.DirectionalLight(0x61ceff, 3);
  rim.position.set(1, 1, -2);
  scene.add(key, rim, new THREE.HemisphereLight(0xbdeaff, 0x605bb6, 1.1));

  const batches = createBatches(scene, 1);

  function capture(model: THREE.Group, selector: string) {
    scene.add(model);
    batches.sync(model);
    renderer.render(scene, camera);
    for (const canvas of document.querySelectorAll<HTMLCanvasElement>(selector)) {
      canvas.width = canvas.height = 300;
      canvas.getContext('2d')!.drawImage(renderer.domElement, 0, 0, 300, 300);
    }
    scene.remove(model);
  }

  const robot = createRobot();
  robot.glow.visible = false;
  robot.group.rotation.y = 0.28;
  robot.cannon.rotation.set(-0.66, 0.26, 0);
  capture(robot.group, '.robot-art');
  const alien = createAlien();
  alien.group.rotation.y = -1.87;
  alien.hover.visible = false;
  capture(alien.group, '.alien-art');
  batches.dispose();
  renderer.setSize(size.x, size.y, false);
}
