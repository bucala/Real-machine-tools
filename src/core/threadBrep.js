// Závity v presnom modeli obrobku (surfaceBrep.js). Model má na mieste závitu len predvŕtanú dieru (untapped);
// jej okraj sa rozdelí: skosenie končí na veľkom priemere závitu, diera začína za výbehom a medzi ne sa vloží
// skutočná skrutkovica z core/thread.js. Kružnice na okrajoch sú mnohouholníky, ktoré zdieľa aj susedná plocha.
import { segments, tapEnvelope, tappedSleeve } from './thread';

const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const len = (a) => Math.hypot(a[0], a[1], a[2]);

function addThread(model, thread) {
  const { faces, edges, verts } = model,
    t = { ...thread },
    R = t.d / 2,
    a = t.v.map((v) => -v),
    depth = (p) => dot(sub(p, t.o), a),
    offAxis = (p) => {
      const d = sub(p, t.o);
      return len(
        sub(
          d,
          a.map((v) => v * dot(d, a)),
        ),
      );
    };
  const coaxial = (f) => f.axis && Math.abs(dot(f.axis, a)) > 0.9999 && offAxis(f.c) < 0.02 && !(f.out > 0);
  const bore = faces.find((f) => {
    if (!coaxial(f) || f.type !== 'cylinder' || Math.abs(f.r - t.rb) > 0.02) return false;
    const s = f.loops.flat().map((q) => depth(verts[edges[q.e].a]));
    return Math.min(...s) < Math.min(R, t.depth) && Math.max(...s) > 0;
  });
  if (!bore) return false;
  // okraje diery: kružnice zdieľané so skosením, čelom alebo dnom
  const rims = [...new Set(bore.loops.flat().map((q) => q.e))]
    .filter((e) => edges[e].kind === 'arc')
    .sort((p, q) => depth(edges[p].c) - depth(edges[q].c));
  if (rims.length !== 2 || rims.some((e) => edges[e].a !== edges[e].b)) return false;
  const beside = rims.map((e) => faces.find((f) => f !== bore && f.loops.some((l) => l.some((q) => q.e === e))));
  if (beside.some((f) => !f)) return false;
  // skosenie na vstupe podľa skutočnej plochy
  const mouth = beside[0];
  t.ch = 0;
  if (mouth.type === 'cone') {
    const k = mouth.k * dot(mouth.axis, a);
    if (!coaxial(mouth) || k > -0.2) return false;
    t.chk = -k;
    t.ch = mouth.r + mouth.k * dot(sub(t.o, mouth.c), mouth.axis);
  } else if (mouth.type !== 'plane') return false;
  const { end } = tapEnvelope(t),
    exit = depth(edges[rims[1]].c),
    through = exit < end + 0.05;
  if (through && beside[1].type !== 'plane') return false;
  const n = segments(R),
    start = depth(edges[rims[0]].c),
    z0 = t.ch > R ? (t.ch - R) / t.chk : t.ch ? 0 : start,
    s = tappedSleeve(t, { n, z0, z1: through ? exit : end });
  if (!through && exit < end + 0.1) return false;
  const id = new Map(),
    side = new Map(); // usporiadaná dvojica bodov → orientovaná hrana
  // kružnica e v ploche f sa nahradí mnohouholníkom okraja k; povrchová priamka plochy sa predĺži na nový vrchol
  const replace = (f, e, k) => {
    const g = edges[e],
      ring = s.rims[k];
    if (!id.has(ring[0])) {
      ring.forEach((p) => id.set(p, verts.push(s.points[p]) - 1));
      const order = dot(g.n, a) > 0 ? ring : [ring[0], ...ring.slice(1).reverse()];
      order.forEach((p, j) => {
        const v = id.get(p),
          w = id.get(order[(j + 1) % n]),
          q = edges.push({ kind: 'line', a: v, b: w }) - 1;
        side.set(`${v},${w}`, { e: q, same: true });
        side.set(`${w},${v}`, { e: q, same: false });
      });
    }
    const order = dot(g.n, a) > 0 ? ring : [ring[0], ...ring.slice(1).reverse()],
      list = order.map((p, j) => side.get(`${id.get(p)},${id.get(order[(j + 1) % n])}`)),
      moved = new Set();
    f.loops = f.loops.map((l) =>
      l.some((q) => q.e === e)
        ? l.flatMap((q) => {
            if (q.e === e) return q.same ? list : [...list].reverse().map((w) => ({ e: w.e, same: !w.same }));
            const h = edges[q.e];
            if (h.kind === 'line' && !moved.has(q.e)) {
              moved.add(q.e);
              if (h.a === g.a) h.a = id.get(ring[0]);
              if (h.b === g.a) h.b = id.get(ring[0]);
            }
            return [q];
          })
        : l,
    );
  };
  replace(mouth, rims[0], 0);
  if (through) {
    replace(beside[1], rims[1], 1);
    model.faces = faces.filter((f) => f !== bore);
  } else replace(bore, rims[0], 1);
  const vid = (p) => {
    if (!id.has(p)) id.set(p, verts.push(s.points[p]) - 1);
    return id.get(p);
  };
  for (const poly of s.polys) {
    const v = poly.map(vid);
    // štvoruholníky v dne a na vrchole sú rovinné, bok sa od roviny líši o tisícinu milimetra
    const c = verts[v[0]],
      m = [0, 0, 0];
    for (let i = 1; i + 1 < v.length; i++) {
      const p = sub(verts[v[i]], c),
        q = sub(verts[v[i + 1]], c);
      m[0] += p[1] * q[2] - p[2] * q[1];
      m[1] += p[2] * q[0] - p[0] * q[2];
      m[2] += p[0] * q[1] - p[1] * q[0];
    }
    const l = len(m) || 1;
    model.faces.push({
      type: 'plane',
      n: m.map((q) => q / l),
      o: c,
      at: v[0],
      loops: [
        v.map((p, i) => {
          const w = v[(i + 1) % v.length],
            key = `${p},${w}`;
          if (!side.has(key)) {
            const e = edges.push({ kind: 'line', a: p, b: w }) - 1;
            side.set(key, { e, same: true });
            side.set(`${w},${p}`, { e, same: false });
          }
          return side.get(key);
        }),
      ],
    });
  }
  return true;
}

// pridá závity do modelu; vráti počet závitov, ktoré sa podarilo vložiť ako skutočnú plochu
export const addThreads = (model, threads) => threads.filter((t) => addThread(model, t)).length;
