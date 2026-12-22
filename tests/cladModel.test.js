import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { baseMats, makeKit } from '../src/core/kit';
import { makeDetail } from '../src/core/detail';
import { TOP, buildClad, c2w } from '../src/machines/precision/cladModel';
import { CLAD, PARTS, PART_IDS, SAMPLES, createClad } from '../src/machines/precision/cladProcess';

const setup = () => {
  const base = baseMats('#d8dadc', '#3a3d40');
  const M = new Proxy(base, { get: (o, k) => (k in o ? o[k] : (o[k] = new THREE.MeshStandardMaterial())) });
  const kit = makeKit(M),
    det = makeDetail(kit, M),
    root = new THREE.Group();
  const grp = (k, parent = root) => {
    const g = new THREE.Group();
    g.userData.part = k;
    parent.add(g);
    return g;
  };
  return { root, m: buildClad({ kit, det, M, grp }) };
};
const box = (o) => new THREE.Box3().setFromObject(o);
const ready = (part) => {
  const c = createClad();
  c.setPower(true);
  c.setGas(true);
  c.setCool(true);
  c.setGate(true);
  c.load(part);
  c.home();
  for (let i = 0; i < 400; i++) c.advance(0.05, 60);
  return c;
};

describe('model navarovačky', () => {
  it('hrot elektródy leží v programovanej polohe pri oboch hlavách', () => {
    const { root, m } = setup();
    for (const tool of ['bore', 'face'])
      for (const q of [
        { x: 35, z: 820, c: 0 },
        { x: 68, z: 400, c: 2 },
        { x: 150, z: 143, c: 5 },
      ]) {
        m.setPos(q, tool);
        root.updateMatrixWorld(true);
        const b = box(m.heads[tool]),
          [x, y] = c2w(q.x, q.z);
        if (tool === 'bore') expect(b.min.x).toBeCloseTo(x, 1);
        else expect(b.min.y).toBeCloseTo(y, 1);
        expect(m.heads.bore.visible).toBe(tool === 'bore');
      }
  });
  it('horák pri plnej hĺbke otvoru nezasiahne upínaciu dosku ani závesy', () => {
    const { root, m } = setup();
    m.setPos({ x: PARTS.blok.op.r - CLAD.gap, z: PARTS.blok.op.z0, c: 0 }, 'bore');
    root.updateMatrixWorld(true);
    expect(box(m.heads.bore).min.y).toBeGreaterThan(TOP);
    m.setPos({ x: CLAD.xMax, z: CLAD.zMax, c: 0 }, 'bore');
    root.updateMatrixWorld(true);
    expect(box(m.boom).min.x).toBeGreaterThan(-13);
  });
  it('diely majú rozmery z procesu a stoja na doske', () => {
    const { root, m } = setup();
    root.updateMatrixWorld(true);
    for (const id of PART_IDS) {
      const b = box(m.parts[id]);
      expect(b.min.y, id).toBeCloseTo(TOP, 2);
      expect(b.max.y - TOP, id).toBeCloseTo(PARTS[id].H / 100, 1);
    }
  });
  it('húsenice pribúdajú so vzorkami procesu a ležia na stene otvoru', () => {
    const { root, m } = setup(),
      c = ready('ventil');
    m.setPart('ventil');
    expect(c.start()).toBeNull();
    for (let i = 0; i < 20000 && c.S.samples.length < 3 * SAMPLES; i++) c.advance(0.02, 60);
    m.updateBeads('ventil', c.S.samples, 0.02);
    root.updateMatrixWorld(true);
    expect(m.beadCount()).toBe(c.S.samples.length);
    const p = m.beads.geometry.attributes.position,
      r = PARTS.ventil.op.r / 100;
    for (let i = 0; i < m.beadCount() * 5; i++) {
      const d = Math.hypot(p.getX(i), p.getZ(i));
      expect(d).toBeLessThanOrEqual(r + 1e-4);
      expect(d).toBeGreaterThan(r - 0.05);
    }
    // čerstvá húsenica žiari, chladnutím žiar zmizne
    const heat = m.beads.geometry.attributes.aClad;
    const last = (m.beadCount() - 1) * 5;
    expect(heat.getX(last)).toBeGreaterThan(0.9);
    for (let i = 0; i < 40; i++) m.updateBeads('ventil', c.S.samples, 0.1);
    expect(heat.getX(last)).toBe(0);
    m.clearBeads();
    expect(m.beads.geometry.drawRange.count).toBe(0);
  });
  it('X-Ray View reže diel v osi stola a po vypnutí ho vráti celý', () => {
    const { m } = setup(),
      c = ready('priruba');
    m.setPart('priruba');
    const plane = m.beads.material.clippingPlanes[0];
    m.setSection(true, c.S);
    expect(plane.distanceToPoint(new THREE.Vector3(0, 8, 1))).toBeLessThan(0);
    expect(plane.distanceToPoint(new THREE.Vector3(0, 8, -1))).toBeGreaterThan(0);
    m.setSection(false, c.S);
    expect(plane.distanceToPoint(new THREE.Vector3(0, 8, 9))).toBeGreaterThan(0);
  });
});
