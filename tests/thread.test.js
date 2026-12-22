import { describe, expect, it } from 'vitest';
import { boltMinor, nutMinor, tappedSleeve, threadSleeve } from '../src/core/thread';

// uzavretosť: vnútorná hrana patrí dvom mnohouholníkom opačne, okrajová jednému
function openEdges(polys) {
  const use = new Map();
  for (const f of polys)
    f.forEach((a, i) => {
      const b = f[(i + 1) % f.length];
      use.set(`${a}>${b}`, (use.get(`${a}>${b}`) || 0) + 1);
    });
  let open = 0,
    twice = 0;
  for (const [k, n] of use) {
    if (n > 1) twice++;
    if (!use.has(k.split('>').reverse().join('>'))) open++;
  }
  return { open, twice };
}
const M10 = { o: [0, 0, 0], v: [0, 0, 1], d: 10, p: 1.5, rb: 4.25, ch: 5.5, depth: 17, lead: 3.75, rt: 4, through: 0 };

describe('metrický závit', () => {
  it('M10 v diere Ø8,5: rozmery, nábeh zo skosenia a výbeh', () => {
    const s = tappedSleeve(M10),
      r = s.points.map((p) => Math.hypot(p[0], p[1]));
    expect(nutMinor(10, 1.5)).toBeCloseTo(8.376, 3);
    expect(Math.max(...r)).toBeCloseTo(5, 6);
    expect(Math.min(...r)).toBeCloseTo(4.25, 6);
    // okraje: kružnica Ø10 na dne skosenia (0,5 mm) a Ø8,5 tam, kde závitník prestal rezať
    s.rims[0].forEach((i) => expect([r[i], s.points[i][2]]).toEqual([expect.closeTo(5, 6), expect.closeTo(-0.5, 6)]));
    s.rims[1].forEach((i) => expect(r[i]).toBeCloseTo(4.25, 6));
    // skosenie ostáva viditeľné: nad ním nič nevyčnieva
    s.points.forEach((p, i) => expect(r[i]).toBeGreaterThanOrEqual(5.5 + p[2] - 1e-6));
    expect(openEdges(s.polys)).toEqual({ open: 2 * s.n, twice: 0 });
  });
  it('stúpanie: po jednej otáčke sa profil zopakuje o 1,5 mm (pravý závit)', () => {
    const s = tappedSleeve(M10),
      roots = s.points
        .map((p) => ({ p, r: Math.hypot(p[0], p[1]), t: Math.atan2(p[1], p[0]) }))
        .filter((q) => Math.abs(q.r - 5) < 1e-6 && Math.abs(q.t) < 1e-6 && q.p[2] < -2 && q.p[2] > -12)
        .map((q) => q.p[2])
        .sort((a, b) => b - a);
    expect(roots[0] - roots[2]).toBeCloseTo(1.5, 6);
  });
  it('vonkajší závit M20 × 2,5: malý priemer d3 a uzavretý plášť', () => {
    const r0 = boltMinor(20, 2.5) / 2,
      s = threadSleeve({
        o: [0, 0, 0],
        a: [0, 0, 1],
        p: 2.5,
        r0,
        r1: 10,
        z0: 0,
        z1: 40,
        limit: (z) => [r0, Math.min(10, r0 + z)],
      }),
      r = s.points.map((p) => Math.hypot(p[0], p[1]));
    expect(2 * Math.min(...r)).toBeCloseTo(16.933, 2);
    expect(Math.max(...r)).toBeCloseTo(10, 6);
    expect(openEdges(s.polys)).toEqual({ open: 2 * s.n, twice: 0 });
  });
});
