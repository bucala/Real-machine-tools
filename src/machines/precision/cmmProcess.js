// Súradnicový merací stroj ZEISS PRISMO 7/9/5 – výučbový model merania dotykovým snímačom.
// Súradnice stola v mm: X 0…700 zľava doprava, Y 0…900 spredu dozadu, Z = výška stredu guľôčky nad granitom.
// Postup ako v CALYPSO: referencovanie osí → kalibrácia snímača na referenčnej guli → vyrovnanie (báza) →
// merací plán (CNC) → vyhodnotenie znakov a protokol. Odchýlky obrobku, šum snímania a teplota sú orientačné.
import { RACK, STYLI, STYLUS_KEYS, exchange, stylusPoints, tipKey, tipLabel, tipOf } from './cmmStyli';
import {
  HOUSING,
  HOUSING_ALIGN,
  HOUSING_PLAN,
  housingFit,
  housingHeadHit,
  housingHit,
  housingPoints,
  housingResults,
  housingTruth,
  makeHousing,
} from './cmmHousing';

export const PRISMO = {
  name: 'ZEISS PRISMO 7/9/5',
  range: { x: 700, y: 900, z: 500 },
  zMin: 30, // najnižšia poloha stredu guľôčky nad granitom (mm)
  home: [700, 900, 530], // referenčná a parkovacia poloha (vpravo vzadu hore)
  mpeE: (l) => 0.9 + l / 350, // µm, dĺžka v mm (ISO 10360-2)
  temp: [19, 22], // °C – rozsah, v ktorom platí MPE
  air: 6.0, // bar – vzduchové ložiská
  airMin: 5.5,
  vPos: 300, // mm/s – polohovanie v CNC
  vProbe: 5, // mm/s – dotyk
  approach: 3, // mm – vzdialenosť pred dotykom
  stylus: { d: 3, len: 50 }, // základný snímač T1: guľôčka rubín Ø3 mm, dĺžka 50 mm (ostatné v cmmStyli.js)
  sphere: { d: 29.9986, pos: [640, 820, 150] }, // referenčná guľa (stred) vzadu vpravo
};

// koeficient teplotnej rozťažnosti (1/K)
const MATERIALS = {
  al: { sk: 'Hliník EN AW-6082', en: 'Aluminium EN AW-6082', alpha: 23.4e-6 },
  cast: { sk: 'Hliníkový odliatok AlSi7Mg', en: 'Aluminium casting AlSi7Mg', alpha: 21.5e-6 },
  steel: { sk: 'Oceľ 16MnCr5', en: 'Steel 16MnCr5', alpha: 11.5e-6 },
};

// čo chýba, aby program na počítači mohol spustiť meranie: počítač → ZEISS INSPECT
export const pcNeed = ({ pc, pcApp }) => (pc !== 'on' ? 'pc' : pcApp ? null : 'app');

// ---------- deterministický náhodný generátor (rovnaký obrobok pre rovnaké semienko) ----------
function rng(seed = 1) {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return ((s >>> 0) % 1e9) / 1e9;
  };
}
const gauss = (r) => {
  const u = Math.max(1e-9, r()),
    v = r();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
};

// ---------- obrobky ----------
// teleso: kváder 200 × 140 × 60 mm, dve diery a vrchná rovina; koleso: čelné ozubené koleso na tŕni
export const PARTS = {
  teleso: {
    sk: 'Skúšobné teleso 200 × 140 × 60',
    en: 'Test block 200 × 140 × 60',
    mat: 'al',
    size: [200, 140, 60],
    corner: [250, 380], // nominálny ľavý predný roh na stole
    holes: [
      { id: 'B1', x: 50, y: 70, d: 30 },
      { id: 'B2', x: 150, y: 70, d: 20 },
    ],
  },
  skrina: {
    sk: 'Vzorový diel: ložisková skriňa 180 × 130 × 90',
    en: 'Sample part: bearing housing 180 × 130 × 90',
    mat: 'cast',
    size: HOUSING.size,
    corner: [260, 385],
  },
  koleso: {
    sk: 'Ozubené koleso z = 24, m = 2,5',
    en: 'Spur gear z = 24, m = 2.5',
    mat: 'steel',
    z: 24,
    m: 2.5,
    alpha: 20,
    width: 20,
    center: [350, 450],
    face: [100, 120], // výška boku zubov nad granitom (stojan s tŕňom)
    mandrel: { d: 20, z: [120, 150] },
  },
};

// skutočný kus: poloha v upínači a odchýlky tvaru / rozmeru
export function makePart(kind, seed = 1) {
  const r = rng(seed * 7919 + ({ koleso: 17, skrina: 29 }[kind] || 3)),
    P = PARTS[kind];
  const pose = { dx: (r() - 0.5) * 2.4, dy: (r() - 0.5) * 2.4, rot: ((r() - 0.5) * 2 * Math.PI) / 180 }; // ±1,2 mm, ±1°
  if (kind === 'skrina') return { kind, seed, pose, ...makeHousing(r, seed) };
  if (kind === 'teleso')
    return {
      kind,
      seed,
      pose,
      // vrchná rovina: mierne prehnutie a sklon (mm)
      plane: { a: (r() - 0.5) * 4e-5, b: (r() - 0.5) * 4e-5, bow: 0.004 + r() * 0.006 },
      holes: P.holes.map((h, i) => ({
        ...h,
        // skutočný priemer: B1 v tolerancii H7, B2 predvolene nad toleranciou (úloha odhalí chybu)
        da: i === 0 ? 0.006 + r() * 0.01 : seed === 1 ? 0.062 : 0.01 + r() * 0.05,
        ox: (r() - 0.5) * 0.012, // poloha osi (mm)
        oy: (r() - 0.5) * 0.012,
        form: [
          { k: 2, a: 0.0015 + r() * 0.002, ph: r() * 6.28 },
          { k: 3, a: 0.0008 + r() * 0.0015, ph: r() * 6.28 },
        ],
      })),
    };
  const ecc = 0.006 + r() * 0.008,
    eph = r() * 6.28;
  return {
    kind,
    seed,
    pose: { dx: pose.dx * 0.3, dy: pose.dy * 0.3, rot: pose.rot },
    mandrel: { da: -0.004 - r() * 0.004 },
    ecc: [ecc * Math.cos(eph), ecc * Math.sin(eph)], // excentricita ozubenia voči tŕňu (mm)
    thick: -0.025 - r() * 0.02, // úbytok hrúbky zuba → posun guľôčky dovnútra (mm, v polomere)
    pitch: Array.from({ length: P.z }, () => gauss(r) * 0.0025), // náhodné chyby rozstupu v polomere
  };
}

// ---------- geometria ozubenia: polomer stredu guľôčky v medzere (rozmer cez guľôčky, x = 0) ----------
const inv = (a) => Math.tan(a) - a;
const invInv = (v) => {
  let a = Math.cbrt(3 * v);
  for (let i = 0; i < 12; i++) a -= (inv(a) - v) / Math.tan(a) ** 2;
  return a;
};
export function ballRadius(z, m, alphaDeg, dp) {
  const al = (alphaDeg * Math.PI) / 180,
    d = m * z,
    db = d * Math.cos(al);
  const aM = invInv(inv(al) + dp / (d * Math.cos(al)) - Math.PI / (2 * z));
  return db / (2 * Math.cos(aM));
}
export const gearNominal = () => {
  const G = PARTS.koleso,
    rM = ballRadius(G.z, G.m, G.alpha, PRISMO.stylus.d);
  return { rM, mdk: 2 * rM + PRISMO.stylus.d }; // párny počet zubov: protiľahlé medzery
};

// ---------- transformácie: časť → stôl ----------
const partToTable = (part, x, y) => {
  const P = PARTS[part.kind],
    { dx, dy, rot } = part.pose;
  if (P.corner) {
    // otáčanie okolo stredu kvádra
    const cx = P.size[0] / 2,
      cy = P.size[1] / 2,
      u = x - cx,
      v = y - cy;
    return [
      P.corner[0] + cx + dx + u * Math.cos(rot) - v * Math.sin(rot),
      P.corner[1] + cy + dy + u * Math.sin(rot) + v * Math.cos(rot),
    ];
  }
  return [
    P.center[0] + dx + x * Math.cos(rot) - y * Math.sin(rot),
    P.center[1] + dy + x * Math.sin(rot) + y * Math.cos(rot),
  ];
};

// ---------- body meraných prvkov (nominálne, v súradniciach časti) ----------
// každý bod: { p: [x, y, z] dotyk na povrchu, n: normála von z materiálu }
function featurePoints(kind, id, dir = [0, 0, -1]) {
  const pts = [];
  if (kind === 'skrina') return housingPoints(id);
  if (kind === 'teleso') {
    const P = PARTS.teleso,
      H = P.size[2];
    if (id === 'A') {
      // vrchná rovina 3 × 3 body mimo dier
      for (const x of [15, 100, 185])
        for (const y of [15, 70, 125]) {
          if (Math.abs(x - 100) < 1 && Math.abs(y - 70) < 1) continue;
          pts.push({ p: [x, y, H], n: [0, 0, 1] });
        }
      pts.push({ p: [100, 30, H], n: [0, 0, 1] }, { p: [100, 110, H], n: [0, 0, 1] });
      return pts;
    }
    const h = P.holes.find((q) => q.id === id);
    const n = 8;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 2 * Math.PI + 0.2;
      // v diere smeruje normála do stredu (von z materiálu)
      pts.push({
        p: [h.x + (h.d / 2) * Math.cos(a), h.y + (h.d / 2) * Math.sin(a), H - 20],
        n: [-Math.cos(a), -Math.sin(a), 0],
        a,
      });
    }
    return pts;
  }
  if (kind === 'sphere') {
    // pól oproti ramenu snímača, 4 body na rovníku a 4 pod 45°; pri vodorovnom ramene sa rovník pootočí o 45°,
    // aby guľôčka nešla do stopky referenčnej gule
    const R = PRISMO.sphere.d / 2,
      out = dir.map((v) => -v || 0),
      side = out[2] ? 0 : Math.PI / 4,
      e1 = out[2] ? [1, 0, 0] : [-out[1], out[0], 0],
      e2 = out[2] ? [0, 1, 0] : [0, 0, 1];
    const put = (a, k, h) => {
      const n = out.map((v, i) => v * h + (e1[i] * Math.cos(a) + e2[i] * Math.sin(a)) * k);
      pts.push({ p: n.map((v) => v * R), n });
    };
    put(0, 0, 1);
    for (let i = 0; i < 4; i++) put((i / 4) * 2 * Math.PI + side, 1, 0);
    for (let i = 0; i < 4; i++) put((i / 4) * 2 * Math.PI + Math.PI / 4 + side, Math.SQRT1_2, Math.SQRT1_2);
    return pts;
  }
  // koleso
  const G = PARTS.koleso;
  if (id === 'A') {
    const r = G.mandrel.d / 2;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * 2 * Math.PI;
      pts.push({ p: [r * Math.cos(a), r * Math.sin(a), 140], n: [Math.cos(a), Math.sin(a), 0], a });
    }
    return pts;
  }
  const { rM } = gearNominal();
  for (let i = 0; i < G.z; i++) {
    const a = ((i + 0.5) / G.z) * 2 * Math.PI; // stred medzery
    // guľôčka sa vystredí v medzere – dotyk na oboch bokoch, výsledkom je poloha stredu guľôčky
    pts.push({ p: [rM * Math.cos(a), rM * Math.sin(a), 110], n: [Math.cos(a), Math.sin(a), 0], a, ball: true, i });
  }
  return pts;
}

// skutočný bod na povrchu (v mm stola) pre nominálny bod plánu
function truePoint(part, kind, id, q) {
  if (kind === 'sphere') {
    const [sx, sy, sz] = PRISMO.sphere.pos;
    return [sx + q.p[0], sy + q.p[1], sz + q.p[2]];
  }
  if (kind === 'skrina') {
    const [x, y, z] = housingTruth(part, id, q);
    return [...partToTable(part, x, y), z];
  }
  if (kind === 'teleso') {
    if (id === 'A') {
      const [x, y] = q.p,
        u = (x - 100) / 100,
        v = (y - 70) / 70;
      const z = PARTS.teleso.size[2] + part.plane.a * x + part.plane.b * y - part.plane.bow * (u * u + v * v) * 0.5;
      const [tx, ty] = partToTable(part, x, y);
      return [tx, ty, z];
    }
    const h = part.holes.find((q2) => q2.id === id);
    const ang = q.a,
      rr = h.d / 2 + h.da / 2 + h.form.reduce((s, f) => s + f.a * Math.cos(f.k * ang + f.ph), 0);
    const [tx, ty] = partToTable(part, h.x + h.ox + rr * Math.cos(ang), h.y + h.oy + rr * Math.sin(ang));
    return [tx, ty, q.p[2]];
  }
  if (id === 'A') {
    const rr = PARTS.koleso.mandrel.d / 2 + part.mandrel.da / 2;
    const [tx, ty] = partToTable(part, rr * Math.cos(q.a), rr * Math.sin(q.a));
    return [tx, ty, q.p[2]];
  }
  // stred guľôčky v medzere: polomer cez guľôčku + úbytok hrúbky + excentricita + chyba rozstupu
  const { rM } = gearNominal(),
    rr = rM + part.thick + part.pitch[q.i];
  const [tx, ty] = partToTable(part, part.ecc[0] + rr * Math.cos(q.a), part.ecc[1] + rr * Math.sin(q.a));
  return [tx, ty, q.p[2]];
}

// ---------- kolízie snímača pri ručnom posuve ----------
const tableToPart = (part, X, Y) => {
  const P = PARTS[part.kind],
    { dx, dy, rot } = part.pose,
    c = Math.cos(-rot),
    s = Math.sin(-rot);
  if (P.corner) {
    const cx = P.size[0] / 2,
      cy = P.size[1] / 2,
      u = X - (P.corner[0] + cx + dx),
      v = Y - (P.corner[1] + cy + dy);
    return [cx + u * c - v * s, cy + u * s + v * c];
  }
  const u = X - (P.center[0] + dx),
    v = Y - (P.center[1] + dy);
  return [u * c - v * s, u * s + v * c];
};
// guľa s polomerom R (guľôčka alebo kúsok drieku) proti granitu, referenčnej guli, zásobníku a obrobku
function hit(part, [X, Y, Z], R) {
  if (Z < R) return 'granite';
  const [sx, sy, sz] = PRISMO.sphere.pos;
  if (Math.hypot(X - sx, Y - sy, Z - sz) < PRISMO.sphere.d / 2 + R) return 'sphere';
  if (Math.hypot(X - sx, Y - sy) < 6 + R && Z < sz) return 'sphere';
  const { x, y, z } = RACK.beam;
  if (X > x[0] - R && X < x[1] + R && Y > y[0] - R && Y < y[1] + R && Z > z[0] - R && Z < z[1] + R) return 'rack';
  if (!part) return null;
  const [u, v] = tableToPart(part, X, Y);
  if (part.kind === 'skrina') return housingHit([u, v, Z], R) ? 'part' : null;
  if (part.kind === 'teleso') {
    const [W, D, H] = PARTS.teleso.size;
    const inHole = PARTS.teleso.holes.some((h) => Math.hypot(u - h.x, v - h.y) < h.d / 2 - R);
    return u > -R && u < W + R && v > -R && v < D + R && Z < H + R && !inHole ? 'part' : null;
  }
  const G = PARTS.koleso,
    r = Math.hypot(u, v),
    ra = (G.m * (G.z + 2)) / 2;
  if (Z < G.face[0] && r < 30 + R) return 'part';
  if (Z < G.face[1] + R && Z > G.face[0] - R && r < ra + R) return 'part';
  return Z < G.mandrel.z[1] + R && r < G.mandrel.d / 2 + R ? 'part' : null;
}
// hlava VAST so spodkom v bode m
function headHit(part, [X, Y, Z]) {
  const HR = 36,
    [sx, sy, sz] = PRISMO.sphere.pos;
  if (Math.hypot(X - sx, Y - sy) < PRISMO.sphere.d / 2 + HR && Z < sz + PRISMO.sphere.d / 2) return 'sphere';
  if (!part) return null;
  const [u, v] = tableToPart(part, X, Y);
  if (part.kind === 'skrina') return housingHeadHit(u, v, Z, HR) ? 'part' : null;
  if (part.kind === 'teleso') {
    const [W, D, H] = PARTS.teleso.size;
    return u > -HR && u < W + HR && v > -HR && v < D + HR && Z < H ? 'part' : null;
  }
  const G = PARTS.koleso,
    ra = (G.m * (G.z + 2)) / 2;
  return Z < G.mandrel.z[1] && Math.hypot(u, v) < ra + HR ? 'part' : null;
}
// tip = stred činnej guľôčky; tool / ix = nasadený snímač a jeho guľôčka (null = hlava bez snímača)
export function collides(part, tip, tool = 'T1', ix = 0) {
  const { off } = tipOf(tool, ix),
    m = tip.map((v, i) => v - off[i]);
  for (const [p, r] of stylusPoints(tool, m)) {
    const h = hit(part, p, r);
    if (h) return h;
  }
  return headHit(part, m);
}

// ---------- lineárna algebra a fity ----------
function solve(A, b) {
  const n = b.length,
    M = A.map((row, i) => [...row, b[i]]);
  for (let c = 0; c < n; c++) {
    let p = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
    [M[c], M[p]] = [M[p], M[c]];
    for (let r = 0; r < n; r++) {
      if (r === c) continue;
      const f = M[r][c] / M[c][c];
      for (let k = c; k <= n; k++) M[r][k] -= f * M[c][k];
    }
  }
  return M.map((row, i) => row[n] / row[i]);
}
const lsq = (rows, rhs) => {
  const n = rows[0].length,
    A = Array.from({ length: n }, () => new Array(n).fill(0)),
    b = new Array(n).fill(0);
  rows.forEach((r, k) => {
    for (let i = 0; i < n; i++) {
      b[i] += r[i] * rhs[k];
      for (let j = 0; j < n; j++) A[i][j] += r[i] * r[j];
    }
  });
  return solve(A, b);
};
// kružnica Gauss (najmenšie štvorce): algebraický štart + Gauss-Newton; kruhovitosť = rozpätie radiálnych odchýlok
export function fitCircle(pts) {
  const [D, E, F] = lsq(
    pts.map(([x, y]) => [x, y, 1]),
    pts.map(([x, y]) => -(x * x + y * y)),
  );
  let cx = -D / 2,
    cy = -E / 2,
    r = Math.sqrt(cx * cx + cy * cy - F);
  for (let it = 0; it < 8; it++) {
    const rows = [],
      rhs = [];
    pts.forEach(([x, y]) => {
      const d = Math.hypot(x - cx, y - cy);
      rows.push([-(x - cx) / d, -(y - cy) / d, -1]);
      rhs.push(-(d - r));
    });
    const [a, b, c] = lsq(rows, rhs);
    cx += a;
    cy += b;
    r += c;
  }
  const res = pts.map(([x, y]) => Math.hypot(x - cx, y - cy) - r);
  return { cx, cy, r, d: 2 * r, form: Math.max(...res) - Math.min(...res) };
}
// rovina z = a x + b y + c; rovinnosť = rozpätie kolmých vzdialeností
export function fitPlane(pts) {
  const [a, b, c] = lsq(
    pts.map(([x, y]) => [x, y, 1]),
    pts.map((p) => p[2]),
  );
  const k = Math.sqrt(1 + a * a + b * b),
    res = pts.map(([x, y, z]) => (z - (a * x + b * y + c)) / k);
  return { a, b, c, n: [-a / k, -b / k, 1 / k], form: Math.max(...res) - Math.min(...res) };
}
// guľa (algebraicky): stred a polomer
export function fitSphere(pts) {
  const [D, E, F, G] = lsq(
    pts.map(([x, y, z]) => [x, y, z, 1]),
    pts.map(([x, y, z]) => -(x * x + y * y + z * z)),
  );
  const cx = -D / 2,
    cy = -E / 2,
    cz = -F / 2,
    r = Math.sqrt(cx * cx + cy * cy + cz * cz - G);
  const res = pts.map(([x, y, z]) => Math.hypot(x - cx, y - cy, z - cz) - r);
  return { c: [cx, cy, cz], r, d: 2 * r, form: Math.max(...res) - Math.min(...res) };
}

// ---------- merací plán: zoznam pohybov hrotu ----------
// segment: { to: [x, y, z], v: mm/s, touch?: { f, k } } – na konci dotykového segmentu sa zaznamená bod
const T1 = { tool: 'T1', ix: 0 };
const PLAN_FEATURES = {
  teleso: [
    { kind: 'teleso', id: 'A', ...T1 },
    { kind: 'teleso', id: 'B1', ...T1 },
    { kind: 'teleso', id: 'B2', ...T1 },
  ],
  koleso: [
    { kind: 'koleso', id: 'A', ...T1 },
    { kind: 'koleso', id: 'Z', ...T1 },
  ],
  skrina: HOUSING_PLAN,
};
const calFeatures = (tool) => STYLI[tool].tips.map((_, ix) => ({ kind: 'sphere', id: tipKey(tool, ix), tool, ix }));
// kalibracia = nasadený snímač, sustava = všetky snímače zo zásobníka
const planFeatures = (plan, tool, part) =>
  plan === 'kalibracia'
    ? calFeatures(tool || 'T1')
    : plan === 'sustava'
      ? [...STYLUS_KEYS].sort((a, b) => (b === tool) - (a === tool)).flatMap(calFeatures)
      : plan === 'vyrovnanie'
        ? part?.kind === 'skrina'
          ? HOUSING_ALIGN
          : PLAN_FEATURES.teleso
        : PLAN_FEATURES[plan] || [];

// nominálna poloha bodu na stole: pred vyrovnaním podľa výkresu (upínač), po vyrovnaní podľa zmeranej bázy
function planPoint(kind, q, align) {
  if (kind === 'sphere') {
    const [sx, sy, sz] = PRISMO.sphere.pos;
    return [sx + q.p[0], sy + q.p[1], sz + q.p[2]];
  }
  const nominal = { kind, pose: { dx: 0, dy: 0, rot: 0 } };
  const T = align
    ? (x, y) => {
        const c = Math.cos(align.rot),
          s = Math.sin(align.rot),
          [ox, oy] = align.ref; // poloha referenčného bodu časti
        return [align.o[0] + (x - ox) * c - (y - oy) * s, align.o[1] + (x - ox) * s + (y - oy) * c];
      }
    : (x, y) => partToTable(nominal, x, y);
  const [x, y] = T(q.p[0], q.p[1]);
  return [x, y, q.p[2]];
}

function buildPath(features, from, start, align, safeZ) {
  const seg = [],
    ap = PRISMO.approach;
  let cur = [...from],
    { tool, ix } = start;
  const go = (to, v, touch) => {
    seg.push({ to, v, touch });
    cur = to;
  };
  // výmena snímača alebo guľôčky: hlava stojí, zmení sa len bod, ktorý sa riadi
  const swap = (act) => {
    const o = tipOf(tool, ix).off;
    ({ tool, ix = 0 } = { tool, ...act });
    const n = tipOf(tool, ix).off;
    seg[seg.length - 1].act = { tool, ix };
    cur = cur.map((v, i) => v - o[i] + n[i]);
  };
  const up = (z) => cur[2] < z - 1e-6 && go([cur[0], cur[1], z], PRISMO.vPos);
  const change = (to) => {
    if (to === tool) return;
    up(RACK.travel + tipOf(tool, ix).off[2]);
    exchange(tool, to).forEach(({ at, slow, act }) => {
      const { off } = tipOf(tool, ix);
      go(
        at.map((v, i) => v + off[i]),
        slow ? 40 : PRISMO.vPos,
      );
      if (act) swap(act);
    });
  };
  features.forEach((f, fi) => {
    if ('change' in f) return change(f.change);
    const { dir, d } = STYLI[f.tool].tips[f.ix],
      R = d / 2,
      out = dir.map((v) => -v),
      side = !dir[2]; // zalomený snímač: do diery a ku guli sa ide v smere ramena
    const pts = featurePoints(f.kind, f.id, dir);
    const clear = f.kind === 'sphere' ? PRISMO.sphere.pos[2] + PRISMO.sphere.d / 2 + 40 : safeZ;
    change(f.tool);
    up(clear);
    if (f.ix !== ix) {
      go([...cur], PRISMO.vPos);
      swap({ ix: f.ix });
    }
    const at = (p) => planPoint(f.kind, { p }, f.kind === 'sphere' ? null : align);
    const bore = f.kind === 'skrina' ? HOUSING.bores[f.id] : null;
    const entry = bore?.entry && [at(bore.entry), at(bore.c)];
    if (entry) {
      go([entry[0][0], entry[0][1], clear], PRISMO.vPos);
      entry.forEach((p) => go(p, PRISMO.vPos));
    }
    pts.forEach((q, k) => {
      const t = at(q.p);
      // stred guľôčky pri dotyku a bod pred dotykom (posun po normále)
      const c = t.map((v, i) => v + q.n[i] * R),
        pre = c.map((v, i) => v + q.n[i] * ap);
      const inside = q.n[2] === 0 && f.kind !== 'sphere'; // diera / tŕň / medzera: zostup cez stred alebo zvonka
      if (entry) go(pre, PRISMO.vPos);
      else if (side) {
        // guľa zboku: medzi bodmi sa jazdí v rovine 30 mm pred guľou
        const s = PRISMO.sphere.pos,
          h = 30 - pre.reduce((a, v, i) => a + (v - s[i]) * out[i], 0),
          far = pre.map((v, i) => v + out[i] * h);
        if (k === 0) go([far[0], far[1], clear], PRISMO.vPos);
        go(far, PRISMO.vPos);
        go(pre, PRISMO.vPos);
      } else if (k === 0 || !inside) {
        up(clear);
        go([pre[0], pre[1], clear], PRISMO.vPos);
        go(pre, PRISMO.vPos);
      } else go(pre, PRISMO.vPos);
      go(c, PRISMO.vProbe, { f: fi, k });
      go(pre, PRISMO.vPos);
      if (side && !entry)
        go(
          pre.map((v, i) => v + out[i] * (30 - pre.reduce((a, w, j) => a + (w - PRISMO.sphere.pos[j]) * out[j], 0))),
          PRISMO.vPos,
        );
    });
    if (entry) entry.reverse().forEach((p) => go(p, PRISMO.vPos));
    up(clear);
  });
  return seg;
}

// ---------- vyhodnotenie ----------
// teplota: obrobok sa rozťahuje; s teplotnou kompenzáciou CALYPSO sa rozmer prepočíta na 20 °C
const thermal = (env, mat) => {
  const a = MATERIALS[mat].alpha,
    dT = env.temp - 20;
  return env.comp ? 0 : a * dT;
};

export function evaluate(plan, F, env = { temp: 20, comp: true }) {
  const out = [];
  const add = (id, sk, en, nom, lo, hi, act, kind = 'size') =>
    out.push({
      id,
      sk,
      en,
      nom,
      lo,
      hi,
      act,
      dev: act - nom,
      ok: act >= nom + lo - 1e-9 && act <= nom + hi + 1e-9,
      kind,
    });
  Object.entries(F.S || {}).forEach(([key, s]) => {
    // základný snímač T1 bez označenia, ostatné „@2“, „@5.1“
    const at = key === 'T1.0' ? '' : `@${tipLabel(key)}`,
      no = at && ` · ${tipLabel(key)}`,
      [t, ix] = key.split('.');
    const nom = STYLI[t].tips[ix].d;
    add(`S.d${at}`, `Ø guľôčky snímača (efektívny)${no}`, `Stylus ball Ø (effective)${no}`, nom, -0.01, 0.01, s.ball);
    add(`S.f${at}`, `Tvar referenčnej gule${no}`, `Reference sphere form${no}`, 0, 0, 0.002, s.form, 'form');
  });
  if (F.housing) housingResults(add, F, 1 + thermal(env, 'cast'), plan === 'skrina');
  if ((plan === 'teleso' || plan === 'vyrovnanie') && !F.housing && F.A && F.B1 && F.B2) {
    const k = 1 + thermal(env, 'al');
    add('A.flat', 'Rovinnosť A', 'Flatness A', 0, 0, 0.02, F.A.form, 'form');
    add('B1.d', 'Ø B1', 'Ø B1', 30, 0, 0.021, F.B1.d * k);
    add('B1.r', 'Kruhovitosť B1', 'Roundness B1', 0, 0, 0.01, F.B1.form, 'form');
    add('B2.d', 'Ø B2', 'Ø B2', 20, 0, 0.05, F.B2.d * k);
    add('B2.r', 'Kruhovitosť B2', 'Roundness B2', 0, 0, 0.01, F.B2.form, 'form');
    add(
      'L12',
      'Vzdialenosť B1 – B2',
      'Distance B1 – B2',
      100,
      -0.02,
      0.02,
      Math.hypot(F.B2.cx - F.B1.cx, F.B2.cy - F.B1.cy) * k,
    );
  }
  if (plan === 'koleso' && F.A && F.Z) {
    const k = 1 + thermal(env, 'steel'),
      g = gearNominal();
    add('A.d', 'Ø tŕňa A', 'Ø mandrel A', 20, -0.013, 0, F.A.d * k);
    add('Fr', 'Hádzanie ozubenia Fr', 'Gear runout Fr', 0, 0, 0.03, F.Z.fr, 'form');
    add('MdK', 'Rozmer cez guľôčky MdK', 'Dimension over balls MdK', g.mdk, -0.12, -0.02, F.Z.mdk * k);
  }
  return out;
}

// ---------- proces ----------
export function createCmm() {
  const S = {
    power: false,
    air: 0, // tlak (bar)
    homed: false,
    tip: [...PRISMO.home],
    phase: 'idle', // idle | home | run | hold | done
    plan: null,
    next: null, // plán, ktorý sa spustí hneď po vyrovnaní
    seg: [],
    si: 0,
    alarm: null,
    tool: 'T1', // nasadený snímač (null = prázdna hlava) a jeho činná guľôčka
    ix: 0,
    cals: {}, // kalibrácie všetkých guľôčok: { off: [dx, dy, dz], r }
    cal: null, // kalibrácia základného snímača T1
    feat: [],
    align: null,
    part: null,
    pts: {}, // namerané body podľa prvku
    F: {}, // výsledky fitov
    results: [],
    reports: [],
    time: 0,
    touch: 0, // čas od posledného dotyku (záblesk)
    lastPt: null,
    collide: false,
  };
  // skutočná geometria snímačov (pred kalibráciou ju riadenie nepozná)
  const stylusTrue = { off: [0.183, -0.121, -0.264], r: PRISMO.stylus.d / 2 - 0.0009 },
    truth = { 'T1.0': stylusTrue },
    rs = rng(77);
  STYLUS_KEYS.slice(1).forEach((t) =>
    STYLI[t].tips.forEach(({ d }, ix) => {
      truth[tipKey(t, ix)] = { off: [0, 0, 0].map(() => (rs() - 0.5) * 0.5), r: d / 2 - 0.0004 - rs() * 0.001 };
    }),
  );
  const mount = () => {
    const { off } = tipOf(S.tool, S.ix);
    return S.tip.map((v, i) => v - off[i]);
  };
  const fromMount = (m) => {
    const { off } = tipOf(S.tool, S.ix);
    return m.map((v, i) => v + off[i]);
  };
  const setTool = ({ tool, ix = 0 }) => {
    const m = mount();
    S.tool = tool;
    S.ix = ix;
    S.tip = fromMount(m);
  };
  const HOME = [PRISMO.home[0], PRISMO.home[1], PRISMO.home[2] + PRISMO.stylus.len]; // hlava v referenčnej polohe
  let env = { temp: 20, comp: true, slow: false },
    noise = rng(11);
  const ready = () => {
    if (!S.power) return 'power';
    if (S.air < PRISMO.airMin) return 'air';
    if (!S.homed && S.phase !== 'home') return 'home';
    return null;
  };
  const record = (f, k) => {
    const { kind, id, tool, ix } = S.feat[f],
      st = truth[tipKey(tool, ix)];
    const q = featurePoints(kind, id, STYLI[tool].tips[ix].dir)[k];
    const t = truePoint(S.part || { kind }, kind, id, q);
    // riadenie zaznamená stred guľôčky a odpočíta známy polomer a ofset snímača
    const cal = S.cals[tipKey(tool, ix)] || { off: [0, 0, 0], r: STYLI[tool].tips[ix].d / 2 },
      sig = 0.00025 * (1 + Math.max(0, Math.abs(env.temp - 20.5) - 1.5));
    // pri ozubení je skutočný bod priamo stred guľôčky vystredenej v medzere
    const rb = q.ball ? 0 : st.r;
    const ballC = t.map((v, i) => v + q.n[i] * rb + st.off[i] + gauss(noise) * sig);
    const sx = ballC.map((v, i) => v - cal.off[i] - q.n[i] * cal.r);
    const key = kind === 'sphere' ? `S:${id}` : id;
    (S.pts[key] = S.pts[key] || []).push(kind === 'sphere' ? ballC : sx);
    S.lastPt = sx;
    S.touch = 0;
  };
  const report = (F) => {
    S.results = evaluate(S.plan, F, env);
    if (S.plan !== 'vyrovnanie')
      S.reports.unshift({ plan: S.plan, results: S.results, temp: env.temp, comp: env.comp, t: S.time });
  };
  const finish = () => {
    const P = S.pts,
      F = {};
    // kalibrácia: stred gule zo stredov guľôčky → ofset; polomer stredov − polomer gule = polomer guľôčky
    Object.keys(P)
      .filter((k) => k.startsWith('S:'))
      .forEach((k) => {
        const key = k.slice(2),
          sp = fitSphere(P[k]),
          cal = { off: sp.c.map((v, i) => v - PRISMO.sphere.pos[i]), r: sp.r - PRISMO.sphere.d / 2 };
        S.cals = { ...S.cals, [key]: cal };
        (F.S = F.S || {})[key] = { ball: 2 * cal.r, form: sp.form };
      });
    S.cal = S.cals['T1.0'] || null;
    if (S.part?.kind === 'skrina' && P.A) {
      const al = S.plan === 'skrina' ? S.align : null;
      const toPart =
        al &&
        (([x, y, z]) => {
          const c = Math.cos(al.rot),
            s = Math.sin(al.rot),
            u = x - al.o[0],
            v = y - al.o[1];
          return [al.ref[0] + u * c + v * s, al.ref[1] - u * s + v * c, z];
        });
      Object.assign(F, housingFit(P, { fitCircle, fitPlane, toPart }), { housing: true });
      if (S.plan === 'vyrovnanie') S.align = { o: [F.B.cx, F.B.cy], rot: F.N.rot, ref: HOUSING.ref, z: F.A.c };
      S.F = F;
      return report(F);
    }
    if (P.A) {
      const pl = fitPlane(P.A);
      F.A = { ...pl };
    }
    ['B1', 'B2'].forEach((k) => {
      if (P[k]) F[k] = fitCircle(P[k].map((p) => [p[0], p[1]]));
    });
    if (S.part?.kind === 'koleso' && P.A) F.A = fitCircle(P.A.map((p) => [p[0], p[1]]));
    if (P.Z && F.A) {
      // body Z sú stredy guľôčky skompenzované o polomer smerom k osi → polomer guľôčky sa pripočíta späť
      const rc = P.Z.map((p) => Math.hypot(p[0] - F.A.cx, p[1] - F.A.cy) + (S.cal ? S.cal.r : PRISMO.stylus.d / 2));
      const half = rc.length / 2,
        opp = rc.slice(0, half).map((r, i) => r + rc[i + half]);
      F.Z = {
        fr: Math.max(...rc) - Math.min(...rc),
        mdk: opp.reduce((s, v) => s + v, 0) / opp.length + PRISMO.stylus.d,
      };
    }
    S.F = F;
    if (S.plan === 'vyrovnanie' && F.A && F.B1 && F.B2) {
      // báza: rovina A (Z), stred B1 (počiatok), smer B1 → B2 (os X)
      const rot = Math.atan2(F.B2.cy - F.B1.cy, F.B2.cx - F.B1.cx);
      S.align = { o: [F.B1.cx, F.B1.cy], rot, ref: [50, 70], z: F.A.c };
    }
    if (S.plan === 'koleso' && F.A) S.align = { o: [F.A.cx, F.A.cy], rot: 0, ref: [0, 0] };
    report(F);
  };
  const api = {
    S,
    stylusTrue,
    setEnv: (e) => (env = { ...env, ...e }),
    env: () => env,
    load: (kind, seed = 1) => {
      S.part = kind ? makePart(kind, seed) : null;
      S.align = null;
      S.pts = {};
      S.F = {};
      S.results = [];
    },
    power: (on) => {
      S.power = on;
      if (!on) {
        S.homed = false;
        S.phase = 'idle';
        S.next = null;
        S.seg = [];
      }
    },
    setAir: (bar) => (S.air = bar),
    home: () => {
      const why = !S.power ? 'power' : S.air < PRISMO.airMin ? 'air' : null;
      if (why) return (S.alarm = why);
      S.alarm = null;
      S.phase = 'home';
      S.plan = null;
      const [mx, my] = mount();
      S.seg = [
        { to: fromMount([mx, my, HOME[2]]), v: 150 },
        { to: fromMount(HOME), v: 150 },
      ];
      S.si = 0;
      return null;
    },
    // uložená kalibrácia všetkých snímačov z predošlého merania (stroj si ju pamätá aj po vypnutí)
    restoreCals: () => {
      S.cals = Object.fromEntries(Object.entries(truth).map(([k, t]) => [k, { off: [...t.off], r: t.r }]));
      S.cal = S.cals['T1.0'];
    },
    // meranie dielu: ak chýba báza, najprv sa diel sám vyrovná a meranie hneď pokračuje
    measure: (plan) => {
      if (api.run(plan) !== 'align') return S.alarm;
      const why = api.run('vyrovnanie');
      if (!why) S.next = plan;
      return why;
    },
    // spustenie meracieho plánu
    run: (plan) => {
      S.next = null;
      const need = {
          teleso: ['teleso'],
          vyrovnanie: ['teleso', 'skrina'],
          koleso: ['koleso'],
          skrina: ['skrina'],
        }[plan],
        feat = planFeatures(plan, S.tool, S.part),
        uncal = feat.filter((f) => f.kind !== 'sphere' && !S.cals[tipKey(f.tool, f.ix)]);
      const why =
        ready() ||
        (need && !need.includes(S.part?.kind) && S.cal ? 'part' : null) ||
        (uncal.length ? (uncal.some((f) => f.tool !== 'T1') ? 'cals' : 'cal') : null) ||
        (['teleso', 'skrina'].includes(plan) && !S.align ? 'align' : null);
      if (why) return (S.alarm = why);
      S.alarm = null;
      S.plan = plan;
      S.pts = {};
      const safeZ = { koleso: 180, skrina: 130 }[S.part?.kind] || 100;
      S.feat = feat;
      S.seg = buildPath(feat, S.tip, S, ['teleso', 'skrina'].includes(plan) ? S.align : null, safeZ);
      S.si = 0;
      S.phase = 'run';
      return null;
    },
    // samostatná výmena snímača v zásobníku
    change: (tool) => {
      const why = ready();
      if (why) return (S.alarm = why);
      if (tool === S.tool || S.phase === 'run' || S.phase === 'home') return null;
      S.alarm = null;
      S.next = null;
      S.plan = 'vymena';
      S.seg = buildPath([{ change: tool }], S.tip, S, null, 0);
      S.si = 0;
      S.phase = 'run';
      return null;
    },
    // ukážka kolízie: prejazd k obrobku bez bezpečnej výšky (plán bez Clearance Planes)
    runCrash: () => {
      const why = ready() || (S.part ? null : 'part');
      if (why) return (S.alarm = why);
      S.alarm = null;
      S.plan = S.next = null;
      S.crashRun = true;
      const P = PARTS[S.part.kind],
        c0 = P.corner
          ? [P.corner[0] + P.size[0] / 2 + S.part.pose.dx, P.corner[1] + P.size[1] / 2 + S.part.pose.dy]
          : [P.center[0] + S.part.pose.dx, P.center[1] + S.part.pose.dy],
        x0 = Math.max(20, c0[0] - 230),
        z0 = P.corner ? P.size[2] * 0.6 : (P.face[0] + P.face[1]) / 2;
      S.seg = [
        { to: [x0, c0[1], Math.max(S.tip[2], 180)], v: PRISMO.vPos },
        { to: [x0, c0[1], z0], v: PRISMO.vPos },
        { to: [c0[0], c0[1], z0], v: PRISMO.vPos },
      ];
      S.si = 0;
      S.phase = 'run';
      return null;
    },
    hold: () => {
      if (S.phase === 'run' || S.phase === 'home') S.phase = 'hold';
    },
    resume: () => {
      if (S.phase === 'hold') S.phase = S.plan ? 'run' : 'home';
    },
    reset: () => {
      S.alarm = null;
      S.collide = S.crashRun = false;
      if (S.phase === 'hold') {
        S.phase = 'idle';
        S.next = null;
        S.seg = [];
      }
    },
    // ručný posuv joystickom (mm/s v osiach); kontrola kolízie snímača
    jog: (v, dt, blocked) => {
      if (ready() || S.phase === 'run' || S.phase === 'home') return;
      const nx = [0, 1, 2].map((i) => S.tip[i] + v[i] * dt);
      // rozsah osí platí pre hlavu; kratší alebo dlhší snímač posúva dosah guľôčky
      const { off } = tipOf(S.tool, S.ix),
        lim = [
          [0, PRISMO.range.x],
          [0, PRISMO.range.y],
          [PRISMO.zMin + PRISMO.stylus.len, HOME[2]],
        ];
      lim.forEach(([lo, hi], i) => (nx[i] = Math.min(hi + off[i], Math.max(lo + off[i], nx[i]))));
      if (blocked && blocked(nx)) {
        // snímač VAST sa vychýli a riadenie zastaví osi
        S.collide = true;
        S.alarm = 'collision';
        return;
      }
      S.tip = nx;
    },
    advance: (dt, speed = 1) => {
      S.touch += dt;
      if (S.phase !== 'run' && S.phase !== 'home') return;
      if (ready() && S.phase !== 'home') {
        S.phase = 'hold';
        S.alarm = ready();
        return;
      }
      S.time += dt;
      let left = dt;
      while (left > 0 && S.si < S.seg.length) {
        const g = S.seg[S.si],
          d = Math.hypot(g.to[0] - S.tip[0], g.to[1] - S.tip[1], g.to[2] - S.tip[2]);
        const v = g.v * (g.touch ? 1 : speed) * (env.slow && !g.touch ? 0.25 : 1),
          step = v * left;
        if (step >= d) {
          S.tip = [...g.to];
          left -= d / v;
          if (g.touch) record(g.touch.f, g.touch.k);
          if (g.act) setTool(g.act);
          S.si++;
        } else {
          const k = step / d;
          S.tip = S.tip.map((x, i) => x + (g.to[i] - x) * k);
          left = 0;
          if (S.crashRun && collides(S.part, S.tip, S.tool, S.ix)) {
            // presné miesto dotyku: späť po dráhe, kým sa snímač ešte nedotýka
            const back = [0, 1, 2].map((i) => (S.tip[i] - g.to[i]) / Math.max(1e-6, d - step));
            for (let i = 0; i < 4000 && collides(S.part, S.tip, S.tool, S.ix); i++)
              S.tip = S.tip.map((x, a) => x + back[a] * 0.05);
            S.collide = true;
            S.alarm = 'collision';
            S.phase = 'hold';
            S.seg = [];
            return;
          }
        }
      }
      if (S.si >= S.seg.length) {
        if (S.phase === 'home') {
          S.homed = true;
          S.phase = 'idle';
        } else if (S.plan === 'vymena') S.phase = 'idle';
        else {
          finish();
          S.phase = 'done';
        }
        S.seg = [];
        if (S.next) api.run(S.next);
      }
    },
    progress: () => (S.seg.length ? S.si / S.seg.length : 0),
  };
  return api;
}

// ---------- úlohy ----------
export const cmmChecks = {
  kalibracia: (m) => [
    { key: 'home', ok: !!m.homed },
    { key: 'cal', ok: !!m.cal && !!m.reports?.some((r) => ['kalibracia', 'sustava'].includes(r.plan)) },
    { key: 'ball', ok: !!m.cal && Math.abs(m.cal.r * 2 - PRISMO.stylus.d) < 0.01 },
  ],
  teleso: (m) => {
    const r = m.reports?.find((x) => x.plan === 'teleso');
    return [
      { key: 'cal', ok: !!m.cal },
      { key: 'align', ok: !!m.align },
      { key: 'temp', ok: !!r && r.temp >= PRISMO.temp[0] && r.temp <= PRISMO.temp[1] },
      { key: 'report', ok: !!r && r.results.length === 6 },
      { key: 'nok', ok: !!r && r.results.some((x) => !x.ok) && m.verdict === 'nok' },
    ];
  },
  skrina: (m) => {
    const r = m.reports?.find((x) => x.plan === 'skrina');
    return [
      { key: 'cals', ok: HOUSING_PLAN.every((f) => m.cals?.[tipKey(f.tool, f.ix)]) },
      { key: 'align', ok: !!m.align },
      { key: 'temp', ok: !!r && r.temp >= PRISMO.temp[0] && r.temp <= PRISMO.temp[1] },
      { key: 'report', ok: !!r && r.results.length === 15 },
      { key: 'nok', ok: !!r && r.results.some((x) => !x.ok) && m.verdict === 'nok' },
    ];
  },
  koleso: (m) => {
    const r = m.reports?.find((x) => x.plan === 'koleso');
    return [
      { key: 'cal', ok: !!m.cal },
      { key: 'report', ok: !!r && r.results.length === 3 },
      { key: 'fr', ok: !!r && r.results.some((x) => x.id === 'Fr') },
      { key: 'temp', ok: !!r && r.temp >= PRISMO.temp[0] && r.temp <= PRISMO.temp[1] },
    ];
  },
};
