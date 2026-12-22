// Sústružený obrobok: z polomerov po tenkých úsekoch zostaví presný obrys (valce, kužele, osadenia), závit ako
// skutočnú skrutkovicu a hraničný model pre STEP (exportExactStep). Bez three.js; rozmery v ľubovoľných jednotkách,
// tolerancia je v mm. Testované v tests/turned.test.js.
import { segments, threadSleeve } from './thread';
import { refDir } from './surfaceBrep';

const TAN30 = Math.tan(Math.PI / 6);

// obrys [{ x0, x1, r0, r1 }] z polomerov prof úsekov dĺžky dx (mm); skok strmší ako 72° je osadenie
export function turnedOutline(prof, dx, { tol = 0.004, steep = 3, min = 0 } = {}) {
  const out = [],
    n = prof.length;
  let a = 0;
  while (a < n) {
    let b = a;
    while (
      b + 1 < n &&
      Math.abs(prof[b + 1] - prof[b]) <= Math.max(steep * dx, tol) &&
      prof[b + 1] > min === prof[b] > min
    )
      b++;
    if (prof[a] > min) {
      // plynulý úsek a – b sa nahradí najmenším počtom priamok v tolerancii (stredy úsekov ležia na obryse)
      const run = [];
      let s = a;
      while (s < b) {
        // sklon ostáva v klinu, ktorým prejdú všetky doterajšie body
        let lo = -Infinity,
          hi = Infinity,
          e = s + 1,
          k = s + 1;
        for (; k <= b; k++) {
          const d = k - s,
            m = (prof[k] - prof[s]) / d;
          if (m >= lo - 1e-9 && m <= hi + 1e-9) e = k;
          lo = Math.max(lo, (prof[k] - prof[s] - tol) / d);
          hi = Math.min(hi, (prof[k] - prof[s] + tol) / d);
          if (lo > hi) break;
        }
        run.push([s, e]);
        s = e;
      }
      if (!run.length) run.push([a, a]);
      // roh medzi dvoma stredmi úsekov: krátka spojka zmizne, susedia sa predĺžia do priesečníka
      for (let i = run.length - 2; i > 0; i--)
        if (run[i][1] - run[i][0] === 1 && run[i - 1][1] - run[i - 1][0] > 1 && run[i + 1][1] - run[i + 1][0] > 1)
          run.splice(i, 1);
      run.forEach(([p, q], i) => {
        const m = q > p ? (prof[q] - prof[p]) / (q - p) : 0,
          flat = Math.abs(prof[q] - prof[p]) < tol,
          r = (k) => (flat ? prof[p] : prof[p] + m * (k - p));
        const p0 = i ? p : p - 0.5,
          q0 = i < run.length - 1 ? q : q + 0.5;
        out.push({ x0: (p0 + 0.5) * dx, x1: (q0 + 0.5) * dx, r0: r(p0), r1: r(q0) });
      });
    }
    a = b + 1;
  }
  // roh medzi rovnou časťou a šikmou plochou leží v ich priesečníku, nie v strede úseku
  for (let i = 0; i + 1 < out.length; i++) {
    const p = out[i],
      q = out[i + 1];
    if (q.x0 - p.x1 > dx * 1.001 || Math.abs(p.r1 - q.r0) > steep * dx + 2 * tol) continue;
    const joined = Math.abs(p.x1 - q.x0) < 1e-9;
    if (joined && Math.abs(p.r1 - q.r0) > 2 * tol) continue; // osadenie
    const mp = (p.r1 - p.r0) / (p.x1 - p.x0),
      mq = (q.r1 - q.r0) / (q.x1 - q.x0),
      x = (q.r0 - p.r1 + mp * p.x1 - mq * q.x0) / (mp - mq);
    if (Math.abs(mp - mq) > 1e-3 && Math.abs(x - (p.x1 + q.x0) / 2) <= dx && x > p.x0 && x < q.x1) {
      p.r1 += mp * (x - p.x1);
      p.x1 = x;
    }
    q.x0 = p.x1;
    q.r0 = p.r1;
  }
  return out;
}

// polomer obrysu v mieste x (na osadení väčší z oboch)
export const outlineAt = (outline, x) => {
  let r = 0;
  for (const s of outline)
    if (x >= s.x0 - 1e-9 && x <= s.x1 + 1e-9)
      r = Math.max(r, s.r0 + ((s.r1 - s.r0) * (x - s.x0)) / Math.max(1e-9, s.x1 - s.x0));
  return r;
};

// súvislé závity: { x0, x1, p, r (najväčší polomer), core (polomer dna), even } – even = rovnako hlboký po celej dĺžke
export function threadZones(prof, thr, pit, dx) {
  const zones = [];
  for (let a = 0; a < thr.length; a++) {
    if (!(thr[a] > 0.001)) continue;
    let b = a;
    while (b + 1 < thr.length && thr[b + 1] > 0.001) b++;
    let r = 0,
      core = Infinity,
      p = 0,
      even = true;
    for (let k = a; k <= b; k++) {
      r = Math.max(r, prof[k]);
      core = Math.min(core, prof[k] - thr[k]);
      p = pit[k] || p;
    }
    let off = 0;
    for (let k = a; k <= b; k++) {
      if (Math.abs(prof[k] - thr[k] - core) > 0.02) off++;
      if (pit[k] && Math.abs(pit[k] - p) > 1e-4) even = false;
    }
    zones.push({ x0: a * dx, x1: (b + 1) * dx, a, b, p, r, core, even: even && off * dx < 0.5 * p && p > 0 });
    a = b;
  }
  return zones;
}

// Plášť závitu na osi X. phase = poloha stredu drážky v osi pri uhle 0 (od osi z k −y), aby sedel s rezaním na stroji.
export function externalThread(zone, outline, phase = zone.p / 2) {
  const { p, core } = zone,
    flat = 1 / 6,
    deepest = ((1 - flat) / (2 * TAN30)) * p, // pri hlbšej drážke sa stretnú boky a vrchol sa zreže
    r1 = Math.min(zone.r, core + deepest * 0.999),
    a = [1, 0, 0],
    x = refDir(a),
    y = [0, -x[2], x[1]],
    alpha = Math.atan2(y[2], x[2]), // uhol osi z od referenčného smeru
    shift = phase - (p * flat) / 2 - (p * alpha) / (2 * Math.PI);
  return threadSleeve({
    o: [shift, 0, 0],
    a,
    p,
    r0: core,
    r1,
    z0: zone.x0 - shift,
    z1: zone.x1 - shift,
    limit: (s) => [core, Math.max(core, outlineAt(outline, s + shift))],
    n: segments(zone.r),
  });
}

// Hraničný model { faces, edges, verts } pre exportExactStep. hex = polomer opísanej kružnice šesťhrannej tyče.
// Os obrobku je Z, nula na voľnom čele. Vráti null, ak sa tvar nedá zostaviť.
export function turnedModel(outline, zones = [], { hex = 0 } = {}) {
  if (!outline.length || zones.some((z) => !z.even)) return null;
  const end = outline[outline.length - 1].x1,
    faces = [],
    edges = [],
    verts = [],
    Z = [0, 0, 1];
  const at = (x, y, z) => verts.push([y, z, x - end]) - 1;
  const inner = hex * Math.cos(Math.PI / 6),
    d = refDir([1, 0, 0]).slice(1); // začiatok každej kružnice leží oproti prvému bodu závitu
  // obvod: kružnica alebo mnohouholník; loop = orientované hrany proti smeru hodín pri pohľade proti osi Z
  const circle = (x, r) => {
    const v = verts.push([d[0] * r, d[1] * r, x - end]) - 1,
      e = edges.push({ kind: 'arc', a: v, b: v, c: [0, 0, x - end], n: Z, r }) - 1;
    return { x, r, rOut: r, loop: [{ e, same: true }], v };
  };
  const polygon = (x, r, rOut, vs) => ({
    x,
    r,
    rOut,
    vs,
    loop: vs.map((a, i) => ({ e: edges.push({ kind: 'line', a, b: vs[(i + 1) % vs.length] }) - 1, same: true })),
  });
  // závit končí v úseku, kde sa skosenie dostane na jeho dno – kužeľ sa tam napojí s presnosťou jedného úseku
  const touches = (p, r, thread) => Math.abs(p.rOut - r) < (p.vs || thread ? 0.03 : 1e-3);
  const reversed = (loop) => [...loop].reverse().map((q) => ({ e: q.e, same: !q.same }));
  const plane = (x, up, outer, hole) => {
    const loops = [up ? outer.loop : reversed(outer.loop)];
    if (hole) loops.push(up ? reversed(hole.loop) : hole.loop);
    faces.push({
      type: 'plane',
      n: [0, 0, up ? 1 : -1],
      o: [0, 0, x - end],
      loops,
      x,
      ring: [hole?.rOut || 0, outer.r],
    });
  };
  // časti obrysu; v mieste závitu ich nahradí závit
  const parts = [];
  for (const s of outline) {
    const isHex = hex && Math.min(s.r0, s.r1) > hex - 0.01;
    if (hex && !isHex && Math.max(s.r0, s.r1) > inner + 0.01) return null; // čiastočne osústružené hrany šesťhranu
    let from = s.x0;
    for (const z of zones) {
      const a = Math.max(from, z.x0),
        b = Math.min(s.x1, z.x1);
      if (b - a < 1e-6) continue;
      if (a - from > 1e-6) parts.push({ s, x0: from, x1: a, hex: isHex });
      if (parts.at(-1)?.zone !== z) parts.push({ zone: z, x0: z.x0, x1: z.x1 });
      from = b;
    }
    if (s.x1 - from > 1e-6) parts.push({ s, x0: from, x1: s.x1, hex: isHex });
  }
  const rAt = (s, x) => s.r0 + ((s.r1 - s.r0) * (x - s.x0)) / (s.x1 - s.x0);
  let left = null; // obvod na pravom konci predošlej časti
  const join = (ring) => {
    // pripojí ľavý obvod novej časti; rovnaké kružnice sa zdieľajú
    if (!left) plane(ring.x, false, ring);
    else if (left.hex || !touches(left, ring.rOut, ring.vs)) {
      const big = left.rOut > ring.rOut ? left : ring,
        small = big === left ? ring : left;
      plane(ring.x, big === left, big, small);
    } else if (ring.vs && left.v !== undefined) {
      // hladká plocha prechádza priamo do závitu: jej kružnicu nahradí okraj závitu
      const old = left.loop[0].e;
      for (const f of faces)
        f.loops = f.loops.map((l) => l.flatMap((h) => (h.e !== old ? [h] : h.same ? ring.loop : reversed(ring.loop))));
      for (const e of edges) {
        if (e.a === left.v) e.a = ring.vs[0];
        if (e.b === left.v) e.b = ring.vs[0];
      }
    }
  };
  for (const q of parts) {
    if (q.zone) {
      const s = externalThread(q.zone, outline),
        id = s.points.map(([x, y, z]) => at(x, y, z)),
        side = new Map(),
        n = s.n;
      const rim = (k, x) => {
        // body okraja idú kladným smerom okolo osi x; (y, z) → (x, y) zachová orientáciu
        const ring = polygon(
          x,
          q.zone.core,
          q.zone.core,
          s.rims[k].map((i) => id[i]),
        );
        ring.loop.forEach((h, j) => {
          const a = ring.vs[j],
            b = ring.vs[(j + 1) % n];
          side.set(`${a},${b}`, h);
          side.set(`${b},${a}`, { e: h.e, same: false });
        });
        return ring;
      };
      const r0 = rim(0, q.x0),
        r1 = rim(1, q.x1);
      join(r0);
      for (const poly of s.polys) {
        const v = poly.map((i) => id[i]),
          c = verts[v[0]],
          m = [0, 0, 0];
        for (let i = 1; i + 1 < v.length; i++) {
          const a = verts[v[i]].map((w, k) => w - c[k]),
            b = verts[v[i + 1]].map((w, k) => w - c[k]);
          m[0] += a[1] * b[2] - a[2] * b[1];
          m[1] += a[2] * b[0] - a[0] * b[2];
          m[2] += a[0] * b[1] - a[1] * b[0];
        }
        const l = Math.hypot(...m) || 1;
        faces.push({
          type: 'plane',
          n: m.map((w) => w / l),
          o: c,
          at: v[0],
          loops: [
            v.map((a, i) => {
              const b = v[(i + 1) % v.length],
                key = `${a},${b}`;
              if (!side.has(key)) {
                const e = edges.push({ kind: 'line', a, b }) - 1;
                side.set(key, { e, same: true });
                side.set(`${b},${a}`, { e, same: false });
              }
              return side.get(key);
            }),
          ],
        });
      }
      left = r1;
      continue;
    }
    if (q.hex) {
      const ring = (x) =>
        polygon(
          x,
          inner,
          hex,
          Array.from({ length: 6 }, (_, i) => {
            const t = (i * Math.PI) / 3;
            return at(x, hex * Math.cos(t), hex * Math.sin(t));
          }),
        );
      const a = ring(q.x0),
        b = ring(q.x1);
      join(a);
      const up = a.vs.map((v, i) => edges.push({ kind: 'line', a: v, b: b.vs[i] }) - 1);
      for (let i = 0; i < 6; i++) {
        const j = (i + 1) % 6,
          t = ((i + 0.5) * Math.PI) / 3;
        faces.push({
          type: 'plane',
          n: [Math.cos(t), Math.sin(t), 0],
          o: verts[a.vs[i]],
          loops: [[a.loop[i], { e: up[j], same: true }, { e: b.loop[i].e, same: false }, { e: up[i], same: false }]],
        });
      }
      left = { ...b, hex: true };
      continue;
    }
    const ra = rAt(q.s, q.x0),
      rb = rAt(q.s, q.x1);
    let a = left && !left.hex && touches(left, ra) ? { v: left.vs?.[0], ...left } : null;
    if (!a) {
      a = circle(q.x0, ra);
      join(a);
    }
    const b = circle(q.x1, rb),
      seam = edges.push({ kind: 'line', a: a.v, b: b.v }) - 1,
      k = (rb - a.r) / (q.x1 - q.x0),
      cone = Math.abs(rb - a.r) > 1e-3;
    faces.push({
      type: cone ? 'cone' : 'cylinder',
      axis: Z,
      c: [0, 0, q.x0 - end],
      r: a.r,
      k: cone ? k : 0,
      out: 1,
      span: [q.x0, q.x1],
      loops: [[...a.loop, { e: seam, same: true }, ...reversed(b.loop), { e: seam, same: false }]],
    });
    left = b;
  }
  if (!left) return null;
  plane(left.x, true, left);
  return { faces, edges, verts };
}
