import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { facing, guessFloor, spotAhead, toScene, turned } from '../src/core/xr';

const v = (x, y, z) => new THREE.Vector3(x, y, z);
const cam = (p, target) => {
  const o = new THREE.PerspectiveCamera();
  o.position.copy(p);
  o.lookAt(target);
  o.updateMatrixWorld();
  return o.matrixWorld.clone();
};
const pos = (m) => new THREE.Vector3().setFromMatrixPosition(m);

describe('umiestnenie stroja v AR / VR', () => {
  // stroj 6 × 3 m, predná hrana na z = 12, stred mimo počiatku
  const anchor = v(2, 0, 12);

  it('predná hrana je na zvolenom mieste a čelo smeruje k používateľovi', () => {
    for (const eye of [v(0, 1.6, 0), v(3, 1.2, -4), v(-2, 1.7, 5)]) {
      const spot = v(1, -0.2, 1),
        place = { pos: spot, yaw: facing(spot, eye), k: 1 };
      const p = pos(toScene(cam(eye, spot), place, anchor));
      const dist = Math.hypot(eye.x - spot.x, eye.z - spot.z);
      expect(p.x).toBeCloseTo(anchor.x, 5);
      expect(p.z).toBeCloseTo(anchor.z + dist * 10, 4); // pred strojom, nie v ňom
      expect(p.y).toBeCloseTo((eye.y - spot.y) * 10, 5); // výška očí nad podlahou
    }
  });
  it('kamera sa v scéne pozerá na to isté miesto', () => {
    const spot = v(1, 0, 1),
      eye = v(-1, 1.5, 3),
      m = toScene(cam(eye, spot), { pos: spot, yaw: facing(spot, eye), k: 0.5 }, anchor);
    const look = v(0, 0, -1).transformDirection(m),
      want = anchor.clone().sub(pos(m)).normalize();
    expect(look.distanceTo(want)).toBeLessThan(1e-5);
  });
  it('mierka 1 : 10 zväčší vzdialenosti v scéne desaťkrát', () => {
    const spot = v(0, 0, 0),
      eye = v(0, 1, 2),
      at = (k) => pos(toScene(cam(eye, spot), { pos: spot, yaw: 0, k }, anchor)).sub(anchor);
    expect(at(0.1).length()).toBeCloseTo(at(1).length() * 10, 3);
  });
  it('otočenie nechá stred stroja na mieste', () => {
    const a = { pos: v(1, 0, 2), yaw: 0.4, k: 0.5 },
      mid = (p) =>
        v(0, 0, -0.75)
          .applyAxisAngle(v(0, 1, 0), p.yaw)
          .add(p.pos);
    const b = turned(a, Math.PI, 3);
    expect(mid(b).distanceTo(mid(a))).toBeLessThan(1e-9);
    expect(b.yaw - a.yaw).toBeCloseTo(Math.PI, 9);
  });
  it('bez nájdenej podlahy odhadne výšku a miesto pred používateľom', () => {
    expect(guessFloor(1.5)).toBe(0);
    expect(guessFloor(0)).toBeCloseTo(-1.3, 6); // počiatok v telefóne
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.8, Math.PI / 2, 0, 'YXZ'));
    const s = spotAhead(v(1, 1.5, 1), q, 1.5, 0);
    expect(s.x).toBeCloseTo(-0.5, 5);
    expect(s.z).toBeCloseTo(1, 5);
    expect(s.y).toBe(0);
  });
});
