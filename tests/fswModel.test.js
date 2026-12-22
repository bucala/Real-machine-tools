import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { baseMats, makeKit } from '../src/core/kit';
import { makeDetail } from '../src/core/detail';
import { buildFsw } from '../src/machines/precision/fswModel';
import { PARTS, PART_IDS, createFsw } from '../src/machines/precision/fswProcess';
import { HOME_Q, TOP, dirWorld, fk, ik, toWorld } from '../src/machines/precision/fswRobot';

const setup = () => {
  const base = baseMats('#d8dadc', '#3a3d40');
  const M = new Proxy(base, { get: (o, k) => (k in o ? o[k] : (o[k] = new THREE.MeshStandardMaterial())) });
  const kit = makeKit(M),
    det = makeDetail(kit, M),
    root = new THREE.Group();
  const G = {};
  const grp = (k, parent = root) => {
    const g = new THREE.Group();
    g.userData.part = k;
    parent.add(g);
    G[k] = g;
    return g;
  };
  return { root, G, m: buildFsw({ kit, det, M, grp }) };
};
const box = (o) => new THREE.Box3().setFromObject(o);
const tipOf = (m) => m.head.localToWorld(new THREE.Vector3(0, 0, m.TIP));

describe('model KUKA cell4_FSW', () => {
  it('rameno nástroja leží tam, kam ho posiela kinematika, na oboch stoloch', () => {
    const { root, m } = setup();
    const poses = [HOME_Q];
    for (const k of [0, 1])
      for (const l of [
        [0, 0, 0],
        [470, 160, 80],
        [-470, -160, 5],
      ])
        poses.push(ik(toWorld(k, l), dirWorld(k, [-0.0349, 0, 0.9994])));
    for (const q of poses) {
      m.setPose(q);
      root.updateMatrixWorld(true);
      const f = fk(q),
        p = tipOf(m).toArray(),
        a = new THREE.Vector3(0, 0, -1).transformDirection(m.head.matrixWorld).toArray();
      p.forEach((v, i) => expect(v).toBeCloseTo(f.p[i], 4));
      a.forEach((v, i) => expect(v).toBeCloseTo(f.a[i], 4));
    }
  });
  it('bunka má pôdorys približne 5 600 × 4 600 mm a výšku do 3 600 mm', () => {
    const { root, G, m } = setup();
    root.updateMatrixWorld(true);
    const b = box(G.plot);
    expect(b.max.x - b.min.x).toBeGreaterThan(53);
    expect(b.max.x - b.min.x).toBeLessThan(57);
    const d = box(m.tables[0].roll).max.z - b.min.z;
    expect(d).toBeGreaterThan(43);
    expect(d).toBeLessThan(48);
    expect(box(m.tables[1].D).max.y).toBeLessThan(36);
  });
  it('diel leží hornou plochou vo výške zvárania a posunie sa o odchýlku prípravku', () => {
    const { root, m } = setup();
    for (const id of PART_IDS) {
      m.tables[0].setPart(id, 0.9);
      root.updateMatrixWorld(true);
      const b = box(m.tables[0].parts[id].children[0]);
      expect(b.max.y, id).toBeCloseTo(TOP, 2);
      expect(TOP - b.min.y, id).toBeCloseTo(PARTS[id].h / 100, 2);
      expect(m.tables[0].parts[id].position.z).toBeCloseTo(-0.009, 6);
    }
  });
  it('robot, zápästie ani hlava pri zváraní nezasiahnu stôl, dvere ani oplotenie', () => {
    const { root, G, m } = setup();
    m.tables.forEach((t) => t.setDoor(1));
    root.updateMatrixWorld(true);
    const doorZ = 8.8;
    for (const k of [0, 1])
      for (const s of PARTS.vana.seams)
        for (const u of [0, s.len]) {
          const [x, y] = s.at(u);
          m.setPose(ik(toWorld(k, [x, y, 0]), dirWorld(k, [0, 0, 1])));
          root.updateMatrixWorld(true);
          // vretenník v súradniciach stola pred plachtou dverí a zápästie nad dielom
          const inv = m.tables[k].T.matrixWorld.clone().invert(),
            p = m.axes.hand.getWorldPosition(new THREE.Vector3());
          expect(p.y).toBeGreaterThan(TOP + 5);
          expect(p.clone().applyMatrix4(inv).z + 2.2).toBeLessThan(doorZ);
          expect(box(G.robot).min.z).toBeGreaterThan(-21);
        }
  });
  it('dvere sa zatvoria až po podlahu a otvorením uvoľnia otvor', () => {
    const { root, m } = setup();
    const t = m.tables[0];
    t.setDoor(1);
    root.updateMatrixWorld(true);
    expect(box(t.bar).min.y).toBeCloseTo(0, 2);
    expect(box(t.roll).max.y).toBeGreaterThan(32);
    t.setDoor(0);
    root.updateMatrixWorld(true);
    expect(box(t.bar).min.y).toBeGreaterThan(28);
  });
  it('stopa zvaru pribúda so vzorkami, leží na diele a chladne', () => {
    const { root, m } = setup(),
      c = createFsw(),
      t = m.tables[0];
    c.setPower(true);
    c.setMedia(true);
    c.clamp(0, true);
    c.setDoor(0, true);
    c.setDrives(true);
    c.home();
    for (let i = 0; i < 200; i++) c.advance(0.05);
    expect(c.start(0)).toBeNull();
    const S = c.S.tables[0];
    for (let i = 0; i < 20000 && S.samples.length < 60; i++) c.advance(0.02, 5);
    t.setPart('chladic', S.off);
    t.seam.update(S.samples, 0.02);
    root.updateMatrixWorld(true);
    expect(t.seam.count()).toBe(S.samples.length);
    const p = t.seam.mesh.geometry.attributes.position,
      h = t.seam.mesh.geometry.attributes.aFsw;
    for (let i = 0; i < S.samples.length * 7; i++) {
      expect(Math.abs(p.getY(i))).toBeLessThan(0.02);
      expect(Math.abs(p.getX(i))).toBeLessThan(1.9);
    }
    const last = (S.samples.length - 1) * 7;
    expect(h.getZ(last)).toBeCloseTo(1);
    for (let i = 0; i < 120; i++) t.seam.update(S.samples, 0.1);
    expect(h.getZ(last)).toBe(0);
    t.seam.clear();
    expect(t.seam.mesh.geometry.drawRange.count).toBe(0);
  });
});
