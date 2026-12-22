// Kváder so skosenými hranami. Vychádza z BoxGeometry (24 vrcholov, indexovaná): vrcholy každej steny sa posunú
// dovnútra a medzery medzi stenami vyplnia trojuholníky s rovnakými vrcholmi, takže hrana sa tieňuje plynulo
// ako zaoblená. Počet vrcholov, atribúty aj parametre zostávajú ako pri BoxGeometry – zlučovanie statických
// sietí (core/sceneOptimize) ani export modelu sa tým nemenia.
import * as THREE from 'three';

let extra = null;
// trojuholníky hrán a rohov (rovnaké pre každý kváder) – odvodia sa raz z jednotkovej kocky
function edgeIndex() {
  if (extra) return extra;
  const g = new THREE.BoxGeometry(2, 2, 2),
    P = g.attributes.position,
    N = g.attributes.normal;
  const at = new Map(); // roh (±1, ±1, ±1) + os normály → index vrcholu
  for (let i = 0; i < P.count; i++) {
    const ax = Math.abs(N.getX(i)) > 0.5 ? 0 : Math.abs(N.getY(i)) > 0.5 ? 1 : 2;
    at.set(`${Math.sign(P.getX(i))},${Math.sign(P.getY(i))},${Math.sign(P.getZ(i))},${ax}`, i);
  }
  const v = (c, ax) => at.get(`${c.join(',')},${ax}`);
  const out = [];
  // poloha vrcholu po posune (skosenie 0,5) – len na určenie poradia trojuholníka smerom von
  const pos = (c, ax) => new THREE.Vector3(...c.map((s, k) => (k === ax ? s : s * 0.5)));
  const tri = (a, b, c) => {
    const [pa, pb, pc] = [a, b, c].map((q) => pos(q[0], q[1]));
    const n = pb.clone().sub(pa).cross(pc.clone().sub(pa));
    const mid = pa.clone().add(pb).add(pc);
    const [x, y, z] = [a, b, c].map((q) => v(q[0], q[1]));
    out.push(...(n.dot(mid) > 0 ? [x, y, z] : [x, z, y]));
  };
  for (let ax = 0; ax < 3; ax++) {
    const b = (ax + 1) % 3,
      c = (ax + 2) % 3;
    for (const sb of [-1, 1])
      for (const sc of [-1, 1]) {
        const lo = [0, 0, 0],
          hi = [0, 0, 0];
        lo[ax] = -1;
        hi[ax] = 1;
        lo[b] = hi[b] = sb;
        lo[c] = hi[c] = sc;
        tri([lo, b], [hi, b], [hi, c]);
        tri([lo, b], [hi, c], [lo, c]);
      }
  }
  for (const x of [-1, 1])
    for (const y of [-1, 1]) for (const z of [-1, 1]) tri([[x, y, z], 0], [[x, y, z], 1], [[x, y, z], 2]);
  extra = out;
  return out;
}

const MIN_SIDE = 0.05; // tenšie plechy a štítky ostávajú ostré
const MAX_R = 0.07;
const bevelRadius = (w, h, d) => {
  const s = Math.min(Math.abs(w), Math.abs(h), Math.abs(d));
  return s < MIN_SIDE ? 0 : Math.min(MAX_R, s * 0.16);
};

function bevelBox(w, h, d, r = bevelRadius(w, h, d)) {
  const g = new THREE.BoxGeometry(w, h, d);
  if (!(r > 0)) return g;
  const P = g.attributes.position,
    N = g.attributes.normal,
    a = P.array,
    n = N.array;
  for (let i = 0; i < a.length; i++) if (Math.abs(n[i]) < 0.5) a[i] -= Math.sign(a[i]) * r;
  // záporný rozmer kvádra by otočil steny naopak – hrany sa preto pridávajú len pri kladných rozmeroch
  if (w > 0 && h > 0 && d > 0) {
    const base = Array.from(g.index.array);
    g.setIndex([...base, ...edgeIndex()]);
    g.addGroup(base.length, edgeIndex().length, 0);
  }
  return g;
}

export { bevelBox, bevelRadius };
