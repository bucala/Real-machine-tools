// Hriadeľ s frézovanými prvkami (sústružnícko-frézovacie centrum): osústružený obrys, diery v prírube rovnobežné
// s osou, priečne diery a drážky pre pero. Z rozmerov prvkov sa priamo skladá sieť pre obraz aj hraničný model
// pre STEP, takže priemery, šírky a polohy sú presné. Rozmery v mm, x = vzdialenosť od čela A.
// Testované v tests/shaftModel.test.js.
import { ShapeUtils, Vector2 } from 'three';
import { refDir } from './surfaceBrep';
import { turnedModel, turnedOutline } from './turned';

const TAU = Math.PI * 2,
  N = 180, // dielikov po obvode
  TIP = Math.tan((31 * Math.PI) / 180); // výška špičky vrtáka 118° na jednotku polomeru

// prvky v súradniciach od čela A; null = tvar sa nedá zapísať samostatnými prvkami (prekryté alebo cez osadenie)
export function shaftFeatures(P) {
  const j0 = Math.max(0, Math.round((P.faceA - P.blank.s0) / P.ds)),
    j1 = Math.min(P.ns - 1, Math.round((P.faceB - P.blank.s0) / P.ds));
  if (j1 - j0 < 2) return null;
  const len = P.faceB - P.faceA,
    dx = len / (j1 - j0 + 1),
    outline = turnedOutline(P.rmax.subarray(j0, j1 + 1), dx, { min: 0.05, tol: 0.006 });
  const X = (s) => s - P.faceA,
    on = (a, b) => outline.findIndex((q) => a > q.x0 + 1e-3 && b < q.x1 - 1e-3 && Math.abs(q.r0 - q.r1) < 2e-3);
  const radial = [];
  for (const h of P.holes.filter((q) => q.radial)) {
    const r = h.d / 2,
      x = X(h.s),
      seg = on(x - r, x + r);
    if (seg < 0) return null;
    const R = outline[seg].r0;
    if (r > R - 0.5) return null;
    const through = h.x < -R + 0.5;
    if (h.x >= Math.sqrt(R * R - r * r) - r * TIP) {
      if (h.x < R - 0.02) return null; // hrot ešte len vniká do obvodu
      continue;
    }
    radial.push({ kind: 'hole', seg, R, x, r, a: x - r, b: x + r, theta: h.theta, w: r, bottom: h.x, through });
  }
  for (const q of P.slots) {
    const r = q.d / 2,
      a = X(q.s0) - r,
      b = X(q.s1) + r,
      seg = on(a, b),
      w = r + (q.y1 - q.y0) / 2;
    if (seg < 0) return null;
    const R = outline[seg].r0;
    if (w > R - 0.5 || Math.abs(q.y0 + q.y1) > 0.01) return null;
    if (q.x >= R - 0.02) continue;
    if (q.x >= Math.sqrt(R * R - w * w)) return null; // plytká ploška bez bočných stien
    // stupne, ktoré ďalší prechod celé prekryl, zmiznú
    const lv = [];
    for (const l of [...(q.levels || [])].sort((m, n) => m.x - n.x)) {
      const last = lv.at(-1);
      if (!last || l.s0 < last.s0 - 0.05 || l.s1 > last.s1 + 0.05) lv.push(l);
    }
    if (!lv.length) lv.push(q);
    if (lv.at(-1).x >= Math.sqrt(R * R - w * w)) return null;
    lv.reverse();
    radial.push({
      kind: 'slot',
      seg,
      R,
      r,
      w,
      a,
      b,
      theta: q.theta,
      levels: lv.map((l) => ({ x: l.x, a: X(l.s0) - r, b: X(l.s1) + r })),
    });
  }
  radial.sort((p, q) => p.a - q.a);
  for (let i = 1; i < radial.length; i++) if (radial[i].a < radial[i - 1].b + 0.5) return null;
  const axial = [];
  for (const h of P.holes.filter((q) => !q.radial)) {
    const r = h.d / 2,
      lo = h.rho - r,
      hi = h.rho + r,
      mid = X((h.s0 + h.s1) / 2);
    // časť, cez ktorú diera vedie: susedné úseky vyššie než jej vonkajší okraj
    let i = outline.findIndex((q) => mid >= q.x0 - 1e-6 && mid <= q.x1 + 1e-6 && Math.min(q.r0, q.r1) > hi + 0.05);
    if (i < 0 || lo < 0.5) return null;
    let k = i;
    while (i > 0 && Math.min(outline[i - 1].r0, outline[i - 1].r1) > hi + 0.05) i--;
    while (k < outline.length - 1 && Math.min(outline[k + 1].r0, outline[k + 1].r1) > hi + 0.05) k++;
    const x0 = outline[i].x0,
      x1 = outline[k].x1,
      left = i ? outline[i - 1].r1 : 0,
      right = k < outline.length - 1 ? outline[k + 1].r0 : 0;
    if ((left > lo - 0.05 && h.dir < 0) || (right > lo - 0.05 && h.dir > 0)) return null;
    const tip = h.dir < 0 ? X(h.s1) : X(h.s0),
      through = h.exited || (h.dir < 0 ? tip >= x1 - 0.05 : tip <= x0 + 0.05);
    if (through && (left > lo - 0.05 || right > lo - 0.05)) return null;
    if (Math.abs(tip - (h.dir < 0 ? x0 : x1)) <= r * TIP + 0.05 && !through) return null;
    if (axial.some((q) => Math.hypot(q.y - h.rho * Math.cos(h.theta), q.z - h.rho * Math.sin(h.theta)) < q.r + r + 0.1))
      return null;
    if (radial.some((q) => q.a < x1 && q.b > x0)) return null;
    axial.push({ y: h.rho * Math.cos(h.theta), z: h.rho * Math.sin(h.theta), r, dir: h.dir, x0, x1, tip, through });
  }
  return { outline, radial, axial, len };
}

// obrys drážky / diery proti smeru hodín: [b (naprieč), a (pozdĺž), nb, na]
function contour(f, a = f.a, b = f.b, step = Math.PI / 24) {
  if (f.kind === 'hole')
    return Array.from({ length: 48 }, (_, i) => {
      const t = (i / 48) * TAU;
      return [f.r * Math.cos(t), f.x + f.r * Math.sin(t), Math.cos(t), Math.sin(t)];
    });
  const pts = [],
    e = f.w - f.r,
    n = Math.round(Math.PI / 2 / step);
  for (const [cb, ca, t0] of [
    [e, b - f.r, 0],
    [-e, b - f.r, 1],
    [-e, a + f.r, 2],
    [e, a + f.r, 3],
  ])
    for (let i = 0; i <= n; i++) {
      if (e < 1e-6 && t0 % 2 && !i) continue; // polkruh: štvrtiny sa stýkajú v jednom bode
      const t = ((t0 + i / n) * Math.PI) / 2;
      pts.push([cb + f.r * Math.cos(t), ca + f.r * Math.sin(t), Math.cos(t), Math.sin(t)]);
    }
  return pts;
}

// sieť { pos, nor, idx } v mierke scény (1 = 100 mm): os x = −(vzdialenosť od nuly polotovaru), 0° hore
export function shaftMesh(F, origin = 0) {
  const pos = [],
    nor = [],
    idx = [];
  // bod: x pozdĺž osi, y nahor, z k obsluhe (v mm); sieť je zrkadlená v osi x, preto sa poradie trojuholníkov otáča
  const vert = (x, y, z, nx, ny, nz) => {
    pos.push(-(x + origin) / 100, y / 100, z / 100);
    nor.push(-nx, ny, nz);
    return pos.length / 3 - 1;
  };
  const tri = (a, b, c) => {
    // orientácia podľa normál vrcholov
    const p = (i, k) => pos[i * 3 + k],
      u = [0, 1, 2].map((k) => p(b, k) - p(a, k)),
      v = [0, 1, 2].map((k) => p(c, k) - p(a, k));
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    let s = 0;
    for (const i of [a, b, c]) for (let k = 0; k < 3; k++) s += n[k] * nor[i * 3 + k];
    if (s >= 0) idx.push(a, b, c);
    else idx.push(a, c, b);
  };
  const quad = (a, b, c, d) => (tri(a, b, c), tri(a, c, d));
  const ang = (k) => (k / N) * TAU;
  // rovinná plocha kolmá na os s otvormi
  const cap = (x, up, R, r, holes) => {
    const ring = (q, cy, cz, n) =>
      Array.from(
        { length: n },
        (_, i) => new Vector2(cy + q * Math.cos((i / n) * TAU), cz + q * Math.sin((i / n) * TAU)),
      );
    const outer = ring(R, 0, 0, N),
      inner = [...(r > 0 ? [ring(r, 0, 0, N)] : []), ...holes.map((h) => ring(h.r, h.y, h.z, 48))];
    if (r > 0 && !holes.length) {
      const o = outer.map((p) => vert(x, p.x, p.y, up, 0, 0)),
        i = inner[0].map((p) => vert(x, p.x, p.y, up, 0, 0));
      for (let k = 0; k < N; k++) quad(o[k], o[(k + 1) % N], i[(k + 1) % N], i[k]);
      return;
    }
    const tris = ShapeUtils.triangulateShape(outer, inner),
      ids = [...outer, ...inner.flat()].map((p) => vert(x, p.x, p.y, up, 0, 0));
    for (const [a, b, c] of tris) tri(ids[a], ids[b], ids[c]);
  };
  const openAt = (x, side) =>
    F.axial.filter(
      (h) =>
        (Math.abs(h.x0 - x) < 1e-6 && side < 0 && (h.through || h.dir < 0)) ||
        (Math.abs(h.x1 - x) < 1e-6 && side > 0 && (h.through || h.dir > 0)),
    );
  const { outline } = F;
  outline.forEach((s, i) => {
    const prev = outline[i - 1],
      rl = prev ? prev.r1 : 0;
    if (s.r0 > rl + 1e-3) cap(s.x0, -1, s.r0, rl, openAt(s.x0, -1));
    else if (rl > s.r0 + 1e-3) cap(s.x0, 1, rl, s.r0, openAt(s.x0, 1));
    if (i === outline.length - 1) cap(s.x1, 1, s.r1, 0, openAt(s.x1, 1));
    const l = s.x1 - s.x0,
      slope = (s.r1 - s.r0) / l,
      q = Math.hypot(1, slope);
    const feats = F.radial.filter((f) => f.seg === i);
    const rows = [s.x0, s.x1],
      patches = [];
    for (const f of feats) {
      const m = Math.min(1, (f.a - s.x0) / 2, (s.x1 - f.b) / 2),
        a = f.a - m,
        b = f.b + m,
        half = Math.ceil((Math.asin(f.w / f.R) / TAU) * N + 0.3);
      rows.push(a, b);
      for (const side of f.through ? [0, 1] : [0]) {
        const th = f.theta + side * Math.PI,
          c = Math.round((th / TAU) * N);
        patches.push({ f, side, th, a, b, k0: c - half - 1, k1: c + half + 1 });
      }
    }
    rows.sort((a, b) => a - b);
    const at = rows.map((x) =>
      Array.from({ length: N }, (_, k) => {
        const r = s.r0 + slope * (x - s.x0),
          c = Math.cos(ang(k)),
          d = Math.sin(ang(k));
        return vert(x, r * c, r * d, -slope / q, c / q, d / q);
      }),
    );
    const mod = (k) => ((k % N) + N) % N;
    for (let j = 0; j + 1 < rows.length; j++)
      for (let k = 0; k < N; k++) {
        if (patches.some((p) => p.a <= rows[j] + 1e-9 && p.b >= rows[j + 1] - 1e-9 && mod(k - p.k0) < p.k1 - p.k0))
          continue;
        quad(at[j][k], at[j + 1][k], at[j + 1][(k + 1) % N], at[j][(k + 1) % N]);
      }
    for (const p of patches) {
      const { f } = p,
        ja = rows.indexOf(p.a),
        jb = rows.indexOf(p.b);
      const outer = [],
        ids = [];
      for (let k = p.k0; k <= p.k1; k++) (outer.push(new Vector2(ang(k), p.a / f.R)), ids.push(at[ja][mod(k)]));
      for (let k = p.k1; k >= p.k0; k--) (outer.push(new Vector2(ang(k), p.b / f.R)), ids.push(at[jb][mod(k)]));
      const pts = contour(f);
      const hole = pts.map(([b, a]) => {
        const t = p.th + (p.side ? -1 : 1) * Math.asin(b / f.R),
          c = Math.cos(t),
          d = Math.sin(t);
        ids.push(vert(a, f.R * c, f.R * d, 0, c, d));
        return new Vector2(t, a / f.R);
      });
      for (const [a, b, c] of ShapeUtils.triangulateShape(outer, [hole])) tri(ids[a], ids[b], ids[c]);
    }
    for (const f of feats) {
      const c = Math.cos(f.theta),
        d = Math.sin(f.theta);
      // (výška nad osou, naprieč, pozdĺž) → svet
      const put = (h, b, a, nh, nb, na) => vert(a, h * c - b * d, h * d + b * c, na, nh * c - nb * d, nh * d + nb * c);
      const wall = (pts, top, low) => {
        const u = pts.map(([b, a, nb, na]) => put(top(b), b, a, 0, -nb, -na)),
          v = pts.map(([b, a, nb, na]) => put(low(b), b, a, 0, -nb, -na));
        for (let k = 0; k < pts.length; k++) {
          const n = (k + 1) % pts.length;
          quad(u[k], v[k], v[n], u[n]);
        }
        return v;
      };
      const shell = (b) => Math.sqrt(Math.max(0, f.R * f.R - b * b));
      if (f.kind === 'hole') {
        const pts = contour(f),
          full = f.bottom + f.r * TIP;
        wall(pts, shell, f.through ? (b) => -shell(b) : () => full);
        if (!f.through) {
          const m = Math.hypot(1, TIP);
          const u = pts.map(([b, a, nb, na]) => put(full, b, a, 1 / m, (-nb * TIP) / m, (-na * TIP) / m)),
            o = pts.map(([, , nb, na]) => put(f.bottom, 0, f.x, 1 / m, (-nb * TIP) / m, (-na * TIP) / m));
          for (let k = 0; k < pts.length; k++) tri(u[k], o[k], u[(k + 1) % pts.length]);
        }
        continue;
      }
      f.levels.forEach((l, j) => {
        const up = f.levels[j - 1],
          down = f.levels[j + 1],
          pts = contour(f, l.a, l.b);
        wall(pts, up ? () => up.x : shell, () => l.x);
        const outer = pts.map(([b, a]) => new Vector2(b, a)),
          inner = down ? contour(f, down.a, down.b).map(([b, a]) => new Vector2(b, a)) : null,
          ids = [...outer, ...(inner || [])].map((p) => put(l.x, p.x, p.y, 1, 0, 0));
        for (const [a, b, e] of ShapeUtils.triangulateShape(outer, inner ? [inner] : [])) tri(ids[a], ids[b], ids[e]);
      });
    }
  });
  // steny dier v prírube
  for (const h of F.axial) {
    const from = h.dir < 0 ? h.x0 : h.x1,
      to = h.through ? (h.dir < 0 ? h.x1 : h.x0) : h.tip + h.dir * h.r * TIP,
      ring = (x, r, nx, nr) =>
        Array.from({ length: 48 }, (_, i) => {
          const c = Math.cos((i / 48) * TAU),
            d = Math.sin((i / 48) * TAU);
          return vert(x, h.y + r * c, h.z + r * d, nx, -nr * c, -nr * d);
        });
    const a = ring(from, h.r, 0, 1),
      b = ring(to, h.r, 0, 1);
    for (let k = 0; k < 48; k++) quad(a[k], b[k], b[(k + 1) % 48], a[(k + 1) % 48]);
    if (h.through) continue;
    const m = Math.hypot(1, TIP),
      u = ring(to, h.r, h.dir / m, TIP / m),
      o = ring(h.tip, 0, h.dir / m, TIP / m);
    for (let k = 0; k < 48; k++) tri(u[k], o[k], u[(k + 1) % 48]);
  }
  return { pos: new Float32Array(pos), nor: new Float32Array(nor), idx: new Uint32Array(idx) };
}

// Hraničný model { faces, edges, verts } pre exportExactStep: os obrobku je Z, nula na čele B.
export function shaftBrep(F) {
  if (F.radial.some((f) => f.kind === 'slot' && (f.levels.length > 1 || f.w - f.r > 1e-6))) return null;
  const M = turnedModel(F.outline);
  if (!M) return null;
  const { faces, edges, verts } = M;
  // šev valca nesmie prejsť cez drážku ani dieru: teleso sa v prípade potreby pootočí okolo osi
  const d0 = refDir([1, 0, 0]),
    seamAt = Math.atan2(d0[2], d0[1]);
  const gap = (o) =>
    Math.min(
      Infinity,
      ...F.radial.flatMap((f) =>
        (f.through ? [0, Math.PI] : [0]).map((p) => {
          const t = -f.theta + p + o - seamAt;
          return Math.abs(Math.atan2(Math.sin(t), Math.cos(t))) - Math.asin(f.w / f.R);
        }),
      ),
    );
  let turn = 0;
  if (gap(0) < 0.05) {
    const best = Array.from({ length: 24 }, (_, i) => (i * TAU) / 24).sort((a, b) => gap(b) - gap(a))[0];
    if (gap(best) < 0.02) return null;
    turn = best;
  }
  const at = (p) => verts.push(p) - 1,
    line = (a, b) => edges.push({ kind: 'line', a, b }) - 1,
    fwd = (e) => ({ e, same: true }),
    back = (e) => ({ e, same: false }),
    Z = [0, 0, 1];
  for (const h of F.axial) {
    // stred v súradniciach modelu; oproti obrazu je uhol opačný, aby teleso nebolo zrkadlové
    const c = Math.cos(turn),
      s = Math.sin(turn),
      cx = h.y * c + h.z * s,
      cy = h.y * s - h.z * c,
      x = refDir(Z);
    const circle = (z) => {
      const v = at([cx + x[0] * h.r, cy + x[1] * h.r, z - F.len]);
      return { v, z, e: edges.push({ kind: 'arc', a: v, b: v, c: [cx, cy, z - F.len], n: Z, r: h.r }) - 1 };
    };
    const lo = circle(h.through || h.dir < 0 ? h.x0 : h.tip + h.r * TIP),
      hi = circle(h.through || h.dir > 0 ? h.x1 : h.tip - h.r * TIP);
    const open = (r, up) => {
      const f = faces.find(
        (q) => q.type === 'plane' && q.ring && Math.abs(q.x - r.z) < 1e-6 && q.n[2] > 0 === up && q.ring[1] > h.r,
      );
      if (f) f.loops.push([up ? back(r.e) : fwd(r.e)]);
      return !!f;
    };
    if ((h.through || h.dir < 0) && !open(lo, false)) return null;
    if ((h.through || h.dir > 0) && !open(hi, true)) return null;
    const seam = line(hi.v, lo.v);
    faces.push({
      type: 'cylinder',
      axis: Z,
      c: [cx, cy, lo.z - F.len],
      r: h.r,
      k: 0,
      out: -1,
      loops: [[fwd(hi.e), fwd(seam), back(lo.e), back(seam)]],
    });
    if (h.through) continue;
    const end = h.dir < 0 ? hi : lo,
      tip = line(end.v, at([cx, cy, h.tip - F.len]));
    faces.push({
      type: 'cone',
      axis: Z,
      c: [cx, cy, end.z - F.len],
      r: h.r,
      k: h.dir / TIP,
      out: -1,
      loops: [[h.dir < 0 ? back(end.e) : fwd(end.e), fwd(tip), back(tip)]],
    });
  }
  for (const f of F.radial) {
    const main = faces.find((q) => q.type === 'cylinder' && q.span && f.a > q.span[0] && f.b < q.span[1]);
    if (!main) return null;
    const t = -f.theta + turn,
      U = [Math.cos(t), Math.sin(t), 0],
      V = [-Math.sin(t), Math.cos(t), 0];
    const P = (h, b, a) => [h * U[0] + b * V[0], h * U[1] + b * V[1], a - F.len],
      T = (h, b, a) => [h * U[0] + b * V[0], h * U[1] + b * V[1], a];
    // prienik valcovej steny (polomer r, stred cb, ca) s obvodom hriadeľa: body a dotyčnice
    const curve = (ca, t0, t1, side, va, vb) => {
      const n = Math.max(8, Math.ceil(Math.abs(t1 - t0) / (Math.PI / 12))),
        k = (t1 - t0) / n,
        p = [],
        g = [];
      for (let i = 0; i <= n; i++) {
        const w = t0 + i * k,
          b = f.r * Math.cos(w),
          h = side * Math.sqrt(f.R * f.R - b * b);
        p.push(P(h, b, ca + f.r * Math.sin(w)));
        g.push(T(((b * f.r * Math.sin(w)) / h) * k, -f.r * Math.sin(w) * k, f.r * Math.cos(w) * k));
      }
      const a = va ?? at(p[0]),
        b = vb ?? (Math.abs(Math.abs(t1 - t0) - TAU) < 1e-9 ? a : at(p[n]));
      return { e: edges.push({ kind: 'spline', a, b, p, t: g }) - 1, a, b };
    };
    if (f.kind === 'hole') {
      const x = refDir(U),
        t0 = Math.atan2(x[2], x[0] * V[0] + x[1] * V[1]),
        top = curve(f.x, t0, t0 + TAU, 1);
      main.loops.push([back(top.e)]);
      const wall = { type: 'cylinder', axis: U, c: P(0, 0, f.x), r: f.r, k: 0, out: -1 };
      if (f.through) {
        const low = curve(f.x, t0, t0 + TAU, -1),
          seam = line(top.a, low.a);
        main.loops.push([fwd(low.e)]);
        faces.push({ ...wall, loops: [[fwd(top.e), fwd(seam), back(low.e), back(seam)]] });
        continue;
      }
      const h = f.bottom + f.r * TIP,
        v = at(P(h, f.r * Math.cos(t0), f.x + f.r * Math.sin(t0))),
        low = edges.push({ kind: 'arc', a: v, b: v, c: P(h, 0, f.x), n: U, r: f.r }) - 1,
        seam = line(top.a, v),
        tip = line(v, at(P(f.bottom, 0, f.x)));
      faces.push(
        { ...wall, loops: [[fwd(top.e), fwd(seam), back(low), back(seam)]] },
        {
          type: 'cone',
          axis: U,
          c: P(h, 0, f.x),
          r: f.r,
          k: 1 / TIP,
          out: -1,
          loops: [[fwd(low), fwd(tip), back(tip)]],
        },
      );
      continue;
    }
    const x = f.levels[0].x,
      ends = [f.b - f.r, f.a + f.r], // stredy polkruhov
      h = Math.sqrt(f.R * f.R - f.r * f.r);
    const corner = [
      [f.r, ends[0]],
      [-f.r, ends[0]],
      [-f.r, ends[1]],
      [f.r, ends[1]],
    ];
    const up = corner.map(([b, a]) => at(P(h, b, a))),
      dn = corner.map(([b, a]) => at(P(x, b, a))),
      post = up.map((v, i) => line(v, dn[i]));
    const flat = ends[0] - ends[1] < 1e-6;
    if (flat) return null;
    const upper = [
        curve(ends[0], 0, Math.PI, 1, up[0], up[1]).e,
        line(up[1], up[2]),
        curve(ends[1], Math.PI, TAU, 1, up[2], up[3]).e,
        line(up[3], up[0]),
      ],
      lower = [
        edges.push({ kind: 'arc', a: dn[0], b: dn[1], c: P(x, 0, ends[0]), n: U, r: f.r }) - 1,
        line(dn[1], dn[2]),
        edges.push({ kind: 'arc', a: dn[2], b: dn[3], c: P(x, 0, ends[1]), n: U, r: f.r }) - 1,
        line(dn[3], dn[0]),
      ];
    main.loops.push([...upper].reverse().map(back));
    faces.push({ type: 'plane', n: U, o: P(x, 0, ends[0]), loops: [lower.map(fwd)] });
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4,
        loops = [[fwd(upper[i]), fwd(post[j]), back(lower[i]), back(post[i])]];
      if (i % 2) faces.push({ type: 'plane', n: V.map((q) => (i === 1 ? q : -q)), o: verts[up[i]], loops });
      else faces.push({ type: 'cylinder', axis: U, c: P(0, 0, ends[i / 2]), r: f.r, k: 0, out: -1, loops });
    }
  }
  return M;
}
