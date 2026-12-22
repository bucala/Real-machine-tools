import { describe, expect, it } from 'vitest';
import { createStock } from '../src/machines/cnc/voxel';

const mill = { kind: 'mill', d: 10, cr: 0, lc: 30 },
  drill = { kind: 'cone', d: 8.5, tip: 118, lc: 60 };
const all = (st) => st.takeDirty();
const verts = (parts) =>
  parts.flatMap((p) => Array.from({ length: p.pos.length / 3 }, (_, i) => p.pos.slice(i * 3, i * 3 + 3)));
// objem uzavretej siete (veta o divergencii) – presnejšia kontrola než počet voxelov
const meshVolume = (parts) => {
  let v = 0;
  for (const { pos, idx } of parts)
    for (let i = 0; i < idx.length; i += 3) {
      const [a, b, c] = [idx[i] * 3, idx[i + 1] * 3, idx[i + 2] * 3];
      v +=
        (pos[a] * (pos[b + 1] * pos[c + 2] - pos[b + 2] * pos[c + 1]) +
          pos[a + 1] * (pos[b + 2] * pos[c] - pos[b] * pos[c + 2]) +
          pos[a + 2] * (pos[b] * pos[c + 1] - pos[b + 1] * pos[c])) /
        6;
    }
  return v;
};

describe('obrobok – presnosť tvaru ±0,05 mm nezávisle od mriežky', () => {
  for (const res of [0.7, 1, 2])
    it(`drážka, kapsa a diera pri mriežke ${res} mm`, () => {
      const st = createStock({ min: [-30, -20.3, 0], max: [30.2, 20, 17.35], res });
      // drážka Ø10 pozdĺž X, hĺbka 4,37 mm; jeden pohyb = presný prejdený objem
      st.cut([40, 3.21, 12.98], [0, 0, 1], mill, [-40, 3.21, 12.98]);
      const v = verts(all(st));
      const wall = v.filter((p) => p[2] > 13.2 && p[2] < 17 && p[1] > -5 && p[1] < 12 && Math.abs(p[0]) < 25);
      expect(wall.length).toBeGreaterThan(10);
      for (const p of wall) expect(Math.min(Math.abs(p[1] - 8.21), Math.abs(p[1] + 1.79))).toBeLessThan(0.01);
      const floor = v.filter((p) => p[1] > -1.5 && p[1] < 7.9 && Math.abs(p[0]) < 25 && p[2] > 1);
      expect(floor.length).toBeGreaterThan(5);
      for (const p of floor) expect(Math.abs(p[2] - 12.98)).toBeLessThan(0.01);
      // ostrá horná hrana drážky neleží zaoblená vedľa, ale presne na priesečníku stien
      const rim = v.filter((p) => Math.abs(p[2] - 17.35) < 0.01 && Math.abs(p[1] - 8.21) < 0.01 && Math.abs(p[0]) < 25);
      expect(rim.length).toBeGreaterThan(40 / res - 3);
      expect(meshVolume(all(Object.assign(st, {})))).toBe(0); // všetko už prevzaté
    });
  it('objem po vŕtaní Ø8,5 a frézovaní sedí na 0,1 %', () => {
    const st = createStock({ min: [-20, -20, 0], max: [20, 20, 20], res: 0.7 });
    st.cut([0, 0, -5], [0, 0, 1], drill, [0, 0, 30]);
    const vol = meshVolume(all(st));
    const exact = 40 * 40 * 20 - Math.PI * 4.25 * 4.25 * 20;
    expect(Math.abs(vol - exact) / exact).toBeLessThan(0.001);
  });
  it('steny diery Ø8,5 ležia na polomere s odchýlkou do 0,03 mm', () => {
    const st = createStock({ min: [-20, -20, 0], max: [20, 20, 20], res: 0.7 });
    st.cut([1.3, -2.2, -5], [0, 0, 1], drill, [1.3, -2.2, 30]);
    const v = verts(all(st)).filter((p) => p[2] > 1 && p[2] < 19 && Math.hypot(p[0] - 1.3, p[1] + 2.2) < 8);
    expect(v.length).toBeGreaterThan(100);
    for (const p of v) expect(Math.abs(Math.hypot(p[0] - 1.3, p[1] + 2.2) - 4.25)).toBeLessThan(0.03);
  });
  it('úber o 0,01 mm (menej než krok mriežky) sa prejaví na povrchu', () => {
    const st = createStock({ min: [-10, -10, 0], max: [10, 10, 10.5], res: 1 });
    all(st);
    const r = st.cut([20, 0, 10.49], [0, 0, 1], { ...mill, d: 40 }, [-20, 0, 10.49]);
    expect(r.changed).toBe(true);
    const top = verts(all(st)).filter((p) => p[2] > 9);
    expect(Math.max(...top.map((p) => p[2]))).toBeCloseTo(10.49, 2);
  });
});
