// 3D model navarovacej bunky Fronius Compact Cladding Cell podľa fotografií výrobcu: plošina, otočný stôl, stĺp
// s mechmi, výložník, horák s metrovou trubkou, odsávacie rameno, rozvádzač, panel HMI-T21, ovládač HMI-RC a závesy.
// Mierka 1 = 100 mm; rozmery neuvedené v podkladoch sú odčítané z fotografií. Nápisy sú vlastná jednoduchá kresba.
import * as THREE from 'three';
import { CLAD, PARTS, SAMPLES } from './cladProcess';
import { bellowsTex, boltCircle, canvasTex, louvres, makeDecal, texRepeat, textDraw } from './precisionDetail';

export const TOP = 7; // výška upínacej dosky
const ARM = 14.8; // od osi výložníka po hrot volfrámu
const HMI_PX = [1280, 720];
export { HMI_PX };
// poloha hrotu (mm od osi stola a nad doskou) v scéne; horák smeruje k −x
export const c2w = (x, z) => [-x / 100, TOP + z / 100, 0];

const ovalLabel = (g, w, h) => {
  g.clearRect(0, 0, w, h);
  g.fillStyle = '#eef0f1';
  g.beginPath();
  g.ellipse(w / 2, h / 2, w / 2 - 3, h / 2 - 3, 0, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = '#b3bac0';
  g.lineWidth = 3;
  g.stroke();
  g.fillStyle = '#c4161c';
  g.font = `italic bold ${Math.round(h * 0.5)}px Arial, sans-serif`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText('Fronius', w / 2, h * 0.53);
};
const warnLabel = (g, w, h) => {
  g.clearRect(0, 0, w, h);
  g.fillStyle = '#f1e6b8';
  g.strokeStyle = '#17191b';
  g.lineWidth = w * 0.05;
  g.lineJoin = 'round';
  g.beginPath();
  g.moveTo(w / 2, h * 0.08);
  g.lineTo(w * 0.94, h * 0.9);
  g.lineTo(w * 0.06, h * 0.9);
  g.closePath();
  g.fill();
  g.stroke();
  g.fillStyle = '#17191b';
  g.beginPath();
  [
    [0.56, 0.34],
    [0.4, 0.6],
    [0.5, 0.6],
    [0.44, 0.82],
    [0.63, 0.52],
    [0.52, 0.52],
  ].forEach(([x, y], i) => (i ? g.lineTo(x * w, y * h) : g.moveTo(x * w, y * h)));
  g.fill();
};

export function buildClad({ kit, det, M, grp, wire = 0xd9d4c4 }) {
  const { add, box, cylX, cylY, cylZ, rod, hitProxy, orient } = kit,
    { rbox, cable } = det;
  const v = (x, y, z) => new THREE.Vector3(x, y, z);
  const decal = makeDecal(add);
  const label = (p, w, x, y, z, ry = 0, rx = 0) => decal(p, w, w * 0.3, ovalLabel, x, y, z, ry, 384, rx);

  // ---------- plošina ----------
  const base = grp('zakladna');
  rbox(base, -7.6, 22.6, 1.1, 2.1, -10.6, 7.2, M.anth, 0.06);
  box(base, -7.5, 22.5, 2.1, 2.2, -10.5, 7.1, M.deck);
  for (const x of [-6, 7.5, 21])
    for (const z of [-9.4, 6]) {
      cylY(base, 0.62, 0.42, 0, 0.22, x, z, M.black, 20);
      cylY(base, 0.13, 0.13, 0.2, 1.1, x, z, M.steel, 12);
    }
  for (const x of [1.4, 12]) box(base, x, x + 2.2, 0.35, 1.1, -10.2, 6.9, M.black); // kapsy pre vidlice vozíka
  rbox(base, 4.8, 11.2, 0.75, 2.05, 7.25, 9.1, M.red, 0.08); // červený schodík
  box(base, 5, 11, 2.05, 2.1, 7.4, 9, M.rubber);
  for (const x of [-4.6, 13]) decal(base, 0.5, 0.45, warnLabel, x, 1.6, 7.22);

  // ---------- otočný stôl ----------
  const table = grp('stol');
  const oct = add(table, new THREE.CylinderGeometry(5.1, 5.35, 3, 8), M.red, 0, 3.7, 0);
  oct.rotation.y = Math.PI / 8;
  const octF = 4.82;
  for (const x of [-1.72, 1.72]) box(table, x - 0.22, x + 0.22, 2.35, 3.3, octF - 0.4, octF + 0.02, M.black);
  label(table, 1.9, 0, 3.75, octF + 0.03);
  {
    // mriežka pohonu na šikmom boku
    const f = kit.face(table, Math.sin(Math.PI / 4) * 4.78, 3.7, Math.cos(Math.PI / 4) * 4.78, Math.PI / 4);
    box(f, -0.75, 0.75, -0.6, 0.6, 0, 0.12, M.black);
    louvres(kit, f, -0.62, 0.62, -0.5, 0.5, 0.12, 6, M.steelDark, 0.03);
  }
  cylY(table, 6.25, 6.25, 5.25, 6.84, 0, 0, M.red, 96);
  add(table, new THREE.RingGeometry(5.06, 6.22, 96), M.redTop, 0, 6.845, 0).rotation.x = -Math.PI / 2;
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    cylY(table, 0.07, 0.07, 6.84, 6.88, Math.cos(a) * 5.95, Math.sin(a) * 5.95, M.steel, 8);
  }
  for (const a of [0.95, 1.14, 2.75]) {
    const g = new THREE.Group();
    g.position.set(Math.cos(a) * 5.75, 6.86, Math.sin(a) * 5.75);
    g.rotation.y = Math.PI / 2 - a;
    table.add(g);
    rbox(g, -0.34, 0.34, 0, 0.1, -0.2, 0.2, M.black, 0.03);
    rbox(g, -0.24, 0.24, 0.1, 0.22, -0.14, 0.14, M.yellow, 0.04);
  }
  const spin = new THREE.Group();
  spin.name = 'faceplate';
  table.add(spin);
  cylY(spin, 5, 5, 6.5, TOP, 0, 0, M.plate, 96);
  cylY(spin, 0.62, 0.62, TOP - 0.02, TOP + 0.004, 0, 0, M.black, 32);
  for (let i = 0; i < 8; i++) {
    const g = new THREE.Group();
    g.rotation.y = (i / 8) * Math.PI * 2;
    spin.add(g);
    box(g, 1.35, 4.92, TOP - 0.05, TOP + 0.005, -0.1, 0.1, M.slot);
    cylY(g, 0.2, 0.2, TOP - 0.05, TOP + 0.006, 1.4, 0, M.slot, 16);
  }

  // ---------- stĺp ----------
  const col = grp('stlp');
  const CX = 11.5,
    CZ = -4.3;
  rbox(col, CX - 1.75, CX + 1.75, 2.2, 16, CZ - 1.75, CZ + 1.75, M.anth, 0.06);
  for (const sx of [-1, 1])
    for (const sz of [-1, 1]) {
      box(
        col,
        CX + sx * 1.95 - 0.12,
        CX + sx * 1.95 + 0.12,
        2.2,
        16,
        CZ + sz * 1.55 - 0.42,
        CZ + sz * 1.55 + 0.42,
        M.anth,
      );
      for (let i = 0; i < 9; i++)
        cylZ(col, 0.055, 0.055, CZ + 1.75, CZ + 1.8, CX + sx * 1.45, 3.4 + i * 1.45, M.screw, 8);
    }
  rbox(col, CX - 2.7, CX + 2.7, 2.2, 2.5, CZ - 2.5, CZ + 2.5, M.anth, 0.05);
  for (const sx of [-1, 1]) {
    const sh = new THREE.Shape();
    sh.moveTo(0, 0);
    sh.lineTo(sx * 0.9, 0);
    sh.lineTo(0, 1.9);
    for (const z of [CZ - 1.2, CZ + 1.1])
      add(col, new THREE.ExtrudeGeometry(sh, { depth: 0.14, bevelEnabled: false }), M.anth, CX + sx * 1.75, 2.5, z);
  }
  for (const y of [15.7, 16.05]) rbox(col, CX - 2.45, CX + 2.45, y, y + 0.28, CZ - 2.3, CZ + 2.3, M.anth, 0.05);
  boltCircle(kit, col, 'y', 12, 2.15, [CX, CZ], 16.33, 0.09, 0.1, M.screw);
  // sťažeň: čierne mechy, vľavo svetlá lišta vedenia, tmavá hlava
  const MAST = [16.35, 41.4];
  box(col, CX - 1.25, CX + 1.25, MAST[0], MAST[1], CZ - 1.25, CZ + 0.95, M.black);
  box(col, CX - 1.42, CX - 1.22, MAST[0], MAST[1], CZ - 0.6, CZ + 1.12, M.lightGrey);
  const bellows = [0, 1].map((i) => {
    const m = new THREE.Mesh(
      new THREE.BoxGeometry(2.42, 1, 0.24),
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        roughness: 0.85,
        map: texRepeat(bellowsTex('#3a3e43', '#08090a'), 1, 52 - i * 26),
      }),
    );
    if (!m.material.map) m.material.color.set(0x1b1d20);
    m.position.set(CX + 0.02, 0, CZ + 1.06);
    m.castShadow = m.receiveShadow = true;
    m.userData.noMerge = true;
    m.name = 'mast-bellows';
    col.add(m);
    return m;
  });
  rbox(col, CX - 1.5, CX + 1.5, MAST[1], MAST[1] + 1.9, CZ - 1.45, CZ + 1.35, M.anth, 0.12);
  // vyvažovač hadíc na tenkom ramene
  rod(col, v(CX - 1.2, 37, CZ - 0.4), v(6.4, 36.2, CZ), 0.11, M.anth);
  rod(col, v(6.4, 36.2, CZ), v(6.4, 35.4, CZ), 0.03, M.steel);
  cylZ(col, 0.52, 0.52, CZ - 0.2, CZ + 0.2, 6.4, 34.8, M.orange, 28);
  rod(col, v(6.4, 34.3, CZ), v(6.4, 31.6, CZ), 0.025, M.steel);
  add(col, new THREE.TorusGeometry(0.55, 0.13, 8, 24), M.black, 6.4, 31.2, CZ).rotation.x = Math.PI / 2;
  // dve okrúhle hlavice na hadiciach zavesené na zadnej stene
  for (const [i, x] of [4.6, 8].entries()) {
    cable(
      col,
      [
        v(6.4 + (i - 0.5) * 0.7, 31.2, CZ),
        v(5.2 + i * 1.6, 24, CZ - 1.2),
        v(x - 0.8, 18.5, -9.5),
        v(x + 0.2, 15.6, -11.7),
      ],
      0.13,
      M.cable,
    );
    const sh = new THREE.Shape();
    sh.moveTo(-0.28, 1.7);
    sh.lineTo(0.28, 1.7);
    sh.lineTo(1, -0.6);
    sh.lineTo(-1, -0.6);
    add(col, new THREE.ExtrudeGeometry(sh, { depth: 0.1, bevelEnabled: false }), M.red, x, 13.6, -12.1);
    cylZ(col, 1.42, 1.42, -12, -11.6, x, 11.9, M.black, 40);
    cylZ(col, 1.1, 1.05, -11.6, -11.5, x, 11.9, M.rubber, 40);
  }
  // zväzok hadíc po stĺpe
  for (const [i, r] of [0.2, 0.17, 0.15].entries())
    cable(
      col,
      [
        v(CX - 0.6 + i * 0.42, 16.6, CZ + 2.35),
        v(CX - 0.6 + i * 0.4, 9, CZ + 2.3),
        v(CX - 0.9 + i * 0.4, 3.6, CZ + 2.5),
        v(CX + 1.6 + i * 0.5, 2.5, CZ + 3 + i * 0.2),
        v(14.8, 2.5, -1.6 + i * 0.3),
      ],
      r,
      M.cable,
    );
  const hoses = [0, 1, 2].map((i) => {
    const h = rod(col, v(0, 0, 0), v(0, 1, 0), 0.16 - i * 0.015, M.cable);
    h.userData.noMerge = true;
    return h;
  });

  // ---------- saňa, prevodovka a výložník ----------
  const carriage = grp('vylozenie');
  const FZ = CZ + 1.25; // čelo saní
  rbox(carriage, CX - 1.35, CX + 1.35, -1.4, 3.1, FZ, FZ + 0.45, M.alu, 0.06);
  cylZ(carriage, 0.95, 0.9, FZ + 0.45, FZ + 1.05, CX + 0.1, 2, M.alu, 28);
  cylZ(carriage, 0.42, 0.42, FZ + 1.05, FZ + 1.2, CX + 0.1, 2, M.steelDark, 20);
  boltCircle(kit, carriage, 'z', 6, 0.72, [CX + 0.1, 2], FZ + 1.05, 0.08, 0.07, M.screw);
  rbox(carriage, CX + 0.85, CX + 1.6, 1.75, 2.75, FZ + 0.35, FZ + 1.05, M.alu, 0.06);
  cylX(carriage, 0.42, 0.42, CX + 1.6, CX + 3.6, 2.28, FZ + 0.7, M.black, 24);
  rbox(carriage, CX - 1.45, CX + 0.85, -3.05, -1.15, FZ + 0.1, FZ + 2, M.red, 0.08);
  label(carriage, 1.35, CX - 0.2, -2, FZ + 2.02);
  // visiaca energetická reťaz vpravo
  {
    const pts = [];
    for (let i = 0; i <= 34; i++) {
      const t = i / 34,
        a = Math.PI * t;
      pts.push([CX + 3.1 - Math.cos(a) * 1.15, -1.2 - Math.sin(a) * 2.9]);
    }
    pts.forEach(([x, y], i) => {
      const n = pts[Math.min(i + 1, 34)],
        q = pts[Math.max(i - 1, 0)];
      const b = add(carriage, new THREE.BoxGeometry(0.2, 0.36, 0.62), i % 2 ? M.black : M.plastic, x, y, FZ + 0.9);
      b.rotation.z = Math.atan2(n[1] - q[1], n[0] - q[0]);
    });
  }
  const boom = new THREE.Group();
  boom.name = 'boom';
  carriage.add(boom);
  const BZ0 = FZ + 0.5,
    BZ1 = -0.9;
  rbox(boom, -0.9, 23, -0.85, 1, BZ0, BZ1, M.red, 0.07);
  box(boom, 1.4, 22.6, -1, -0.85, BZ0 + 0.3, BZ1 - 0.2, M.black); // ozubená tyč na spodku
  box(boom, 1.4, 22.9, 1, 1.12, BZ0 + 0.15, BZ1 - 0.1, M.redTop);
  box(boom, 12.4, 20.8, 1.1, 1.32, BZ0 + 0.3, BZ1 - 0.3, M.red);
  box(boom, 1.4, 12.2, 0.42, 0.46, BZ1, BZ1 + 0.02, M.redDark);
  for (let i = 0; i < 16; i++) cylZ(boom, 0.05, 0.05, BZ1, BZ1 + 0.03, 2 + i * 1.32, 0.78, M.screw, 8);
  label(boom, 2.7, 20.8, 0.02, BZ1 + 0.03);
  for (const [x, t] of [
    [5.2, '← X −'],
    [6, 'Y'],
    [6.8, 'X + →'],
  ])
    decal(
      boom,
      t === 'Y' ? 0.46 : 0.6,
      t === 'Y' ? 0.46 : 0.24,
      textDraw(t === 'Y' ? '✛' : t, '#22262a', { bg: '#eceeef', size: 0.6 }),
      x,
      -0.1,
      BZ1 + 0.03,
      0,
      128,
    );
  // podávač horúceho drôtu na výložníku
  rbox(boom, 2.7, 6.1, 1.05, 3, BZ0 + 0.1, BZ1 + 0.25, M.red, 0.12);
  decal(boom, 1.5, 0.42, textDraw('Fronius', '#fff', { italic: true, size: 0.8 }), 4.2, 2.1, BZ1 + 0.28, 0, 256);

  // ---------- horák ----------
  const torch = grp('horak', boom);
  rbox(torch, -1.25, 1.25, -4.6, 9.8, -0.9, -0.62, M.red, 0.05);
  for (const x of [-1.25, 1.13]) box(torch, x, x + 0.12, -4.4, 9.6, -0.62, -0.42, M.red);
  for (let i = 0; i < 8; i++)
    for (const x of [-1, 1]) cylZ(torch, 0.05, 0.05, -0.62, -0.58, x, -4 + i * 1.85, M.screw, 8);
  // pohon osi hrotu a podávače
  rbox(torch, -1.1, 0.35, 5.7, 8.5, -0.6, 0.75, M.anthLight, 0.08);
  rbox(torch, -1.05, 1.2, 2.7, 6, -0.6, 1, M.black, 0.08);
  for (const x of [-0.55, 0.15, 0.7])
    for (const y of [3.1, 4.4, 5.6]) cylZ(torch, 0.07, 0.07, 1, 1.05, x, y, M.steel, 8);
  for (const x of [-0.75, 0.15, 0.7]) {
    cable(torch, [v(x, 8.4, 0.2), v(x, 10.1, 0.1), v(x + 0.35, 10.3, -0.3), v(x + 0.5, 8.8, -0.35)], 0.1, M.cable);
    cylY(torch, 0.13, 0.13, 8.3, 8.75, x, 0.2, M.steelDark, 12);
  }
  cable(torch, [v(-0.6, 2.8, 0.4), v(-0.75, 0.8, 0.5), v(-0.3, -0.6, 0.35), v(-0.1, -1.6, 0.1)], 0.12, M.cable);
  cable(torch, [v(0.3, 2.8, 0.4), v(0.7, 1.2, 0.6), v(0.35, -0.5, 0.35), v(0.12, -1.6, 0.1)], 0.1, M.cable);
  cable(
    torch,
    [v(3, 2, -1.4), v(1.9, 2.15, -0.6), v(0.9, 1.5, 0.4), v(0.25, -0.2, 0.3), v(0.15, -1.5, 0.15)],
    0.09,
    M.cable,
  );
  cable(torch, [v(3, 2.4, -1.5), v(1.6, 2.9, -0.5), v(0.9, 2.2, 0.2)], 0.06, M.green);
  // vedenie a dve svorky trubky horáka
  box(torch, -0.42, 0.42, -4.5, -1.1, -0.62, -0.36, M.black);
  for (const y of [-1.75, -4.05]) {
    rbox(torch, -0.75, 0.6, y - 0.25, y + 0.3, -0.36, 0.34, M.alu, 0.04);
    rbox(torch, 0.6, 0.92, y - 0.16, y + 0.2, -0.2, 0.2, M.yellow, 0.04);
    cylZ(torch, 0.07, 0.07, 0.34, 0.4, -0.5, y, M.screw, 8);
  }
  cylY(torch, 0.27, 0.27, -5.6, -1.2, 0, 0, M.lightGrey, 28);
  cylY(torch, 0.2, 0.24, -6.1, -5.6, 0, 0, M.black, 24);
  cylY(torch, 0.16, 0.16, -ARM + 0.5, -6.1, 0, 0, M.chrome, 28);
  for (const y of [-9.1, -12]) cylY(torch, 0.19, 0.19, y - 0.22, y + 0.22, 0, 0, M.steel, 24);
  cable(torch, [v(0.24, -5, 0.05), v(-0.45, -6.4, 0.2), v(-0.42, -8, 0.15), v(0.02, -9.3, 0.25)], 0.07, M.cable);
  // výmenné hlavy: 90° na otvory, priama na čelné plochy; počiatok = os trubky vo výške hrotu
  const heads = {};
  for (const k of ['bore', 'face']) {
    const g = new THREE.Group();
    g.position.y = -ARM;
    g.name = `head-${k}`;
    torch.add(g);
    heads[k] = g;
  }
  {
    const g = heads.bore;
    cylY(g, 0.16, 0.16, -0.12, 0.52, 0, 0, M.copper, 28);
    cylX(g, 0.075, 0.085, -0.27, -0.14, 0, 0, M.ceramic, 20);
    cylX(g, 0.006, 0.016, -CLAD.reach / 100, -0.26, 0, 0, M.tungsten, 10);
    cable(g, [v(-0.1, 0.5, 0.13), v(-0.19, 0.3, 0.13), v(-0.3, 0.1, 0.06), v(-0.355, 0.012, 0.012)], 0.012, M.wire);
    cable(g, [v(-0.1, 0.5, 0.13), v(-0.18, 0.32, 0.13), v(-0.25, 0.2, 0.09)], 0.03, M.steelDark);
  }
  {
    const g = heads.face;
    cylY(g, 0.11, 0.16, 0.36, 0.52, 0, 0, M.copper, 28);
    cylY(g, 0.075, 0.11, 0.09, 0.36, 0, 0, M.ceramic, 24);
    cylY(g, 0.006, 0.018, 0, 0.1, 0, 0, M.tungsten, 10);
    cable(g, [v(-0.2, 0.5, 0.12), v(-0.24, 0.3, 0.12), v(-0.12, 0.08, 0.06), v(-0.012, -0.012, 0.01)], 0.012, M.wire);
    cable(g, [v(-0.16, 0.52, 0.08), v(-0.24, 0.34, 0.12), v(-0.17, 0.16, 0.08)], 0.03, M.steelDark);
  }
  // cievky drôtu v čiernych krytoch na boku podávača
  const spools = [3.4, 5.2].map((y) => {
    const g = new THREE.Group();
    g.position.set(1.34, y, 0.2);
    torch.add(g);
    cylX(g, 0.62, 0.62, 0, 0.3, 0, 0, M.wire, 28);
    for (const x of [-0.04, 0.3]) cylX(g, 0.76, 0.76, x, x + 0.04, 0, 0, M.black, 28);
    box(g, 0.34, 0.36, -0.6, 0.6, -0.07, 0.07, M.lightGrey);
    return g;
  });

  // ---------- odsávacie rameno ----------
  const fume = grp('odsavanie', torch);
  rbox(fume, -3.7, -1.25, -1.3, -0.3, -0.75, 0.05, M.white, 0.08);
  rbox(fume, -3.8, -2.7, -1.9, 0.6, -0.8, 0.35, M.white, 0.1);
  const J = [v(-3.25, -1.9, -0.2), v(-3.25, -4.6, 0), v(-5.4, -7.4, 0.5), v(-3.1, -10, 0.5), v(-1.75, -10.95, 0.35)];
  rod(fume, J[0], J[1], 0.42, M.white, 24);
  rod(fume, J[1], J[2], 0.36, M.white, 24);
  rod(fume, J[2], J[3], 0.34, M.white, 24);
  for (const [a, b] of [
    [J[1], J[2]],
    [J[2], J[1]],
    [J[2], J[3]],
    [J[3], J[2]],
  ])
    rod(fume, a, a.clone().lerp(b, 0.27), 0.45, M.red, 24);
  for (const q of J.slice(1, 4)) {
    add(fume, new THREE.SphereGeometry(0.6, 24, 16), M.red, q.x, q.y, q.z);
    cylZ(fume, 0.16, 0.16, q.z + 0.5, q.z + 0.66, q.x, q.y, M.black, 12);
  }
  const hood = add(fume, new THREE.CylinderGeometry(0.34, 0.82, 1, 28, 1, true), M.redHood);
  hood.quaternion.setFromUnitVectors(v(0, 1, 0), J[3].clone().sub(J[4]).normalize());
  hood.position.copy(J[3]).lerp(J[4], 0.75);

  // ---------- rozvádzač a zdroje ----------
  const cab = grp('rozvadzac');
  const X0 = 14.7,
    X1 = 22.2,
    ZF = 6.1;
  rbox(cab, X0, X1, 2.2, 6, -1.6, ZF, M.anth, 0.06);
  rbox(cab, X0 + 0.05, X1 - 0.05, 6.05, 19, -1.55, ZF - 0.05, M.anth, 0.06);
  const XM = (X0 + X1) / 2;
  box(cab, XM - 0.02, XM + 0.02, 6.2, 18.8, ZF - 0.05, ZF - 0.03, M.black);
  for (const [a, b] of [
    [X0 + 0.15, XM - 0.06],
    [XM + 0.06, X1 - 0.15],
  ]) {
    rbox(cab, a, b, 6.2, 18.85, ZF - 0.06, ZF + 0.03, M.anthLight, 0.03);
    for (const [x, y] of [
      [a < XM - 1 ? a + 0.75 : b - 1.75, 16.8],
      [a < XM - 1 ? a + 0.75 : b - 1.75, 7],
    ]) {
      box(cab, x, x + 1, y, y + 1.2, ZF + 0.03, ZF + 0.06, M.black);
      louvres(kit, cab, x + 0.07, x + 0.93, y + 0.06, y + 1.14, ZF + 0.06, 7, M.steelDark, 0.03);
    }
  }
  rbox(cab, XM + 0.25, XM + 0.45, 11.6, 13, ZF + 0.03, ZF + 0.17, M.black, 0.04);
  decal(cab, 1.35, 1.2, warnLabel, X0 + 1.95, 12.1, ZF + 0.05);
  label(cab, 3.1, XM + 0.3, 4.1, ZF + 0.03);
  const mainSw = new THREE.Group();
  mainSw.position.set(X0 + 2.9, 16.1, ZF + 0.03);
  cab.add(mainSw);
  box(mainSw, -0.5, 0.5, -0.5, 0.5, 0, 0.04, M.yellow);
  hitProxy(mainSw, 0.62, 0, 0, 0.1);
  const mainKnob = new THREE.Group();
  mainSw.add(mainKnob);
  cylZ(mainKnob, 0.34, 0.34, 0.04, 0.16, 0, 0, M.black, 28);
  box(mainKnob, -0.08, 0.08, -0.36, 0.36, 0.16, 0.32, M.redLit);
  // dva zdroje TIG (oblúk a horúci drôt) s chladičom za stĺpom
  for (const [i, z] of [-9.6, -6.6].entries()) {
    rbox(cab, 14.6, 19.2, 2.35, 4.1, z, z + 2.5, M.anthLight, 0.08);
    for (const y of [4.2, 6.9]) {
      if (i && y > 5) continue;
      rbox(cab, 14.6, 19.2, y, y + 2.6, z, z + 2.5, M.red, 0.12);
      box(cab, 14.52, 14.6, y + 0.3, y + 2.3, z + 0.25, z + 2.25, M.white);
      box(cab, 14.49, 14.52, y + 1.5, y + 2.1, z + 0.5, z + 1.5, M.black);
    }
  }
  // odsávacia a chladiaca jednotka
  rbox(cab, 19.6, 22.3, 2.2, 8.6, -10, -5.4, M.white, 0.08);
  louvres(kit, cab, 19.9, 22, 3, 5, -5.4, 8, M.steelDark, 0.03);

  // maják na bielej tyči
  cylY(cab, 0.1, 0.1, 19, 22.2, X1 - 1.2, 0.6, M.white, 12);
  const lampG = new THREE.Group();
  lampG.position.set(X1 - 1.2, 22.2, 0.6);
  cab.add(lampG);
  cylY(lampG, 0.3, 0.3, -0.1, 0, 0, 0, M.white, 24);
  const lamps = {};
  ['green', 'yellow', 'red'].forEach(
    (k, i) => (lamps[k] = cylY(lampG, 0.26, 0.26, i * 0.42, i * 0.42 + 0.4, 0, 0, M[`lamp_${k}`], 24)),
  );
  cylY(lampG, 0.28, 0.2, 1.26, 1.4, 0, 0, M.white, 24);

  // ---------- fľaše argónu ----------
  const gas = grp('plyn');
  for (const x of [-10.3, -7.9]) {
    cylY(gas, 1.05, 1.05, 0.1, 13.4, x, -10.3, M.lightGrey, 32);
    add(gas, new THREE.SphereGeometry(1.05, 28, 12, 0, Math.PI * 2, 0, Math.PI / 2), M.argon, x, 13.4, -10.3);
    cylY(gas, 0.32, 0.3, 14.3, 15, x, -10.3, M.steelDark, 16);
  }
  box(gas, -11.6, -6.6, 8.6, 8.9, -11.5, -11.2, M.anth);
  rod(gas, v(-11.4, 9, -9.2), v(-6.8, 9, -9.2), 0.05, M.steel);
  decal(gas, 1.5, 0.7, textDraw('ARGÓN', '#1c2124', { bg: '#e8ebe6', size: 0.5 }), -7.9, 11, -9.24, 0, 256);
  rbox(gas, -8.35, -7.45, 15, 15.6, -10.6, -9.9, M.brass, 0.08);
  cylZ(gas, 0.45, 0.45, -9.9, -9.7, -8.45, 15.75, M.steelDark, 24);
  const gauge = decal(
    gas,
    0.8,
    0.8,
    (g, w) => {
      g.fillStyle = '#f5f6f4';
      g.beginPath();
      g.arc(w / 2, w / 2, w / 2 - 2, 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = '#20262a';
      g.lineWidth = 5;
      for (let i = 0; i <= 10; i++) {
        const a = Math.PI * (0.75 + 0.15 * i);
        g.beginPath();
        g.moveTo(w / 2 + Math.cos(a) * w * 0.44, w / 2 + Math.sin(a) * w * 0.44);
        g.lineTo(w / 2 + Math.cos(a) * w * 0.34, w / 2 + Math.sin(a) * w * 0.34);
        g.stroke();
      }
    },
    -8.45,
    15.75,
    -9.69,
    0,
    128,
  );
  if (gauge) gauge.renderOrder = 1;
  const needle = new THREE.Group();
  needle.position.set(-8.45, 15.75, -9.66);
  gas.add(needle);
  box(needle, -0.02, 0.02, -0.06, 0.32, 0, 0.02, M.red);
  const valve = new THREE.Group();
  valve.position.set(-7.35, 15.3, -9.75);
  gas.add(valve);
  cylZ(valve, 0.1, 0.1, -0.2, 0.2, 0, 0, M.steel, 12);
  const valveKnob = new THREE.Group();
  valve.add(valveKnob);
  cylZ(valveKnob, 0.34, 0.34, 0.15, 0.4, 0, 0, M.blue, 10);
  hitProxy(valve, 0.65, 0, 0, 0.2);
  cable(
    gas,
    [v(-7.6, 15.1, -9.8), v(-6.4, 9, -11.4), v(-2, 3, -11.8), v(8, 2.6, -10.8), v(14.6, 3, -9)],
    0.08,
    M.cable,
  );

  // ---------- panel HMI-T21 ----------
  const hmi = grp('hmi');
  const desk = new THREE.Group();
  desk.position.set(-10.6, 0, 15.4);
  desk.rotation.y = 0.32;
  hmi.add(desk);
  rbox(desk, -1.7, 1.7, 0, 0.18, -1.9, 1.5, M.black, 0.06);
  {
    const post = new THREE.Group();
    post.position.set(0, 0.15, 0.55);
    post.rotation.x = -0.16;
    desk.add(post);
    rbox(post, -1.15, 1.15, 0, 10.4, -0.9, 0.1, M.black, 0.08);
    rbox(post, -1.2, 1.2, 0, 1.5, -0.95, 0.35, M.anthLight, 0.08);
  }
  const face = new THREE.Group();
  face.position.set(0, 12.6, -0.55);
  face.rotation.x = -0.3;
  desk.add(face);
  rbox(face, -2.95, 2.95, -2.35, 2, -0.45, 0, M.white, 0.14);
  rbox(face, -2.8, 2.8, -1.4, 1.88, -0.02, 0.05, M.glass, 0.05);
  const display = add(
    face,
    new THREE.PlaneGeometry(5.24, 2.95),
    new THREE.MeshBasicMaterial({ color: 0x101418, toneMapped: false }),
    0,
    0.24,
    0.056,
  );
  display.userData.noMerge = true;
  display.name = 'hmi-display';
  display.castShadow = false;
  for (const sx of [-1, 1]) {
    rbox(face, sx * 3.28 - 0.1, sx * 3.28 + 0.1, -2.35, 2.3, -0.12, 0.24, M.alu, 0.05);
    for (const y of [-1.9, 1.7])
      box(face, Math.min(sx * 2.9, sx * 3.25), Math.max(sx * 2.9, sx * 3.25), y - 0.1, y + 0.1, -0.2, 0, M.alu);
  }
  const keyBtn = {};
  [
    ['home', M.blue],
    ['preheat', M.blue],
    ['cool', M.white],
    ['reset', M.black],
    ['start', M.greenBtn],
    ['stop', M.redLit],
  ].forEach(([k, m], i) => {
    const g = new THREE.Group();
    g.position.set(-2.35 + i * 0.66, -1.88, 0);
    face.add(g);
    cylZ(g, 0.17, 0.17, 0, 0.05, 0, 0, M.steelDark, 20);
    cylZ(g, 0.13, 0.13, 0.05, 0.13, 0, 0, m, 20);
    hitProxy(g, 0.26, 0, 0, 0.08);
    keyBtn[k] = g;
  });
  const estopG = new THREE.Group();
  estopG.position.set(2.25, -1.88, 0);
  face.add(estopG);
  cylZ(estopG, 0.33, 0.33, 0, 0.05, 0, 0, M.yellow, 28);
  const estop = new THREE.Group();
  estopG.add(estop);
  cylZ(estop, 0.14, 0.14, 0.05, 0.18, 0, 0, M.black, 16);
  cylZ(estop, 0.25, 0.22, 0.18, 0.32, 0, 0, M.redLit, 28);
  hitProxy(estopG, 0.4, 0, 0, 0.15);

  // ručný ovládač HMI-RC na stojane
  const rc = grp('rc');
  const rcG = new THREE.Group();
  rcG.position.set(5.4, 0, 12.6);
  rcG.rotation.y = -0.12;
  rc.add(rcG);
  rbox(rcG, -1.35, 1.35, 0, 0.14, -1.1, 1.1, M.anth, 0.04);
  {
    const sh = new THREE.Shape();
    sh.moveTo(-0.95, 0);
    sh.lineTo(0.95, 0);
    sh.lineTo(0.3, 2.1);
    sh.lineTo(-0.3, 2.1);
    add(rcG, new THREE.ExtrudeGeometry(sh, { depth: 0.9, bevelEnabled: false }), M.black, 0, 0.14, -0.45);
  }
  label(rcG, 0.95, 0, 0.6, 0.47);
  rbox(rcG, -0.3, 0.3, 2, 9.6, -0.32, 0.32, M.black, 0.05);
  const hand = new THREE.Group();
  hand.position.set(0, 10.3, 0.25);
  hand.rotation.x = -0.5;
  rcG.add(hand);
  rbox(hand, -0.72, 0.72, -1.2, 1.2, -0.28, 0, M.lightGrey, 0.16);
  rbox(hand, -0.78, 0.78, -1.26, 1.26, -0.2, -0.08, M.black, 0.16);
  const rcDisplay = add(
    hand,
    new THREE.PlaneGeometry(1.16, 0.74),
    new THREE.MeshBasicMaterial({ color: 0x0b1210, toneMapped: false }),
    0,
    0.62,
    0.012,
  );
  rcDisplay.userData.noMerge = true;
  rcDisplay.castShadow = false;
  const rcBtn = {};
  for (let r = 0; r < 5; r++)
    for (let q = 0; q < 4; q++) {
      const key = { '0,0': 'zUp', '1,0': 'zDown', '0,1': 'xMinus', '0,2': 'xPlus' }[`${r},${q}`];
      const g = new THREE.Group();
      g.position.set(-0.46 + q * 0.307, 0.02 - r * 0.24, 0);
      hand.add(g);
      rbox(g, -0.12, 0.12, -0.085, 0.085, 0, 0.04, key ? M.blue : r === 4 ? M.redLit : M.white, 0.02);
      if (key) {
        hitProxy(g, 0.15, 0, 0, 0.05);
        rcBtn[key] = g;
      }
    }
  cable(rcG, [v(0, 9.2, -0.1), v(0.5, 6, 0.4), v(0.4, 2, 0.6), v(1.2, 0.2, -0.6), v(2, 0.15, -3)], 0.06, M.cable);

  // ---------- ochranné závesy ----------
  const curt = grp('zavesy');
  const Y0 = 1.3,
    Y1 = 20;
  const sheet = (w, h, seed, mat) => {
    const nx = Math.max(12, Math.round(w * 3)),
      geo = new THREE.PlaneGeometry(w, h, nx, 6),
      p = geo.attributes.position,
      colr = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i) + w / 2,
        y = p.getY(i) / h + 0.5,
        k = (x + seed) % 2.9; // pás 2,9 so svojím prekrytím
      p.setZ(i, (0.09 * Math.sin((x + seed) * 2.1) + 0.05 * Math.sin((x + seed) * 5.3)) * (1.25 - y));
      const d = k < 0.75 ? 0.5 : 1;
      colr.set([d, d * d, d * d], i * 3);
    }
    geo.setAttribute('color', new THREE.BufferAttribute(colr, 3));
    geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, mat);
    m.userData.noMerge = true;
    m.name = 'curtain';
    return m;
  };
  // rám so závesom od počiatku skupiny v smere −x (dĺžka w)
  const panel = (p, w, seed, { mat = M.curtain, wheels = false, legs = true } = {}) => {
    const g = new THREE.Group();
    p.add(g);
    rbox(g, -w, 0, Y1 - 0.45, Y1, -0.2, 0.2, M.anth, 0.04);
    box(g, -w, 0, Y0 - 0.2, Y0 + 0.05, -0.14, 0.14, M.anth);
    for (const x of [-w, -0.4]) rbox(g, x, x + 0.4, Y0 - 0.2, Y1, -0.2, 0.2, M.anth, 0.04);
    for (let i = 0; i < Math.floor(w / 1.1); i++) cylZ(g, 0.09, 0.09, 0.2, 0.26, -0.8 - i * 1.1, Y1 - 0.75, M.steel, 8);
    box(g, -w + 0.4, -0.4, Y1 - 0.95, Y1 - 0.45, 0.1, 0.18, M.anth);
    const s = sheet(w - 0.6, Y1 - Y0 - 0.9, seed, mat);
    s.position.set(-w / 2, (Y0 + Y1 - 0.9) / 2, 0.02);
    g.add(s);
    if (wheels)
      for (const x of [-w + 0.3, -0.3]) {
        cylX(g, 0.42, 0.42, x - 0.14, x + 0.14, 0.42, 0, M.rubber, 20);
        box(g, x - 0.22, x + 0.22, 0.42, Y0 - 0.2, -0.1, 0.1, M.steel);
      }
    else if (legs)
      for (const x of [-w + 0.3, -0.3]) {
        cylY(g, 0.1, 0.1, 0.12, Y0, x, 0, M.steel, 10);
        cylY(g, 0.36, 0.3, 0, 0.14, x, 0, M.steelDark, 16);
      }
    return { g, s };
  };
  const at = (x, z, ry) => {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = ry;
    curt.add(g);
    return g;
  };
  const XL = -13,
    XR = 24.6,
    ZB = -13,
    ZFr = 11;
  panel(at(XR, ZB, 0), 18.8, 0);
  panel(at(XR - 18.8, ZB, 0), 18.8, 1.3);
  panel(at(XL, ZB, Math.PI / 2), 12, 0.6); // +z
  panel(at(XL, ZB + 12, Math.PI / 2), 12, 2.1);
  panel(at(XR, ZB, Math.PI / 2), 12, 1.7);
  panel(at(XR, ZB + 12, Math.PI / 2), 12, 0.3);
  // červený rám s tmavými plechmi na zadnej stene za stolom
  for (const y of [4.6, 8.8, 13.2]) box(curt, -6.6, 9.8, y, y + 0.5, ZB + 0.35, ZB + 0.6, M.red);
  for (const x of [-6.6, 1.2, 9.4]) box(curt, x, x + 0.45, 2, 19, ZB + 0.35, ZB + 0.62, M.red);
  for (const [y, h] of [
    [5.1, 3.7],
    [9.3, 3.9],
  ])
    box(curt, -6.2, 9.4, y, y + h, ZB + 0.3, ZB + 0.4, M.anthLight);
  // predok: pevný diel vľavo a dvojdielna skladacia brána na kolieskach
  const FIX = 5.4,
    LEAF = (XR - XL - FIX) / 2;
  panel(at(XL + FIX, ZFr, 0), FIX, 0.9, { mat: M.curtainGate }).s.raycast = () => {};
  const leaf1 = at(XR, ZFr, 0);
  const A = panel(leaf1, LEAF, 0.2, { mat: M.curtainGate, wheels: true });
  const leaf2 = new THREE.Group();
  leaf2.position.set(-LEAF, 0, 0);
  leaf1.add(leaf2);
  const Bp = panel(leaf2, LEAF, 1.9, { mat: M.curtainGate, wheels: true });
  A.s.raycast = Bp.s.raycast = () => {};
  const handle = new THREE.Group();
  handle.position.set(-LEAF + 0.2, 11, 0.25);
  leaf2.add(handle);
  rbox(handle, -0.14, 0.14, -0.9, 0.9, 0.1, 0.3, M.alu, 0.05);
  hitProxy(handle, 0.9, 0, 0, 0.2);
  // zástrčka blokovacieho spínača na pevnom diele
  rbox(curt, XL + FIX - 0.5, XL + FIX - 0.05, 12.6, 14, ZFr + 0.2, ZFr + 0.55, M.yellow, 0.05);
  const setGate = (k) => {
    // k = 0 otvorená (zložená pri pravej stene), 1 zatvorená
    const a = 1 - k;
    leaf1.rotation.y = a * 1.5;
    leaf2.rotation.y = -a * 2.98;
  };

  // ---------- obrobky ----------
  const work = grp('obrobok', spin);
  const cut = new THREE.Plane(new THREE.Vector3(0, 0, -1), 1e4); // X-Ray View: 0 = rez cez os stola
  const planes = [cut];
  const steel = new THREE.MeshStandardMaterial({
    color: 0x5d6266,
    roughness: 0.42,
    metalness: 0.75,
    clippingPlanes: planes,
    clipShadows: true,
  });
  const cast = new THREE.MeshStandardMaterial({
    color: 0x474b4d,
    roughness: 0.55,
    metalness: 0.7,
    clippingPlanes: planes,
    clipShadows: true,
  });
  const dark = new THREE.MeshStandardMaterial({ color: 0x17191b, roughness: 0.8, clippingPlanes: planes });
  const capMat = new THREE.MeshBasicMaterial({ color: 0x5f6d7a, side: THREE.BackSide, clippingPlanes: planes });
  const caps = [];
  const solid = (p, geo, mat) => {
    const m = new THREE.Mesh(geo, mat);
    m.castShadow = m.receiveShadow = true;
    m.userData.noMerge = true;
    p.add(m);
    const q = new THREE.Mesh(geo, capMat);
    q.userData.noMerge = q.userData.excludeFromExport = true;
    q.visible = false;
    q.raycast = () => {};
    p.add(q);
    caps.push(q);
    return m;
  };
  const lathe = (pts) =>
    new THREE.LatheGeometry(
      [...pts, pts[0]].map(([r, z]) => new THREE.Vector2(r / 100, z / 100)),
      96,
    );
  const pit = (p, x, y, z, r) => {
    const m = new THREE.Mesh(new THREE.CircleGeometry(r, 18), dark);
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, y, z);
    m.userData.noMerge = m.userData.excludeFromExport = true;
    p.add(m);
  };
  const parts = {};
  const mk = (k) => {
    const g = new THREE.Group();
    g.position.y = TOP;
    g.name = `part-${k}`;
    g.visible = false;
    work.add(g);
    parts[k] = g;
    return g;
  };
  {
    // liate teleso ventilu s bočnou prírubou
    const g = mk('ventil');
    solid(g, lathe(PARTS.ventil.outline), cast);
    const br = new THREE.LatheGeometry(
      [
        [0.75, 1.7],
        [1.32, 1.7],
        [1.2, 2.3],
        [1.24, 2.62],
        [1.72, 2.66],
        [1.72, 3.1],
        [0.75, 3.1],
        [0.75, 1.7],
      ].map((q) => new THREE.Vector2(...q)),
      64,
    );
    br.rotateZ(-Math.PI / 2);
    br.translate(0, 2.6, 0);
    solid(g, br, cast);
    const hole = new THREE.Mesh(new THREE.CircleGeometry(0.75, 40), dark);
    hole.rotation.y = Math.PI / 2;
    hole.position.set(2.2, 2.6, 0);
    hole.userData.noMerge = hole.userData.excludeFromExport = true;
    g.add(hole);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      pit(g, Math.cos(a) * 1.8, 5.123, Math.sin(a) * 1.8, 0.13);
      const m = new THREE.Mesh(new THREE.CircleGeometry(0.11, 14), dark);
      m.rotation.y = Math.PI / 2;
      m.position.set(3.103, 2.6 + Math.cos(a) * 1.48, Math.sin(a) * 1.48);
      m.userData.noMerge = m.userData.excludeFromExport = true;
      g.add(m);
    }
  }
  {
    // hranol s priechodným otvorom Ø200
    const g = mk('blok');
    const sh = new THREE.Shape();
    sh.moveTo(-3, -3);
    sh.lineTo(3, -3);
    sh.lineTo(3, 3);
    sh.lineTo(-3, 3);
    sh.closePath();
    const h = new THREE.Path();
    h.absarc(0, 0, 1, 0, Math.PI * 2, true);
    sh.holes.push(h);
    const geo = new THREE.ExtrudeGeometry(sh, { depth: 3, bevelEnabled: false, curveSegments: 72 });
    geo.rotateX(-Math.PI / 2);
    solid(g, geo, steel);
    const ring = new THREE.Mesh(new THREE.RingGeometry(1.45, 1.75, 64), dark);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 3.003;
    ring.userData.noMerge = ring.userData.excludeFromExport = true;
    g.add(ring);
    for (const x of [-2.35, 2.35]) for (const z of [-2.35, 2.35]) pit(g, x, 3.003, z, 0.16);
  }
  {
    const g = mk('priruba');
    solid(g, lathe(PARTS.priruba.outline), steel);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      pit(g, Math.cos(a) * 2.05, 1.383, Math.sin(a) * 2.05, 0.12);
    }
  }
  // upínky na doske: stupienok, upínka a skrutka v T-drážke
  const clamps = {};
  for (const [k, r, h] of [
    ['ventil', 2, 0.48],
    ['blok', 3, 0],
    ['priruba', 1.6, 0],
  ]) {
    const G4 = new THREE.Group();
    spin.add(G4);
    clamps[k] = G4;
    for (let i = 0; i < 4; i++) {
      const g = new THREE.Group();
      g.rotation.y = (i / 4) * Math.PI * 2;
      g.position.y = TOP;
      G4.add(g);
      if (h) {
        rbox(g, r - 0.3, r + 1.5, h, h + 0.26, -0.24, 0.24, M.steelDark, 0.04);
        rbox(g, r + 1.1, r + 1.6, 0, h, -0.26, 0.26, M.steelDark, 0.03);
        cylY(g, 0.09, 0.09, 0, h + 0.55, r + 0.6, 0, M.steel, 12);
        cylY(g, 0.19, 0.19, h + 0.26, h + 0.44, r + 0.6, 0, M.steel, 6);
      } else {
        // bočný doraz s prítlačnou skrutkou
        rbox(g, r + 0.55, r + 1.35, 0, 0.75, -0.35, 0.35, M.steelDark, 0.05);
        cylX(g, 0.09, 0.09, r + 0.02, r + 1.75, 0.45, 0, M.steel, 12);
        cylX(g, 0.2, 0.2, r + 1.4, r + 1.6, 0.45, 0, M.steel, 6);
      }
    }
  }

  // ---------- návar: pás po skrutkovici, vrcholy pribúdajú so vzorkami procesu ----------
  const U = [-1, -0.5, 0, 0.5, 1],
    NP = U.length,
    MAXS = SAMPLES * 324;
  const pos = new Float32Array(MAXS * NP * 3),
    nor = new Float32Array(MAXS * NP * 3),
    att = new Float32Array(MAXS * NP * 2), // žeravosť, chyba
    idx = new Uint32Array(MAXS * (NP - 1) * 6);
  const geo = new THREE.BufferGeometry();
  const aPos = new THREE.BufferAttribute(pos, 3),
    aNor = new THREE.BufferAttribute(nor, 3),
    aAtt = new THREE.BufferAttribute(att, 2),
    aIdx = new THREE.BufferAttribute(idx, 1);
  [aPos, aNor, aAtt, aIdx].forEach((a) => a.setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute('position', aPos);
  geo.setAttribute('normal', aNor);
  geo.setAttribute('aClad', aAtt);
  geo.setIndex(aIdx);
  geo.setDrawRange(0, 0);
  const uMap = { value: 0 };
  const beadMat = new THREE.MeshStandardMaterial({
    color: 0x95825c,
    roughness: 0.34,
    metalness: 0.85,
    side: THREE.DoubleSide,
    clippingPlanes: planes,
  });
  beadMat.onBeforeCompile = (s) => {
    s.uniforms.uMap = uMap;
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec2 aClad;\nvarying vec2 vClad;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvClad = aClad;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vClad;\nuniform float uMap;')
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.16, 0.13, 0.12), vClad.y * 0.75 * (1.0 - uMap));
        diffuseColor.rgb = mix(diffuseColor.rgb, vClad.y > 0.5 ? vec3(0.95, 0.05, 0.03) : vec3(0.05, 0.6, 0.18), uMap * 0.85);`,
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        totalEmissiveRadiance += vec3(2.6, 0.75 * vClad.x + 0.12, 0.35 * vClad.x * vClad.x) * vClad.x * vClad.x;`,
      );
  };
  const beads = new THREE.Mesh(geo, beadMat);
  beads.frustumCulled = false;
  beads.receiveShadow = true;
  beads.name = 'weld-overlay';
  beads.userData.noMerge = beads.userData.excludeFromExport = true;
  beads.raycast = () => {};
  let nS = 0,
    lastL = -1,
    hotFrom = 0;
  const addSample = (P, o, brk) => {
    const i = nS,
      bad = o.bad.length ? 1 : 0;
    if (i >= MAXS) return;
    const cx = -Math.cos(o.c),
      cz = -Math.sin(o.c);
    for (let j = 0; j < NP; j++) {
      const u = U[j],
        hgt = (o.base + o.h * 1.12 * (1 - u ** 4)) / 100,
        k = (i * NP + j) * 3,
        sl = u * 0.55; // sklon normály na boku húsenice
      const cr = Math.sqrt(1 - sl * sl);
      if (P.op.kind === 'bore') {
        const R = P.op.r / 100 - hgt;
        pos.set([cx * R, (P.op.z0 + o.s + (u * o.w) / 2) / 100, cz * R], k);
        nor.set([-cx * cr, sl, -cz * cr], k);
      } else {
        const R = (P.op.r0 + o.s + (u * o.w) / 2) / 100;
        pos.set([cx * R, P.H / 100 + hgt, cz * R], k);
        nor.set([cx * sl, cr, cz * sl], k);
      }
      att.set([1, bad], (i * NP + j) * 2);
    }
    for (let j = 0; j < NP - 1; j++) {
      const k = (i * (NP - 1) + j) * 6,
        a = (i - 1) * NP + j,
        b = i * NP + j;
      if (!i || brk) idx.fill(0, k, k + 6);
      else idx.set([a, b, a + 1, b, b + 1, a + 1], k);
    }
    nS++;
  };
  // pridá nové vzorky procesu a ochladzuje staré; vráti true, keď sa niečo zmenilo
  const range = (a, from, to) => {
    a.clearUpdateRanges();
    a.addUpdateRange(from * a.itemSize, (to - from) * a.itemSize);
    a.needsUpdate = true;
  };
  const updateBeads = (part, samples, dt) => {
    const P = PARTS[part];
    if (!P) return;
    const from = nS;
    for (let i = nS; i < Math.min(samples.length, MAXS); i++) {
      const o = samples[i];
      addSample(P, o, o.L !== lastL);
      lastL = o.L;
    }
    if (nS > from) {
      range(aPos, from * NP, nS * NP);
      range(aNor, from * NP, nS * NP);
      aIdx.clearUpdateRanges();
      aIdx.addUpdateRange(from * (NP - 1) * 6, (nS - from) * (NP - 1) * 6);
      aIdx.needsUpdate = true;
      geo.setDrawRange(0, nS * (NP - 1) * 6);
    }
    // chladnutie: červený žiar mizne asi za 1,5 s
    const k = Math.exp(-dt * 2.4),
      start = hotFrom;
    for (let i = start; i < nS; i++) {
      const cur = att[i * NP * 2];
      const n = i >= from ? cur : cur * k < 0.03 ? 0 : cur * k;
      if (n !== cur) for (let j = 0; j < NP; j++) att[(i * NP + j) * 2] = n;
      if (!n && i === hotFrom) hotFrom++;
    }
    if (nS > start) range(aAtt, start * NP, nS * NP);
  };
  const clearBeads = () => {
    nS = hotFrom = 0;
    lastL = -1;
    geo.setDrawRange(0, 0);
  };
  // prierez návaru v rovine rezu: dva pásiky vľavo a vpravo od osi, v poradí vrstiev
  const secMat = [0xf0b43a, 0xf6d27a, 0xfbe7b6].map((q) => new THREE.MeshBasicMaterial({ color: q }));
  const strips = [0, 1, 2].map((l) =>
    [-1, 1].map(() => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 0.012), secMat[l]);
      m.visible = false;
      m.userData.noMerge = m.userData.excludeFromExport = true;
      m.raycast = () => {};
      table.add(m);
      return m;
    }),
  );
  const setSection = (on, S) => {
    cut.constant = on ? 0 : 1e4;
    caps.forEach((q) => (q.visible = on));
    const P = PARTS[S.part];
    let b = 0;
    strips.forEach((pair, l) => {
      const L = S.layers[l];
      const len = !P || !L ? 0 : l < S.layer ? (P.op.kind === 'bore' ? P.op.z1 - P.op.z0 : P.op.r1 - P.op.r0) : S.s;
      pair.forEach((m, i) => {
        const sg = i ? 1 : -1;
        m.visible = on && len > 1;
        if (!m.visible) return;
        if (P.op.kind === 'bore') {
          m.scale.set(L.h / 100, len / 100, 1);
          m.position.set((sg * (P.op.r - b - L.h / 2)) / 100, TOP + (P.op.z0 + len / 2) / 100, 0.004);
        } else {
          m.scale.set(len / 100, L.h / 100, 1);
          m.position.set((sg * (P.op.r0 + len / 2)) / 100, TOP + (P.H + b + L.h / 2) / 100, 0.004);
        }
      });
      if (L) b += L.h;
    });
  };
  const setPart = (id) => {
    for (const k of Object.keys(parts)) {
      parts[k].visible = k === id;
      clamps[k].visible = k === id;
    }
    clearBeads();
    if (id) parts[id].add(beads);
  };

  // ---------- oblúk ----------
  const arc = new THREE.Group();
  arc.name = 'arc';
  arc.visible = false;
  torch.add(arc);
  const glowTex = canvasTex(
    128,
    128,
    (g, w) => {
      const q = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
      q.addColorStop(0, 'rgba(255,255,255,1)');
      q.addColorStop(0.18, 'rgba(214,232,255,.85)');
      q.addColorStop(0.5, 'rgba(120,160,255,.22)');
      q.addColorStop(1, 'rgba(80,110,255,0)');
      g.fillStyle = q;
      g.fillRect(0, 0, w, w);
    },
    { key: 'clad:glow' },
  );
  const glow = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: glowTex,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      transparent: true,
      toneMapped: false,
    }),
  );
  glow.scale.setScalar(0.62);
  glow.userData.excludeFromExport = true;
  glow.raycast = () => {};
  arc.add(glow);
  const pool = new THREE.Mesh(
    new THREE.SphereGeometry(0.045, 16, 10),
    new THREE.MeshBasicMaterial({ color: 0xffd9a0, toneMapped: false }),
  );
  pool.userData.noMerge = pool.userData.excludeFromExport = true;
  arc.add(pool);
  const light = new THREE.PointLight(0xcfe2ff, 0, 14, 1.7);
  torch.add(light);

  const tip = new THREE.Vector3();
  const setPos = (q, tool) => {
    const [x, y] = c2w(q.x, q.z),
      ax = tool === 'bore' ? x + CLAD.reach / 100 : x,
      by = y + ARM;
    carriage.position.y = by;
    boom.position.x = ax;
    spin.rotation.y = q.c;
    heads.bore.visible = tool === 'bore';
    heads.face.visible = tool !== 'bore';
    // mechy nad saňami a pod nimi
    const lo = by - 1.5,
      hi = by + 3.2;
    bellows[0].scale.y = MAST[1] - hi;
    bellows[0].position.y = (MAST[1] + hi) / 2;
    bellows[1].scale.y = lo - MAST[0];
    bellows[1].position.y = (lo + MAST[0]) / 2;
    hoses.forEach((h, i) =>
      orient(h, v(CX - 0.6 + i * 0.42, 16.4, CZ + 2.35), v(CX - 0.6 + i * 0.42, by - 3, FZ + 1.4)),
    );
    tip.set(x, y, 0);
    // oblúk je medzi hrotom a stenou
    const g = CLAD.gap / 200;
    if (tool === 'bore') arc.position.set(-CLAD.reach / 100 - g, -ARM, 0);
    else arc.position.set(0, -ARM - g, 0);
    pool.position.set(tool === 'bore' ? -g : 0, tool === 'bore' ? 0 : -g, 0);
    light.position.copy(arc.position).add(tool === 'bore' ? v(0.2, 0.05, 0.12) : v(0, 0.25, 0.12));
  };
  const setArc = (on, k = 1) => {
    arc.visible = on;
    light.intensity = on ? 7 * k : 0;
    glow.scale.setScalar(0.62 * (0.94 + 0.06 * k));
  };
  setGate(0);
  setPos({ ...CLAD.home, c: 0 }, 'bore');
  M.wire.color.setHex(wire);

  return {
    spin,
    table,
    carriage,
    boom,
    torch,
    heads,
    spools,
    parts,
    beads,
    beadMap: (on) => (uMap.value = on ? 1 : 0),
    updateBeads,
    clearBeads,
    beadCount: () => nS,
    setPart,
    setPos,
    setArc,
    setGate,
    setSection,
    tip,
    light,
    lamps,
    mainSw,
    mainKnob,
    valve,
    valveKnob,
    needle,
    display,
    rcDisplay,
    rcBtn,
    keyBtn,
    estopG,
    estop,
    handle,
    desk,
    leaf1,
  };
}

// paleta materiálov bunky (doplní základné materiály scény)
export const CLAD_MATS = {
  red: [0xd3180f, 0.42, 0.12],
  redTop: [0xc21710, 0.5, 0.1],
  redDark: [0x8c100b, 0.5, 0.1],
  redLit: [0xd8231a, 0.35, 0.05],
  anth: [0x2b3138, 0.55, 0.25],
  anthLight: [0x3a4149, 0.5, 0.25],
  deck: [0x343a41, 0.8, 0.15],
  black: [0x121315, 0.6, 0.15],
  rubber: [0x17181a, 0.9, 0],
  plastic: [0x25282b, 0.55, 0.05],
  cable: [0x131416, 0.55, 0.05],
  white: [0xeceeef, 0.45, 0.05],
  lightGrey: [0xc4c9cd, 0.45, 0.3],
  alu: [0xc3c8cc, 0.34, 0.8],
  plate: [0x8c9195, 0.38, 0.8],
  slot: [0x2c1512, 0.8, 0.1],
  chrome: [0xe9edf0, 0.1, 1],
  copper: [0xb8703f, 0.3, 0.9],
  brass: [0xc39a4a, 0.3, 0.85],
  ceramic: [0xf2ece4, 0.35, 0],
  tungsten: [0x6a6e72, 0.3, 0.9],
  wire: [0xd9d4c4, 0.25, 0.95],
  screw: [0x8b9298, 0.35, 0.8],
  steel: [0xb4babf, 0.32, 0.85],
  steelDark: [0x5a6066, 0.4, 0.75],
  yellow: [0xf2c40f, 0.45, 0.05],
  orange: [0xe8621a, 0.45, 0.1],
  blue: [0x1f6fd0, 0.4, 0.1],
  green: [0x2f8f55, 0.5, 0.05],
  greenBtn: [0x27a34e, 0.4, 0.05],
  argon: [0x14603a, 0.45, 0.15],
  glass: [0x07090b, 0.12, 0.3],
  lamp_red: [0xb9635c, 0.35, 0],
  lamp_yellow: [0xc9a95c, 0.35, 0],
  lamp_green: [0x6aa97a, 0.35, 0],
};
// závesy sú priesvitné; predné diely viac, aby bolo vidieť do bunky aj po zatvorení
export const curtainMats = () => {
  const o = {
    color: 0x9c0506,
    envMapIntensity: 0.3,
    roughness: 0.4,
    metalness: 0,
    transparent: true,
    side: THREE.DoubleSide,
    vertexColors: true,
    depthWrite: false,
  };
  return {
    curtain: new THREE.MeshStandardMaterial({ ...o, opacity: 0.93, emissive: 0x240000 }),
    curtainGate: new THREE.MeshStandardMaterial({ ...o, opacity: 0.22 }),
    redHood: new THREE.MeshStandardMaterial({ color: 0xd3180f, roughness: 0.42, side: THREE.DoubleSide }),
  };
};
