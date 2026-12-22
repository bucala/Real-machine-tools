// Rozpoznanie plôch na trojuholníkovej sieti: z trojuholníkov zostaví hraničný model (B-rep) pre STEP.
//   1. trojuholníky v jednej rovine → jedna rovinná plocha s vonkajším obrysom a otvormi,
//   2. pás medzi dvoma súosými kružnicami → pravá valcová alebo kužeľová plocha (diery, čapy, zrazenia),
//   3. zvyšok (tvarové plochy, závity) ostáva z malých rovinných plôšok.
// Bez three.js; všetky rozmery v mm. Testované v tests/step.test.js a tests/surfaceBrep.test.js.

const TOL_PLANE = 0.003, // mm – odchýlka bodu od roviny spojenej plochy
  TOL_CIRCLE = 0.03, // mm – odchýlka bodu od kružnice / valca / kužeľa
  TOL_RADIUS = 0.01, // mm – menší rozdiel polomerov = valec
  MIN_ARC = 10; // najmenej hrán, aby mnohouholník mohol byť kružnicou

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a) => {
  const l = Math.hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};
const along = (p, d, t) => [p[0] + d[0] * t, p[1] + d[1] * t, p[2] + d[2] * t];
const perpendicular = (n) => {
  const a = Math.abs(n[0]) < 0.8 ? [1, 0, 0] : [0, 1, 0];
  return norm(sub(a, along([0, 0, 0], n, dot(a, n))));
};

// kružnica preložená bodmi v rovine s normálou n (najmenšie štvorce); null, ak body kružnicu netvoria
function fitCircle(all, n) {
  // body na tetive (vznikli delením hrany pri odčítaní telies) by zmenšili polomer
  const pts = all.filter((p, i) => {
    const a = norm(sub(p, all[(i + all.length - 1) % all.length])),
      b = norm(sub(all[(i + 1) % all.length], p));
    return Math.hypot(...cross(a, b)) > 1 / all.length;
  });
  if (pts.length < MIN_ARC) return null;
  const o = [0, 1, 2].map((k) => pts.reduce((s, p) => s + p[k], 0) / pts.length),
    u = perpendicular(n),
    v = cross(n, u);
  let sxx = 0,
    sxy = 0,
    syy = 0,
    sxz = 0,
    syz = 0,
    sz = 0,
    sx = 0,
    sy = 0;
  const uv = pts.map((p) => {
    const d = sub(p, o),
      x = dot(d, u),
      y = dot(d, v),
      z = x * x + y * y;
    sxx += x * x;
    sxy += x * y;
    syy += y * y;
    sxz += x * z;
    syz += y * z;
    sz += z;
    sx += x;
    sy += y;
    return [x, y];
  });
  const m = pts.length,
    a11 = sxx - (sx * sx) / m,
    a12 = sxy - (sx * sy) / m,
    a22 = syy - (sy * sy) / m,
    b1 = (sxz - (sx * sz) / m) / 2,
    b2 = (syz - (sy * sz) / m) / 2,
    det = a11 * a22 - a12 * a12;
  if (!(Math.abs(det) > 1e-9)) return null;
  const cx = (b1 * a22 - b2 * a12) / det,
    cy = (b2 * a11 - b1 * a12) / det;
  const rs = uv.map(([x, y]) => Math.hypot(x - cx, y - cy)),
    r = rs.reduce((s, q) => s + q, 0) / m;
  if (rs.some((q) => Math.abs(q - r) > TOL_CIRCLE)) return null;
  const an = uv.map(([x, y]) => Math.atan2(y - cy, x - cx)).sort((p, q) => p - q);
  let widest = 0;
  for (let i = 0; i < m; i++) widest = Math.max(widest, i ? an[i] - an[i - 1] : an[0] + 2 * Math.PI - an[m - 1]);
  if (widest > 0.7) return null;
  // sag = o koľko sú body na tetive mnohouholníka bližšie k osi
  return { c: along(along(o, u, cx), v, cy), r, n, sag: r * (1 - Math.cos(widest / 2)) };
}

// points: [[x, y, z]…] zvarené body, tris: [[a, b, c]…] trojuholníky orientované von z materiálu
// plain = true: bez spájania (každý trojuholník je samostatná plocha)
export function buildBrep(points, tris, { plain = false } = {}) {
  const nt = tris.length;
  const normal = new Array(nt),
    area = new Float64Array(nt);
  tris.forEach(([a, b, c], t) => {
    const g = cross(sub(points[b], points[a]), sub(points[c], points[a])),
      l = Math.hypot(...g);
    area[t] = l / 2;
    normal[t] = l > 1e-12 ? [g[0] / l, g[1] / l, g[2] / l] : [0, 0, 0];
  });
  // ihlové trojuholníky nemajú spoľahlivú normálu – pripájajú sa k susedovi podľa polohy bodov
  const sliver = (t) => {
    const [a, b, c] = tris[t],
      l = Math.max(
        Math.hypot(...sub(points[a], points[b])),
        Math.hypot(...sub(points[b], points[c])),
        Math.hypot(...sub(points[c], points[a])),
      );
    return area[t] < l * TOL_PLANE;
  };
  // susedia cez hrany: polohrana h = 3·t + i vedie z tris[t][i] do tris[t][i + 1]
  const from = (h) => tris[(h / 3) | 0][h % 3],
    to = (h) => tris[(h / 3) | 0][((h % 3) + 1) % 3],
    next = (h) => (h % 3 === 2 ? h - 2 : h + 1);
  const twin = new Int32Array(nt * 3).fill(-1),
    byEdge = new Map();
  for (let h = 0; h < nt * 3; h++) {
    const key = `${to(h)},${from(h)}`,
      list = byEdge.get(key);
    if (list && list.length) {
      const g = list.pop();
      twin[h] = g;
      twin[g] = h;
    } else {
      const own = `${from(h)},${to(h)}`;
      if (byEdge.has(own)) byEdge.get(own).push(h);
      else byEdge.set(own, [h]);
    }
  }
  // súvislé telesá a ich uzavretosť
  const comp = new Int32Array(nt).fill(-1),
    closed = [];
  for (let s = 0; s < nt; s++) {
    if (comp[s] >= 0) continue;
    const id = closed.length,
      stack = [s];
    closed.push(true);
    comp[s] = id;
    while (stack.length) {
      const t = stack.pop();
      for (let i = 0; i < 3; i++) {
        const g = twin[t * 3 + i];
        if (g < 0) closed[id] = false;
        else if (comp[(g / 3) | 0] < 0) {
          comp[(g / 3) | 0] = id;
          stack.push((g / 3) | 0);
        }
      }
    }
  }

  // ---------- 1. roviny ----------
  const region = new Int32Array(nt).fill(-1),
    planes = [];
  const order = Array.from({ length: nt }, (_, t) => t).sort((a, b) => area[b] - area[a]);
  for (const s of order) {
    if (region[s] >= 0) continue;
    const axis = normal[s].findIndex((q) => Math.abs(q) > 0.9999995),
      n = axis < 0 ? normal[s] : [0, 1, 2].map((q) => (q === axis ? Math.sign(normal[s][q]) : 0)),
      o = points[tris[s][0]],
      id = planes.length,
      stack = [s];
    planes.push({ n, o });
    region[s] = id;
    if (plain || !(area[s] > 0)) continue;
    while (stack.length) {
      const t = stack.pop();
      for (let i = 0; i < 3; i++) {
        const g = twin[t * 3 + i];
        if (g < 0) continue;
        const q = (g / 3) | 0;
        if (region[q] >= 0) continue;
        const sl = sliver(q);
        if (!sl && dot(normal[q], n) < 0.9999) continue;
        if (tris[q].some((v) => Math.abs(dot(sub(points[v], o), n)) > TOL_PLANE)) continue;
        region[q] = id;
        stack.push(q);
      }
    }
  }
  // hranica oblasti ako uzavreté slučky polohrán (správne aj pri dotyku v jednom bode)
  const isEdge = (h) => twin[h] < 0 || region[(twin[h] / 3) | 0] !== region[(h / 3) | 0];
  const nextBoundary = (h) => {
    let g = next(h),
      guard = 0;
    while (!isEdge(g) && guard++ < 1e5) g = next(twin[g]);
    return g;
  };
  const collectLoops = () => {
    const loops = new Map(),
      seen = new Uint8Array(nt * 3);
    for (let h = 0; h < nt * 3; h++) {
      if (seen[h] || !isEdge(h)) continue;
      const loop = [];
      let g = h;
      while (!seen[g]) {
        seen[g] = 1;
        loop.push(g);
        g = nextBoundary(g);
      }
      const r = region[(h / 3) | 0];
      if (loops.has(r)) loops.get(r).push(loop);
      else loops.set(r, [loop]);
    }
    return loops;
  };

  // ---------- 2. valce a kužele ----------
  const circles = new Map(); // najmenšia hrana slučky → kružnica
  const edgeKey = (h) => (twin[h] < 0 ? h : Math.min(h, twin[h]));
  const loopKey = (loop) => loop.reduce((m, h) => Math.min(m, edgeKey(h)), Infinity);
  const bands = new Map(); // oblasť → { c1, c2 | apex, … }
  const saved = region.slice();
  const loops0 = plain ? new Map() : collectLoops();
  const queue = [];
  for (const [r, ls] of loops0)
    for (const loop of ls) {
      if (loop.length < MIN_ARC) continue;
      const circle = fitCircle(
        loop.map((h) => points[from(h)]),
        planes[r].n,
      );
      if (circle) {
        circle.planar = r;
        circle.edges = new Set(loop.map(edgeKey));
        circles.set(loopKey(loop), circle);
        queue.push({ circle, start: loop.map((h) => twin[h]).filter((h) => h >= 0) });
      }
    }
  while (queue.length) {
    const { circle, start } = queue.pop();
    if (!start.length || start.some((h) => bands.has(region[(h / 3) | 0]))) continue;
    const { c, n, r } = circle;
    const rel = (v) => {
      const d = sub(points[v], c),
        h = dot(d, n);
      return [h, Math.hypot(d[0] - h * n[0], d[1] - h * n[1], d[2] - h * n[2])];
    };
    // sklon plochy z bodov, ktoré nadväzujú na kružnicu
    const onCircle = new Set();
    start.forEach((h) => (onCircle.add(from(h)), onCircle.add(to(h))));
    let shh = 0,
      shr = 0;
    for (const h of start) {
      const v = to(next(h));
      if (onCircle.has(v)) continue;
      const [a, b] = rel(v);
      shh += a * a;
      shr += a * (b - r);
    }
    if (shh < 1e-6) continue;
    const k = shr / shh;
    if (Math.abs(k) > 12) continue; // takmer rovina
    const fits = (v) => {
      const [a, b] = rel(v);
      const d = (b - (r + k * a)) / Math.sqrt(1 + k * k);
      return d < TOL_CIRCLE && d > -TOL_CIRCLE - circle.sag * 1.05;
    };
    const inside = new Set(),
      stack = [];
    const push = (h) => {
      const t = (h / 3) | 0;
      if (inside.has(t) || bands.has(region[t]) || !tris[t].every(fits)) return;
      if (!sliver(t)) {
        // normála plôšky musí smerovať kolmo na plášť
        const g = [0, 1, 2].map((q) => (points[tris[t][0]][q] + points[tris[t][1]][q] + points[tris[t][2]][q]) / 3),
          d = sub(g, c),
          a = dot(d, n),
          rad = norm([d[0] - a * n[0], d[1] - a * n[1], d[2] - a * n[2]]),
          m = norm([rad[0] - k * n[0], rad[1] - k * n[1], rad[2] - k * n[2]]);
        if (Math.abs(dot(m, normal[t])) < 0.85) return;
      }
      inside.add(t);
      stack.push(t);
    };
    start.forEach(push);
    while (stack.length) {
      const t = stack.pop();
      for (let i = 0; i < 3; i++) {
        const h = t * 3 + i;
        if (twin[h] >= 0 && !circle.edges.has(edgeKey(h))) push(twin[h]);
      }
    }
    if (start.some((h) => !inside.has((h / 3) | 0))) continue;
    // hranica pásu: pôvodná kružnica a najviac jedna ďalšia
    const id = planes.length,
      before = [...inside].map((t) => [t, region[t]]);
    planes.push({ n, o: c });
    inside.forEach((t) => (region[t] = id));
    const undo = () => before.forEach(([t, q]) => (region[t] = q));
    const rim = [];
    let open = false;
    for (const t of inside)
      for (let i = 0; i < 3; i++) {
        const h = t * 3 + i;
        if (twin[h] < 0) open = true;
        else if (isEdge(h) && !circle.edges.has(edgeKey(h))) rim.push(h);
      }
    if (open) {
      undo();
      continue;
    }
    const outSign = (() => {
      const t = [...inside].find((q) => !sliver(q));
      if (t === undefined) return 0;
      const d = sub(points[tris[t][0]], c),
        a = dot(d, n);
      return Math.sign(dot(normal[t], [d[0] - a * n[0], d[1] - a * n[1], d[2] - a * n[2]])) || 0;
    })();
    const apexR = r + k * (rim.length ? rel(from(rim[0]))[0] : 0);
    if (!rim.length) {
      // kužeľ uzavretý do hrotu (dno vŕtanej diery)
      const h = -r / k;
      let far = 0;
      inside.forEach((t) => tris[t].forEach((v) => (far = Math.abs(rel(v)[0]) > Math.abs(far) ? rel(v)[0] : far)));
      if (!outSign || Math.abs(far - h) > 0.1) {
        undo();
        continue;
      }
      bands.set(id, { c1: circle, c2: null, apex: along(c, n, h), h, k, out: outSign, tris: before });
      continue;
    }
    const h2 = rel(from(rim[0]))[0];
    const loop2 = [rim[0]];
    for (let g = nextBoundary(rim[0]); g !== rim[0] && loop2.length <= rim.length; g = nextBoundary(g)) loop2.push(g);
    if (
      !outSign ||
      loop2.length !== rim.length ||
      rim.length < MIN_ARC ||
      apexR < 0.05 ||
      rim.some((h) => Math.abs(rel(from(h))[0] - h2) > TOL_CIRCLE)
    ) {
      undo();
      continue;
    }
    const key = loopKey(loop2);
    let c2 = circles.get(key);
    if (!c2) {
      c2 = { c: along(c, n, h2), r: Math.abs(k * h2) < TOL_RADIUS ? r : r + k * h2, n, sag: circle.sag, planar: -1 };
      c2.edges = new Set(loop2.map(edgeKey));
      circles.set(key, c2);
      queue.push({ circle: c2, start: loop2.map((h) => twin[h]).filter((h) => h >= 0) });
    } else {
      // obe kružnice musia ležať presne na jednej osi
      const d = sub(c2.c, c),
        a = dot(d, n),
        off = Math.hypot(...sub(d, along([0, 0, 0], n, a)));
      if (off > (c2.pinned ? 0.002 : TOL_CIRCLE) || Math.abs(dot(c2.n, n)) < (c2.pinned ? 0.9999999 : 0.9999)) {
        undo();
        continue;
      }
      if (!c2.pinned) {
        c2.c = along(c, n, a);
        c2.n = n;
        if (Math.abs(c2.r - r) < TOL_RADIUS) c2.r = r;
      }
    }
    circle.pinned = c2.pinned = true;
    bands.set(id, { c1: circle, c2, h: dot(sub(c2.c, c), n), k, out: outSign, tris: before });
  }
  // kružnica zostane kružnicou, len ak ju tak chápu plochy na oboch stranách
  const drop = (id) => {
    bands.get(id).tris.forEach(([t]) => (region[t] = saved[t]));
    bands.delete(id);
  };
  for (let changed = true; changed; ) {
    changed = false;
    for (const circle of circles.values()) {
      const users = [...bands].filter(([, b]) => b.c1 === circle || b.c2 === circle);
      let sides = users.length;
      if (circle.planar < 0) {
        // druhá strana môže byť celá rovinná plocha, ktorej slučka je práve táto kružnica
        const rs = new Set();
        for (const e of circle.edges)
          for (const h of [e, twin[e]]) if (!bands.has(region[(h / 3) | 0])) rs.add(region[(h / 3) | 0]);
        if (rs.size === 1 && sides === 1) sides = 2;
      } else if (sides < 2) sides++;
      circle.ok = sides >= 2 && users.length > 0;
      if (!circle.ok && users.length) {
        users.forEach(([id]) => drop(id));
        changed = true;
      }
    }
  }

  // ---------- 3. hrany a slučky ----------
  const loops = collectLoops();
  const circleOf = new Map();
  for (const circle of circles.values()) if (circle.ok) circle.edges.forEach((e) => circleOf.set(e, circle));
  // uzly: body, v ktorých sa stretáva iný počet hraničných hrán než dve
  const degree = new Map(),
    edgeEnds = new Map();
  for (const ls of loops.values())
    for (const loop of ls)
      for (const h of loop) {
        const e = edgeKey(h);
        if (circleOf.has(e) || edgeEnds.has(e)) continue;
        edgeEnds.set(e, [from(h), to(h)]);
        for (const v of [from(h), to(h)]) degree.set(v, (degree.get(v) || []).concat(e));
      }
  const chainOf = new Map(),
    chains = [];
  const simplify = (vs) => {
    // lomená čiara bez zbytočných bodov na priamke
    const keep = new Uint8Array(vs.length);
    keep[0] = keep[vs.length - 1] = 1;
    const st = [[0, vs.length - 1]];
    while (st.length) {
      const [a, b] = st.pop();
      if (b - a < 2) continue;
      const p = points[vs[a]],
        d = sub(points[vs[b]], p),
        l = Math.hypot(...d),
        e = l > 1e-9 ? norm(d) : null;
      let best = -1,
        far = TOL_PLANE * 0.6;
      for (let i = a + 1; i < b; i++) {
        const q = sub(points[vs[i]], p),
          dist = e ? Math.hypot(...sub(q, along([0, 0, 0], e, dot(q, e)))) : Math.hypot(...q);
        if (dist > far) {
          far = dist;
          best = i;
        }
      }
      if (best > 0) {
        keep[best] = 1;
        st.push([a, best], [best, b]);
      }
    }
    return vs.filter((_, i) => keep[i]);
  };
  const walk = (e0, v0) => {
    const es = [e0],
      vs = [v0];
    let e = e0,
      v = v0;
    for (;;) {
      const [a, b] = edgeEnds.get(e);
      v = a === v ? b : a;
      vs.push(v);
      if (v === v0 || degree.get(v).length !== 2) break;
      const nx = degree.get(v).find((q) => q !== e);
      if (nx === undefined || chainOf.has(nx) || es.includes(nx, Math.max(0, es.length - 2))) break;
      e = nx;
      es.push(e);
    }
    const id = chains.length;
    es.forEach((q, i) => chainOf.set(q, { id, i }));
    chains.push({ vs: simplify(vs), n: es.length, first: vs[0], es });
  };
  for (const [v, es] of degree) if (es.length !== 2) for (const e of es) if (!chainOf.has(e)) walk(e, v);
  for (const [e, [v]] of edgeEnds) if (!chainOf.has(e)) walk(e, v);

  // ---------- 4. výstup ----------
  const faces = [];
  const loopArea = (vs, n) => {
    let s = [0, 0, 0];
    for (let i = 1; i + 1 < vs.length; i++) {
      const g = cross(sub(points[vs[i]], points[vs[0]]), sub(points[vs[i + 1]], points[vs[0]]));
      s = [s[0] + g[0], s[1] + g[1], s[2] + g[2]];
    }
    return dot(s, n) / 2;
  };
  for (const [r, ls] of loops) {
    const body = comp[(ls[0][0] / 3) | 0];
    if (bands.has(r)) {
      faces.push({ kind: 'band', body, ...bands.get(r) });
      continue;
    }
    const { n, o } = planes[r],
      out = [];
    for (const loop of ls) {
      const circle = circleOf.get(edgeKey(loop[0]));
      const size = loopArea(loop.map(from), n);
      if (circle) {
        // smer slučky voči osi kružnice
        const ccw = loopArea(loop.map(from), circle.n) > 0;
        out.push({ circle, ccw, axis: circle.n, area: size });
        continue;
      }
      // začiatok na hranici reťazcov, potom každý reťazec raz (dopredu alebo dozadu)
      let s = 0;
      for (let i = 0; i < loop.length; i++) {
        const a = chainOf.get(edgeKey(loop[i])),
          b = chainOf.get(edgeKey(loop[(i + loop.length - 1) % loop.length]));
        if (a.id !== b.id || Math.abs(a.i - b.i) !== 1) {
          s = i;
          break;
        }
      }
      const vs = [];
      let last = null;
      for (let i = 0; i < loop.length; i++) {
        const h = loop[(s + i) % loop.length],
          { id, i: at } = chainOf.get(edgeKey(h)),
          ch = chains[id];
        if (last && last.id === id && Math.abs(last.at - at) === 1) {
          last.at = at;
          continue;
        }
        const fwd = ch.n === 1 ? from(h) === ch.first : at === 0 && from(h) === ch.first;
        const seq = fwd ? ch.vs : ch.vs.slice().reverse();
        for (let q = 0; q < seq.length - 1; q++) vs.push(seq[q]);
        last = { id, at };
      }
      if (vs.length >= 3) out.push({ vs, area: size });
    }
    if (!out.length) continue;
    out.sort((a, b) => Math.abs(b.area) - Math.abs(a.area));
    faces.push({ kind: 'plane', body, n, o, loops: out });
  }
  return { faces, closed, points };
}
