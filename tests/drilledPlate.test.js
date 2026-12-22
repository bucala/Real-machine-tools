import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { createDrilledPlate, plateGeometry, POINT } from '../src/core/drilledPlate';
import { exportStep } from '../src/core/step';

const box = { x0: -0.9, x1: 0.9, z0: -0.6, z1: 0.6, top: 0.25, t: 0.25 };
// objem uzavretej siete v mm³ (kladný = trojuholníky smerujú von)
const volume = (g) => {
  const p = g.attributes.position.array;
  let v = 0;
  for (let i = 0; i < p.length; i += 9)
    v +=
      p[i] * (p[i + 4] * p[i + 8] - p[i + 5] * p[i + 7]) -
      p[i + 1] * (p[i + 3] * p[i + 8] - p[i + 5] * p[i + 6]) +
      p[i + 2] * (p[i + 3] * p[i + 7] - p[i + 4] * p[i + 6]);
  return (v / 6) * 1e6;
};
const disc = (72 / 2) * Math.sin((2 * Math.PI) / 72); // plocha 72-uholníka na r²

describe('doska so skutočnými otvormi', () => {
  it('objem sedí pre plnú dosku, priechodnú, slepú aj práve vychádzajúcu dieru', () => {
    const full = 180 * 120 * 25,
      v = (h) => full - volume(plateGeometry(box, h).geometry);
    expect(v([])).toBeCloseTo(0, 1);
    expect(v([{ x: 0, z: 0, r: 0.05, depth: 0.25, through: true }])).toBeCloseTo(disc * 25 * 25, 0);
    const cone = 5 * POINT;
    expect(v([{ x: 0, z: 0, r: 0.05, depth: 0.15 }])).toBeCloseTo(disc * 25 * (15 - cone + cone / 3), 0);
    // špička 1 mm pod spodkom: z kužeľa chýba jej vrchol
    const left = (cone - 1) / cone;
    expect(v([{ x: 0, z: 0, r: 0.05, depth: 0.26 }])).toBeCloseTo(
      disc * 25 * (26 - cone + (cone / 3) * (1 - (1 - left) ** 3)),
      0,
    );
  });
  it('STEP: dva presné valce Ø10 a kužeľ po špičke vrtáka', async () => {
    const g = new THREE.Group(),
      m = new THREE.MeshBasicMaterial(),
      plate = createDrilledPlate(g, { material: m, bore: m, dark: m });
    plate.resize(box, [
      { x: -0.25, z: 0, r: 0.05, depth: 0.25, through: true },
      { x: 0.25, z: 0, r: 0.05, depth: 0.15 },
    ]);
    const text = await (await exportStep(g)).text();
    expect([...text.matchAll(/CYLINDRICAL_SURFACE\(.*,([\d.]+)\)/g)].map((q) => (+q[1]).toFixed(3))).toEqual([
      '5.000',
      '5.000',
    ]);
    expect(text.match(/CONICAL_SURFACE/g)).toHaveLength(1);
    expect(text.match(/ADVANCED_FACE/g)).toHaveLength(9);
  });
  it('prekrývajúce sa a krajné diery sa vrátia na odčítanie', () => {
    const { rest } = plateGeometry(box, [
      { x: 0, z: 0, r: 0.1, depth: 0.25, through: true },
      { x: 0.15, z: 0, r: 0.1, depth: 0.25, through: true },
      { x: 0.88, z: 0, r: 0.1, depth: 0.25, through: true },
    ]);
    expect(rest).toHaveLength(2);
  });
});
