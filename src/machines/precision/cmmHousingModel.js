// 3D model vzorového kontrolného dielu (ložisková skriňa z cmmHousing.js). Steny majú skutočné otvory:
// plochy sú rovinné tvary s dierami a plášť hlavnej diery má vyrezané okná, kadiaľ prechádzajú bočné diery.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { HOUSING } from './cmmHousing';

const TAU = Math.PI * 2;
// obdĺžnik so zaoblenými rohmi a kruhovými otvormi [x, y, r]
const plate = (x0, x1, y0, y1, rad, holes = []) => {
  const s = new THREE.Shape();
  if (rad) {
    s.absarc(x1 - rad, y0 + rad, rad, -Math.PI / 2, 0);
    s.absarc(x1 - rad, y1 - rad, rad, 0, Math.PI / 2);
    s.absarc(x0 + rad, y1 - rad, rad, Math.PI / 2, Math.PI);
    s.absarc(x0 + rad, y0 + rad, rad, Math.PI, Math.PI * 1.5);
  } else {
    s.moveTo(x0, y0);
    s.lineTo(x1, y0);
    s.lineTo(x1, y1);
    s.lineTo(x0, y1);
  }
  s.closePath();
  holes.forEach(([x, y, r]) => {
    const h = new THREE.Path();
    h.absarc(x, y, r, 0, TAU, true);
    s.holes.push(h);
  });
  return s;
};
// plocha z dvojíc bodov (pás medzi dvoma krivkami)
const strip = (pairs, flip) => {
  const pos = [],
    idx = [];
  pairs.forEach(([a, b], i) => {
    pos.push(...a, ...b);
    if (i) {
      const k = i * 2;
      idx.push(...(flip ? [k - 2, k, k - 1, k - 1, k, k + 1] : [k - 2, k - 1, k, k - 1, k + 1, k]));
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
};
const circle = (n, fn) => Array.from({ length: n + 1 }, (_, i) => fn((i / n) * TAU));

// plášť diery (normála dnu) s oknami { th, z, r } po bočných dierach
export function boreWall(cx, cy, R, z0, z1, windows = []) {
  const at = (a, z) => [cx + R * Math.cos(a), cy + R * Math.sin(a), z],
    parts = [];
  const cuts = new Set(Array.from({ length: 73 }, (_, i) => (i / 72) * TAU));
  windows.forEach((w) => {
    const m = Math.asin(w.r / R);
    for (let i = 0; i <= 24; i++)
      cuts.add((w.th + Math.asin(Math.sin((i / 24 - 0.5) * Math.PI) * Math.sin(m)) + TAU) % TAU);
  });
  const th = [...cuts].sort((a, b) => a - b).filter((a, i, l) => !i || a - l[i - 1] > 1e-6);
  const half = (w, a) => {
    const d = Math.atan2(Math.sin(a - w.th), Math.cos(a - w.th)),
      x = R * Math.sin(d);
    return Math.abs(d) < Math.PI / 2 && Math.abs(x) < w.r ? Math.sqrt(w.r * w.r - x * x) : 0;
  };
  for (let i = 1; i < th.length; i++) {
    const a = th[i - 1],
      b = th[i],
      w = windows.find((q) => half(q, (a + b) / 2) > 0);
    const quad = (za, zb, zc, zd) =>
      parts.push(
        strip([
          [at(a, za), at(a, zb)],
          [at(b, zc), at(b, zd)],
        ]),
      );
    if (!w) quad(z0, z1, z0, z1);
    else {
      quad(z0, w.z - half(w, a), z0, w.z - half(w, b));
      quad(w.z + half(w, a), z1, w.z + half(w, b), z1);
    }
  }
  const g = mergeGeometries(parts);
  // hladké normály smerom k osi
  const p = g.attributes.position,
    n = g.attributes.normal;
  for (let i = 0; i < p.count; i++) n.setXYZ(i, (cx - p.getX(i)) / R, (cy - p.getY(i)) / R, 0);
  return g;
}

// skupina so stredom základne v počiatku (otáča sa okolo neho ako v procese); 1 jednotka = 100 mm
export function buildHousing({ cast, machined, dark }) {
  const H = HOUSING,
    B = H.bores,
    [W, D, T] = H.size,
    [bx0, bx1] = H.body.x,
    [by0, by1] = H.body.y,
    [cx, cy] = H.ref;
  const root = new THREE.Group(),
    inner = new THREE.Group();
  // mm dielu → scéna: X doprava, Y dozadu, Z hore
  inner.rotation.x = -Math.PI / 2;
  inner.scale.setScalar(0.01);
  inner.position.set(-W / 200, 0, D / 200);
  root.add(inner);
  const put = (g, m, x = 0, y = 0, z = 0) => {
    const o = new THREE.Mesh(g, m);
    o.position.set(x, y, z);
    o.castShadow = o.receiveShadow = true;
    o.userData.noMerge = true;
    inner.add(o);
    return o;
  };
  const flat = (shape, m, z, up = true) => {
    const g = new THREE.ShapeGeometry(shape, 32);
    if (!up) g.scale(1, 1, -1);
    return put(g, m, 0, 0, z);
  };
  const ds = ['D1', 'D2', 'D3', 'D4'].map((id) => [B[id].c[0], B[id].c[1], B[id].d / 2]);
  // základňa: odliate boky, obrobené čelo okolo dier
  put(
    new THREE.ExtrudeGeometry(plate(0, W, 0, D, 14, [...ds, [cx, cy, B.C.d / 2]]), {
      depth: H.base - 1.2,
      bevelEnabled: true,
      bevelSize: 1.2,
      bevelOffset: -1.2,
      bevelThickness: 0.6,
      bevelSegments: 2,
      curveSegments: 28,
    }),
    cast,
    0,
    0,
    0.6,
  );
  // zahĺbenie pod hlavu skrutky je len obrobený krúžok na základni
  ds.forEach(([x, y, r]) => flat(plateRing(x, y, 9.5, r), machined, H.base + 0.05));
  // teleso: vonkajšie steny s dierami
  const wall = (pts, holes, m, place) => {
    const o = put(new THREE.ShapeGeometry(plate(...pts, 0, holes), 32), m);
    place(o);
    return o;
  };
  const z0 = H.base,
    eH = [[B.E.c[0], B.E.c[2], B.E.d / 2]],
    fH = [[B.F.c[1], B.F.c[2], B.F.d / 2]];
  wall([bx0, bx1, z0, T], eH, machined, (o) => {
    o.rotation.x = Math.PI / 2;
    o.position.y = by0;
  });
  wall([-bx1, -bx0, z0, T], [], cast, (o) => {
    o.rotation.set(Math.PI / 2, Math.PI, 0);
    o.position.y = by1;
  });
  wall([by0, by1, z0, T], fH, machined, (o) => {
    o.rotation.set(Math.PI / 2, Math.PI / 2, 0);
    o.position.x = bx1;
  });
  wall([-by1, -by0, z0, T], [[-B.G.c[1], B.G.c[2], B.G.d / 2]], machined, (o) => {
    o.rotation.set(Math.PI / 2, -Math.PI / 2, 0);
    o.position.x = bx0;
  });
  // horná plocha A so závitmi M6 a zrazenou hranou hlavnej diery
  const R = B.B.d / 2,
    m6 = [
      [48, 33],
      [132, 33],
      [132, 97],
      [48, 97],
    ];
  flat(plate(bx0, bx1, by0, by1, 0, [[cx, cy, R + 1]]), machined, T);
  m6.forEach(([x, y]) => flat(plateRing(x, y, 3.4, 0), dark, T + 0.06));
  put(
    strip(
      circle(72, (a) => [
        [cx + (R + 1) * Math.cos(a), cy + (R + 1) * Math.sin(a), T],
        [cx + R * Math.cos(a), cy + R * Math.sin(a), T - 1],
      ]),
    ),
    machined,
  );
  // hlavná diera Ø60 s oknami, osadenie a diera Ø36
  const win = [
    { th: -Math.PI / 2, z: B.E.c[2], r: B.E.d / 2 },
    { th: 0, z: B.F.c[2], r: B.F.d / 2 },
    { th: Math.PI, z: B.G.c[2], r: B.G.d / 2 },
  ];
  put(boreWall(cx, cy, R, H.step, T - 1, win), machined);
  flat(plateRing(cx, cy, R, B.C.d / 2), machined, H.step);
  put(boreWall(cx, cy, B.C.d / 2, 0, H.step), machined);
  // bočné diery: od steny po plášť hlavnej diery
  const tube = (r, face, zc, map) =>
    put(
      strip(
        circle(40, (a) => {
          const s = r * Math.cos(a),
            z = zc + r * Math.sin(a);
          return [map(s, face, z), map(s, Math.sqrt(R * R - s * s), z)];
        }),
      ),
      machined.clone(),
    );
  tube(B.E.d / 2, cy - by0, B.E.c[2], (s, d, z) => [cx + s, cy - d, z]).material.side = THREE.DoubleSide;
  tube(B.F.d / 2, bx1 - cx, B.F.c[2], (s, d, z) => [cx + d, cy + s, z]).material.side = THREE.DoubleSide;
  tube(B.G.d / 2, cx - bx0, B.G.c[2], (s, d, z) => [cx - d, cy + s, z]).material.side = THREE.DoubleSide;
  // rebrá vzadu
  const { x, w, y, z } = H.ribs;
  x.forEach((x0) => {
    const s = new THREE.Shape();
    s.moveTo(y[0], z[0]);
    s.lineTo(y[1], z[0]);
    s.lineTo(y[0], z[1]);
    s.closePath();
    const o = put(new THREE.ExtrudeGeometry(s, { depth: w, bevelEnabled: false }), cast);
    o.rotation.set(Math.PI / 2, Math.PI / 2, 0);
    o.position.x = x0 - w / 2;
  });
  return root;
}
function plateRing(x, y, r1, r0) {
  const s = new THREE.Shape();
  s.absarc(x, y, r1, 0, TAU);
  if (r0) {
    const h = new THREE.Path();
    h.absarc(x, y, r0, 0, TAU, true);
    s.holes.push(h);
  }
  return s;
}
