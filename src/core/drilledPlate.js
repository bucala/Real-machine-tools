// Doska so skutočnými otvormi: priechodné diery, slepé diery s kužeľom po špičke vrtáka (118°) a diery, pri ktorých
// špička práve vychádza spodkom. Sieť je uzavretá, takže z nej ide presný STEP bez odčítavania telies.
// Mierka scény (1 = 100 mm), horná plocha je y = top. Testované v tests/drilledPlate.test.js.
import * as THREE from 'three';

export const POINT = Math.tan((31 * Math.PI) / 180); // výška špičky 118° na jednotku polomeru
const N = 72;

// dá sa otvor zapísať samostatne: celý v doske a bez prieniku so skôr vyvŕtanými
const separate = (h, x0, x1, z0, z1, done) =>
  h.x - h.r > x0 + 1e-4 &&
  h.x + h.r < x1 - 1e-4 &&
  h.z - h.r > z0 + 1e-4 &&
  h.z + h.r < z1 - 1e-4 &&
  done.every((q) => Math.hypot(q.x - h.x, q.z - h.z) > q.r + h.r + 1e-4);

// geometria dosky [x0, x1] × [z0, z1], hrúbka t; holes: { x, z, r, depth (po hrot), through }.
// Vráti { geometry, rest } – rest sú otvory, ktoré sa prekrývajú alebo vychádzajú cez hranu.
export function plateGeometry({ x0, x1, z0, z1, top, t, point = true }, holes) {
  const pos = [],
    nor = [],
    walls = [],
    wallNor = [],
    done = [],
    rest = [];
  const bottom = top - t;
  const quad = (P, M, a, b, c, d, na, nb, nc, nd) => {
    for (const [v, n] of [
      [a, na],
      [b, nb],
      [c, nc],
      [a, na],
      [c, nc],
      [d, nd],
    ]) {
      P.push(...v);
      M.push(...n);
    }
  };
  const ring = (h, r, y) =>
    Array.from({ length: N }, (_, i) => {
      const a = (i / N) * 2 * Math.PI;
      return [h.x + r * Math.cos(a), y, h.z + r * Math.sin(a)];
    });
  const openTop = [],
    openBottom = [];
  for (const h of holes) {
    if (h.depth < 1e-4 && !h.through) continue;
    if (!separate(h, x0, x1, z0, z1, done)) {
      rest.push(h);
      continue;
    }
    done.push(h);
    const cone = point ? h.r * POINT : 0;
    // obrys diery [polomer, y] zhora nadol
    const line = [];
    if (h.through) line.push([h.r, top], [h.r, bottom]);
    else {
      const full = h.depth - cone;
      line.push([full > 0 ? h.r : h.depth / POINT, top]);
      if (full > 1e-5) line.push([h.r, Math.max(bottom, top - full)]);
      if (full < t && h.depth > t) line.push([(h.depth - t) / POINT, bottom]);
      else if (h.depth <= t) line.push(cone ? [0, top - h.depth] : [h.r, top - h.depth]);
    }
    const rings = line.map(([r, y]) => (r > 1e-6 ? ring(h, r, y) : null));
    for (let k = 0; k + 1 < line.length; k++) {
      const [ra, ya] = line[k],
        [rb, yb] = line[k + 1],
        l = Math.hypot(ra - rb, ya - yb);
      const ny = (ra - rb) / l,
        nr = -(ya - yb) / l;
      for (let i = 0; i < N; i++) {
        const j = (i + 1) % N,
          n = (q) => {
            const a = (q / N) * 2 * Math.PI;
            return [nr * Math.cos(a), ny, nr * Math.sin(a)];
          };
        const a = rings[k][i],
          b = rings[k][j];
        if (rings[k + 1]) quad(walls, wallNor, b, a, rings[k + 1][i], rings[k + 1][j], n(j), n(i), n(i), n(j));
        else {
          walls.push(...b, ...a, h.x, yb, h.z);
          wallNor.push(...n(j), ...n(i), ...n(i + 0.5));
        }
      }
    }
    openTop.push(rings[0]);
    const last = line[line.length - 1];
    if (last[1] <= bottom + 1e-9 && last[0] > 1e-6) openBottom.push(rings[rings.length - 1]);
    else if (!cone && !h.through)
      for (let i = 1; i + 1 < N; i++) {
        const q = rings[rings.length - 1];
        walls.push(...q[0], ...q[i + 1], ...q[i]);
        wallNor.push(0, 1, 0, 0, 1, 0, 0, 1, 0);
      }
  }
  // horná a spodná plocha s otvormi
  const face = (y, open, up) => {
    const outer = [
      [x0, z0],
      [x1, z0],
      [x1, z1],
      [x0, z1],
    ].map(([x, z]) => new THREE.Vector2(x, z));
    const inner = open.map((q) => q.map((v) => new THREE.Vector2(v[0], v[2])).reverse());
    const all = [...outer, ...inner.flat()];
    for (const f of THREE.ShapeUtils.triangulateShape(outer, inner)) {
      // v rovine XZ je smer obehu voči osi +Y opačný ako v XY
      const [a, b, c] = f.map((i) => all[i]),
        ccw = (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x) > 0;
      const list = ccw === up ? [a, c, b] : [a, b, c];
      for (const v of list) {
        pos.push(v.x, y, v.y);
        nor.push(0, up ? 1 : -1, 0);
      }
    }
  };
  face(top, openTop, true);
  face(bottom, openBottom, false);
  const side = (a, b, n) =>
    quad(pos, nor, [a[0], bottom, a[1]], [b[0], bottom, b[1]], [b[0], top, b[1]], [a[0], top, a[1]], n, n, n, n);
  side([x0, z1], [x1, z1], [0, 0, 1]);
  side([x1, z1], [x1, z0], [1, 0, 0]);
  side([x1, z0], [x0, z0], [0, 0, -1]);
  side([x0, z0], [x0, z1], [-1, 0, 0]);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute([...pos, ...walls], 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute([...nor, ...wallNor], 3));
  geometry.addGroup(0, pos.length / 3, 0);
  geometry.addGroup(pos.length / 3, walls.length / 3, 1);
  return { geometry, rest };
}

// Mesh dosky v skupine parent; update(holes) ju prestavia. Prekrývajúce sa otvory ostanú ako telesá na odčítanie.
export function createDrilledPlate(parent, { material, bore, dark }) {
  const mesh = new THREE.Mesh(new THREE.BufferGeometry(), [material, bore]);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  const extra = [];
  let box = null;
  const clear = () => {
    mesh.geometry.dispose();
    for (const m of extra.splice(0)) {
      m.geometry.dispose();
      m.removeFromParent();
    }
  };
  const update = (holes) => {
    clear();
    const { geometry, rest } = plateGeometry(box, holes);
    mesh.geometry = geometry;
    for (const h of rest) {
      const depth = h.through ? box.t + 0.01 : h.depth,
        cone = h.through || box.point === false ? 0 : Math.min(depth, h.r * POINT);
      const g = new THREE.LatheGeometry(
        [
          new THREE.Vector2(0, -depth),
          new THREE.Vector2(h.r, -(depth - cone)),
          new THREE.Vector2(h.r, 0.002),
          new THREE.Vector2(0, 0.002),
        ],
        N,
      );
      const m = new THREE.Mesh(g, dark);
      m.userData.stepSubtract = true;
      m.position.set(h.x, box.top, h.z);
      parent.add(m);
      extra.push(m);
    }
  };
  return {
    mesh,
    update,
    resize(next, holes = []) {
      box = next;
      update(holes);
    },
    dispose: clear,
  };
}
