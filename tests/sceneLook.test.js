import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { bevelBox, bevelRadius } from '../src/core/bevel';
import { frameStep } from '../src/core/util';
import { chipHeat, createParticles, createSmoke, createSparks } from '../src/core/particles';

describe('zrazené hrany kvádrov', () => {
  it('zachová vonkajší rozmer aj indexovanú geometriu', () => {
    const g = bevelBox(2, 1, 0.5);
    g.computeBoundingBox();
    const s = g.boundingBox.getSize(new THREE.Vector3());
    expect(s.x).toBeCloseTo(2, 5);
    expect(s.y).toBeCloseTo(1, 5);
    expect(s.z).toBeCloseTo(0.5, 5);
    expect(g.index).toBeTruthy();
    for (const v of g.attributes.position.array) expect(Number.isFinite(v)).toBe(true);
  });
  it('polomer neprekročí polovicu najmenšej strany', () => {
    for (const d of [0.01, 0.05, 0.2, 1, 10]) expect(bevelRadius(5, 5, d)).toBeLessThan(d / 2);
  });
});

describe('krok simulácie', () => {
  it('nie je záporný ani príliš dlhý', () => {
    expect(frameStep(1000, 1016)).toBe(0);
    expect(frameStep(1016, 1000)).toBeCloseTo(0.016, 6);
    expect(frameStep(9000, 1000)).toBe(0.05);
  });
});

describe('častice', () => {
  const at = (x, y, z) => new THREE.Vector3(x, y, z);
  it('žiara triesky začína nad 300 °C', () => {
    expect(chipHeat(250)).toBe(0);
    expect(chipHeat(500)).toBeGreaterThan(0);
    expect(chipHeat(2000)).toBeLessThanOrEqual(1);
  });
  it('iskry majú žiaru a po dohorení zmiznú', () => {
    const scene = new THREE.Scene(),
      S = createSparks(scene, 8);
    const halo = scene.children.find((o) => o.isPoints);
    S.spawn(at(0, 5, 0), at(1, 0, 0), 0.2);
    S.update(0.05);
    expect(S.mesh.count).toBe(1);
    expect(halo.visible).toBe(true);
    for (let i = 0; i < 10; i++) S.update(0.05);
    expect(S.mesh.count).toBe(0);
    expect(halo.visible).toBe(false);
  });
  it('studená trieska nežiari, horúca áno', () => {
    const scene = new THREE.Scene();
    const P = createParticles(scene, new THREE.BoxGeometry(), new THREE.MeshBasicMaterial(), 4, false, {
      glow: { size: 0.2, time: 0.5 },
    });
    const halo = scene.children.find((o) => o.isPoints);
    P.spawn(at(0, 5, 0), at(0, 0, 0), 2);
    P.update(0.05, () => -1);
    expect(halo.visible).toBe(false);
    P.heat = 0.6;
    P.spawn(at(0, 5, 0), at(0, 0, 0), 2);
    P.update(0.05, () => -1);
    expect(halo.visible).toBe(true);
  });
  it('dym stúpa a rozplynie sa', () => {
    const scene = new THREE.Scene(),
      S = createSmoke(scene, 4),
      pts = scene.children[0];
    S.spawn(at(0, 0, 0), at(0, 1, 0), 0.5);
    S.update(0.1);
    expect(pts.visible).toBe(true);
    expect(pts.geometry.attributes.position.array[1]).toBeGreaterThan(0);
    for (let i = 0; i < 6; i++) S.update(0.1);
    expect(pts.visible).toBe(false);
  });
});
