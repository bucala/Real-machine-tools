// Vzorový kontrolný diel: ložisková skriňa 180 × 130 × 90 (odliatok z hliníka, obrobené plochy).
// Súradnice dielu v mm: X, Y od ľavého predného rohu základne, Z od spodku. Osadená zvislá diera Ø60 / Ø36,
// štyri diery Ø9 v základni, predná diera Ø24 a dve súosé bočné diery Ø16 – každá skupina potrebuje iný snímač.
const TAU = 2 * Math.PI;
export const HOUSING = {
  size: [180, 130, 90],
  base: 25, // hrúbka základne
  body: { x: [40, 140], y: [25, 105] },
  ref: [90, 65], // os hlavnej diery = počiatok bázy
  step: 50, // výška osadenia medzi Ø60 a Ø36
  bores: {
    B: { axis: 'z', c: [90, 65, 76], d: 60, n: 8, tool: 'T3', ix: 0 },
    C: { axis: 'z', c: [90, 65, 32], d: 36, n: 8, tool: 'T3', ix: 0 },
    D1: { axis: 'z', c: [15, 15, 17], d: 9, n: 6, tool: 'T2', ix: 0 },
    D2: { axis: 'z', c: [165, 15, 17], d: 9, n: 6, tool: 'T2', ix: 0 },
    D3: { axis: 'z', c: [165, 115, 17], d: 9, n: 6, tool: 'T2', ix: 0 },
    D4: { axis: 'z', c: [15, 115, 17], d: 9, n: 6, tool: 'T2', ix: 0 },
    // entry = bod pred dierou, odkiaľ rameno zájde dnu
    E: { axis: 'y', c: [90, 30, 65], d: 24, n: 8, tool: 'T4', ix: 0, entry: [90, 13, 65] },
    F: { axis: 'x', c: [132, 65, 65], d: 16, n: 8, tool: 'T5', ix: 1, entry: [152, 65, 65] },
    G: { axis: 'x', c: [48, 65, 65], d: 16, n: 8, tool: 'T5', ix: 0, entry: [28, 65, 65] },
  },
  ribs: { x: [60, 120], w: 10, y: [105, 125], z: [25, 75] },
};
const D_IDS = ['D1', 'D2', 'D3', 'D4'];

// poradie znakov: snímač sa vymení len tam, kde treba
export const HOUSING_PLAN = [
  { kind: 'skrina', id: 'A', tool: 'T1', ix: 0 },
  ...Object.entries(HOUSING.bores).map(([id, b]) => ({ kind: 'skrina', id, tool: b.tool, ix: b.ix })),
];
export const HOUSING_ALIGN = ['A', 'B', 'N'].map((id) => ({ kind: 'skrina', id, tool: 'T1', ix: 0 }));

export function housingPoints(id) {
  const H = HOUSING;
  if (id === 'A') {
    const z = H.size[2],
      pts = [];
    for (const x of [48, 132]) for (const y of [48, 65, 82]) pts.push([x, y, z]);
    for (const x of [75, 105]) for (const y of [29, 101]) pts.push([x, y, z]);
    return pts.map((p) => ({ p, n: [0, 0, 1] }));
  }
  // predná stena telesa: smer osi X
  if (id === 'N') return [52, 90, 128].map((x) => ({ p: [x, H.body.y[0], 82], n: [0, -1, 0] }));
  const b = H.bores[id],
    r = b.d / 2;
  return Array.from({ length: b.n }, (_, i) => {
    const a = (i / b.n) * TAU + 0.2,
      c = Math.cos(a),
      s = Math.sin(a),
      e = b.axis === 'z' ? [c, s, 0] : b.axis === 'y' ? [c, 0, s] : [0, c, s];
    return { p: b.c.map((v, k) => v + r * e[k]), n: e.map((v) => -v), a, e };
  });
}

// skutočný kus: priemery, polohy a tvar dier (mm); r = generátor 0 – 1
export function makeHousing(r, seed) {
  const bore = (lo, hi, pos) => ({
    da: lo + r() * (hi - lo),
    o: [(r() - 0.5) * pos, (r() - 0.5) * pos],
    form: [
      { k: 2, a: 0.0012 + r() * 0.0015, ph: r() * TAU },
      { k: 3, a: 0.0006 + r() * 0.0012, ph: r() * TAU },
    ],
  });
  const bores = {
    B: { ...bore(0.008, 0.02, 0), o: [0, 0] },
    C: bore(0.006, 0.016, 0.009),
    D1: bore(0.03, 0.07, 0.04),
    D2: bore(0.03, 0.07, 0.04),
    D3: bore(0.03, 0.07, 0.04),
    D4: bore(0.03, 0.07, 0.04),
    E: bore(0.005, 0.014, 0.03),
    F: bore(0.004, 0.012, 0.01),
    G: bore(0.004, 0.012, 0.01),
  };
  if (seed === 1) bores.D3.o = [0.071, 0.046]; // chyba na odhalenie: diera D3 mimo polohy
  return { plane: { a: (r() - 0.5) * 3e-5, b: (r() - 0.5) * 3e-5, bow: 0.003 + r() * 0.004 }, bores };
}

// skutočný bod na povrchu v súradniciach dielu
export function housingTruth(part, id, q) {
  if (id === 'N') return q.p;
  if (id === 'A') {
    const [x, y, z] = q.p,
      u = (x - 90) / 50,
      v = (y - 65) / 40,
      { a, b, bow } = part.plane;
    return [x, y, z + a * (x - 90) + b * (y - 65) - bow * (u * u + v * v) * 0.5];
  }
  const b = HOUSING.bores[id],
    t = part.bores[id],
    r = b.d / 2 + t.da / 2 + t.form.reduce((s, f) => s + f.a * Math.cos(f.k * q.a + f.ph), 0),
    o = b.axis === 'z' ? [t.o[0], t.o[1], 0] : b.axis === 'y' ? [t.o[0], 0, t.o[1]] : [0, t.o[0], t.o[1]];
  return b.c.map((v, k) => v + o[k] + r * q.e[k]);
}

// fity z nameraných bodov; toPart prevedie bod stola do bázy dielu (pred vyrovnaním null)
export function housingFit(P, { fitCircle, fitPlane, toPart }) {
  const F = {};
  if (P.A) F.A = fitPlane(P.A);
  if (P.N) {
    const m = P.N.length,
      mx = P.N.reduce((s, p) => s + p[0], 0) / m,
      my = P.N.reduce((s, p) => s + p[1], 0) / m;
    F.N = {
      rot: Math.atan2(
        P.N.reduce((s, p) => s + (p[0] - mx) * (p[1] - my), 0),
        P.N.reduce((s, p) => s + (p[0] - mx) ** 2, 0),
      ),
    };
  }
  Object.entries(HOUSING.bores).forEach(([id, b]) => {
    if (!P[id]) return;
    const pts = toPart ? P[id].map(toPart) : P[id];
    F[id] = fitCircle(pts.map((p) => (b.axis === 'z' ? [p[0], p[1]] : b.axis === 'y' ? [p[0], p[2]] : [p[1], p[2]])));
    F[id].top = P[id].reduce((s, p) => s + p[0], 0) / P[id].length; // stred v súradniciach stola pre výšku roviny A
    F[id].topY = P[id].reduce((s, p) => s + p[1], 0) / P[id].length;
  });
  return F;
}

// znaky protokolu; k = teplotná korekcia
export function housingResults(add, F, k, aligned) {
  if (F.A) add('A.flat', 'Rovinnosť A', 'Flatness A', 0, 0, 0.02, F.A.form, 'form');
  if (F.B) {
    add('B.d', 'Ø B', 'Ø B', 60, 0, 0.03, F.B.d * k);
    add('B.r', 'Kruhovitosť B', 'Roundness B', 0, 0, 0.01, F.B.form, 'form');
  }
  if (!aligned || !F.G) return;
  const dist = (a, b) => 2 * Math.hypot(a.cx - b.cx, a.cy - b.cy);
  add('C.d', 'Ø C', 'Ø C', 36, 0, 0.025, F.C.d * k);
  add('C.co', 'Súosovosť C – B', 'Coaxiality C – B', 0, 0, 0.02, dist(F.C, F.B), 'form');
  add('D.d', 'Ø D (priemer zo 4)', 'Ø D (mean of 4)', 9, 0, 0.1, (D_IDS.reduce((s, i) => s + F[i].d, 0) / 4) * k);
  D_IDS.forEach((id) => {
    const c = HOUSING.bores[id].c,
      ex = (F[id].cx - F.B.cx) * k - (c[0] - HOUSING.ref[0]),
      ey = (F[id].cy - F.B.cy) * k - (c[1] - HOUSING.ref[1]);
    add(`${id}.p`, `Poloha ${id}`, `Position ${id}`, 0, 0, 0.1, 2 * Math.hypot(ex, ey), 'form');
  });
  add('E.d', 'Ø E', 'Ø E', 24, 0, 0.021, F.E.d * k);
  const { a, b, c } = F.A;
  add('E.h', 'Os E od roviny A', 'Axis E from plane A', 25, -0.05, 0.05, (a * F.E.top + b * F.E.topY + c - F.E.cy) * k);
  add('F.d', 'Ø F', 'Ø F', 16, 0, 0.018, F.F.d * k);
  add('G.d', 'Ø G', 'Ø G', 16, 0, 0.018, F.G.d * k);
  add('FG.co', 'Súosovosť F – G', 'Coaxiality F – G', 0, 0, 0.03, dist(F.F, F.G), 'form');
}

// guľa s polomerom r v bode dielu zasahuje do materiálu
export function housingHit([x, y, z], r) {
  const H = HOUSING,
    [W, D, T] = H.size,
    inBox = (a, b, c) => x > a[0] - r && x < a[1] + r && y > b[0] - r && y < b[1] + r && z > c[0] - r && z < c[1] + r;
  const rib = H.ribs.x.some((x0) => {
    const [y0, y1] = H.ribs.y,
      [z0, z1] = H.ribs.z;
    return (
      inBox([x0 - H.ribs.w / 2, x0 + H.ribs.w / 2], H.ribs.y, H.ribs.z) &&
      (y - y0) / (y1 - y0) + (z - z0) / (z1 - z0) < 1 + r / 15
    );
  });
  if (rib) return true;
  if (!inBox([0, W], [0, D], [0, H.base]) && !inBox(H.body.x, H.body.y, [H.base, T])) return false;
  const free = (id, lo, hi) => {
    const b = H.bores[id],
      p = [x, y, z],
      ax = 'xyz'.indexOf(b.axis),
      d = Math.hypot(...p.map((v, i) => (i === ax ? 0 : v - b.c[i])));
    return d < b.d / 2 - r && p[ax] > lo && p[ax] < hi;
  };
  return !(
    free('B', H.step + r, 1e9) ||
    free('C', -1e9, 1e9) ||
    D_IDS.some((id) => free(id, -1e9, 1e9)) ||
    free('E', -1e9, 65) ||
    free('F', 90, 1e9) ||
    free('G', -1e9, 90)
  );
}
export const housingHeadHit = (x, y, z, r) => {
  const H = HOUSING,
    over = ([x0, x1], [y0, y1]) => x > x0 - r && x < x1 + r && y > y0 - r && y < y1 + r;
  return (over([0, H.size[0]], [0, H.size[1]]) && z < H.base) || (over(H.body.x, H.body.y) && z < H.size[2]);
};
