// Pracovisko pri ZEISS PRISMO: čierny pult na výškovo nastaviteľnom stĺpe (podľa fotografie používateľa) – hore polica
// s monitorom, pod ňou doska s klávesnicou a myšou, dole na podnoži tlačiareň a pracovná stanica HP Z2 Tower G1i.
// Rozmery HP z údajov výrobcu: stanica 175 × 388 × 426 mm, 34" zakrivený monitor 808 mm (obraz 21 : 9, 1500R).
// Rozmery pultu, tlačiarne a detaily čela stanice sú odhad z fotografií. Mierka 1 = 100 mm.
import * as THREE from 'three';
import { std } from '../../core/kit';

const R = 15; // zakrivenie monitora 1500 mm
export const SCREEN = { w: 7.97, h: 3.34, px: [1360, 570] };

// doska so skosenými prednými rohmi: šírka w, hĺbka z0…z1, skosenie c
const board = (w, z0, z1, c, t) => {
  const s = new THREE.Shape(),
    h = w / 2;
  [
    [-h + 0.25, -z0],
    [h - 0.25, -z0],
    [h, -z0 - 0.25],
    [h, -z1 + c],
    [h - c, -z1],
    [-h + c, -z1],
    [-h, -z1 + c],
    [-h, -z0 - 0.25],
  ].forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, {
    depth: t - 0.04,
    bevelEnabled: true,
    bevelThickness: 0.02,
    bevelSize: 0.02,
    bevelSegments: 1,
  });
  g.rotateX(-Math.PI / 2);
  return g;
};
// zakrivená doska monitora (r = polomer prednej strany, t = hrúbka)
const curved = (w, h, t) => {
  const s = new THREE.Shape(),
    a = w / 2 / R,
    n = 24;
  for (let i = 0; i <= n; i++) {
    const q = -a + (2 * a * i) / n;
    s[i ? 'lineTo' : 'moveTo'](R * Math.sin(q), R * Math.cos(q) - R);
  }
  for (let i = n; i >= 0; i--) {
    const q = -a + (2 * a * i) / n;
    s.lineTo((R + t) * Math.sin(q), (R + t) * Math.cos(q) - R);
  }
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false });
  g.rotateX(-Math.PI / 2);
  return g;
};

const hpLogo = (color) => (g, w, h) => {
  g.clearRect(0, 0, w, h);
  g.fillStyle = color;
  g.beginPath();
  g.arc(w / 2, h / 2, h * 0.47, 0, 7);
  g.fill();
  g.fillStyle = '#121416';
  g.font = `italic bold ${h * 0.62}px Arial, sans-serif`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText('hp', w / 2, h * 0.5);
};
// klávesnica: hlavný blok, navigačné klávesy a číselný blok
const keysDraw = (g, w, h) => {
  g.fillStyle = '#16181a';
  g.fillRect(0, 0, w, h);
  const u = w / 23.4,
    v = h / 6.9;
  const key = (x, y, kw = 1, kh = 1) => {
    g.fillStyle = '#2c3034';
    g.fillRect((x + 0.45) * u, (y + 0.4) * v, (kw - 0.12) * u, (kh - 0.13) * v);
    g.fillStyle = '#aab2b8';
    if (kw < 1.4 && kh < 1.4) g.fillRect((x + 0.7) * u, (y + 0.62) * v, u * 0.2, v * 0.24);
  };
  for (let i = 0; i < 13; i++) key(i ? i * 1.13 + 0.45 : 0, 0);
  for (let i = 0; i < 13; i++) key(i, 1.15);
  key(13, 1.15, 2);
  key(0, 2.15, 1.5);
  for (let i = 0; i < 12; i++) key(1.5 + i, 2.15);
  key(13.5, 2.15, 1.5, 2);
  key(0, 3.15, 1.75);
  for (let i = 0; i < 11; i++) key(1.75 + i, 3.15);
  key(0, 4.15, 2.25);
  for (let i = 0; i < 10; i++) key(2.25 + i, 4.15);
  key(12.25, 4.15, 2.75);
  [1.25, 1.25, 1.25, 6.25, 1.25, 1.25, 1.25, 1.25].reduce((x, k) => (key(x, 5.15, k), x + k), 0);
  for (let i = 0; i < 3; i++) for (const y of [0, 1.15, 2.15, 5.15]) key(15.3 + i, y);
  key(16.3, 4.15);
  for (let i = 0; i < 4; i++) for (let y = 0; y < 5; y++) key(18.6 + i, 1.15 + y);
};
// čelo stanice: šikmá mriežka, porty hore a znak Z
const towerDraw = (g, w, h) => {
  g.fillStyle = '#0d0f10';
  g.fillRect(0, 0, w, h);
  const s = w / 15;
  for (let y = 0; y * s * 0.86 < h * 0.8; y++)
    for (let x = -1; x < 16; x++) {
      const cx = (x + (y % 2) / 2) * s + s / 2,
        cy = h * 0.21 + y * s * 0.86;
      g.fillStyle = '#25292c';
      g.beginPath();
      for (let i = 0; i < 6; i++)
        g.lineTo(cx + s * 0.44 * Math.sin((i * Math.PI) / 3), cy + s * 0.44 * Math.cos((i * Math.PI) / 3));
      g.fill();
      g.fillStyle = '#060707';
      g.beginPath();
      g.arc(cx, cy, s * 0.27, 0, 7);
      g.fill();
    }
  g.fillStyle = '#1b1e20';
  g.fillRect(0, 0, w, h * 0.19);
  g.fillStyle = '#050606';
  g.fillRect(w * 0.1, h * 0.035, w * 0.8, h * 0.02); // optická mechanika
  for (let i = 0; i < 4; i++) {
    g.fillStyle = '#6d757b';
    g.fillRect(w * (0.12 + i * 0.13), h * 0.09, w * 0.085, h * 0.04);
    g.fillStyle = '#2b6bd0';
    g.fillRect(w * (0.13 + i * 0.13), h * 0.112, w * 0.065, h * 0.012);
  }
  g.fillStyle = '#6d757b';
  for (let i = 0; i < 2; i++) g.fillRect(w * (0.14 + i * 0.13), h * 0.152, w * 0.06, h * 0.013);
  g.beginPath();
  g.arc(w * 0.44, h * 0.158, w * 0.025, 0, 7);
  g.fill();
  g.fillStyle = '#dfe4e8';
  g.font = `italic bold ${w * 0.34}px Arial, sans-serif`;
  g.textAlign = 'center';
  g.fillText('Z', w / 2, h * 0.93);
};

export function buildDesk({ kit, det, decal, sub }, desk) {
  const { add, box, cylX, cylY } = kit,
    { rbox, cable } = det;
  const black = std(0x1b1d1f, 0.62, 0.15),
    top = std(0x222427, 0.7, 0.02),
    plastic = std(0x15171a, 0.48, 0.05),
    grey = std(0x3a3f44, 0.5, 0.2),
    silver = std(0xb9bfc4, 0.32, 0.8),
    chrome = std(0xe6eaed, 0.12, 1),
    paper = std(0xf2f3f1, 0.85, 0);

  // ---- podnož: štyri šikmé ramená s nohami, polica pre tlačiareň a stanicu ----
  for (const [sx, sz] of [
    [-1, 1],
    [1, 1],
    [-1, -1],
    [1, -1],
  ]) {
    const leg = sub(desk);
    leg.rotation.y = -Math.atan2(sz * 2.3, sx * 3.6);
    const m = rbox(leg, 0.3, 4.3, -0.13, 0.13, -0.34, 0.34, black, 0.08);
    m.position.y += 0.44;
    m.rotation.z = -0.045;
    cylY(leg, 0.26, 0.3, 0, 0.09, 3.95, 0, chrome, 28);
    cylY(leg, 0.09, 0.09, 0.09, 0.24, 3.95, 0, chrome, 16);
  }
  const shelf = add(desk, board(7.4, -1.9, 1.9, 0.6, 0.14), black, 0, 0.66, 0);
  shelf.name = 'desk-base-shelf';
  // ---- stĺp: vonkajší a výsuvný profil, páka výškového nastavenia ----
  rbox(desk, -0.4, 0.4, 0.8, 6.4, -0.75, -0.05, black, 0.08);
  rbox(desk, -0.31, 0.31, 6.4, 10.1, -0.66, -0.14, grey, 0.06);
  box(desk, -0.44, 0.44, 6.3, 6.5, -0.79, -0.01, plastic);
  rbox(desk, -1.5, 1.5, 9.94, 10.14, -1.1, 0.6, black, 0.04);
  cylX(desk, 0.05, 0.05, 2.5, 3.9, 10.02, 1.3, grey, 12);
  rbox(desk, 3.5, 4.1, 9.95, 10.07, 1.12, 1.5, plastic, 0.04);
  // ---- spodná doska (klávesnica) a horná polica (monitor) ----
  add(desk, board(8.8, -1.7, 2.3, 0.9, 0.16), top, 0, 10.16, 0).name = 'desk-keyboard-tray';
  for (const x of [-2.9, 2.9]) rbox(desk, x - 0.55, x + 0.55, 10.32, 11.24, -1.5, 0.1, black, 0.05);
  add(desk, board(7.6, -2.0, 0.75, 0.7, 0.16), top, 0, 11.24, 0).name = 'desk-monitor-shelf';

  // ---- monitor HP 34" 21 : 9, 1500R ----
  const mon = sub(desk);
  mon.name = 'hp-monitor-34';
  mon.position.set(0, 11.4, -0.75);
  rbox(mon, -1.35, 1.35, 0, 0.09, -0.75, 0.95, silver, 0.04);
  rbox(mon, -0.32, 0.32, 0.09, 3.2, -0.62, -0.4, silver, 0.06);
  cylX(mon, 0.05, 0.05, -0.12, 0.12, 0.8, -0.38, plastic, 20); // priechod káblov
  add(mon, curved(8.08, 3.66, 0.16), plastic, 0, 0.9, 0);
  rbox(mon, -2.3, 2.3, 1.45, 4.0, -0.42, -0.1, plastic, 0.1); // zadný kryt elektroniky
  for (let i = 0; i < 9; i++) box(mon, -1.6, 1.6, 3.35 + i * 0.06, 3.37 + i * 0.06, -0.43, -0.41, grey);
  decal(mon, 0.7, 0.7, hpLogo('#c8ced3'), -1.5, 2.3, -0.43, Math.PI, 128);
  const geo = new THREE.PlaneGeometry(SCREEN.w, SCREEN.h, 48, 1),
    pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const a = pos.getX(i) / R;
    pos.setX(i, (R - 0.012) * Math.sin(a));
    pos.setZ(i, R - (R - 0.012) * Math.cos(a));
  }
  geo.computeBoundingSphere();
  const display = add(
    mon,
    geo,
    new THREE.MeshBasicMaterial({ color: 0x0c1622, toneMapped: false }),
    0,
    1.18 + SCREEN.h / 2,
    0,
  );
  display.userData.noMerge = true;
  display.name = 'hp-monitor-display';
  decal(mon, 0.2, 0.2, hpLogo('#c8ced3'), 0, 1.04, 0.02, 0, 64);

  // ---- klávesnica HP 436 × 138 mm a myš ----
  const kb = sub(desk);
  kb.name = 'hp-keyboard';
  kb.position.set(-0.75, 10.32, 1.42);
  kb.rotation.x = 0.04;
  rbox(kb, -2.18, 2.18, 0.03, 0.17, -0.69, 0.69, plastic, 0.05);
  decal(kb, 4.24, 1.26, keysDraw, 0, 0.176, 0, 0, 1024, -Math.PI / 2);
  rbox(desk, 1.75, 3.55, 10.32, 10.335, 0.65, 2.1, plastic, 0.01); // podložka
  const mouse = add(
    desk,
    new THREE.SphereGeometry(1, 28, 16, 0, Math.PI * 2, 0, Math.PI / 2),
    plastic,
    2.6,
    10.335,
    1.4,
  );
  mouse.name = 'hp-mouse';
  mouse.scale.set(0.32, 0.36, 0.57);
  cylX(desk, 0.08, 0.08, 2.57, 2.63, 10.62, 1.12, grey, 16);
  cable(
    desk,
    [
      [2.6, 10.42, 0.86],
      [2.5, 10.36, 0.5],
      [1.7, 10.36, 0.2],
      [0.9, 10.36, -0.9],
    ],
    0.02,
    plastic,
  );
  cable(
    desk,
    [
      [-0.75, 10.4, 0.74],
      [-0.7, 10.36, 0.3],
      [-0.4, 10.36, -0.4],
      [0.1, 10.36, -1.0],
    ],
    0.02,
    plastic,
  );

  // ---- pracovná stanica HP Z2 Tower G1i (175 × 388 × 426 mm) ----
  const pc = sub(desk);
  pc.name = 'hp-z2-tower-g1i';
  pc.position.set(1.75, 0.8, 0);
  rbox(pc, -0.875, 0.875, 0.06, 3.94, -2.13, 2.05, black, 0.05);
  rbox(pc, -0.875, 0.875, 0.06, 3.94, 2.05, 2.13, plastic, 0.03);
  decal(pc, 1.68, 3.8, towerDraw, 0, 2.0, 2.136, 0, 512);
  for (const x of [-0.6, 0.6]) for (const z of [-1.7, 1.7]) cylY(pc, 0.12, 0.12, 0, 0.06, x, z, grey, 16);
  rbox(pc, -0.88, -0.86, 0.4, 3.6, -1.8, 1.6, grey, 0.005); // odnímateľný bok
  for (let i = 0; i < 7; i++) box(pc, 0.87, 0.882, 1.2 + i * 0.16, 1.26 + i * 0.16, -1.4, 0.6, plastic);
  const pcLed = box(
    pc,
    0.5,
    0.66,
    3.32,
    3.4,
    2.13,
    2.15,
    new THREE.MeshBasicMaterial({ color: 0x24282b, toneMapped: false }),
  );
  pcLed.userData.noMerge = true;
  // káble monitora a stanice po stĺpe
  for (const [x, r] of [
    [0.16, 0.045],
    [-0.12, 0.035],
  ])
    cable(
      desk,
      [
        [x, 12.2, -1.2],
        [x, 11.0, -2.25],
        [x, 8, -0.95],
        [x, 3.4, -0.95],
        [0.9, 2.4, -2.4],
        [1.6, 2.2, -2.15],
      ],
      r,
      plastic,
    );

  // ---- laserová tlačiareň na protokoly ----
  const pr = sub(desk);
  pr.name = 'report-printer';
  pr.position.set(-2.15, 0.8, 0);
  rbox(pr, -1.55, 1.55, 0.05, 2.35, -1.8, 1.55, black, 0.1);
  rbox(pr, -1.5, 1.5, 0.15, 0.62, 1.5, 1.68, plastic, 0.04); // zásobník papiera
  box(pr, -0.45, 0.45, 0.5, 0.56, 1.68, 1.72, grey);
  rbox(pr, -1.55, 1.55, 2.35, 2.72, -1.8, -0.75, plastic, 0.06); // zadný hrebeň výstupu
  box(pr, -1.15, 1.15, 2.35, 2.36, -0.75, 1.1, grey);
  const sheet = box(pr, -1.05, 1.05, 2.4, 2.43, -0.7, 1.25, paper);
  sheet.rotation.x = 0.03;
  const panel = rbox(pr, 0.55, 1.5, 2.36, 2.44, 1.12, 1.52, plastic, 0.02);
  panel.rotation.x = 0;
  box(pr, 0.65, 1.1, 2.44, 2.45, 1.2, 1.44, std(0x7fb7d8, 0.25, 0.05));
  cylY(pr, 0.07, 0.07, 2.44, 2.46, 1.32, 1.32, std(0x2f8f55, 0.4, 0.05), 16);
  decal(pr, 0.42, 0.42, hpLogo('#c8ced3'), -1.1, 1.7, 1.556, 0, 128);

  return { display, pcLed };
}
