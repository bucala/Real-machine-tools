// 3D model súradnicového meracieho stroja ZEISS PRISMO 7/9/5 (mierka 1 = 100 mm, obsluha vpredu +z).
// Podľa brožúry ZEISS PRISMO family (2024): biely podstavec s tmavým soklom a sivou drážkou, granitová doska,
// zúžený ľavý stĺp portálu (tmavé jadro, biely plášť) jazdí po ľavom okraji granitu, pravý stĺp s nápisom PRISMO
// po vyššej bočnej skrini osi Y; nosník s čiernymi skladanými mechmi, vozík s vysokým krytom osi Z a znakom ZEISS,
// biela pinola so snímačom VAST XT gold a rubínovou guľôčkou; ovládací panel s dvoma joystickmi na čele podstavca,
// bezpečnostné laserové skenery (DGUV), referenčná guľa, zásobník snímačov, riadenie C99m a pracovisko s CALYPSO.
import * as THREE from 'three';

export const PM = {
  GT: 8.2, // vrch granitu (820 mm)
  TX0: -3.5, // X = 0 mm
  TZ0: 4.5, // Y = 0 mm (vpredu)
  GX0: -5.6, // granit
  GX1: 4.6,
  GZ0: -6.5,
  GZ1: 6.6,
  HX1: 7.9, // pravá skriňa osi Y
  HT: 10.2, // výška pravej skrine
  BEAM: 19.6, // spodok nosníka
  HEAD: 2.05, // dĺžka snímacej hlavy VAST XT gold
  STY: 0.5, // dĺžka snímača 50 mm
};
// súradnice stola (mm) → svet
export const t2w = (x, y, z) => [PM.TX0 + x / 100, PM.GT + z / 100, PM.TZ0 - y / 100];

const canvasTex = (w, h, draw, rx = 1, ry = 1) => {
  if (typeof document === 'undefined') return null;
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  const g = cv.getContext('2d');
  if (!g) return null;
  draw(g, w, h);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  if (rx !== 1 || ry !== 1) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rx, ry);
  }
  return t;
};
const ZEISS_BLUE = '#141F94';

// profil čelného ozubeného kolesa (zjednodušený lichobežníkový zub) s dierou
const gearShape = (z, m, bore) => {
  const ra = (m * (z + 2)) / 2,
    rf = (m * (z - 2.5)) / 2,
    s = new THREE.Shape();
  for (let i = 0; i < z; i++) {
    const a0 = (i / z) * 2 * Math.PI,
      p = (2 * Math.PI) / z;
    const pts = [
      [rf, a0],
      [rf, a0 + p * 0.18],
      [ra, a0 + p * 0.32],
      [ra, a0 + p * 0.5],
      [rf, a0 + p * 0.64],
    ];
    pts.forEach(([r, a], k) => (i === 0 && k === 0 ? s.moveTo : s.lineTo).call(s, r * Math.cos(a), r * Math.sin(a)));
  }
  s.closePath();
  const h = new THREE.Path();
  h.absarc(0, 0, bore, 0, Math.PI * 2, true);
  s.holes.push(h);
  return s;
};

export function buildPrismo({ kit, det, M, grp }) {
  const { add, box, cylX, cylY, cylZ, hitProxy } = kit;
  const { rbox, cable } = det;
  const { GT, GX0, GX1, GZ0, GZ1, HX1, HT, BEAM } = PM;
  const sub = (p) => {
    const g = new THREE.Group();
    p.add(g);
    return g;
  };
  const decal = (p, w, h, draw, x, y, z, ry = 0, px = 512, rx = 0) => {
    const tx = canvasTex(px, Math.max(8, Math.round((px * h) / w)), draw);
    if (!tx) return null;
    const m = add(
      p,
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshStandardMaterial({
        map: tx,
        transparent: true,
        roughness: 0.5,
        metalness: 0.05,
        depthWrite: false,
      }),
      x,
      y,
      z,
    );
    m.rotation.set(rx, ry, 0, 'YXZ');
    m.userData.noMerge = true;
    m.castShadow = false;
    m.renderOrder = 2;
    return m;
  };
  const zeissLogo = (g, w, h) => {
    g.fillStyle = ZEISS_BLUE;
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#fff';
    g.font = `bold ${Math.round(h * 0.3)}px Arial, sans-serif`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('ZEISS', w / 2, h * 0.47);
    g.fillRect(w * 0.12, h * 0.68, w * 0.76, h * 0.035);
  };
  const text =
    (t, color, { size = 0.62, font = 'bold', bg = null, align = 'center' } = {}) =>
    (g, w, h) => {
      if (bg) {
        g.fillStyle = bg;
        g.fillRect(0, 0, w, h);
      }
      g.fillStyle = color;
      g.font = `${font} ${Math.round(h * size)}px Arial, sans-serif`;
      g.textAlign = align;
      g.textBaseline = 'middle';
      g.fillText(t, align === 'left' ? w * 0.04 : w / 2, h / 2);
    };
  // ---------- podstavec, granit, pravá skriňa osi Y ----------
  const base = grp('podstavec');
  box(base, GX0 - 0.2, HX1 - 0.25, 0, 1.4, GZ0 - 0.1, GZ1 - 0.25, M.black); // tmavý sokel
  rbox(base, GX0 - 0.4, GX1, 1.4, GT - 1.2, GZ0 - 0.3, GZ1 + 0.4, M.white, 0.06);
  box(base, GX0 - 0.1, GX1 - 0.3, 4.3, 4.42, GZ1 + 0.39, GZ1 + 0.42, M.grey); // sivá drážka na čele
  // granitová doska s jemne zrnitou textúrou a mriežkou závitových otvorov
  const graniteTex = canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#2b2e31';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 9000; i++) {
      const v = 30 + Math.random() * 90;
      g.fillStyle = `rgb(${v},${v},${v + 4})`;
      g.fillRect(Math.random() * w, Math.random() * h, 1.6, 1.6);
    }
    g.fillStyle = '#15171a';
    for (let x = 1; x < 8; x++)
      for (let y = 1; y < 10; y++) {
        g.beginPath();
        g.arc((x * w) / 8, (y * h) / 10, 3, 0, Math.PI * 2);
        g.fill();
      }
  });
  const graniteMat = new THREE.MeshStandardMaterial({ map: graniteTex, roughness: 0.42, metalness: 0.05 });
  box(base, GX0, GX1, GT - 1.2, GT, GZ0, GZ1, graniteMat);
  box(base, GX0, GX0 + 0.55, GT, GT + 0.12, GZ0 + 0.1, GZ1 - 0.1, M.black); // ľavé vedenie osi Y
  rbox(base, GX1, HX1, 1.4, HT, GZ0 - 0.3, GZ1 + 0.4, M.white, 0.08); // pravá skriňa osi Y
  box(base, GX1 + 0.35, HX1 - 0.35, HT, HT + 0.12, GZ0, GZ1, M.black); // kryt dráhy (mechy)
  box(base, HX1 - 0.02, HX1 + 0.01, 3.2, 3.28, GZ0 + 0.4, GZ1, M.grey);
  // ---------- portál (posúva sa v z) ----------
  const bridge = grp('portal');
  // ľavý stĺp: zúžený, tmavé jadro s bielym plášťom zvonka
  const legShape = new THREE.Shape();
  legShape.moveTo(GX0 + 0.05, GT + 0.12);
  legShape.lineTo(GX0 + 0.75, GT + 0.12);
  legShape.lineTo(GX0 + 1.25, BEAM);
  legShape.lineTo(GX0 - 0.45, BEAM);
  legShape.closePath();
  const legGeo = new THREE.ExtrudeGeometry(legShape, { depth: 1.5, bevelEnabled: false });
  add(bridge, legGeo, M.black, 0, 0, -0.75);
  const cladShape = new THREE.Shape();
  cladShape.moveTo(GX0 - 0.02, GT + 0.12);
  cladShape.lineTo(GX0 + 0.22, GT + 0.12);
  cladShape.lineTo(GX0 - 0.2, BEAM + 2.6);
  cladShape.lineTo(GX0 - 0.62, BEAM + 2.6);
  cladShape.closePath();
  add(bridge, new THREE.ExtrudeGeometry(cladShape, { depth: 1.66, bevelEnabled: false }), M.white, 0, 0, -0.83);
  // pravý stĺp nad bočnou skriňou
  rbox(bridge, GX1 + 0.4, HX1 - 0.3, HT + 0.12, BEAM + 2.6, -0.8, 0.8, M.white, 0.06);
  box(bridge, GX1 + 0.38, GX1 + 0.62, HT + 0.12, BEAM, -0.6, 0.6, M.black); // tmavá vnútorná hrana
  decal(bridge, 4.2, 0.62, text('PRISMO', '#5b6168', { size: 0.62 }), HX1 - 0.29, HT + 5.2, 0.4, Math.PI / 2, 512, 0);
  // otočený nápis zvislo na čele pravého stĺpa
  const prismo = decal(bridge, 4.0, 0.58, text('PRISMO', '#4d535a'), HX1 - 1.0, HT + 4.8, 0.81, 0, 512);
  if (prismo) prismo.rotation.set(0, 0, Math.PI / 2);
  // nosník: tmavý spodok a čierne mechy pred aj za vozíkom
  box(bridge, GX0 - 0.5, HX1 - 0.3, BEAM, BEAM + 0.45, -0.72, 0.72, M.black);
  box(bridge, GX0 - 0.5, HX1 - 0.3, BEAM + 2.45, BEAM + 2.6, -0.82, 0.82, M.white);
  const bellowsTex = canvasTex(
    64,
    64,
    (g, w, h) => {
      const gr = g.createLinearGradient(0, 0, w, 0);
      gr.addColorStop(0, '#0c0d0e');
      gr.addColorStop(0.5, '#3a3d41');
      gr.addColorStop(1, '#0c0d0e');
      g.fillStyle = gr;
      g.fillRect(0, 0, w, h);
    },
    1,
    1,
  );
  const bellowsMat = new THREE.MeshStandardMaterial({ map: bellowsTex, roughness: 0.75, metalness: 0.05 });
  const bellows = [];
  for (const side of [-1, 1])
    for (const zz of [0.62, -0.62]) {
      const b = add(bridge, new THREE.BoxGeometry(1, 2.0, 0.22), bellowsMat.clone(), 0, BEAM + 1.45, zz);
      b.material.map = bellowsTex?.clone() || null;
      if (b.material.map) {
        b.material.map.wrapS = THREE.RepeatWrapping;
        b.material.map.needsUpdate = true;
      }
      b.userData.noMerge = true;
      bellows.push({ m: b, side });
    }
  // ---------- vozík a kryt osi Z ----------
  const carriage = sub(bridge);
  rbox(carriage, -0.98, 0.98, BEAM - 0.35, BEAM + 2.7, -1.05, 1.05, M.white, 0.08);
  box(carriage, -0.7, 0.7, BEAM - 0.55, BEAM - 0.35, -0.7, 0.7, M.black); // spodný golier
  const tower = new THREE.Shape();
  tower.moveTo(-0.82, 0);
  tower.lineTo(0.82, 0);
  tower.lineTo(0.72, 7.0);
  tower.lineTo(-0.72, 7.0);
  tower.closePath();
  add(
    carriage,
    new THREE.ExtrudeGeometry(tower, {
      depth: 1.7,
      bevelEnabled: true,
      bevelSize: 0.05,
      bevelThickness: 0.05,
      bevelSegments: 2,
    }),
    M.white,
    0,
    BEAM + 2.7,
    -0.85,
  );
  box(carriage, -0.86, -0.8, BEAM + 2.7, BEAM + 9.6, -0.6, 0.6, M.grey); // tieňová hrana
  decal(carriage, 0.62, 0.62, zeissLogo, 0, BEAM + 2.1, 1.06, 0, 256);
  decal(carriage, 0.62, 0.62, zeissLogo, 0, BEAM + 2.1, -1.06, Math.PI, 256);
  // ---------- pinola, snímacia hlava VAST XT gold a snímač ----------
  const ram = grp('snimac', carriage);
  rbox(ram, -0.28, 0.28, 0, 12, -0.28, 0.28, M.white, 0.03);
  box(ram, -0.2, 0.2, -0.12, 0, -0.2, 0.2, M.steelDark); // príruba
  const head = sub(ram);
  head.position.y = -0.12;
  const silver = M.steel;
  cylY(head, 0.36, 0.36, -1.25, 0, 0, 0, silver, 28);
  cylY(head, 0.4, 0.38, -1.45, -1.25, 0, 0, M.grey, 28);
  cylY(head, 0.36, 0.33, -1.9, -1.45, 0, 0, silver, 28);
  cylY(head, 0.2, 0.18, -2.05, -1.9, 0, 0, M.steelDark, 20); // upínač snímača
  decal(head, 0.42, 0.22, text('VAST', '#B8892A', { font: 'bold italic', size: 0.7 }), 0, -0.8, 0.362, 0, 256);
  decal(head, 0.26, 0.26, zeissLogo, 0, -0.35, 0.362, 0, 128);
  const stylus = sub(head);
  stylus.position.y = -PM.HEAD;
  cylY(stylus, 0.035, 0.035, -0.18, 0, 0, 0, M.steelDark, 12);
  cylY(stylus, 0.012, 0.012, -PM.STY + 0.02, -0.18, 0, 0, M.carbon, 10);
  const ball = add(stylus, new THREE.SphereGeometry(0.03, 18, 12), M.ruby, 0, -PM.STY, 0);
  ball.userData.noMerge = true;
  // ---------- ovládací panel (joysticky) na čele podstavca ----------
  const panel = grp('panel');
  panel.position.set(0.2, GT - 1.35, GZ1 + 0.42);
  rbox(panel, -1.75, 1.75, -0.12, 0.0, 0, 1.05, M.white, 0.05); // podložka
  const top = sub(panel);
  top.position.set(0, 0.02, 0.55);
  top.rotation.x = 0.22;
  rbox(top, -1.6, 1.6, 0, 0.12, -0.45, 0.45, M.panelWhite, 0.05);
  box(top, -0.5, 0.5, 0.12, 0.13, -0.32, 0.05, M.black); // displej
  decal(
    top,
    0.94,
    0.33,
    text('CMM READY', '#7CFFB2', { bg: '#0b1410', size: 0.42 }),
    0,
    0.135,
    -0.14,
    0,
    256,
    -Math.PI / 2,
  );
  const joy = (x) => {
    const g = sub(top);
    g.position.set(x, 0.12, 0);
    cylY(g, 0.26, 0.26, 0, 0.05, 0, 0, M.black, 24);
    const stick = sub(g);
    stick.position.y = 0.05;
    cylY(stick, 0.04, 0.035, 0, 0.36, 0, 0, M.black, 12);
    cylY(stick, 0.085, 0.075, 0.36, 0.5, 0, 0, M.black, 16);
    hitProxy(g, 0.32, 0, 0.25, 0);
    return { g, stick };
  };
  const joyL = joy(-1.15),
    joyR = joy(1.15);
  const pbtn = (x, z, mat, r = 0.07, sq = true) => {
    const g = sub(top);
    g.position.set(x, 0.12, z);
    if (sq) rbox(g, -r, r, 0, 0.05, -r, r, mat, 0.02);
    else cylY(g, r, r, 0, 0.05, 0, 0, mat, 18);
    hitProxy(g, r * 1.8, 0, 0.03, 0);
    return g;
  };
  const estopG = sub(top);
  estopG.position.set(0.72, 0.12, 0.2);
  cylY(estopG, 0.16, 0.16, 0, 0.02, 0, 0, M.yellow, 24);
  const estop = sub(estopG);
  cylY(estop, 0.12, 0.11, 0.02, 0.1, 0, 0, M.red, 24);
  hitProxy(estopG, 0.2, 0, 0.06, 0);
  const btn = {
    start: pbtn(-0.6, 0.22, M.btnGreen),
    stop: pbtn(-0.36, 0.22, M.red),
    enable: pbtn(-0.12, 0.22, M.white),
    probe: pbtn(0.14, 0.22, M.blue),
    slow: pbtn(0.4, 0.22, M.white),
  };
  const knob = sub(top);
  knob.position.set(0.72, 0.12, -0.18);
  cylY(knob, 0.1, 0.09, 0, 0.1, 0, 0, M.black, 20);
  box(knob, -0.01, 0.01, 0.1, 0.11, -0.09, 0, M.white);
  hitProxy(knob, 0.14, 0, 0.05, 0);
  // ---------- bezpečnostné laserové skenery (DGUV) a ich ochranné pole ----------
  const scan = grp('skenery');
  const scanner = (x, z, ry) => {
    const g = sub(scan);
    g.position.set(x, 1.45, z);
    g.rotation.y = ry;
    rbox(g, -0.22, 0.22, 0, 0.3, -0.18, 0.18, M.yellow, 0.04);
    cylY(g, 0.15, 0.15, 0.3, 0.48, 0, 0.02, M.black, 20);
    return g;
  };
  scanner(GX0 - 0.55, GZ1 + 0.55, 0);
  scanner(HX1 + 0.3, GZ0 - 0.5, Math.PI);
  const fieldMat = new THREE.MeshBasicMaterial({
    color: 0xff9a1f,
    transparent: true,
    opacity: 0.12,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const field = add(
    scan,
    new THREE.RingGeometry(0.6, 6.5, 40, 1, Math.PI * 1.5, Math.PI * 0.62),
    fieldMat,
    GX0 - 0.55,
    0.03,
    GZ1 + 0.55,
  );
  field.rotation.x = -Math.PI / 2;
  field.userData.noMerge = true;
  // ---------- prívod vzduchu na pravej skrini: regulátor s manometrom a ventilom ----------
  const airG = grp('vzduch');
  airG.position.set(HX1 + 0.02, 5.2, 4.6);
  box(airG, 0, 0.08, -0.6, 0.6, -0.45, 0.45, M.grey);
  cylX(airG, 0.24, 0.24, 0.0, 0.16, 0.25, 0, M.steel, 24);
  const gauge = decal(
    airG,
    0.42,
    0.42,
    (g, w, h) => {
      g.fillStyle = '#f4f6f7';
      g.beginPath();
      g.arc(w / 2, h / 2, w * 0.48, 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = '#222';
      g.lineWidth = 3;
      g.stroke();
      g.fillStyle = '#222';
      g.font = `${Math.round(h * 0.11)}px Arial`;
      g.textAlign = 'center';
      for (let i = 0; i <= 10; i += 2) {
        const a = Math.PI * 0.75 + (i / 10) * Math.PI * 1.5;
        g.fillText(String(i), w / 2 + Math.cos(a) * w * 0.34, h / 2 + Math.sin(a) * h * 0.34 + 4);
      }
      g.fillStyle = '#1f6fd1';
      g.fillText('bar', w / 2, h * 0.72);
    },
    0.165,
    0.25,
    0,
    Math.PI / 2,
    256,
  );
  const needle = sub(airG);
  needle.position.set(0.17, 0.25, 0);
  needle.rotation.y = Math.PI / 2;
  box(needle, -0.008, 0.008, 0, 0.17, -0.004, 0.004, M.red);
  const valve = sub(airG);
  valve.position.set(0.1, -0.3, 0);
  cylX(valve, 0.06, 0.06, 0, 0.12, 0, 0, M.steel, 12);
  box(valve, 0.12, 0.17, -0.03, 0.03, -0.25, 0.04, M.blue);
  hitProxy(valve, 0.22, 0.14, 0, -0.1);
  // ---------- referenčná guľa a zásobník snímačov ----------
  const [sx, sy, sz] = [640, 820, 150];
  const gula = grp('gula');
  const [wx, , wz] = t2w(sx, sy, 0);
  cylY(gula, 0.32, 0.36, GT, GT + 0.12, wx, wz, M.black, 24); // magnetická pätka
  cylY(gula, 0.06, 0.06, GT + 0.12, GT + sz / 100 - 0.12, wx, wz, M.steel, 14);
  const sphere = add(gula, new THREE.SphereGeometry(0.15, 28, 18), M.ceramic, wx, GT + sz / 100, wz);
  sphere.userData.noMerge = true;
  const rack = sub(gula);
  const [rx0, , rz0] = t2w(40, 870, 0);
  rack.position.set(rx0, GT, rz0);
  box(rack, -0.06, 0.06, 0, 1.0, -0.06, 0.06, M.steelDark);
  box(rack, -0.06, 1.6, 0.95, 1.05, -0.12, 0.12, M.grey);
  [0.3, 0.8, 1.3].forEach((x) => {
    box(rack, x - 0.15, x + 0.15, 0.88, 0.95, -0.15, 0.15, M.black);
    cylY(rack, 0.05, 0.05, 0.55, 0.88, x, 0, M.steel, 12);
  });
  // ---------- obrobky ----------
  const parts = {};
  const wp = grp('obrobok');
  // skúšobné teleso 200 × 140 × 60 s dierami Ø30 a Ø20 (ťažisko v strede kvádra – otáča sa okolo neho)
  {
    const g = sub(wp);
    const s = new THREE.Shape();
    s.moveTo(-1.0, -0.7);
    s.lineTo(1.0, -0.7);
    s.lineTo(1.0, 0.7);
    s.lineTo(-1.0, 0.7);
    s.closePath();
    [
      [-0.5, 0.15],
      [0.5, 0.1],
    ].forEach(([x, r]) => {
      const h = new THREE.Path();
      h.absarc(x, 0, r, 0, Math.PI * 2, true);
      s.holes.push(h);
    });
    const m = add(
      g,
      new THREE.ExtrudeGeometry(s, { depth: 0.6, bevelEnabled: false, curveSegments: 40 }),
      M.alu,
      0,
      0,
      0,
    );
    m.rotation.x = -Math.PI / 2;
    m.userData.noMerge = true;
    g.visible = false;
    parts.teleso = g;
  }
  // ozubené koleso na stojane s tŕňom
  {
    const g = sub(wp);
    cylY(g, 0.3, 0.34, 0, 0.9, 0, 0, M.steelDark, 32);
    cylY(g, 0.22, 0.22, 0.9, 1.0, 0, 0, M.steel, 28);
    const gear = add(
      g,
      new THREE.ExtrudeGeometry(gearShape(24, 0.025, 0.1), { depth: 0.2, bevelEnabled: false }),
      M.gear,
      0,
      1.0,
      0,
    );
    gear.rotation.x = -Math.PI / 2;
    gear.userData.noMerge = true;
    cylY(g, 0.1, 0.1, 1.0, 1.5, 0, 0, M.steel, 24); // tŕň Ø20
    g.visible = false;
    parts.koleso = g;
  }
  // ---------- riadenie C99m a pracovisko s PC (CALYPSO) ----------
  const desk = grp('pracovisko');
  desk.position.set(13.6, 0, 4.8);
  box(desk, -2.4, 2.4, 7.2, 7.45, -1.2, 1.2, M.deskTop);
  [-2.25, 2.25].forEach((x) => box(desk, x - 0.08, x + 0.08, 0, 7.2, -1.05, 1.05, M.grey));
  rbox(desk, 0.8, 2.1, 0, 4.6, -1.0, 0.9, M.cab, 0.05); // skriňa riadenia C99m
  decal(desk, 0.8, 0.22, text('C99m', '#2b3035'), 1.45, 4.2, 0.91, 0, 256);
  const mainSw = sub(desk);
  mainSw.position.set(1.45, 3.4, 0.92);
  rbox(mainSw, -0.18, 0.18, -0.18, 0.18, 0, 0.03, M.yellow, 0.03);
  const mainKnob = sub(mainSw);
  mainKnob.position.z = 0.03;
  cylZ(mainKnob, 0.11, 0.11, 0, 0.05, 0, 0, M.red, 20);
  box(mainKnob, -0.03, 0.03, -0.15, 0.15, 0.05, 0.1, M.red);
  hitProxy(mainSw, 0.25, 0, 0, 0.08);
  rbox(desk, -2.0, -1.2, 0, 4.4, -0.8, 0.6, M.black, 0.04); // PC
  // monitor s CALYPSO
  const mon = sub(desk);
  mon.position.set(-0.3, 7.45, -0.55);
  mon.rotation.y = -0.35;
  box(mon, -0.08, 0.08, 0, 0.9, -0.08, 0.08, M.black);
  box(mon, -0.4, 0.4, 0, 0.04, -0.25, 0.25, M.black);
  rbox(mon, -1.55, 1.55, 0.85, 2.75, -0.07, 0.07, M.black, 0.03);
  const display = add(
    mon,
    new THREE.PlaneGeometry(2.95, 1.75),
    new THREE.MeshBasicMaterial({ color: 0x0c1622, toneMapped: false }),
    0,
    1.8,
    0.075,
  );
  display.userData.noMerge = true;
  rbox(desk, -1.2, 0.6, 7.45, 7.5, 0.15, 0.6, M.black, 0.02); // klávesnica
  rbox(desk, 0.9, 1.15, 7.45, 7.52, 0.25, 0.55, M.black, 0.04); // myš
  cable(base, [
    [HX1, 2.0, -2.0],
    [9.0, 0.06, -1.0],
    [12.6, 0.06, 4.2],
    [14.7, 0.4, 4.2],
  ]);
  return {
    bridge,
    carriage,
    ram,
    head,
    ball,
    bellows,
    panel: { joyL, joyR, estop, estopG, btn, knob },
    mainSw,
    mainKnob,
    valve,
    needle,
    gauge,
    field,
    parts,
    sphere,
    display,
    // poloha stredu guľôčky v súradniciach stola (mm)
    setTip: (x, y, z) => {
      const [wx2, wy2, wz2] = t2w(x, y, z);
      bridge.position.z = wz2;
      carriage.position.x = wx2;
      ram.position.y = wy2 + PM.STY + PM.HEAD + 0.12; // spodok pinoly
      // mechy: medzi stĺpmi a vozíkom
      const L0 = GX0 - 0.2,
        R0 = HX1 - 0.55,
        cl = wx2 - 0.98,
        cr = wx2 + 0.98;
      bellows.forEach(({ m, side }) => {
        const a = side < 0 ? L0 : cr,
          b = side < 0 ? cl : R0,
          w = Math.max(0.05, b - a);
        m.scale.x = w;
        m.position.x = (a + b) / 2;
        if (m.material.map) m.material.map.repeat.set(Math.max(1, w * 5), 1);
      });
    },
  };
}
