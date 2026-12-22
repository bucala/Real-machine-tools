import * as THREE from 'three';
import { modelKit } from './modelKit';
import { MCV_LAYOUT as L, armPhase } from './mcvLayout';
import { createMcvCabin } from './mcvCabin';
import { createItncPanel } from '../cnc/itncPanel';
import { createToolModel } from '../cnc/toolModel';

// MAS MCV 1000 SPRINT 5AX podľa katalógu KOVOSVIT MAS: str. 6 – 7 (liatinová C-konštrukcia), 11 (kolíska TTC a stroj),
// 13 (zásobník s ramenom). Os vretena je pevná (x = 0, z = 0); v X a Y ide krížový stôl s kolískou, v Z vreteník.
export function createMcvModel({ root, G, M, tex, MC, PY }) {
  const kit = modelKit(root, M, tex),
    { group, box, cyl, rod, clear } = kit;
  const part = (k, parent = root) => {
    const g = group(k, parent);
    g.userData.part = k;
    G[k] = g;
    return g;
  };
  // scéna počíta s farbami bez prevodu, tmavé a sýte odtiene z fotografií treba previesť z sRGB
  const paint = (hex) => new THREE.Color().setHex(hex).convertSRGBToLinear();
  const std = (hex, roughness, metalness) =>
    new THREE.MeshStandardMaterial({ color: paint(hex), roughness, metalness });
  M.red.color.copy(paint(0xe8261c));
  M.anth.color.copy(paint(0x3a4147));
  M.lamp = new THREE.MeshStandardMaterial({ color: 0xeaf5ff, emissive: 0xeaf5ff, emissiveIntensity: 3 });
  M.brush = M.inox;
  M.yellow = std(0xf4c32b, 0.5, 0.05);
  M.cast = std(0x9aa5b0, 0.62, 0.18); // sivomodrý náter odliatkov
  M.rubber = std(0x15181a, 0.85, 0.02);
  const extrude = (p, name, points, depth, mat, bevel = 0.05) => {
    const s = new THREE.Shape(points.map((v) => new THREE.Vector2(...v)));
    const o = new THREE.Mesh(
      new THREE.ExtrudeGeometry(s, {
        depth,
        bevelEnabled: bevel > 0,
        bevelSize: bevel,
        bevelThickness: bevel,
        bevelSegments: 2,
        curveSegments: 24,
      }),
      mat,
    );
    o.name = name;
    o.castShadow = true;
    o.receiveShadow = true;
    p.add(o);
    return o;
  };

  // ---------------- lôžko a stĺp ----------------
  const bed = part('lozko');
  extrude(
    bed,
    'cast-bed',
    [
      [-4.6, 0.9],
      [4.6, 0.9],
      [4.6, 3.8],
      [5.3, 4.4],
      [5.3, 5.1],
      [2.2, 5.9],
      [-2.2, 5.9],
      [-5.3, 5.1],
      [-5.3, 4.4],
      [-4.6, 3.8],
    ],
    20,
    M.cast,
  ).position.z = -13;
  for (const x of [-4.9, 4.9])
    for (const z of [5.6, -3, -12]) {
      box(bed, x, 1.35, z, 0.9, 0.5, 0.9, M.cast);
      cyl(bed, x, 0.75, z, 0.13, 1.4, M.steelD);
      cyl(bed, x, 0.13, z, 0.5, 0.26, M.black);
    }
  // štyri vedenia osi Y (stredné vyššie), guľôčková skrutka
  for (const [x, y] of [
    [-4.7, 5.35],
    [-1.6, 6.0],
    [1.6, 6.0],
    [4.7, 5.35],
  ])
    box(bed, x, y + 0.12, -0.2, 0.32, 0.3, 12.6, M.steel);
  cyl(bed, 0, 6.05, -0.2, 0.16, 12, M.steelD, 'z');
  // stĺp: bočný rez sa hore zužuje
  const column = group('C-frame-column', bed);
  const web = extrude(
    column,
    'cast-column',
    [
      [-7.6, 5.4],
      [-7.6, 26.6],
      [-10.6, 26.6],
      [-14.6, 9.4],
      [-14.6, 5.4],
    ].map(([z, y]) => [-z, y]),
    5.2,
    M.cast,
  );
  web.rotation.y = Math.PI / 2;
  web.position.x = -2.6;
  for (const x of [-1.9, 1.9]) box(column, x, 16.6, -7.35, 0.42, 19.4, 0.45, M.steel);
  cyl(column, 0, 16.6, -7.3, 0.24, 19, M.steelD);
  box(column, 0, 26.9, -7.6, 1.5, 1.2, 1.5, M.steelD);

  // ---------------- krížový stôl ----------------
  const table = part('stol'),
    tableY = group('Y-saddle', table),
    tableX = group('X-table', tableY);
  extrude(
    tableY,
    'saddle',
    [
      [-7.2, 7.5],
      [-7.2, 7.0],
      [-5.2, 5.75],
      [-2.4, 6.3],
      [2.4, 6.3],
      [5.2, 5.75],
      [7.2, 7.0],
      [7.2, 7.5],
    ],
    5,
    M.cast,
  ).position.z = -2.5;
  for (const z of [-1.7, 1.7]) box(tableY, 0, 7.66, z, 14.2, 0.26, 0.32, M.steel);
  cyl(tableY, 0, 7.62, 0, 0.14, 14, M.steelD, 'x');
  for (const s of [-1, 1]) box(tableY, s * 7.35, 7.35, 0, 0.4, 0.8, 4.6, M.cast);
  box(tableX, 0, 8.15, 0, 12.6, 0.62, 5.8, M.cast);
  box(tableX, 0, 8.5, 0, 12.6, 0.12, 5.8, M.table);
  for (const z of [-2, -1, 0, 1, 2]) box(tableX, 0, 8.565, z, 12.6, 0.02, 0.16, M.steelD);
  for (const x of [-4, 4]) for (const z of [-1.7, 1.7]) box(tableX, x, 7.8, z, 1.1, 0.3, 0.7, M.steelD);
  // teleskopické kryty osi X po oboch stranách stola a osi Y pred a za saňami
  const coversX = [],
    coversY = [];
  for (const s of [-1, 1])
    for (let i = 0; i < 4; i++) {
      const o = box(tableY, s * 8, 8.18 - i * 0.1, 0, 2.2, 0.08, 5.5 - i * 0.16, M.inox);
      o.userData = { noMerge: true };
      coversX.push({ o, s, i });
      const y = box(table, 0, 6.75 - i * 0.1, s * 4, 9.4 - i * 0.2, 0.08, 1.8, M.inox);
      y.userData = { noMerge: true };
      coversY.push({ o: y, s, i });
    }

  // ---------------- kolíska TTC ----------------
  const ttc = group('TTC-trunnion', tableX);
  box(ttc, 0, 8.85, 0, 11.4, 0.55, 4.2, M.cab2);
  for (const x of [-5.4, 5.4]) for (const z of [-1.8, 1.8]) cyl(ttc, x, 9.16, z, 0.14, 0.12, M.steelD);
  const housing = (x0, w, half, name) => {
    // domček so zaoblenou hornou hranou, os A v strede oblúka
    const pts = [
        [-half, 9.1],
        [half, 9.1],
        [half, PY - 0.2],
      ],
      r = 1.35;
    for (let i = 0; i <= 16; i++) {
      const a = (i * Math.PI) / 16;
      pts.push([Math.cos(a) * r * (i === 0 || i === 16 ? 1.12 : 1), PY + Math.sin(a) * r]);
    }
    pts.push([-half, PY - 0.2]);
    const o = extrude(ttc, name, pts, w, M.cab, 0.06);
    o.rotation.y = Math.PI / 2;
    o.position.x = x0;
    return o;
  };
  // ľavá strana: motor osi A so skriňou, oporný domček s deliacim kotúčom
  housing(-4.85, 1.5, 1.75, 'A-housing-left');
  extrude(
    ttc,
    'A-motor-box',
    [
      [-6.4, 9.7],
      [-4.8, 9.3],
      [-4.8, PY + 1.15],
      [-5.1, PY + 1.2],
      [-6.0, PY + 1.05],
      [-6.4, PY - 0.2],
    ],
    2.9,
    M.cab,
  ).position.z = -1.45;
  // pravá strana: brzda, prívod médií a nízko visiaca skriňa
  housing(3.35, 1.7, 1.75, 'A-housing-right');
  extrude(
    ttc,
    'A-service-box',
    [
      [5.0, 8.4],
      [6.9, 8.4],
      [6.9, PY - 0.6],
      [6.3, PY + 0.1],
      [6.1, PY + 1.1],
      [5.0, PY + 1.25],
    ],
    2.9,
    M.cab,
  ).position.z = -1.45;
  for (const z of [-1.46, 1.46]) {
    const s = Math.sign(z);
    box(ttc, 6.1, 10, z + s * 0.08, 1.1, 0.7, 0.04, M.steelD);
    cyl(ttc, 4.2, 10.6, s * 1.84, 0.62, 0.06, M.cab2, 'z');
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      cyl(ttc, 4.2 + Math.cos(a) * 0.5, 10.6 + Math.sin(a) * 0.5, s * 1.88, 0.04, 0.05, M.steelD, 'z');
    }
    for (const [x, y] of [
      [-5.6, 13.1],
      [-4.1, 12.6],
      [4.2, 13.2],
      [-4.1, 10.2],
    ])
      box(ttc, x, y, z + s * (Math.abs(x) > 5 ? 0.09 : 0.38), 0.3, 0.26, 0.05, M.cab2);
  }
  // hydraulická prípojka navrchu pravého domčeka
  cyl(ttc, 4.5, PY + 1.5, 0.2, 0.3, 0.24, M.black);
  cyl(ttc, 3.95, PY + 1.62, 0.2, 0.09, 0.6, M.steel);
  rod(ttc, [3.75, PY + 1.78, 0.2], [4.15, PY + 1.78, 0.2], 0.09, M.steel);
  cyl(ttc, 3.95, PY + 1.98, 0.2, 0.13, 0.1, M.steelD);

  const aG = group('A-cradle', tableX);
  aG.position.y = PY;
  // otočné príruby osi A s vencom skrutiek a kolíska pod stolom
  for (const s of [-1, 1]) {
    cyl(aG, s * 3.2, 0, 0, 1.2, 0.34, M.cab2, 'x');
    cyl(aG, s * 3.02, 0, 0, 0.3, 0.06, M.steelD, 'x');
    for (let i = 0; i < 14; i++) {
      const a = (i * Math.PI) / 7;
      cyl(aG, s * 3.01, Math.sin(a) * 0.98, Math.cos(a) * 0.98, 0.075, 0.06, M.black, 'x');
    }
    extrude(
      aG,
      'cradle-arm',
      [
        [s * 3.35, 0.3],
        [s * 3.35, -2.95],
        [s * 2.7, -2.95],
        [s * 2.7, -1.35],
        [s * 3.02, -0.9],
        [s * 3.02, 0.3],
      ],
      2.0,
      M.cab,
      0.03,
    ).position.z = -1;
  }
  box(aG, 0, -2.1, 0, 5.9, 1.75, 4.1, M.cab).name = 'cradle-body';
  for (const z of [-2.06, 2.06])
    for (let i = 0; i < 9; i++)
      for (const y of [-1.4, -2.8]) cyl(aG, -2.7 + i * 0.675, y, z, 0.035, 0.05, M.black, 'z');
  cyl(aG, 0, -3.06, 0, 1.5, 0.3, M.steelD);
  const cG = group('C-table', aG);
  cG.position.y = -MC.hA * 0.01;
  // doska Ø520 s piatimi T-drážkami a sústrednými ryskami
  cyl(cG, 0, -0.33, 0, MC.table / 200, 0.58, M.steelD);
  cyl(cG, 0, -0.02, 0, MC.table / 200 - 0.03, 0.04, M.table);
  for (const r of [0.75, 1.15, 1.55, 1.95, 2.35]) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.012, 4, 48), M.steelD);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.004;
    cG.add(ring);
  }
  for (let i = 0; i < 5; i++) {
    const g = group('T-slot', cG);
    g.rotation.y = (i * Math.PI * 2) / 5;
    box(g, 0, 0.006, 1.65, 0.14, 0.014, 1.9, M.black);
    box(g, 0, -0.22, 2.585, 0.26, 0.14, 0.05, M.black);
    box(g, 0, -0.08, 2.585, 0.14, 0.18, 0.05, M.black);
  }
  cyl(cG, 0, 0.1, 0, 0.47, 0.2, M.steelD);
  cyl(cG, 0, 0.35, 0, 0.35, 0.3, M.anth);
  const clampPins = [0, 1, 2].map((i) => {
    const g = group('clamp', cG);
    g.rotation.y = (i * Math.PI * 2) / 3;
    return box(g, 0, 0.35, 0.35, 0.12, 0.12, 0.16, M.steel);
  });

  // ---------------- vreteník (os Z) ----------------
  const axes = part('osi'),
    zG = group('Z-headstock', axes);
  // sane na stĺpe, liatinové teleso so zaobleným čelom a biele oplechovanie
  box(zG, 0, 5.6, -6.7, 4.7, 7.4, 0.8, M.cast);
  for (const x of [-1.9, 1.9]) for (const y of [2.8, 8.4]) box(zG, x, y, -7.2, 0.8, 1.2, 0.4, M.steelD);
  box(zG, 0, 5.4, -3.2, 3.6, 7.0, 6.4, M.cast);
  cyl(zG, 0, 5.4, 0, 1.8, 7.0, M.cast);
  extrude(
    zG,
    'head-cover',
    [
      [6.3, 1.9],
      [6.3, 11.4],
      [-2.4, 11.4],
      [-2.4, 2.9],
      [-1.5, 1.9],
    ],
    4.7,
    M.cab,
    0.04,
  ).rotation.y = Math.PI / 2;
  zG.children.at(-1).position.x = -2.35;
  box(zG, 0, 1.86, -2.4, 4.3, 0.06, 7.2, M.anth);
  cyl(zG, 0, 12.2, -0.4, 1.05, 1.6, M.steelD);
  box(zG, 0, 13, -0.4, 1.9, 1.7, 1.9, M.anth);
  const sp = group('HSK-A63-spindle', zG);
  sp.userData.part = 'vreteno';
  G.vreteno = sp;
  cyl(sp, 0, 1.5, 0, 1.15, 0.9, M.steelD, 'y', 0.98);
  cyl(sp, 0, 0.75, 0, 0.92, 0.65, M.steel, 'y', 0.8);
  cyl(sp, 0, 0.24, 0, 0.66, 0.46, M.steelD, 'y', 0.56);
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4 + 0.2;
    cyl(sp, Math.cos(a) * 0.8, 0.4, Math.sin(a) * 0.8, 0.05, 0.08, M.black);
  }
  // článkované chladiace hadičky (str. 13): zelené s oranžovou tryskou
  const loc = std(0x15694f, 0.5, 0.05),
    nozzle = std(0xd9560f, 0.5, 0.05);
  for (const s of [-1, 1]) {
    const c = new THREE.CatmullRomCurve3(
      [
        [s * 1.25, 1.75, 0.9],
        [s * 1.55, 0.9, 1.15],
        [s * 1.35, 0.1, 1.0],
        [s * 0.85, -0.35, 0.65],
      ].map((p) => new THREE.Vector3(...p)),
    );
    for (let i = 0; i < 12; i++) {
      const p = c.getPoint(i / 12);
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.115, 10, 8), loc);
      b.position.copy(p);
      sp.add(b);
    }
    const a = c.getPoint(0.94),
      b = c.getPoint(1);
    rod(sp, a.toArray(), b.toArray(), 0.07, nozzle);
  }
  const toolG = group('tool', sp),
    buildTool = (t) => {
      clear(toolG);
      if (t) toolG.add(createToolModel(t, M));
    };

  // ---------------- zásobník a rameno ----------------
  const mag = part('zasobnik'),
    D = L.drum;
  const tilt = group('drum-axis', mag);
  tilt.position.set(D.x, D.y, 0);
  tilt.rotation.z = Math.PI / 2; // os kotúča je vodorovná, nástroje smerujú k stĺpu
  const magG = group('30-pocket-drum', tilt);
  cyl(magG, 0, 0.35, 0, D.r - 0.45, 0.3, M.steelD);
  cyl(magG, 0, 0.35, 0, 1.0, 0.6, M.steel);
  const pockets = [];
  for (let i = 0; i < MC.mag; i++) {
    // miesto T(i+1) je pri otočení kotúča o −i/30 dole (smer −Y scény = smer −X kotúča)
    const g = group(`T${i + 1}`, magG),
      a = (i * 2 * Math.PI) / MC.mag;
    g.position.set(-Math.cos(a) * D.r, 0, Math.sin(a) * D.r);
    g.rotation.y = a;
    cyl(g, 0, 0.18, 0, 0.36, 0.42, M.rubber);
    box(g, 0.42, 0.25, 0, 0.5, 0.14, 0.22, M.steelD);
    pockets.push(group('holder', g));
  }
  const loadMagazine = (tls) =>
    pockets.forEach((g, i) => {
      clear(g);
      const t = tls.find((t) => t.t === i + 1);
      if (t) g.add(createToolModel(t, M));
    });
  box(mag, D.x - 1.0, D.y, 0, 0.5, 2.2, 2.2, M.anth);
  const driveShaft = group('drum-drive', mag);
  driveShaft.position.set(D.x - 1.4, D.y, 0);
  cyl(driveShaft, 0, 0, 0, 0.5, 0.5, M.steelD);
  // stojan kotúča stojí na polici zásobníka
  box(mag, D.x - 1.0, 19.5, 0, 0.6, 7.0, 1.3, M.anth);
  box(mag, D.x - 1.0, 16.2, 0, 1.6, 0.3, 2.6, M.anth);
  const seatY = PY + (MC.nose[1] - 80) * 0.01;
  const ready = group('ready-pocket', mag);
  cyl(ready, 0, 0.2, 0, 0.36, 0.42, M.rubber);
  const readyTool = group('ready-tool', ready);
  // rameno: hriadeľ s prírubou, dvojramenný nosník s klieštinami
  const armG = group('ATC-arm', mag);
  cyl(armG, 0, 1.9, 0, 0.32, 3.6, M.steel);
  cyl(armG, 0, 0, 0, 0.62, 0.36, M.steelD);
  box(armG, 0, 0, 0, L.arm.r * 2 - 0.9, 0.24, 0.62, M.steelD);
  const grips = [-1, 1].map((s) => {
    for (const z of [-0.33, 0.33]) box(armG, s * (L.arm.r - 0.1), 0, z, 0.75, 0.18, 0.13, M.steel);
    const g = group('arm-tool', armG);
    g.position.set(s * L.arm.r, 0.11, 0);
    return g;
  });
  box(mag, L.arm.x, seatY + 4.6, -1.6, 2.0, 1.9, 5.2, M.anth);
  cyl(mag, L.arm.x, seatY + 3.7, 0, 0.7, 0.2, M.steelD);
  let armSig = '',
    toolHidden = false;
  const poseArm = (u, active) => {
    const p = armPhase(active ? u : 0);
    ready.position.set(D.x + (L.arm.x - L.arm.r - D.x) * p.pocket, D.y - D.r + (seatY - D.y + D.r) * p.pocket, 0);
    ready.rotation.z = (Math.PI / 2) * (1 - p.pocket);
    ready.visible = p.pocket > 0.001;
    armG.position.set(L.arm.x, seatY - 0.11 - p.down * 1.7, 0);
    armG.rotation.y = ((90 - p.turn) * Math.PI) / 180;
    return p;
  };
  poseArm(0, false);

  // ---------------- kabína a pult ----------------
  const cab = part('kabina');
  const cabin = createMcvCabin({ cab, bed, M, tex, kit, extrude, seatY });
  const pan = part('panel');
  // vodorovná noha stojana od lôžka, stĺpik so svorkou a hadica s káblami
  const S = L.stand;
  box(pan, (S.x + 12.4) / 2 + 0.3, 1.15, S.z, S.x - 12.4 + 1.6, 0.95, 1.15, M.anth);
  cyl(pan, S.x + 0.5, 0.35, S.z, 0.34, 0.7, M.black);
  cyl(pan, 14.2, 0.35, S.z, 0.34, 0.7, M.black);
  cyl(pan, S.x, 5.1, S.z, 0.52, 7.2, M.anth);
  const armPivot = group('console-post', pan);
  armPivot.position.set(S.x, 0, S.z);
  const armElbow = group('console-swivel', armPivot);
  cyl(armElbow, 0, 8.6, 0, 0.62, 1.5, M.black);
  rod(armElbow, [0.6, 8.5, 0], [1.25, 8.5, 0], 0.09, M.steelD);
  cyl(armElbow, 1.35, 8.5, 0, 0.26, 0.24, M.black, 'x');
  const panG = group('iTNC-530', armElbow);
  const hmi = createItncPanel(panG, M, tex);
  // dno skrinky dosadá na stĺpik
  hmi.group.position.set(-0.6, 9.2 - hmi.bottomY, -hmi.frontZ + 0.7);
  const hose = new THREE.CatmullRomCurve3(
    [
      [S.x + 0.4, 10.6, S.z - 1.4],
      [S.x + 2.4, 9.2, S.z - 1.2],
      [S.x + 3.6, 5.6, S.z - 0.4],
      [S.x + 3.3, 2.6, S.z],
      [S.x + 1.0, 1.25, S.z],
    ].map((p) => new THREE.Vector3(...p)),
  );
  const pipe = new THREE.Mesh(new THREE.TubeGeometry(hose, 60, 0.3, 14, false), M.rubber);
  pipe.name = 'corrugated-hose';
  pipe.castShadow = true;
  pan.add(pipe);
  for (let i = 1; i < 44; i++) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.31, 0.035, 6, 14), M.rubber),
      t = i / 44;
    ring.position.copy(hose.getPoint(t));
    ring.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), hose.getTangent(t));
    pan.add(ring);
  }

  // jadro počíta polohu nástroja voči stolu; tu sa rozdelí na pohyb stola (X, Y) a vreteníka (Z)
  const xG = group('kinematic-X'),
    yG = group('kinematic-Y');
  const updateAxes = () => {
    cabin.setFold(zG.position.y + 2);
    tableX.position.x = -xG.position.x;
    tableY.position.z = -yG.position.z;
    for (const { o, s, i } of coversX) {
      // od hrany stola po stenu kabíny; každý článok zakrýva štvrtinu
      const a = s * 6.3 + tableX.position.x,
        b = s * 12.9,
        w = Math.max(0.12, (Math.abs(b - a) / 4) * 1.08);
      o.scale.x = w / 2.2;
      o.position.x = a + ((b - a) * (i + 0.5)) / 4;
    }
    for (const { o, s, i } of coversY) {
      const a = s * 2.6 + tableY.position.z,
        b = s > 0 ? 7.9 : -7.4,
        w = Math.max(0.12, (Math.abs(b - a) / 4) * 1.08);
      o.scale.z = w / 1.8;
      o.position.z = a + ((b - a) * (i + 0.5)) / 4;
    }
  };
  updateAxes();
  const world = (o) => o.getWorldPosition(new THREE.Vector3());
  return {
    cab,
    aG,
    cG,
    yG,
    xG,
    zG,
    sp,
    tableX,
    tableY,
    toolG,
    buildTool,
    pockets,
    magG,
    driveShaft,
    saddle: ready,
    ready,
    armG,
    seatY,
    magY: D.y,
    magZ: 0,
    panG,
    armPivot,
    armElbow,
    hmi,
    sm: hmi.display,
    covers: [],
    clampPins,
    doors: cabin.doors.filter((d) => d.userData.travel), // pravé pole je pevné
    doorTravel: L.doors[0].travel,
    lamps: cabin.lamps,
    loadMagazine,
    accessories: { update: cabin.update },
    updateAxes,
    machinePoint: (p) => new THREE.Vector3(0, p[1], 0),
    chipFloor: 8.6,
    lighting: {
      lampPositions: [
        [-8.6, 22.3, 5.4],
        [8.6, 22.3, 5.4],
      ],
      targets: [
        [-0.6, PY - 0.4, 0],
        [0.6, PY - 0.4, 0],
      ],
      bounds: [
        [L.left + 0.3, 5.2, -7.4],
        [L.right - 0.3, L.roof - 0.1, L.front - 0.6],
      ],
    },
    updateGeometry({ doorK, panelA, panelYaw }) {
      cabin.setDoors(doorK);
      // pult sa otáča na stĺpiku; východisková poloha je natočená k obsluhe pred dverami
      armElbow.rotation.y = -0.42 + panelA * 0.55 + panelYaw;
    },
    updateTransfer(change, phase, tls, T) {
      const p = poseArm(phase, !!change),
        from = change?.from || 0,
        to = change?.to || 0;
      cabin.setShutter(p.pocket);
      // rameno po otočení o 180° vymení strany: nový nástroj ide z čakacieho miesta do vretena
      const sig = change ? `${from}:${to}:${p.carry}:${p.swapped}` : '';
      if (sig !== armSig) {
        armSig = sig;
        const put = (g, t) => {
          clear(g);
          const tool = t && tls.find((x) => x.t === t);
          if (tool) g.add(createToolModel(tool, M));
        };
        put(readyTool, !change || p.carry ? 0 : p.swapped ? from : to);
        put(grips[0], p.carry ? to : 0);
        put(grips[1], p.carry ? from : 0);
      }
      const hide = p.carry;
      if (hide !== toolHidden) {
        toolHidden = hide;
        toolG.visible = !hide;
      }
      pockets.forEach((g, i) => (g.visible = i + 1 !== T && !(change && (i + 1 === from || i + 1 === to))));
    },
    onView: (name) => (cabin.enclosure.visible = name !== 'zasobnik'),
    anchorOverrides: {
      kabina: () => new THREE.Vector3(-9, 21, L.front + 0.6),
      lozko: () => new THREE.Vector3(3, 1.8, 7.2),
      osi: () => new THREE.Vector3(0, zG.position.y + 8, 2.6),
      vreteno: () => world(sp),
      stol: () => world(aG).add(new THREE.Vector3(4.2, 0.6, 1.8)),
      zasobnik: () => new THREE.Vector3(D.x, D.y + 5.3, 0),
      panel: () => world(hmi.display),
      obrobok: () => world(cG).add(new THREE.Vector3(0, 0.9, 0)),
    },
    viewOverrides: {
      celok: () => [
        [-25, 23, 46],
        [2.8, 14.6, -1],
      ],
      panel: () => {
        const p = world(hmi.display),
          d = new THREE.Vector3(0, 0.36, 1).applyQuaternion(hmi.display.getWorldQuaternion(new THREE.Quaternion()));
        return [
          p.clone().addScaledVector(d, 8.4).toArray(),
          p
            .clone()
            .add(new THREE.Vector3(0, -1.2, 0))
            .toArray(),
        ];
      },
      priestor: () => [[1.6, PY + 5.8, 8.4], [0, PY + 0.2, -0.6], true],
      obrobok: () => [[1.9, PY + 2.0, 3.1], [0, PY + 0.2, 0], true],
      // kryty zásobníka sa v tomto pohľade skryjú (onView), aby bolo vidieť kotúč, sklopené miesto aj rameno
      zasobnik: () => [[-25, 33, 21], [D.x + 3.4, D.y - 4, 0], true],
      zhora: () => [[2, 92, -2.99], [2, 8, -3], true],
      lavy: () => [
        [-52, 20, 6],
        [0, 14, -2],
      ],
      pravy: () => [
        [58, 22, 12],
        [4, 13, -2],
      ],
    },
  };
}
