import { describe, expect, it } from 'vitest';
import { externalThread, outlineAt, threadZones, turnedModel, turnedOutline } from '../src/core/turned';

// každá hrana uzavretého telesa patrí dvom plochám v opačnom smere
function closed({ faces }) {
  const use = new Map();
  for (const f of faces)
    for (const l of f.loops)
      for (const q of l) {
        const u = use.get(q.e) || [0, 0];
        u[q.same ? 0 : 1]++;
        use.set(q.e, u);
      }
  return [...use.values()].every(([a, b]) => a === 1 && b === 1);
}
const DX = 0.025;
// hriadeľ Ø50, osadenie Ø30 od 60,0 mm, koniec 100 mm so zrazením 1,5 × 45°
const shaft = () =>
  Float32Array.from({ length: 4000 }, (_, i) => {
    const x = (i + 0.5) * DX;
    return x < 60 ? 25 : Math.min(15, 15 - (x - 98.5));
  });
const thread = (prof, core, from, p) => {
  const thr = prof.map((r, i) => ((i + 0.5) * DX > from ? Math.max(0, r - core) : 0));
  return [thr, thr.map((d) => (d > 0 ? p : 0))];
};

describe('sústružený obrobok', () => {
  it('obrys: valec, osadenie a zrazenie presne na rozmer', () => {
    const o = turnedOutline(shaft(), DX);
    expect(o).toHaveLength(3);
    expect(o[0]).toEqual({ x0: 0, x1: 60, r0: 25, r1: 25 });
    expect(o[1].x0).toBeCloseTo(60, 6);
    expect(o[1].x1).toBeCloseTo(98.5, 2);
    expect(o[2].x1).toBeCloseTo(100, 6);
    expect(o[2].r1).toBeCloseTo(13.5, 2);
    expect(outlineAt(o, 99.25)).toBeCloseTo(14.25, 2);
  });
  it('hladký hriadeľ je uzavreté teleso z presných valcov a kužeľa', () => {
    const m = turnedModel(turnedOutline(shaft(), DX));
    expect(m.faces.map((f) => f.type).sort()).toEqual(['cone', 'cylinder', 'cylinder', 'plane', 'plane', 'plane']);
    expect(closed(m)).toBe(true);
    expect(Math.max(...m.verts.map((v) => v[2]))).toBeCloseTo(0, 6); // nula na voľnom čele
  });
  it('závit M30 × 1,5: pravý, nábeh zo zrazenia, uzavreté teleso', () => {
    const prof = shaft(),
      core = 15 - 0.92,
      [thr, pit] = thread(prof, core, 68, 1.5),
      zones = threadZones(prof, thr, pit, DX),
      o = turnedOutline(prof, DX);
    expect(zones).toHaveLength(1);
    expect(zones[0].even).toBe(true);
    const s = externalThread(zones[0], o),
      r = s.points.map((q) => Math.hypot(q[1], q[2]));
    expect(Math.max(...r)).toBeCloseTo(15, 2);
    expect(Math.min(...r)).toBeCloseTo(core, 4);
    // nad zrazením nič nevyčnieva
    s.points.forEach((q, i) => expect(r[i]).toBeLessThanOrEqual(outlineAt(o, q[0]) + 0.01 + (r[i] < core + 1e-3)));
    // pravý závit: o štvrť otáčky okolo +x ďalej je dno drážky o štvrť stúpania vyššie
    const bottom = (y, z) =>
      s.points
        .filter((q, i) => r[i] < core + 1e-6 && Math.hypot(q[1] / r[i] - y, q[2] / r[i] - z) < 1e-6 && q[0] > 72)
        .map((q) => q[0])
        .sort((a, b) => a - b);
    const a = bottom(0, 1),
      b = bottom(-1, 0);
    expect(Math.min(...b.map((x) => Math.abs(x - a[2] - 0.375)))).toBeLessThan(1e-6);
    const m = turnedModel(o, zones);
    expect(closed(m)).toBe(true);
  });
  it('šesťhran: neobrobená časť ostane hranol, inak null pri čiastočne osústružených hranách', () => {
    const R = 30 / Math.cos(Math.PI / 6),
      prof = Float32Array.from({ length: 4000 }, (_, i) => (i * DX < 50 ? R : 20)),
      m = turnedModel(turnedOutline(prof, DX), [], { hex: R });
    expect(m.faces.filter((f) => f.type === 'plane')).toHaveLength(9);
    expect(closed(m)).toBe(true);
    expect(
      turnedModel(
        turnedOutline(
          prof.map((r) => Math.min(r, 32)),
          DX,
        ),
        [],
        { hex: R },
      ),
    ).toBeNull();
  });
  it('nerovnako hlboký závit sa do presného modelu nedá zapísať', () => {
    const prof = shaft(),
      [thr, pit] = thread(prof, 14.1, 68, 1.5);
    for (let i = 3500; i < 4000; i++) thr[i] /= 2;
    expect(turnedModel(turnedOutline(prof, DX), threadZones(prof, thr, pit, DX))).toBeNull();
  });
});
