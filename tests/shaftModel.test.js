/* global process */
import { describe, expect, it } from 'vitest';
import { shaftBrep, shaftFeatures, shaftMesh } from '../src/core/shaftModel';
import { exportExactStep } from '../src/core/step';
import { PROGRAMS, createIntegrex } from '../src/machines/precision/integrexProcess';

// obrobok zo sústružnícko-frézovacieho centra: presné priemery, drážka, priečne diery a diery v prírube
const run = (id, edit = (t) => t, stop) => {
  const m = createIntegrex(),
    p = PROGRAMS().find((q) => q.id === id);
  m.S.power = true;
  m.newPart(p.blank);
  m.setDoor(false);
  m.load({ id, text: edit(p.text()) });
  m.run();
  for (let i = 0; i < 60000 && m.S.phase === 'run' && !stop?.(m.S); i++) m.advance(0.5);
  return m.S;
};
// objem v cm³ a zápas hrán siete (mm³ → cm³)
const volume = ({ pos, idx }) => {
  let v = 0;
  for (let i = 0; i < idx.length; i += 3) {
    const [a, b, c] = [0, 1, 2].map((k) => [0, 1, 2].map((q) => pos[idx[i + k] * 3 + q] * 100));
    v += a[0] * (b[1] * c[2] - b[2] * c[1]) + a[1] * (b[2] * c[0] - b[0] * c[2]) + a[2] * (b[0] * c[1] - b[1] * c[0]);
  }
  return v / 6000;
};
const openEdges = ({ pos, idx }) => {
  const use = new Map(),
    key = (i) => [0, 1, 2].map((k) => Math.round(pos[i * 3 + k] * 1e4)).join();
  for (let i = 0; i < idx.length; i += 3) {
    const v = [0, 1, 2].map((k) => key(idx[i + k]));
    if (new Set(v).size < 3) continue;
    for (let k = 0; k < 3; k++) {
      const [a, b] = [v[k], v[(k + 1) % 3]];
      const [q, s] = a < b ? [`${a}|${b}`, 1] : [`${b}|${a}`, -1];
      use.set(q, (use.get(q) || 0) + s);
    }
  }
  return [...use.values()].filter((v) => v !== 0).length;
};
const closed = (M) => {
  const use = M.edges.map(() => [0, 0]);
  M.faces.forEach((f) => f.loops.forEach((l) => l.forEach((q) => use[q.e][q.same ? 0 : 1]++)));
  return use.every(([a, b]) => (a === 1 && b === 1) || (!a && !b));
};
const dump = async (name, M) => {
  const text = await exportExactStep(M).text();
  if (process.env.STEP_OUT) (await import('node:fs')).writeFileSync(`${process.env.STEP_OUT}/${name}.stp`, text);
  return text;
};

describe('hriadeľ: sieť a STEP z presných prvkov', () => {
  it('O1000: rozmery v ±0,05 mm, 8 dier v prírube, drážka a dve priečne diery', async () => {
    const S = run('hriadel'),
      F = shaftFeatures(S.part);
    expect(S.phase).toBe('done');
    expect(F).not.toBe(null);
    expect([F.axial.length, F.radial.length]).toEqual([8, 3]);
    expect(F.axial.every((h) => h.through && Math.abs(h.r - 9) < 0.05)).toBe(true);
    for (const d of [90, 120, 165, 100])
      expect(
        F.outline.some((s) => Math.abs(2 * s.r0 - d) < 0.05 && s.r0 === s.r1),
        `Ø${d}`,
      ).toBe(true);
    // osadenia presne na mierach z výkresu
    for (const x of [110, 360, 440])
      expect(
        F.outline.some((s) => Math.abs(s.x0 - x) < 0.1),
        `x ${x}`,
      ).toBe(true);
    const slot = F.radial.find((f) => f.kind === 'slot');
    expect(slot.levels).toHaveLength(1);
    expect(slot.levels[0].x).toBeCloseTo(49, 1);
    const g = shaftMesh(F);
    expect(openEdges(g)).toBe(0);
    const M = shaftBrep(F);
    expect(closed(M)).toBe(true);
    const text = await dump('shaft', M);
    expect(text.match(/B_SPLINE_CURVE_WITH_KNOTS/g)).toHaveLength(6);
    expect(volume(g)).toBeGreaterThan(7800);
    expect(volume(g)).toBeLessThan(7820);
    // zrazenia sú jeden kužeľ, nie schodíky
    expect(F.outline.length).toBeLessThanOrEqual(9);
  });
  it('rozpracovaná drážka ukáže stupeň a sieť ostane uzavretá', () => {
    const S = run('hriadel', undefined, (q) => q.part.slots[0]?.x < 53 && q.part.slots[0].x > 51.5);
    const F = shaftFeatures(S.part);
    const slot = F.radial.find((f) => f.kind === 'slot');
    expect(slot.levels.length).toBe(2);
    expect(slot.levels[1].x).toBeLessThan(slot.levels[0].x);
    expect(shaftMesh(F).idx.length).toBeGreaterThan(1000);
  });
  it('slepá priečna diera a slepá diera v prírube majú kužeľ po hrote 118°', async () => {
    const S = run('hriadel', (t) => t.replace('X-100. R96.', 'X40. R96.').replace('Z-445. R-357.', 'Z-400. R-357.')),
      F = shaftFeatures(S.part);
    expect(F.axial.every((h) => !h.through)).toBe(true);
    expect(F.radial.filter((f) => f.through)).toHaveLength(1);
    expect(openEdges(shaftMesh(F))).toBe(0);
    const M = shaftBrep(F);
    expect(closed(M)).toBe(true);
    expect(M.faces.filter((f) => f.type === 'cone' && f.out < 0)).toHaveLength(9);
    await dump('blind', M);
  });
  it('O2000: hladký čap', async () => {
    const F = shaftFeatures(run('cap').part);
    expect(openEdges(shaftMesh(F))).toBe(0);
    await dump('pin', shaftBrep(F));
  });
});
