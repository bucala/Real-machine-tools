// Prejav kolízie v 3D scéne: roj iskier, obláčik prachu a pulzujúci červený krúžok na mieste dotyku, aby bolo
// vidno, čo do čoho narazilo. Krúžok ostáva, kým obsluha nepotvrdí alarm. Zvuk nárazu robí core/sound.js.
import * as THREE from 'three';
import { createSmoke, createSparks } from './particles';
import { playCrash } from './sound';

export function createCrash(scene, { scale = 1 } = {}) {
  const sparks = createSparks(scene, 140, { size: 0.02 * scale, glow: 0.26 * scale }),
    smoke = createSmoke(scene, 24, { from: 0.15 * scale, to: 1.1 * scale, alpha: 0.2 });
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.32 * scale, 0.4 * scale, 48),
    new THREE.MeshBasicMaterial({
      color: 0xff3020,
      transparent: true,
      depthTest: false,
      side: THREE.DoubleSide,
      toneMapped: false,
    }),
  );
  ring.name = 'collision-marker';
  ring.visible = false;
  ring.renderOrder = 999;
  ring.userData.noMerge = ring.userData.excludeFromExport = true;
  ring.onBeforeRender = (r, s, camera) => {
    ring.quaternion.copy(camera.quaternion);
    ring.updateMatrixWorld();
  };
  scene.add(ring);
  const v = new THREE.Vector3();
  let t = 0;
  return {
    // p = miesto nárazu v scéne, power 0 – 1 = sila nárazu
    bang(p, power = 1) {
      ring.position.copy(p);
      ring.visible = true;
      t = 0;
      for (let i = 0; i < 40 + 90 * power; i++) {
        const a = Math.random() * Math.PI * 2,
          up = Math.random() * 1.6 - 0.3,
          s = (1.5 + Math.random() * 4.5) * scale;
        sparks.spawn(p, v.set(Math.cos(a) * s, up * s, Math.sin(a) * s), 0.35 + Math.random() * 0.6);
      }
      for (let i = 0; i < 8; i++)
        smoke.spawn(p, v.set(Math.random() - 0.5, 0.4 + Math.random() * 0.5, Math.random() - 0.5), 1.2);
      playCrash(power);
    },
    clear: () => (ring.visible = false),
    update(dt) {
      sparks.update(dt);
      smoke.update(dt);
      if (!ring.visible) return;
      t += dt;
      const k = (t * 1.4) % 1;
      ring.scale.setScalar(0.7 + k * 1.1);
      ring.material.opacity = 1 - k * 0.85;
    },
    active: () => ring.visible,
  };
}
