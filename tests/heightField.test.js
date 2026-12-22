import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { createHeightField } from '../src/core/heightField';

const make = (o = {}) =>
  createHeightField({
    NX: 20,
    NZ: 10,
    W: 2,
    D: 1,
    H: 0.5,
    raw: 0x444444,
    cut: 0xdddddd,
    mat: new THREE.MeshBasicMaterial(),
    ...o,
  });

describe('výšková mapa obrobku', () => {
  it('má sieť s okrajovými prstencami a plnú výšku', () => {
    const hf = make();
    expect(hf.mesh.geometry.attributes.position.count).toBe((20 + 5) * (10 + 5));
    expect(Math.min(...hf.hgt)).toBe(0.5);
    expect(Math.max(...hf.hgt)).toBe(0.5);
  });
  it('eachRect prejde práve uzly v obdĺžniku', () => {
    const hf = make();
    let n = 0;
    hf.eachRect(-0.1, 0.1, -0.1, 0.1, () => {
      n++;
    }); // krok 0,1 → x ∈ {-0.1, 0, 0.1}, z ∈ {-0.1, 0, 0.1}
    expect(n).toBe(9);
    n = 0;
    hf.eachRect(-5, 5, -5, 5, () => {
      n++;
    });
    expect(n).toBe(21 * 11);
  });
  it('reset vráti obrobok do pôvodného stavu vrátane tvaru valca', () => {
    const R = 0.5,
      hf = make({ init: (x, z) => R + Math.sqrt(Math.max(0, R * R - z * z)) });
    const before = Float32Array.from(hf.hgt);
    hf.eachRect(-1, 1, -0.2, 0.2, (k) => {
      hf.hgt[k] = 0.1;
      hf.mask[k] = 1;
    });
    hf.reset();
    expect(Array.from(hf.hgt)).toEqual(Array.from(before));
    expect(hf.mask.every((m) => m === 0)).toBe(true);
  });
});

describe('čiastočná prestavba po reze', () => {
  const cutAt = (hf, x0, x1, z0, z1, h) => hf.cut(x0, x1, z0, z1, () => h);
  const compare = (a, b) => {
    let m = 0;
    for (let i = 0; i < a.length; i++) m = Math.max(m, Math.abs(a[i] - b[i]));
    return m;
  };
  it.each([
    ['uprostred', -0.3, 0.2, -0.1, 0.15],
    ['cez ľavú a prednú hranu', -1.2, -0.6, -0.6, -0.3],
    ['celý obrobok', -2, 2, -1, 1],
  ])('%s: polohy, farby aj trojuholníky sú rovnaké ako pri úplnej prestavbe', (_, x0, x1, z0, z1) => {
    const a = make(),
      b = make();
    cutAt(a, x0, x1, z0, z1, 0.3);
    a.rebuild(); // čiastočne
    cutAt(b, x0, x1, z0, z1, 0.3);
    b.rebuild(true); // úplne
    const ga = a.mesh.geometry.attributes,
      gb = b.mesh.geometry.attributes;
    expect(compare(ga.position.array, gb.position.array)).toBe(0);
    expect(compare(ga.color.array, gb.color.array)).toBe(0);
    expect(compare(a.mesh.geometry.index.array, b.mesh.geometry.index.array)).toBe(0);
  });
  it('do GPU sa posiela len dotknutý pás riadkov', () => {
    const hf = make({ NX: 60, NZ: 30 });
    cutAt(hf, -0.1, 0.1, -0.05, 0.05, 0.2);
    hf.rebuild();
    const rs = hf.mesh.geometry.attributes.position.updateRanges,
      total = hf.mesh.geometry.attributes.position.array.length;
    const sent = rs.reduce((n, r) => n + r.count, 0);
    expect(rs.length).toBeGreaterThan(0);
    expect(sent).toBeGreaterThan(0);
    expect(sent).toBeLessThan(total / 3);
  });
});

describe('presné steny po nástroji', () => {
  const steps = (hf) => {
    // trojuholníky, ktoré spájajú hornú plochu s dnom
    const p = hf.mesh.geometry.attributes.position.array,
      ix = hf.mesh.geometry.index.array,
      out = [];
    for (let i = 0; i < ix.length; i += 3) {
      const t = [0, 1, 2].map((k) => [0, 1, 2].map((a) => p[ix[i + k] * 3 + a])),
        h = t.map((q) => q[1]);
      if (Math.max(...h) - Math.min(...h) > 0.01 && Math.min(...h) > 0.05) out.push(t);
    }
    return out;
  };
  it('pravouhlý rez medzi uzlami: zvislé steny a ostré rohy presne na rozmer', () => {
    const hf = make();
    hf.cut(-0.337, 0.264, -0.213, 0.178, () => 0.3);
    hf.rebuild();
    const walls = steps(hf);
    expect(walls.length).toBeGreaterThan(20);
    for (const t of walls)
      for (const [x, , z] of t) {
        const e = Math.max(Math.abs(x + 0.0365) - 0.3005, Math.abs(z + 0.0175) - 0.1955);
        expect(Math.abs(e)).toBeLessThan(2e-4); // 0,02 mm
      }
  });
  it('drážka frézou Ø20 posúvanou po krokoch: šírka 20 ± 0,05 mm a polkruhové konce', () => {
    const hf = make({ NX: 180, NZ: 90 }),
      r = 0.1,
      z0 = 0.0123;
    for (let n = -125; n <= 125; n++) {
      const x = n * 0.004;
      hf.cut(x - r, x + r, z0 - r, z0 + r, (px, pz) => ((px - x) ** 2 + (pz - z0) ** 2 <= r * r ? 0.25 : Infinity));
    }
    hf.rebuild();
    let worst = 0;
    for (const t of steps(hf))
      for (const [x, , z] of t)
        worst = Math.max(worst, Math.abs(Math.hypot(Math.max(0, Math.abs(x) - 0.5), z - z0) - r));
    expect(worst).toBeLessThan(5e-4);
  });
  it('hlbší užší rez v širšom má obe steny na rozmer', () => {
    const hf = make();
    hf.cut(-2, 2, -0.313, 0.313, () => 0.4);
    hf.cut(-2, 2, -0.137, 0.137, () => 0.2);
    hf.rebuild();
    const z = new Set(steps(hf).flatMap((t) => t.map((q) => Math.abs(q[2]).toFixed(3))));
    expect([...z].sort()).toEqual(['0.137', '0.313']);
  });
});
