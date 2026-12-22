// Hraničný model (B-rep) obrobku z presného povrchu CNC simulácie (stock.surface() vo voxel.js).
// Každý štvoruholník povrchu nesie bod a normálu skutočnej plochy, ktorú nechal nástroj. Z nich sa rozpoznajú
// roviny, valce (diery, rádiusy v rohoch, oblúky obvodu) a kužele (dno vŕtanej diery, zrazenie), vrcholy sa
// posunú na ich presné priesečníky a hrany sú úsečky a oblúky. Tvarové plochy ostávajú z malých plôšok.
// Bez three.js; rozmery v mm. Testované v tests/surfaceBrep.test.js.

const PLANE_DIST = 0.004, // mm – odchýlka bodu od roviny
  PLANE_COS = 0.99999,
  ROUND_DIST = 0.02, // mm – odchýlka bodu od valca / kužeľa
  ROUND_COS = 0.9994, // odchýlka normály (2°)
  MIN_QUADS = 6;

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const along = (p, d, t) => [p[0] + d[0] * t, p[1] + d[1] * t, p[2] + d[2] * t];
const len = (a) => Math.hypot(a[0], a[1], a[2]);
const unit = (a) => {
  const l = len(a) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};
const mean = (list) => [0, 1, 2].map((k) => list.reduce((s, p) => s + p[k], 0) / list.length);

// sústava lineárnych rovníc (Gauss s výberom hlavného prvku)
function solve(A, b) {
  const n = b.length;
  for (let c = 0; c < n; c++) {
    let p = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r;
    if (Math.abs(A[p][c]) < 1e-9) return null;
    [A[c], A[p]] = [A[p], A[c]];
    [b[c], b[p]] = [b[p], b[c]];
    for (let r = 0; r < n; r++) {
      if (r === c) continue;
      const k = A[r][c] / A[c][c];
      if (!k) continue;
      for (let q = c; q < n; q++) A[r][q] -= k * A[c][q];
      b[r] -= k * b[c];
    }
  }
  return b.map((v, i) => v / A[i][i]);
}

// valec alebo kužeľ s danou osou cez body p s normálami n: polomer r + k·h (h meraný od počiatku o)
function fitRound(samples, axis, o) {
  const u = unit(Math.abs(axis[0]) < 0.8 ? cross(axis, [1, 0, 0]) : cross(axis, [0, 1, 0])),
    v = cross(axis, u);
  const m = samples.reduce((s, q) => s + dot(q.n, axis), 0) / samples.length;
  if (samples.some((q) => Math.abs(dot(q.n, axis) - m) > 0.012)) return null;
  const rad = Math.sqrt(1 - m * m);
  if (rad < 0.25) return null;
  // p = c + s·(r + k·h)·e, kde e je radiálny smer normály a s = +1 čap / −1 diera; neznáme cx, cy, R = s·r
  // sklon kužeľa je daný normálou: k = −s·m / rad → s·k = −m / rad
  const sk = -m / rad;
  const A = [0, 1, 2].map(() => [0, 0, 0]),
    b = [0, 0, 0];
  for (const q of samples) {
    const d = sub(q.p, o),
      h = dot(d, axis),
      ex = dot(q.n, u) / rad,
      ey = dot(q.n, v) / rad;
    for (const [row, w] of [
      [[1, 0, ex], dot(d, u) - sk * h * ex],
      [[0, 1, ey], dot(d, v) - sk * h * ey],
    ])
      for (let i = 0; i < 3; i++) {
        b[i] += row[i] * w;
        for (let j = 0; j < 3; j++) A[i][j] += row[i] * row[j];
      }
  }
  // rozptyl smerov normál: bez neho sa stred nedá určiť
  const spread = A[2][2] - (A[0][2] ** 2 + A[1][2] ** 2) / samples.length;
  if (spread < 0.0015 * samples.length) return null;
  const x = solve(A, b);
  if (!x) return null;
  const s = Math.sign(x[2]) || 1;
  return { type: 'round', axis, c: along(along(o, u, x[0]), v, x[1]), r: Math.abs(x[2]), k: s * sk, s, m, rad };
}
// Rozmer do 0,004 mm od celej stotiny je celá stotina (tetivy dráhy a mriežka posúvajú plochu o tisíciny).
const snap = (q) => {
  const c = Math.round(q * 100) / 100;
  return Math.abs(q - c) < 0.004 ? c : Math.round(q * 1000) / 1000;
};
// stred a polomer valca najmenšími štvorcami z polôh bodov
function fitCylinder(pts, f) {
  const u = refDir(f.axis),
    v = cross(f.axis, u),
    A = [0, 1, 2].map(() => [0, 0, 0]),
    b = [0, 0, 0];
  for (const p of pts) {
    const d = sub(p, f.c),
      x = dot(d, u),
      y = dot(d, v),
      row = [2 * x, 2 * y, 1],
      z = x * x + y * y;
    for (let i = 0; i < 3; i++) {
      b[i] += row[i] * z;
      for (let j = 0; j < 3; j++) A[i][j] += row[i] * row[j];
    }
  }
  const w = solve(A, b);
  if (!w || Math.hypot(w[0], w[1]) > 0.2) return null;
  const r = snap(Math.sqrt(w[2] + w[0] ** 2 + w[1] ** 2));
  return r > 0 ? { c: along(along(f.c, u, w[0]), v, w[1]).map(snap), r } : null;
}
// odchýlka bodu od plochy (kolmo na plochu)
const offRound = (f, p) => {
  const d = sub(p, f.c),
    h = dot(d, f.axis),
    e = sub(d, along([0, 0, 0], f.axis, h));
  return (len(e) - f.r - f.k * h) * f.rad;
};
const fitsRound = (f, q, tol = ROUND_DIST, cos = ROUND_COS) => {
  if (Math.abs(offRound(f, q.p)) > tol) return false;
  const d = sub(q.p, f.c),
    e = unit(sub(d, along([0, 0, 0], f.axis, dot(d, f.axis)))),
    n = [0, 1, 2].map((i) => f.s * f.rad * e[i] + f.m * f.axis[i]);
  return dot(n, q.n) > cos;
};

// guľa najmenšími štvorcami z polôh bodov (dokončená guľovou frézou – stopy po dráhe sú v tolerancii)
function fitSphere(pts) {
  const o = mean(pts),
    A = [0, 1, 2, 3].map(() => [0, 0, 0, 0]),
    b = [0, 0, 0, 0];
  for (const p of pts) {
    const d = sub(p, o),
      row = [2 * d[0], 2 * d[1], 2 * d[2], 1],
      z = dot(d, d);
    for (let i = 0; i < 4; i++) {
      b[i] += row[i] * z;
      for (let j = 0; j < 4; j++) A[i][j] += row[i] * row[j];
    }
  }
  const w = solve(A, b);
  if (!w) return null;
  const r = Math.sqrt(w[3] + w[0] ** 2 + w[1] ** 2 + w[2] ** 2);
  return { c: [o[0] + w[0], o[1] + w[1], o[2] + w[2]], r };
}
// spoločný bod plôch v okolí p (Newtonova metóda s najkratším krokom); null, ak ho nemajú
function meet(faces, p0) {
  let p = p0,
    last = 1;
  for (let it = 0; it < 12; it++) {
    const M = [0, 1, 2].map((i) => [0, 1, 2].map((j) => (i === j ? 1e-6 : 0))),
      b = [0, 0, 0];
    let worst = 0;
    for (const f of faces) {
      let n = f.n,
        d;
      if (f.type === 'plane') d = dot(sub(p, f.o), f.n);
      else if (f.type === 'sphere') {
        n = unit(sub(p, f.c));
        d = len(sub(p, f.c)) - f.r;
      } else {
        const e = sub(p, f.c),
          h = dot(e, f.axis),
          u = unit(sub(e, along([0, 0, 0], f.axis, h)));
        n = [0, 1, 2].map((i) => (u[i] - f.k * f.axis[i]) * f.rad);
        d = offRound(f, p);
      }
      worst = Math.max(worst, Math.abs(d));
      for (let i = 0; i < 3; i++) {
        b[i] -= n[i] * d;
        for (let j = 0; j < 3; j++) M[i][j] += n[i] * n[j];
      }
    }
    last = worst;
    if (worst < 1e-5) return p;
    const step = solve(M, b);
    if (!step) return null;
    p = [p[0] + step[0], p[1] + step[1], p[2] + step[2]];
  }
  return last < 0.004 ? p : null;
}

export function buildSurfaceBrep({ points: input, quads, hp, hn }) {
  const nq = quads.length,
    points = input.map((p) => [...p]);
  const from = (h) => quads[h >> 2][h & 3],
    to = (h) => quads[h >> 2][(h + 1) & 3],
    next = (h) => (h & ~3) | ((h + 1) & 3);
  // susedia cez hrany; pri štyroch plochách na jednej hrane sa spoja tie, ktoré patria k tej istej časti telesa
  const twin = new Int32Array(nq * 4).fill(-1),
    open = new Map();
  for (let h = 0; h < nq * 4; h++) {
    const key = to(h) * input.length + from(h),
      list = open.get(key);
    if (list?.length) {
      const g = list.pop();
      twin[h] = g;
      twin[g] = h;
    } else {
      const own = from(h) * input.length + to(h);
      if (open.has(own)) open.get(own).push(h);
      else open.set(own, [h]);
    }
  }
  if (twin.some((g) => g < 0)) return null; // povrch nie je uzavretý
  const sample = (q) => ({ p: hp[q], n: hn[q] });
  const around = (q) => [0, 1, 2, 3].map((i) => twin[q * 4 + i] >> 2);

  // ---------- 1. rozpoznanie plôch ----------
  const label = new Int32Array(nq).fill(-1),
    surfaces = [];
  const grow = (seed, id, ok) => {
    const members = [seed];
    label[seed] = id;
    for (let i = 0; i < members.length; i++)
      for (const q of around(members[i]))
        if (label[q] < 0 && ok(q)) {
          label[q] = id;
          members.push(q);
        }
    return members;
  };
  const release = (members) => members.forEach((q) => (label[q] = -1));
  // roviny: začína sa tam, kde má celé okolie rovnakú normálu
  const findPlanes = (strict) => {
    for (let q = 0; q < nq; q++) {
      if (label[q] >= 0) continue;
      const n = hn[q],
        o = hp[q],
        ok = (t) =>
          dot(hn[t], n) > (strict ? 0.9999 : PLANE_COS) &&
          Math.abs(dot(sub(hp[t], o), n)) < PLANE_DIST * (strict ? 1.5 : 1);
      if (strict && !around(q).every(ok)) continue;
      const id = surfaces.length,
        members = grow(q, id, ok);
      if (members.length < (strict ? 60 : MIN_QUADS)) {
        release(members);
        continue;
      }
      let normal = unit(mean(members.map((t) => hn[t])));
      const ax = normal.findIndex((w) => Math.abs(w) > 0.9999995);
      if (ax >= 0) normal = [0, 1, 2].map((w) => (w === ax ? Math.sign(normal[w]) : 0));
      surfaces.push({ type: 'plane', n: normal, o: mean(members.map((t) => hp[t])), members });
    }
  };
  findPlanes(true);
  // osi valcov a kužeľov: kolmice na veľké roviny (nástroj stojí na nich kolmo) a os Z
  const axes = [[0, 0, 1]];
  for (const f of [...surfaces].sort((a, b) => b.members.length - a.members.length))
    if (f.members.length > 40 && axes.length < 12 && axes.every((a) => Math.abs(dot(a, f.n)) < 0.99999)) axes.push(f.n);
  const failed = new Uint8Array(nq);
  // gule: súvislá veľká nerozpoznaná plocha
  for (let q = 0; q < nq; q++) {
    if (label[q] >= 0 || failed[q] > 2) continue;
    const local = [q],
      seen = new Set(local);
    for (let i = 0; i < local.length && local.length < 300; i++)
      for (const t of around(local[i]))
        if (!seen.has(t) && label[t] < 0 && dot(hn[t], hn[local[i]]) > 0.95) {
          seen.add(t);
          local.push(t);
        }
    local.slice(0, 40).forEach((t) => (failed[t] = 3));
    if (local.length < 200) continue;
    let f = fitSphere(local.map((t) => hp[t]));
    const s = f && Math.sign(dot(sub(hp[q], f.c), hn[q])),
      ok = (t) => {
        const d = sub(hp[t], f.c),
          l = len(d);
        return Math.abs(l - f.r) < ROUND_DIST && (s * dot(d, hn[t])) / l > 0.98;
      };
    if (!f || f.r > 400 || local.filter(ok).length < local.length * 0.97) continue;
    const id = surfaces.length;
    let members = grow(q, id, ok);
    const better = fitSphere(members.map((t) => hp[t]));
    f = { c: better.c.map(snap), r: snap(better.r) };
    release(members);
    members = grow(q, id, ok);
    surfaces.push({ type: 'sphere', ...f, s, members });
  }
  failed.fill(0);
  for (let pass = 0; pass < 2; pass++)
    for (let q = 0; q < nq; q++) {
      if (label[q] >= 0 || failed[q] > pass) continue;
      let done = false;
      for (const axis of axes) {
        const m = dot(hn[q], axis);
        if (Math.abs(m) > 0.97) continue;
        // okolie s rovnakým sklonom k osi
        const local = [q],
          seen = new Set(local);
        for (let i = 0; i < local.length && local.length < 160; i++)
          for (const t of around(local[i]))
            if (!seen.has(t) && label[t] < 0 && Math.abs(dot(hn[t], axis) - m) < 0.008) {
              seen.add(t);
              if (dot(hn[t], hn[local[i]]) > 0.75) local.push(t);
            }
        if (local.length < MIN_QUADS) continue;
        let f = fitRound(local.map(sample), axis, hp[q]);
        if (!f || f.r > 400 || !local.every((t) => fitsRound(f, sample(t)))) continue;
        const id = surfaces.length;
        let members = grow(q, id, (t) => fitsRound(f, sample(t)));
        // spresnenie zo všetkých bodov
        const better = fitRound(members.map(sample), axis, hp[q]);
        if (better) {
          release(members);
          f = better;
          members = grow(q, id, (t) => fitsRound(f, sample(t)));
        }
        if (members.length < MIN_QUADS) {
          release(members);
          continue;
        }
        // kúsok tvarovej plochy sa môže podobať na kužeľ: skutočný obopína aspoň štvrtinu obvodu
        if (Math.abs(f.k) >= 0.002) {
          const dirs = mean(members.map((t) => unit(sub(hn[t], along([0, 0, 0], axis, dot(hn[t], axis))))));
          if (members.length < 40 || len(dirs) > 0.9) {
            release(members);
            continue;
          }
        } else {
          f.k = f.m = 0;
          f.rad = 1;
          // oblúk dráhy je zložený z krátkych úsekov: stred a polomer presnejšie z polôh než z normál
          const exact = fitCylinder(
            members.map((t) => hp[t]),
            f,
          );
          if (exact && members.every((t) => Math.abs(offRound({ ...f, ...exact }, hp[t])) < ROUND_DIST)) {
            Object.assign(f, exact);
            release(members);
            members = grow(q, id, (t) => fitsRound(f, sample(t)));
          }
        }
        surfaces.push({ ...f, members });
        done = true;
        break;
      }
      if (!done) failed[q] = pass + 1;
    }
  // úzke rovinné pásy až po valcoch – stĺpec štvoruholníkov na stene diery je tiež „rovina“
  findPlanes(false);
  // osamelé štvoruholníky na rozhraní patria k susednej ploche, ktorej vyhovujú
  for (let again = 0; again < 3; again++)
    for (let q = 0; q < nq; q++) {
      if (label[q] >= 0) continue;
      let best = -1,
        off = 1.5;
      for (const t of around(q)) {
        const f = surfaces[label[t]];
        if (!f) continue;
        // na hrane môže byť normála nepresná, rozhoduje poloha
        const p = hp[q],
          n =
            f.type === 'sphere'
              ? unit(sub(p, f.c)).map((v) => v * f.s)
              : f.type === 'plane'
                ? f.n
                : (() => {
                    const d = sub(p, f.c),
                      u = unit(sub(d, along([0, 0, 0], f.axis, dot(d, f.axis))));
                    return [0, 1, 2].map((i) => f.s * f.rad * u[i] + f.m * f.axis[i]);
                  })(),
          fit = dot(n, hn[q]),
          e =
            fit > (again === 2 && around(q).filter((t) => label[t] >= 0).length > 1 ? -1.1 : 0.4) &&
            (f.type === 'plane'
              ? Math.abs(dot(sub(p, f.o), f.n)) / (PLANE_DIST * 2.5)
              : Math.abs(f.type === 'sphere' ? len(sub(p, f.c)) - f.r : offRound(f, p)) / (ROUND_DIST * 1.5)) +
              (1 - fit) * 0.5;
        if (e !== false && e < off) {
          off = e;
          best = label[t];
        }
      }
      if (best < 0) continue;
      label[q] = best;
      surfaces[best].members.push(q);
    }
  // ---------- 2. hrany medzi plochami; čo sa nedá popísať presne, rozpadne sa na plôšky ----------
  const PLAIN = 1 << 28;
  for (let round = 0; round < 40; round++) {
    const own = (q) => (label[q] >= 0 ? label[q] : PLAIN + q);
    const edge = (h) => own(h >> 2) !== own(twin[h] >> 2);
    const nextEdge = (h) => {
      let g = next(h);
      while (!edge(g)) g = next(twin[g]);
      return g;
    };
    const bad = new Set();
    // vrcholy podľa plôch, ktoré sa v nich stretávajú
    const at = new Map(),
      degree = new Map();
    for (let h = 0; h < nq * 4; h++) {
      if (!edge(h)) continue;
      const v = from(h);
      if (!at.has(v)) at.set(v, new Set());
      at.get(v)
        .add(own(h >> 2))
        .add(own(twin[h] >> 2));
      degree.set(v, (degree.get(v) || 0) + 1);
    }
    const isNode = (v) => degree.get(v) !== 2 || at.get(v).size !== 2;
    // reťazce polohrán medzi uzlami
    const chainOf = new Map(),
      chains = [];
    const start = (h) => {
      const hs = [h];
      let g = h;
      while (!isNode(to(g))) {
        g = nextEdge(g);
        if (g === h) break;
        hs.push(g);
      }
      const id = chains.length;
      hs.forEach((e, k) => {
        chainOf.set(e, { id, same: true, k });
        chainOf.set(twin[e], { id, same: false, k });
      });
      chains.push({ hs, vs: [from(h), ...hs.map(to)], a: own(h >> 2), b: own(twin[h] >> 2) });
    };
    for (const nodes of [true, false])
      for (let h = 0; h < nq * 4; h++) if (edge(h) && !chainOf.has(h) && (!nodes || isNode(from(h)))) start(h);

    const pos = new Map(); // spresnené polohy vrcholov
    // z ploch, ktoré sa nedajú presne spojiť, sa rozpadne tá najmenšia; ostatné dostanú ďalší pokus
    const dissolve = (...ids) => {
      const list = ids.filter((id) => ['round', 'sphere'].includes(surfaces[id]?.type));
      if (!list.length || list.some((id) => bad.has(id))) return;
      bad.add(list.reduce((m, id) => (surfaces[id].members.length < surfaces[m].members.length ? id : m)));
    };
    for (const c of chains) {
      const A = surfaces[c.a],
        B = surfaces[c.b];
      c.closed = c.vs[0] === c.vs[c.vs.length - 1] && !isNode(c.vs[0]);
      const pts = c.vs.map((v) => points[v]);
      if (!A || !B) {
        c.kind = 'poly';
        // valec pri tvarovej ploche: hranu tvoria krátke tetivy, preto nesmie mať malý polomer a musí to byť celá
        // diera alebo čap – malý oblúk vedľa tvarovej plochy je len jej časťou
        for (const id of [c.a, c.b]) {
          const f = surfaces[id];
          if (!f || f.type === 'plane') continue;
          f.open ??= len(mean(f.members.map((q) => hn[q])));
          if (f.type === 'round' ? (f.r < 2 && !f.k) || f.open > 0.95 * Math.abs(f.m) + 0.3 : f.members.length < 500)
            dissolve(id);
        }
        continue;
      }
      const G = A.type === 'sphere' ? A : B.type === 'sphere' ? B : null;
      if (G) {
        // guľa × rovina alebo súosí valec = kružnica
        const O = G === A ? B : A,
          n = O.type === 'plane' ? O.n : O.axis,
          e = n && sub(O.type === 'plane' ? O.o : O.c, G.c);
        let h = null;
        if (O.type === 'plane') h = dot(e, n);
        else if (O.type === 'round' && !O.k && len(cross(e, n)) < 0.02 && O.r < G.r)
          h = Math.sqrt(G.r ** 2 - O.r ** 2) * Math.sign(dot(sub(mean(pts), G.c), n));
        if (h === null || Math.abs(h) > G.r - 0.01) {
          c.kind = 'poly';
          dissolve(c.a, c.b);
          continue;
        }
        c.kind = 'arc';
        c.c = along(G.c, n, h);
        c.n = n;
        c.r = Math.sqrt(G.r ** 2 - h * h);
        continue;
      }
      const R = A.type === 'round' ? A : B.type === 'round' ? B : null,
        O = R === A ? B : A;
      if (!R) {
        const d = cross(A.n, B.n);
        if (len(d) < 1e-3) {
          c.kind = 'poly';
          continue;
        }
        c.kind = 'line';
        c.dir = unit(d);
        const p = mean(pts),
          m = solve([[...A.n], [...B.n], [...c.dir]], [dot(A.n, A.o), dot(B.n, B.o), dot(c.dir, p)]);
        c.at = m;
        continue;
      }
      const arc = (h) => {
        c.kind = 'arc';
        c.c = along(R.c, R.axis, h);
        c.r = R.r + R.k * h;
        c.n = R.axis;
        if (!(c.r > 0.02)) dissolve(c.a, c.b);
      };
      if (O.type === 'plane') {
        const g = dot(O.n, R.axis);
        if (Math.abs(g) > 0.99999) {
          arc(dot(sub(O.o, R.c), O.n) / g);
          continue;
        }
        if (Math.abs(g) < 1e-4 && !R.k) {
          // rovina rovnobežná s osou: dotyčnica alebo sečnica
          const dist = dot(sub(O.o, R.c), O.n),
            foot = along(R.c, O.n, dist),
            half = Math.sqrt(Math.max(0, R.r * R.r - dist * dist)),
            side = cross(R.axis, O.n),
            q = dot(sub(mean(pts), foot), side);
          c.kind = 'line';
          c.dir = R.axis;
          c.at =
            Math.abs(dist) > R.r - 0.02
              ? along(R.c, O.n, Math.sign(dist) * R.r)
              : along(foot, side, Math.sign(q) * half);
          if (pts.some((p) => len(cross(sub(p, c.at), c.dir)) > 1.2)) dissolve(c.a, c.b);
          continue;
        }
        if (!R.k && Math.abs(g) > 0.1) {
          // šikmý rez valca rovinou = elipsa
          c.kind = 'ellipse';
          c.c = along(R.c, R.axis, dot(sub(O.o, R.c), O.n) / g);
          c.n = O.n;
          c.x = unit(sub(R.axis, along([0, 0, 0], O.n, g)));
          c.r = R.r / Math.abs(g);
          c.r2 = R.r;
          c.on = R;
          continue;
        }
        dissolve(c.a, c.b);
        continue;
      }
      // dve oblé plochy: súosé → kružnica, rovnobežné osi → dotyková priamka
      const d = sub(O.c, R.c),
        e = sub(d, along([0, 0, 0], R.axis, dot(d, R.axis)));
      if (Math.abs(dot(O.axis, R.axis)) < 0.99999) dissolve(c.a, c.b);
      else if (len(e) < 0.03) {
        const g = Math.sign(dot(O.axis, R.axis)),
          h0 = dot(d, R.axis); // R.r + R.k·h = O.r + O.k·g·(h − h0)
        if (Math.abs(R.k - O.k * g) < 0.01) dissolve(c.a, c.b);
        else arc((O.r - O.k * g * h0 - R.r) / (R.k - O.k * g));
      } else if (!R.k && !O.k) {
        const l = len(e),
          w = unit(e),
          x = (R.r * R.r - O.r * O.r + l * l) / (2 * l),
          half = Math.sqrt(Math.max(0, R.r * R.r - x * x)),
          side = cross(R.axis, w),
          q = dot(sub(mean(pts), R.c), side);
        c.kind = 'line';
        c.dir = R.axis;
        c.at =
          Math.abs(x) > R.r - 0.02
            ? along(R.c, w, Math.sign(x) * R.r)
            : along(along(R.c, w, x), side, Math.sign(q) * half);
        if (pts.some((p) => len(cross(sub(p, c.at), c.dir)) > 1.2)) dissolve(c.a, c.b);
      } else dissolve(c.a, c.b);
    }
    // uzly
    const ends = new Map();
    for (const c of chains)
      if (!c.closed)
        for (const v of [c.vs[0], c.vs[c.vs.length - 1]]) {
          if (!ends.has(v)) ends.set(v, []);
          ends.get(v).push(c);
        }
    for (const [v, cs] of ends) {
      const planes = [...at.get(v)].map((id) => surfaces[id]).filter((f) => f?.type === 'plane'),
        rounds = [...at.get(v)].filter((id) => ['round', 'sphere'].includes(surfaces[id]?.type));
      let p = points[v];
      const lines = cs.filter((c) => c.kind === 'line');
      if (rounds.length) {
        // na valci: priamka × rovina kolmá na os
        const l = lines.find((c) => surfaces[c.a]?.type === 'round' || surfaces[c.b]?.type === 'round'),
          f = l && planes.find((g) => Math.abs(dot(g.n, l.dir)) > 0.99);
        p = f
          ? along(l.at, l.dir, dot(sub(f.o, l.at), f.n) / dot(l.dir, f.n))
          : meet([...at.get(v)].map((id) => surfaces[id]).filter(Boolean), p) ||
            (cs.some((c) => c.kind === 'poly') &&
              meet(
                rounds.map((id) => surfaces[id]),
                p,
              ));
        if (!p) {
          dissolve(...rounds);
          continue;
        }
      } else if (planes.length) {
        // priesečník rovín; chýbajúce smery drží pôvodná poloha
        const w = 1e-5,
          M = [0, 1, 2].map((i) => [0, 1, 2].map((j) => (i === j ? w : 0))),
          b = p.map((q) => q * w);
        for (const f of planes)
          for (let i = 0; i < 3; i++) {
            b[i] += f.n[i] * dot(f.n, f.o);
            for (let j = 0; j < 3; j++) M[i][j] += f.n[i] * f.n[j];
          }
        p = solve(M, b) || p;
      }
      if (len(sub(p, points[v])) > 2.5) {
        dissolve(...rounds);
        if (rounds.length) continue;
        p = points[v];
      }
      pos.set(v, p);
    }
    if (bad.size) {
      for (const id of bad) {
        surfaces[id].members.forEach((q) => (label[q] = -1));
        surfaces[id] = null;
      }
      continue;
    }
    const model = assemble();
    if (model === undefined) continue;
    return model;

    // ---------- 3. plochy, hrany a vrcholy pre STEP ----------
    function assemble() {
      const P = (v) => pos.get(v) || points[v];
      const edges = [],
        verts = [],
        vertId = new Map(),
        vid = (v) => {
          if (!vertId.has(v)) vertId.set(v, verts.push(P(v)) - 1);
          return vertId.get(v);
        };
      const lineEdge = (a, b) => ({ e: edges.push({ kind: 'line', a, b }) - 1, same: true });
      // reťazec → zoznam orientovaných hrán v smere c.hs
      for (const c of chains) {
        c.out = [];
        if (c.kind === 'arc' || c.kind === 'ellipse') {
          let turn = 0;
          for (let i = 1; i < c.vs.length; i++) {
            const a = sub(points[c.vs[i - 1]], c.c),
              b = sub(points[c.vs[i]], c.c);
            turn += dot(cross(a, b), c.n);
          }
          const n = turn >= 0 ? c.n : c.n.map((q) => -q),
            curve =
              c.kind === 'arc'
                ? { kind: 'arc', c: c.c, n, r: c.r }
                : { kind: 'ellipse', c: c.c, n, x: c.x, r: c.r, r2: c.r2 };
          if (c.closed) {
            const g = c.on && along(c.on.c, refDir(c.on.axis), c.on.r),
              s =
                verts.push(
                  g ? along(g, c.on.axis, dot(sub(c.c, g), c.n) / dot(c.on.axis, c.n)) : along(c.c, refDir(c.n), c.r),
                ) - 1;
            c.out.push({ e: edges.push({ ...curve, a: s, b: s }) - 1, same: true });
          } else
            c.out.push({
              e: edges.push({ ...curve, a: vid(c.vs[0]), b: vid(c.vs[c.vs.length - 1]) }) - 1,
              same: true,
            });
          continue;
        }
        if (c.kind === 'line' && !c.closed) {
          c.out.push(lineEdge(vid(c.vs[0]), vid(c.vs[c.vs.length - 1])));
          continue;
        }
        for (let i = 1; i < c.vs.length; i++) c.out.push(lineEdge(vid(c.vs[i - 1]), vid(c.vs[i])));
      }
      // slučky plôch
      const loops = new Map(),
        used = new Uint8Array(nq * 4);
      for (let h = 0; h < nq * 4; h++) {
        if (used[h] || !edge(h)) continue;
        const hs = [];
        for (let g = h; !used[g]; g = nextEdge(g)) {
          used[g] = 1;
          hs.push(g);
        }
        const id = own(h >> 2);
        if (!loops.has(id)) loops.set(id, []);
        loops.get(id).push(hs);
      }
      const chainLoop = (hs) => {
        // každý reťazec raz, začína sa na hranici reťazcov
        const ids = hs.map((g) => chainOf.get(g));
        let s = ids.findIndex((c, i) => c.id !== ids[(i + ids.length - 1) % ids.length].id);
        if (s < 0) s = 0;
        const out = [];
        let last = null,
          count = 0;
        for (let i = 0; i < ids.length; i++) {
          const c = ids[(s + i) % ids.length];
          if (last && last.id === c.id && last.same === c.same && count < chains[c.id].hs.length) {
            count++;
            continue;
          }
          last = c;
          count = 1;
          const list = chains[c.id].out;
          if (c.same) out.push(...list);
          else out.push(...[...list].reverse().map((q) => ({ e: q.e, same: !q.same })));
        }
        return out;
      };
      // hrany rozdelené povrchovou priamkou valca (šev musí začínať vo vrchole)
      const splits = new Map();
      const flat = (run) =>
        run.flatMap((q) => {
          const parts = splits.get(q.e);
          if (!parts) return [q];
          const list = flat(parts.map((e) => ({ e, same: true })));
          return q.same ? list : list.reverse().map((w) => ({ e: w.e, same: !w.same }));
        });
      // slučka okolo osi preusporiadaná tak, aby začínala na povrchovej priamke v smere refDir(os)
      const cutLoop = (loop, f) => {
        const x = refDir(f.axis),
          y = cross(f.axis, x),
          angle = (p) => {
            const d = sub(p, f.c);
            return Math.atan2(dot(d, y), dot(d, x));
          };
        let run = flat(loop);
        const starts = run.map(({ e, same }) => (same ? edges[e].a : edges[e].b));
        const ready = starts.findIndex((v) => Math.abs(angle(verts[v])) < 0.002);
        if (ready >= 0) return { v: starts[ready], run: [...run.slice(ready), ...run.slice(0, ready)] };
        for (const { e } of run) {
          const q = edges[e];
          if (q.a === q.b) continue;
          const a = angle(verts[q.a]);
          let d = angle(verts[q.b]) - a;
          if (q.kind === 'line') d -= 2 * Math.PI * Math.round(d / (2 * Math.PI));
          else {
            const ccw = dot(q.n, f.axis) > 0;
            while (ccw && d <= 0) d += 2 * Math.PI;
            while (!ccw && d >= 0) d -= 2 * Math.PI;
          }
          const hit = [0, 2 * Math.PI, -2 * Math.PI].find((t) => (t - a) / d > 0 && (t - a) / d < 1);
          if (hit === undefined) continue;
          let p;
          if (q.kind === 'line') {
            // priesečník tetivy s polrovinou uhla 0
            const A = verts[q.a],
              B = verts[q.b],
              ya = dot(sub(A, f.c), y),
              yb = dot(sub(B, f.c), y);
            p = along(A, sub(B, A), ya / (ya - yb));
          } else if (q.kind === 'arc') p = along(q.c, x, q.r);
          else {
            const g = along(f.c, x, f.r);
            p = along(g, f.axis, dot(sub(q.c, g), q.n) / dot(f.axis, q.n));
          }
          const v = verts.push(p) - 1;
          splits.set(e, [edges.push({ ...q, b: v }) - 1, edges.push({ ...q, a: v }) - 1]);
          run = flat(run);
          const i = run.findIndex((w) => (w.same ? edges[w.e].a : edges[w.e].b) === v);
          return { v, run: [...run.slice(i), ...run.slice(0, i)] };
        }
        return null;
      };
      const faces = [];
      const area = (hs, n) => {
        let s = 0;
        const o = P(from(hs[0]));
        for (const g of hs) s += dot(cross(sub(P(from(g)), o), sub(P(to(g)), o)), n);
        return s / 2;
      };
      for (const [id, list] of loops) {
        if (id >= PLAIN) {
          // samostatná plôška: dva trojuholníky podľa lepšej uhlopriečky
          const q = id - PLAIN,
            sides = [0, 1, 2, 3].map((i) => {
              const { id: c, same, k } = chainOf.get(q * 4 + i),
                g = chains[c].out[k];
              return { e: g.e, same: g.same === same };
            }),
            vs = quads[q].map(vid);
          const tri = (a, b, c) => {
            const g = cross(sub(verts[b], verts[a]), sub(verts[c], verts[a]));
            return { l: len(g), n: unit(g), a };
          };
          const options = [
            [tri(vs[0], vs[1], vs[2]), tri(vs[0], vs[2], vs[3])],
            [tri(vs[1], vs[2], vs[3]), tri(vs[1], vs[3], vs[0])],
          ];
          const fit = (o) => Math.min(...o.map((t) => (t.l < 1e-6 ? -2 : dot(t.n, hn[q]))));
          const o = fit(options[1]) > fit(options[0]) ? 1 : 0,
            d = lineEdge(vs[o], vs[o + 2]);
          options[o].forEach((t, i) =>
            faces.push({
              type: 'plane',
              n: t.n,
              o: verts[t.a],
              at: t.a,
              loops: [i ? [d, sides[o + 2], sides[(o + 3) % 4]] : [sides[o], sides[o + 1], { e: d.e, same: false }]],
            }),
          );
          continue;
        }
        const f = surfaces[id];
        if (f.type === 'plane') {
          const sorted = list
            .map((hs) => ({ hs, area: area(hs, f.n) }))
            .sort((a, b) => Math.abs(b.area) - Math.abs(a.area));
          faces.push({
            type: 'plane',
            n: f.n,
            o: f.o,
            loops: sorted.map((l) => chainLoop(l.hs)).filter((l) => l.length),
          });
          continue;
        }
        if (f.type === 'sphere') {
          // vrchlík: os gule kolmá na kružnicu, ktorá ho ohraničuje
          const ring = chains[chainOf.get(list[0][0]).id];
          if (list.length !== 1) {
            bad.add(id);
            continue;
          }
          faces.push({
            type: 'sphere',
            axis: ring.n || [0, 0, 1],
            c: f.c,
            r: f.r,
            out: f.s,
            loops: [chainLoop(list[0])],
          });
          continue;
        }
        const face = { type: f.k ? 'cone' : 'cylinder', axis: f.axis, c: f.c, r: f.r, k: f.k, out: f.s };
        // obopína celá plocha os?
        const wraps = list.map((hs) => {
          let t = 0;
          for (const g of hs) {
            const a = sub(points[from(g)], f.c),
              b = sub(points[to(g)], f.c),
              ax = sub(a, along([0, 0, 0], f.axis, dot(a, f.axis))),
              bx = sub(b, along([0, 0, 0], f.axis, dot(b, f.axis)));
            t += Math.atan2(dot(cross(ax, bx), f.axis), dot(ax, bx));
          }
          return Math.round(t / (2 * Math.PI));
        });
        const around = list.filter((_, i) => wraps[i]);
        if (!around.length) {
          face.loops = list.map(chainLoop);
          faces.push(face);
          continue;
        }
        // celý plášť: dva obvody (alebo obvod a hrot kužeľa) spojené povrchovou priamkou
        const seams =
          around.length <= 2 && (around.length === 2 || f.k) ? around.map((hs) => cutLoop(chainLoop(hs), f)) : [];
        if (!seams.length || seams.some((q) => !q)) {
          bad.add(id);
          continue;
        }
        if (seams.length === 1) seams.push({ v: verts.push(along(f.c, f.axis, -f.r / f.k)) - 1, run: [] });
        const s = edges.push({ kind: 'line', a: seams[0].v, b: seams[1].v }) - 1;
        face.loops = [
          [...seams[0].run, { e: s, same: true }, ...seams[1].run, { e: s, same: false }],
          ...list.filter((_, i) => !wraps[i]).map(chainLoop),
        ];
        faces.push(face);
      }
      if (bad.size) {
        for (const id of bad) {
          surfaces[id].members.forEach((q) => (label[q] = -1));
          surfaces[id] = null;
        }
        return undefined;
      }
      for (const f of faces) f.loops = f.loops.map(flat);
      return flipSlivers(collapse({ faces, edges, verts }));
    }
  }
  return null;
}

// hrany nulovej dĺžky zmiznú a trojuholníky, z ktorých ostali dve hrany, sa zlepia
function collapse({ faces, edges, verts }) {
  const root = verts.map((_, i) => i),
    find = (i) => {
      while (root[i] !== i) i = root[i];
      return i;
    };
  const short = (e) => e.kind === 'line' && len(sub(verts[e.a], verts[e.b])) < 8e-3;
  if (!edges.some(short)) return { faces, edges, verts };
  for (const e of edges) if (short(e)) root[find(e.a)] = find(e.b);
  for (const e of edges) {
    e.gone = short(e);
    e.a = find(e.a);
    e.b = find(e.b);
  }
  const same = new Map(); // zlepená hrana → { e, same }
  const real = (q) => {
    let w = q;
    while (same.has(w.e)) {
      const s = same.get(w.e);
      w = { e: s.e, same: s.same === w.same };
    }
    return w;
  };
  let list = faces;
  for (let again = true; again; ) {
    again = false;
    list = list.filter((f) => {
      f.loops = f.loops.map((l) => l.filter((q) => !edges[q.e].gone).map(real)).filter((l) => l.length);
      if (f.type !== 'plane' || f.loops.length !== 1 || f.loops[0].length !== 2) return f.loops.length > 0;
      const [p, q] = f.loops[0];
      if (p.e !== q.e) {
        same.set(p.e, { e: q.e, same: p.same !== q.same });
        again = true;
      }
      return false;
    });
  }
  return { faces: list, edges, verts };
}

// trojuholník takmer nulovej výšky: s trojuholníkom za jeho najdlhšou hranou si vymení uhlopriečku
function flipSlivers(model) {
  const { faces, edges, verts } = model;
  const start = (q) => (q.same ? edges[q.e].a : edges[q.e].b);
  const shape = (loop) => {
    const [a, b, c] = loop.map((q) => verts[start(q)]),
      g = cross(sub(b, a), sub(c, a)),
      l = len(g);
    return { n: l ? unit(g) : null, h: l / Math.max(len(sub(b, a)), len(sub(c, b)), len(sub(a, c))) };
  };
  const isTri = (f) => f.at !== undefined && f.loops.length === 1 && f.loops[0].length === 3;
  const owner = new Map();
  faces.forEach((f, i) => isTri(f) && f.loops[0].forEach((q) => owner.set(q.e * 2 + (q.same ? 1 : 0), i)));
  const set = (i, loop, g) => {
    Object.assign(faces[i], { loops: [loop], n: g.n, at: start(loop[0]), o: verts[start(loop[0])] });
    loop.forEach((q) => owner.set(q.e * 2 + (q.same ? 1 : 0), i));
  };
  for (let i = 0; i < faces.length; i++) {
    if (!isTri(faces[i])) continue;
    const loop = faces[i].loops[0],
      own = shape(loop);
    if (own.h > 2e-3) continue;
    const size = loop.map((q) => len(sub(verts[edges[q.e].a], verts[edges[q.e].b]))),
      k = size.indexOf(Math.max(...size)),
      long = loop[k],
      j = owner.get(long.e * 2 + (long.same ? 0 : 1));
    if (j === undefined || j === i) continue;
    const other = faces[j].loops[0],
      m = other.findIndex((q) => q.e === long.e),
      e1 = loop[(k + 1) % 3],
      e2 = loop[(k + 2) % 3],
      f1 = other[(m + 1) % 3],
      f2 = other[(m + 2) % 3],
      cut = edges.push({ kind: 'line', a: start(f2), b: start(e2) }) - 1,
      one = [f1, { e: cut, same: true }, e2],
      two = [f2, e1, { e: cut, same: false }],
      g1 = shape(one),
      g2 = shape(two),
      n = faces[j].n;
    if (!g1.n || !g2.n || Math.min(g1.h, g2.h) <= own.h || dot(g1.n, n) < 0.5 || dot(g2.n, n) < 0.5) continue;
    set(i, one, g1);
    set(j, two, g2);
  }
  return model;
}

// smer kolmý na os; rovnaký pre n aj −n
export const refDir = (n) => {
  const e = Math.abs(n[0]) < 0.8 ? [1, 0, 0] : [0, 1, 0];
  return unit(sub(e, along([0, 0, 0], n, dot(e, n))));
};
