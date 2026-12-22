// Skutočný metrický závit (ISO 68-1, uhol 60°) ako sieť: dno, boky a vrchol idú presne po skrutkovici, na začiatku
// sa závit vynára zo skosenia diery alebo čapu a na konci vybieha do hladkej plochy ako pri skutočnom závitníku
// a závitovom noži. Bez three.js – používa ho obrobok CNC centra, sústruh aj export STEP; tests/thread.test.js.
import { refDir } from './surfaceBrep';

const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const TAN30 = Math.tan(Math.PI / 6);

// malý priemer matice D1 a skrutky d3 podľa ISO 724
export const nutMinor = (d, p) => d - 1.082532 * p;
export const boltMinor = (d, p) => d - 1.226869 * p;
// priemer vrtáka pred závitom (STN ISO 2306): menovitý priemer mínus stúpanie
export const tapDrill = (d, p) => Math.round((d - p) * 100) / 100;
// stúpania hrubých metrických závitov M3 – M24
export const COARSE = { 3: 0.5, 4: 0.7, 5: 0.8, 6: 1, 8: 1.25, 10: 1.5, 12: 1.75, 14: 2, 16: 2, 20: 2.5, 24: 3 };
export const segments = (r) => Math.max(24, 4 * Math.ceil(Math.PI / Math.acos(1 - 0.012 / Math.max(r, 0.5)) / 4));

// Plášť závitu medzi rezmi s = z0 a s = z1 na osi (o + a·s). r0 = polomer v dne drážky, r1 = polomer na vrchole
// (vnútorný závit: r0 > r1). limit(s) → [najmenší, najväčší] polomer: skosenie na začiatku a výbeh na konci.
// Vráti body, mnohouholníky (vonkajšia normála od materiálu), normály bodov a oba okraje.
export function threadSleeve({ o, a, p, r0, r1, z0, z1, limit, n = segments(Math.max(r0, r1)) }) {
  const x = refDir(a),
    y = cross(a, x),
    inner = r0 > r1,
    flank = (Math.abs(r0 - r1) * TAN30) / p, // dĺžka boku v podiele stúpania
    flat = inner ? 1 / 8 : 1 / 6, // šírka dna drážky
    turn = [
      [0, r0],
      [flat, r0],
      [flat + flank, r1],
      [1 - flank, r1],
    ],
    points = [],
    normals = [],
    polys = [],
    EPS = 0.004 * p;
  const add = (j, s, r, slope) => {
    const t = (2 * Math.PI * j) / n,
      c = Math.cos(t),
      q = Math.sin(t);
    points.push([0, 1, 2].map((i) => o[i] + a[i] * s + r * (c * x[i] + q * y[i])));
    // normála meridiánu: (1, −dr/ds), smerom od materiálu
    const l = Math.hypot(1, slope) * (inner ? -1 : 1);
    normals.push([0, 1, 2].map((i) => (c * x[i] + q * y[i] - slope * a[i]) / l));
    return points.length - 1;
  };
  const at = (s, r) => {
    const [lo, hi] = limit(s);
    return Math.min(hi, Math.max(lo, r));
  };
  const rim = (s) => {
    const [lo, hi] = limit(s),
      r = inner ? hi : lo;
    return Array.from({ length: n }, (_, j) => add(j, s, r, 0));
  };
  const top = rim(z0),
    bottom = rim(z1);
  const k0 = 4 * (Math.floor(z0 / p) - 1),
    k1 = 4 * (Math.ceil(z1 / p) + 1),
    grid = new Map();
  const vertex = (k, j) => {
    if (j === n) return vertex(k + 4, 0);
    const key = (k - k0) * n + j;
    if (grid.has(key)) return grid.get(key);
    const [u, r] = turn[((k % 4) + 4) % 4],
      s = (Math.floor(k / 4) + u + j / n) * p;
    let id;
    if (s <= z0 + EPS) id = top[j];
    else if (s >= z1 - EPS) id = bottom[j];
    else {
      const d = 0.02 * p,
        side = [0, -1, 0, 1][((k % 4) + 4) % 4]; // bod patrí k dnu alebo k vrcholu – normála je hladká po skrutkovici
      const slope = (at(s + d * (side >= 0 ? 1 : 0), r) - at(s - d * (side <= 0 ? 1 : 0), r)) / d;
      id = add(j, s, at(s, r), Math.abs(slope) < 3 ? slope : 0);
    }
    grid.set(key, id);
    return id;
  };
  for (let k = k0; k < k1; k++)
    for (let j = 0; j < n; j++) {
      const q = [vertex(k, j), vertex(k + 1, j), vertex(k + 1, j + 1), vertex(k, j + 1)];
      const f = q.filter((v, i) => v !== q[(i + 3) % 4]);
      if (new Set(f).size < 3 || f.length !== new Set(f).size) continue;
      polys.push(inner ? f : f.reverse());
    }
  return { points, normals, polys, rims: [top, bottom], n };
}

// Závit po závitníku. t: o = bod osi na povrchu dielu, v = os smerom von z diery, d, p, rb = polomer predvŕtanej
// diery, ch = polomer skosenia na povrchu (0 = ostrá hrana), depth = hĺbka špičky závitníka, lead / rt = nábeh
// závitníka a polomer jeho čela, through = hrúbka steny pri priechodnej diere.
export function tapEnvelope(t) {
  const R = t.d / 2,
    slope = (R - t.rt) / t.lead,
    end = t.depth - (t.rb - t.rt) / slope; // tu je kužeľ závitníka rovnako veľký ako diera
  const hi = (s) => Math.max(t.rb, Math.min(R, R - (s - (t.depth - t.lead)) * slope));
  return { end, hi };
}
export function tappedSleeve(t, given = {}) {
  const R = t.d / 2,
    { end, hi } = tapEnvelope(t),
    k = t.chk || 1, // sklon skosenia: zmena polomeru na 1 mm hĺbky
    lo = (s) => Math.max(t.rb, t.ch ? t.ch - s * k : 0);
  return threadSleeve({
    o: t.o,
    a: t.v.map((v) => -v),
    p: t.p,
    r0: R,
    r1: Math.max(t.rb, nutMinor(t.d, t.p) / 2),
    z0: Math.max(0, (t.ch - R) / k),
    z1: t.through ? Math.min(t.through, end) : end,
    limit: (s) => [Math.min(lo(s), hi(s)), hi(s)],
    ...given,
  });
}

// trojuholníky pre three.js: na bokoch sú normály po hranách ostré, preto má každý mnohouholník vlastné body
export function sleeveArrays({ points, polys }, scale = 1) {
  const pos = [],
    nor = [];
  for (const f of polys) {
    const [p, q, r] = f.map((i) => points[i]),
      u = q.map((v, i) => v - p[i]),
      w = (f.length > 3 ? points[f[3]] : r).map((v, i) => v - p[i]);
    let n = cross(u, w);
    const l = Math.hypot(...n) || 1;
    n = n.map((v) => v / l);
    for (let i = 1; i + 1 < f.length; i++)
      for (const id of [f[0], f[i], f[i + 1]]) {
        pos.push(...points[id].map((v) => v * scale));
        nor.push(...n);
      }
  }
  return { pos: new Float32Array(pos), nor: new Float32Array(nor) };
}
