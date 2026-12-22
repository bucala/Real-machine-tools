// 3D model súradnicového meracieho stroja ZEISS PRISMO 7/9/5 (mierka 1 = 100 mm, obsluha vpredu +z).
// Podľa brožúry ZEISS PRISMO family (2024): biely podstavec s tmavým soklom na antivibračných pätkách a sivou
// drážkou, granitová doska so závitovými vložkami, zúžený ľavý stĺp portálu (tmavé jadro, biely plášť) jazdí na
// vzduchových ložiskách po ľavom okraji granitu, pravý stĺp s nápisom PRISMO po vyššej bočnej skrini osi Y (mechy,
// optické pravítko); nosník s čiernymi skladanými mechmi a energetickou reťazou, vozík s vysokým krytom osi Z
// a znakom ZEISS, biela pinola s keramickými vedeniami, snímač VAST XT gold s výmennou doskou a rubínovou guľôčkou;
// ovládací panel s dvoma joystickmi na čele podstavca, bezpečnostné laserové skenery (DGUV), referenčná guľa,
// zásobník snímačov, riadenie C99m a pracovisko s CALYPSO.
import * as THREE from 'three';
import {
  bellowsTex,
  boltCircle,
  canvasTex,
  energyChain,
  louvres,
  makeDecal,
  makeWrapDecal,
  pbrMats,
  scaleTex,
  seamRect,
  texRepeat,
  textDraw as text,
} from './precisionDetail';
import { RACK, STYLI, STYLUS_KEYS, tipOf } from './cmmStyli';
import { buildHousing } from './cmmHousingModel';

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
};
// súradnice stola (mm) → svet
export const t2w = (x, y, z) => [PM.TX0 + x / 100, PM.GT + z / 100, PM.TZ0 - y / 100];

const srgb = (hex) => new THREE.Color(hex).convertSRGBToLinear();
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

// tmavá prírodná žula: škvrnitý podklad, kryštály živca, kremeňa a sľudy
const graniteTex = () =>
  canvasTex(
    1024,
    1024,
    (g, w, h) => {
      g.fillStyle = '#25282b';
      g.fillRect(0, 0, w, h);
      let s = 7;
      const r = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
      for (let i = 0; i < 1600; i++) {
        const v = 22 + r() * 34;
        g.fillStyle = `rgba(${v},${v + 1},${v + 4},0.45)`;
        g.beginPath();
        g.arc(r() * w, r() * h, 4 + r() * 16, 0, Math.PI * 2);
        g.fill();
      }
      for (let i = 0; i < 34000; i++) {
        const k = r(),
          v = k < 0.74 ? 14 + r() * 26 : k < 0.96 ? 70 + r() * 50 : 150 + r() * 60;
        g.fillStyle = `rgb(${v | 0},${v | 0},${(v + 5) | 0})`;
        const sz = 0.7 + r() * (k < 0.74 ? 2.4 : 1.5);
        g.fillRect(r() * w, r() * h, sz, sz * (0.6 + r() * 0.8));
      }
    },
    { repeat: [2, 2] },
  );

export function buildPrismo({ kit, det, M, grp }) {
  const { add, box, cylX, cylY, cylZ, hitProxy } = kit;
  const { rbox, cable } = det;
  const { GT, GX0, GX1, GZ0, GZ1, HX1, HT, BEAM } = PM;
  const P = pbrMats();
  const decal = makeDecal(add);
  const wrap = makeWrapDecal(add);
  const sub = (p) => {
    const g = new THREE.Group();
    p.add(g);
    return g;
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
  const seamM = M.grey;
  const glass = (map) => new THREE.MeshStandardMaterial({ map, roughness: 0.12, metalness: 0.4 });

  // ================= podstavec, granit, pravá skriňa osi Y =================
  const base = grp('podstavec');
  // antivibračné pätky: oceľová doska, gumový mechový tlmič s krúžkami, horná doska a nivelačná skrutka
  for (const x of [GX0 + 0.55, HX1 - 0.95])
    for (const z of [GZ0 + 0.55, GZ1 - 0.8]) {
      cylY(base, 0.5, 0.5, 0, 0.07, x, z, P.hardened, 28);
      cylY(base, 0.36, 0.32, 0.07, 0.36, x, z, P.rubber, 24);
      for (const y of [0.15, 0.26]) {
        const t = add(base, new THREE.TorusGeometry(0.355, 0.032, 8, 28), P.rubber, x, y, z);
        t.rotation.x = Math.PI / 2;
      }
      cylY(base, 0.42, 0.42, 0.36, 0.43, x, z, P.anodDark, 28);
      cylY(base, 0.12, 0.12, 0.43, 0.55, x, z, P.chrome, 6);
    }
  // tmavý sokel s ustúpenou soklovou lištou
  box(base, GX0 - 0.2, HX1 - 0.25, 0.48, 1.4, GZ0 - 0.1, GZ1 - 0.25, M.black);
  box(base, GX0 - 0.05, HX1 - 0.4, 0.42, 0.5, GZ0 + 0.05, GZ1 - 0.4, P.anodDark);
  // biely lakovaný podstavec a sivá drážka na čele
  rbox(base, GX0 - 0.4, GX1, 1.4, GT - 1.2, GZ0 - 0.3, GZ1 + 0.4, M.white, 0.06);
  box(base, GX0 - 0.1, GX1 - 0.3, 4.3, 4.42, GZ1 + 0.39, GZ1 + 0.42, M.grey);
  // servisné panely na čele (škáry, zámky) a odvetranie na ľavom boku
  seamRect(kit, base, GX0 - 0.2, -1.95, 1.6, 4.15, GZ1 + 0.4, seamM);
  seamRect(kit, base, 2.05, GX1 - 0.2, 1.6, 4.15, GZ1 + 0.4, seamM);
  for (const x of [GX0 + 0.1, -2.25, 2.35, GX1 - 0.5])
    cylZ(base, 0.06, 0.06, GZ1 + 0.4, GZ1 + 0.44, x, 3.85, P.chrome, 16);
  const left = sub(base);
  left.position.set(GX0 - 0.4, 0, 0);
  left.rotation.y = -Math.PI / 2;
  seamRect(kit, left, -3.6, 3.6, 1.6, 6.6, 0, seamM);
  louvres(kit, left, -2.2, 2.2, 2.0, 3.4, 0, 7, M.black, 0.02);
  // granitová doska so zrazenými hranami
  const granite = new THREE.MeshStandardMaterial({ map: graniteTex(), roughness: 0.52, metalness: 0.02 });
  granite.name = 'granite';
  const slab = rbox(base, GX0, GX1, GT - 1.2, GT, GZ0, GZ1, granite, 0.05);
  slab.name = 'granite-table';
  // závitové vložky M8 v rastri 100 mm (inštancované: oceľový krúžok + tmavý závit)
  {
    const pts = [];
    for (let x = GX0 + 1.1; x < GX1 - 0.3; x += 1) for (let z = GZ0 + 0.6; z < GZ1 - 0.3; z += 1) pts.push([x, z]);
    const ring = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.075, 0.075, 0.008, 16), P.hardened, pts.length);
    const hole = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.042, 0.042, 0.01, 12), M.black, pts.length);
    const m4 = new THREE.Matrix4();
    pts.forEach(([x, z], i) => {
      ring.setMatrixAt(i, m4.makeTranslation(x, GT + 0.003, z));
      hole.setMatrixAt(i, m4.makeTranslation(x, GT + 0.004, z));
    });
    for (const im of [ring, hole]) {
      im.userData.noMerge = true;
      im.receiveShadow = true;
      im.computeBoundingSphere();
      base.add(im);
    }
    ring.name = 'granite-threaded-inserts';
  }
  // ľavé vedenie osi Y (brúsená dráha vzduchových ložísk) a gumové dorazy
  box(base, GX0, GX0 + 0.55, GT, GT + 0.12, GZ0 + 0.1, GZ1 - 0.1, P.rail);
  for (const z of [GZ0 + 0.05, GZ1 - 0.05])
    rbox(base, GX0 + 0.05, GX0 + 0.5, GT, GT + 0.28, z - 0.08, z + 0.08, P.rubber, 0.03);
  // pravá skriňa osi Y: biely kryt, dráha ložísk, mechy (menia sa s portálom), optické pravítko na vnútornej stene
  rbox(base, GX1, HX1, 1.4, HT, GZ0 - 0.3, GZ1 + 0.4, M.white, 0.08);
  box(base, GX1 + 0.4, GX1 + 0.72, HT, HT + 0.1, GZ0, GZ1, P.rail);
  box(base, GX1 + 0.78, HX1 - 0.3, HT, HT + 0.03, GZ0, GZ1, M.black);
  box(base, HX1 - 0.02, HX1 + 0.01, 3.2, 3.28, GZ0 + 0.4, GZ1, M.grey);
  box(base, GX1 - 0.03, GX1 + 0.001, GT + 0.55, GT + 1.25, GZ0 + 0.1, GZ1 - 0.1, P.anodDark); // kryt štrbiny
  box(base, GX1 - 0.034, GX1 - 0.025, GT + 0.8, GT + 0.92, GZ0 + 0.4, GZ1 - 0.4, glass(scaleTex('u', 12, 1)));
  decal(base, 0.62, 0.62, zeissLogo, (GX1 + HX1) / 2, GT - 0.1, GZ1 + 0.41, 0, 256);
  seamRect(kit, base, GX1 + 0.3, HX1 - 0.3, 1.6, GT - 0.8, GZ1 + 0.4, seamM);
  const yBellows = [-1, 1].map((side) => {
    const mat = new THREE.MeshStandardMaterial({
      map: texRepeat(bellowsTex('#3a3d41', '#0c0d0e', 'v'), 1, 20),
      roughness: 0.78,
    });
    const m = add(
      base,
      new THREE.BoxGeometry(HX1 - GX1 - 1.08, 0.12, 1),
      mat,
      (GX1 + 0.78 + HX1 - 0.3) / 2,
      HT + 0.07,
      0,
    );
    m.userData.noMerge = true;
    m.name = 'y-axis-bellows';
    return { m, side };
  });

  // ================= portál (posúva sa v z) =================
  const bridge = grp('portal');
  // ľavý stĺp: zúžený, tmavé jadro s bielym plášťom zvonka
  const legShape = new THREE.Shape();
  legShape.moveTo(GX0 + 0.05, GT + 0.6);
  legShape.lineTo(GX0 + 0.75, GT + 0.6);
  legShape.lineTo(GX0 + 1.25, BEAM);
  legShape.lineTo(GX0 - 0.45, BEAM);
  legShape.closePath();
  add(bridge, new THREE.ExtrudeGeometry(legShape, { depth: 1.5, bevelEnabled: false }), M.black, 0, 0, -0.75);
  const cladShape = new THREE.Shape();
  cladShape.moveTo(GX0 - 0.02, GT + 0.6);
  cladShape.lineTo(GX0 + 0.22, GT + 0.6);
  cladShape.lineTo(GX0 - 0.2, BEAM + 2.6);
  cladShape.lineTo(GX0 - 0.62, BEAM + 2.6);
  cladShape.closePath();
  add(
    bridge,
    new THREE.ExtrudeGeometry(cladShape, {
      depth: 1.66,
      bevelEnabled: true,
      bevelSize: 0.03,
      bevelThickness: 0.03,
      bevelSegments: 2,
    }),
    M.white,
    0,
    0,
    -0.83,
  );
  // pätka ľavého stĺpa: čierny elox, vzduchové ložiská zhora (na dráhe) a zboku (na hrane granitu)
  rbox(bridge, GX0 - 0.14, GX0 + 0.86, GT + 0.2, GT + 0.62, -0.88, 0.88, P.anodDark, 0.05);
  for (const z of [-0.5, 0.5]) {
    cylY(bridge, 0.2, 0.2, GT + 0.125, GT + 0.2, GX0 + 0.28, z, P.brushed, 28);
    cylY(bridge, 0.08, 0.08, GT + 0.12, GT + 0.13, GX0 + 0.28, z, P.anodDark, 16);
  }
  rbox(bridge, GX0 - 0.14, GX0 - 0.04, GT - 0.42, GT + 0.2, -0.62, 0.62, P.anodDark, 0.03);
  for (const z of [-0.35, 0.35]) cylX(bridge, 0.16, 0.16, GX0 - 0.04, GX0 - 0.005, GT - 0.16, z, P.brushed, 24);
  cable(
    bridge,
    [
      [GX0 + 0.4, GT + 0.62, 0.7],
      [GX0 + 0.55, GT + 1.4, 0.75],
      [GX0 + 0.75, GT + 3.2, 0.76],
    ],
    0.03,
    P.cable,
  );
  // pravý stĺp nad bočnou skriňou: pätka s ložiskami, biely plášť, tmavá vnútorná hrana, nápisy PRISMO
  rbox(bridge, GX1 + 0.28, HX1 - 0.18, HT + 0.14, HT + 0.56, -0.92, 0.92, P.anodDark, 0.05);
  for (const z of [-0.55, 0.55]) cylY(bridge, 0.17, 0.17, HT + 0.1, HT + 0.14, GX1 + 0.56, z, P.brushed, 24);
  rbox(bridge, GX1 + 0.4, HX1 - 0.3, HT + 0.56, BEAM + 2.6, -0.8, 0.8, M.white, 0.06);
  box(bridge, GX1 + 0.38, GX1 + 0.62, HT + 0.56, BEAM, -0.6, 0.6, M.black);
  seamRect(kit, bridge, GX1 + 0.55, HX1 - 0.45, HT + 1.0, HT + 3.0, 0.8, seamM, 0.018);
  decal(bridge, 4.2, 0.62, text('PRISMO', '#5b6168', { size: 0.62 }), HX1 - 0.29, HT + 5.2, 0.4, Math.PI / 2, 512, 0);
  const prismo = decal(bridge, 4.0, 0.58, text('PRISMO', '#4d535a'), HX1 - 1.0, HT + 4.8, 0.81, 0, 512);
  if (prismo) prismo.rotation.set(0, 0, Math.PI / 2);
  // nosník: tmavý spodok, biely vrch, vedenie a optické pravítko osi X, koncové čiapky
  box(bridge, GX0 - 0.5, HX1 - 0.3, BEAM, BEAM + 0.45, -0.72, 0.72, M.black);
  rbox(bridge, GX0 - 0.5, HX1 - 0.3, BEAM + 2.45, BEAM + 2.6, -0.82, 0.82, M.white, 0.03);
  box(bridge, GX0 - 0.2, HX1 - 0.5, BEAM + 2.6, BEAM + 2.66, 0.05, 0.4, P.rail);
  box(bridge, GX0 - 0.2, HX1 - 0.5, BEAM + 2.47, BEAM + 2.57, 0.82, 0.84, glass(scaleTex('u', 13, 1)));
  box(bridge, GX0 - 0.2, HX1 - 0.5, BEAM + 0.45, BEAM + 0.5, -0.64, 0.64, P.rail); // spodná dráha ložísk vozíka
  const bTex = bellowsTex('#3a3d41', '#0c0d0e', 'u');
  const bellows = [];
  for (const side of [-1, 1])
    for (const zz of [0.62, -0.62]) {
      const mat = new THREE.MeshStandardMaterial({ map: texRepeat(bTex, 1, 1), roughness: 0.78, metalness: 0.05 });
      const b = add(bridge, new THREE.BoxGeometry(1, 2.0, 0.22), mat, 0, BEAM + 1.45, zz);
      b.userData.noMerge = true;
      b.name = 'x-axis-bellows';
      bellows.push({ m: b, side });
    }
  // kanál a energetická reťaz osi X za nosníkom (pevný bod uprostred, slučka vpravo)
  const trayY = BEAM + 2.47;
  box(bridge, -0.4, 4.85, trayY - 0.05, trayY, -1.42, -0.98, M.grey);
  box(bridge, -0.4, 4.85, trayY - 0.05, trayY + 0.2, -1.44, -1.42, M.grey);
  for (const x of [0, 2.4, 4.6]) box(bridge, x - 0.06, x + 0.06, trayY - 0.25, trayY, -1.0, -0.82, M.grey);
  const chainG = sub(bridge);
  chainG.position.set(0, trayY + 0.05, -1.2);
  const chain = energyChain(chainG, P.plastic, { len: 5.7, r: 0.22, pitch: 0.1, w: 0.3, h: 0.1, dir: 1 });
  cable(
    bridge,
    [
      [4.8, trayY + 0.06, -1.2],
      [5.3, trayY - 0.2, -1.05],
      [5.45, BEAM + 1.0, -0.86],
    ],
    0.06,
    P.cable,
  );

  // ================= vozík a kryt osi Z =================
  const carriage = sub(bridge);
  rbox(carriage, -0.98, 0.98, BEAM - 0.35, BEAM + 2.7, -1.05, 1.05, M.white, 0.08);
  box(carriage, -0.7, 0.7, BEAM - 0.55, BEAM - 0.35, -0.7, 0.7, P.anodDark); // spodný golier
  seamRect(kit, carriage, -0.9, 0.9, BEAM - 0.25, BEAM + 2.6, 1.05, seamM, 0.015);
  // vzduchové ložiská vozíka na čele a vzadu nosníka (viditeľné pod mechmi)
  for (const z of [-0.98, 0.98])
    for (const x of [-0.6, 0.6]) cylZ(carriage, 0.13, 0.13, z - 0.07, z + 0.07, x, BEAM + 0.25, P.brushed, 20);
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
      bevelSegments: 3,
    }),
    M.white,
    0,
    BEAM + 2.7,
    -0.85,
  );
  box(carriage, -0.86, -0.8, BEAM + 2.7, BEAM + 9.6, -0.6, 0.6, M.grey); // tieňová hrana
  // horná čiapka s pneumatickým vyvážením osi Z, odvetranie, škáry krytu
  rbox(carriage, -0.78, 0.78, BEAM + 9.7, BEAM + 10.05, -0.92, 0.92, M.grey, 0.06);
  cylY(carriage, 0.22, 0.22, BEAM + 10.05, BEAM + 10.4, 0.25, -0.35, P.anodized, 24);
  cylY(carriage, 0.08, 0.08, BEAM + 10.4, BEAM + 10.5, 0.25, -0.35, P.chrome, 12);
  for (const s of [-1, 1]) {
    const side = sub(carriage);
    side.position.set(s * 0.8, BEAM + 7.6, 0);
    side.rotation.y = (s * Math.PI) / 2;
    louvres(kit, side, -0.45, 0.45, 0, 0.8, 0.02, 6, M.grey, 0.015);
  }
  box(carriage, -0.74, 0.74, BEAM + 5.6, BEAM + 5.625, 0.89, 0.91, seamM);
  decal(carriage, 0.62, 0.62, zeissLogo, 0, BEAM + 2.1, 1.06, 0, 256);
  decal(carriage, 0.62, 0.62, zeissLogo, 0, BEAM + 2.1, -1.06, Math.PI, 256);
  box(carriage, -0.12, 0.12, BEAM + 2.9, BEAM + 3.06, -1.38, -0.88, P.anodDark); // unášač reťaze
  // stavová LED na vozíku
  const led = box(carriage, -0.25, 0.25, BEAM + 1.3, BEAM + 1.34, 1.051, 1.06, P.ledGreen);
  led.userData.noMerge = true;

  // ================= pinola, snímacia hlava VAST XT gold a snímač =================
  const ram = grp('snimac', carriage);
  rbox(ram, -0.28, 0.28, 0, 12, -0.28, 0.28, M.white, 0.03);
  // keramické vodiace lišty v rohoch pinoly a sklenené pravítko osi Z na boku
  for (const sx of [-1, 1])
    for (const sz of [-1, 1])
      box(ram, sx * 0.29 - 0.035, sx * 0.29 + 0.035, 0.25, 11.8, sz * 0.29 - 0.035, sz * 0.29 + 0.035, P.ceramic);
  box(ram, 0.28, 0.295, 0.6, 11.4, -0.06, 0.06, glass(scaleTex('v', 1, 10)));
  rbox(ram, -0.27, 0.27, -0.12, 0.08, -0.27, 0.27, P.anodDark, 0.03); // príruba
  const head = sub(ram);
  head.position.y = -0.12;
  // telo hlavy (rotačný profil so zaobleniami), drážky, pozlátený krúžok
  const prof = [
    [0, -0.25],
    [0.28, -0.25],
    [0.34, -0.28],
    [0.36, -0.33],
    [0.36, -1.22],
    [0.385, -1.26],
    [0.395, -1.31],
    [0.395, -1.46],
    [0.37, -1.52],
    [0.345, -1.58],
    [0.33, -1.84],
    [0.29, -1.9],
    [0, -1.9],
  ]
    .reverse()
    .map(([r, y]) => new THREE.Vector2(r, y));
  add(head, new THREE.LatheGeometry(prof, 48), P.brushed);
  cylY(head, 0.3, 0.3, -0.1, 0, 0, 0, P.anodDark, 32);
  cylY(head, 0.25, 0.25, -0.25, -0.1, 0, 0, P.anodized, 32);
  boltCircle(kit, head, 'y', 6, 0.275, [0, 0], -0.12, 0.02, 0.02, P.screw);
  for (const y of [-0.42, -1.12]) cylY(head, 0.364, 0.364, y - 0.008, y + 0.008, 0, 0, P.anodDark, 48);
  cylY(head, 0.399, 0.399, -1.44, -1.33, 0, 0, P.gold, 48);
  wrap(head, 0.362, -0.92, 0.17, 1.5, text('VAST XT', '#B8892A', { font: 'bold italic', size: 0.75 }), 256);
  wrap(head, 0.363, -0.64, 0.24, 0.66, zeissLogo, 128);
  wrap(head, 0.401, -1.385, 0.09, 1.3, text('VAST XT gold', '#3a2a08', { font: 'bold italic', size: 0.8 }), 256);
  // výmenná doska snímača: magnetický upínač, tri guľôčky kinematického uloženia, adaptérová doska
  cylY(head, 0.24, 0.24, -1.97, -1.9, 0, 0, P.anodDark, 32);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.3;
    add(head, new THREE.SphereGeometry(0.03, 10, 8), P.chrome, Math.cos(a) * 0.19, -1.975, Math.sin(a) * 0.19);
  }
  // snímače: počiatok skupiny = dosadacia plocha výmennej dosky; nasadený visí na hlave, ostatné v zásobníku
  const stylusHome = sub(head);
  stylusHome.position.y = -PM.HEAD;
  const rubyMat = new THREE.MeshPhysicalMaterial({
    color: M.ruby?.color?.clone?.() || new THREE.Color(0xc2122a),
    roughness: 0.06,
    metalness: 0.05,
    clearcoat: 1,
    clearcoatRoughness: 0.03,
    emissive: new THREE.Color(0x000000),
  });
  const styli = {},
    balls = {};
  const cube = (g, y, w = 0.045) => {
    rbox(g, -w, w, y - w, y + w, -w, w, P.anodized, 0.012); // titánová kocka s piatimi závitmi
    for (const q of [-1, 1]) {
      cylZ(g, 0.016, 0.016, q * w - 0.004, q * w + 0.004, 0, y, P.anodDark, 12);
      cylX(g, 0.016, 0.016, q * w - 0.004, q * w + 0.004, y, 0, P.anodDark, 12);
    }
  };
  for (const key of STYLUS_KEYS) {
    const { tips, r } = STYLI[key],
      g = sub(stylusHome),
      L = -tips[0].off[2] / 100,
      side = tips.length > 1 || tips[0].off[1] !== 0,
      rs = r / 100;
    g.name = `stylus-${key}`;
    cylY(g, 0.22, 0.2, 0, 0.07, 0, 0, P.hardened, 32); // výmenná doska
    cylY(g, 0.223, 0.223, 0.028, 0.04, 0, 0, P.gold, 32);
    cylY(g, 0.05, 0.05, -0.06, 0, 0, 0, P.chrome, 16); // závitový adaptér M5
    if (side) {
      cylY(g, 0.035, 0.035, -L + 0.045, -0.06, 0, 0, M.carbon, 12);
      cube(g, -L);
    } else {
      const ext = L > 0.6 ? 0.6 : 0.18; // predĺženie z uhlíkových vlákien, zvyšok driek z tvrdokovu
      cylY(g, 0.035, 0.035, -ext, -0.06, 0, 0, M.carbon, 12);
      cylY(g, 0.03, 0.035, -ext - 0.04, -ext, 0, 0, P.chrome, 12);
      cylY(g, rs * 1.3, Math.max(rs * 1.5, 0.016), -L + 0.008, -ext - 0.04, 0, 0, P.hardened, 10);
    }
    balls[key] = tips.map(({ off, d }) => {
      const [x, z] = [off[0] / 100, -off[1] / 100];
      if (side) {
        const len = Math.hypot(x, z),
          arm = add(g, new THREE.CylinderGeometry(rs * 1.3, rs * 1.6, len - 0.045, 10), P.hardened);
        arm.position.set((x / 2) * (1 + 0.045 / len), -L, (z / 2) * (1 + 0.045 / len));
        arm.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(x, 0, z).normalize());
        const nut = add(g, new THREE.CylinderGeometry(0.02, 0.02, 0.05, 6), P.chrome);
        nut.position.set((x / len) * 0.07, -L, (z / len) * 0.07);
        nut.quaternion.copy(arm.quaternion);
      }
      const b = add(g, new THREE.SphereGeometry(d / 200, 24, 16), rubyMat.clone(), x, -L, z);
      b.userData.noMerge = true;
      b.name = 'ruby-stylus-tip';
      return b;
    });
    styli[key] = g;
  }
  let onHead = 'T1',
    onTip = 0;

  // ================= ovládací panel (joysticky) na čele podstavca =================
  const panel = grp('panel');
  panel.position.set(0.2, GT - 1.35, GZ1 + 0.42);
  rbox(panel, -1.8, 1.8, -0.14, 0.0, 0, 1.08, M.white, 0.05); // konzola
  box(panel, -1.6, 1.6, -0.3, -0.14, 0.05, 0.3, M.grey);
  const top = sub(panel);
  top.position.set(0, 0.02, 0.55);
  top.rotation.x = 0.22;
  rbox(top, -1.65, 1.65, 0, 0.12, -0.47, 0.47, M.panelWhite, 0.05);
  rbox(top, -1.52, 1.52, 0.1, 0.125, -0.4, 0.4, P.anodDark, 0.02); // čelná doska
  for (const s of [-1, 1]) rbox(top, s * 1.64 - 0.1, s * 1.64 + 0.1, -0.02, 0.15, -0.42, 0.42, P.rubber, 0.05); // úchopy
  rbox(top, -0.56, 0.56, 0.12, 0.135, -0.36, 0.08, M.black, 0.015); // rám displeja
  decal(
    top,
    0.94,
    0.33,
    text('CMM READY', '#7CFFB2', { bg: '#0b1410', size: 0.42 }),
    0,
    0.137,
    -0.14,
    0,
    256,
    -Math.PI / 2,
  );
  const joy = (x) => {
    const g = sub(top);
    g.position.set(x, 0.12, 0);
    cylY(g, 0.26, 0.26, 0, 0.04, 0, 0, P.anodized, 32);
    cylY(g, 0.21, 0.07, 0.04, 0.12, 0, 0, P.rubber, 24); // gumová manžeta
    const stick = sub(g);
    stick.position.y = 0.05;
    cylY(stick, 0.04, 0.035, 0, 0.36, 0, 0, P.chrome, 12);
    cylY(stick, 0.085, 0.075, 0.36, 0.5, 0, 0, M.black, 20);
    cylY(stick, 0.03, 0.03, 0.5, 0.52, 0, 0, M.red, 12); // tlačidlo na hlavici
    hitProxy(g, 0.32, 0, 0.25, 0);
    return { g, stick };
  };
  const joyL = joy(-1.15),
    joyR = joy(1.15);
  const pbtn = (x, z, mat, r = 0.07, sq = true) => {
    const g = sub(top);
    g.position.set(x, 0.12, z);
    rbox(g, -r - 0.018, r + 0.018, 0, 0.02, -r - 0.018, r + 0.018, P.anodized, 0.01);
    if (sq) rbox(g, -r, r, 0.02, 0.06, -r, r, mat, 0.02);
    else cylY(g, r, r, 0.02, 0.06, 0, 0, mat, 18);
    hitProxy(g, r * 1.8, 0, 0.03, 0);
    return g;
  };
  const estopG = sub(top);
  estopG.position.set(0.72, 0.12, 0.2);
  cylY(estopG, 0.17, 0.17, 0, 0.025, 0, 0, M.yellow, 28);
  const estop = sub(estopG);
  cylY(estop, 0.07, 0.07, 0.02, 0.06, 0, 0, M.red, 16);
  cylY(estop, 0.12, 0.105, 0.06, 0.11, 0, 0, M.red, 28);
  hitProxy(estopG, 0.2, 0, 0.06, 0);
  const btn = {
    start: pbtn(-0.6, 0.22, M.btnGreen),
    stop: pbtn(-0.36, 0.22, M.red),
    enable: pbtn(-0.12, 0.22, M.white),
    probe: pbtn(0.14, 0.22, M.blue),
    slow: pbtn(0.4, 0.22, M.white),
  };
  decal(
    top,
    1.3,
    0.07,
    (g, w, h) => {
      g.fillStyle = '#e8ebee';
      g.font = `bold ${Math.round(h * 0.62)}px Arial, sans-serif`;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      ['START', 'STOP', 'ENABLE', 'PROBE', 'SLOW'].forEach((t, i) =>
        g.fillText(t, ((0.15 + i * 0.24) / 1.3) * w, h / 2),
      );
    },
    -0.1,
    0.127,
    0.345,
    0,
    512,
    -Math.PI / 2,
  );
  const knob = sub(top);
  knob.position.set(0.72, 0.12, -0.18);
  decal(
    top,
    0.34,
    0.34,
    (g, w) => {
      g.strokeStyle = '#e8ebee';
      g.lineWidth = 3;
      for (let i = 0; i <= 10; i++) {
        const a = Math.PI * 0.75 + (i / 10) * Math.PI * 1.5;
        g.beginPath();
        g.moveTo(w / 2 + Math.cos(a) * w * 0.4, w / 2 + Math.sin(a) * w * 0.4);
        g.lineTo(w / 2 + Math.cos(a) * w * (i % 5 ? 0.45 : 0.49), w / 2 + Math.sin(a) * w * (i % 5 ? 0.45 : 0.49));
        g.stroke();
      }
    },
    0.72,
    0.127,
    -0.18,
    0,
    128,
    -Math.PI / 2,
  );
  cylY(knob, 0.1, 0.09, 0, 0.1, 0, 0, M.black, 24);
  box(knob, -0.01, 0.01, 0.1, 0.11, -0.09, 0, M.white);
  hitProxy(knob, 0.14, 0, 0.05, 0);

  // ================= bezpečnostné laserové skenery (DGUV) a ich ochranné pole =================
  const scan = grp('skenery');
  const scanner = (x, z, ry) => {
    const g = sub(scan);
    g.position.set(x, 1.45, z);
    g.rotation.y = ry;
    box(g, -0.24, 0.24, -0.1, 0, -0.24, 0.3, P.anodDark); // konzola na podstavci
    rbox(g, -0.22, 0.22, 0, 0.3, -0.18, 0.18, M.yellow, 0.04);
    cylY(g, 0.155, 0.155, 0.3, 0.48, 0, 0.02, M.black, 28);
    const win = cylY(g, 0.158, 0.158, 0.33, 0.45, 0, 0.02, P.smoked, 28);
    win.userData.noMerge = true;
    box(g, 0.1, 0.16, 0.2, 0.24, 0.18, 0.185, P.ledGreen);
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

  // ================= prívod vzduchu: filter s nádobkou, regulátor s manometrom a uzatvárací ventil =================
  const airG = grp('vzduch');
  airG.position.set(HX1 + 0.02, 5.2, 4.6);
  rbox(airG, 0, 0.08, -0.7, 0.7, -0.5, 0.5, M.grey, 0.02);
  cylX(airG, 0.24, 0.24, 0.0, 0.16, 0.25, 0, P.anodized, 28);
  rbox(airG, 0.08, 0.36, -0.15, 0.1, -0.42, -0.18, P.anodDark, 0.03); // teleso filtra
  const bowl = cylY(airG, 0.1, 0.08, -0.55, -0.15, 0.22, -0.3, P.smoked, 20);
  bowl.userData.noMerge = true;
  cylY(airG, 0.035, 0.035, -0.62, -0.55, 0.22, -0.3, M.red, 8);
  cable(
    airG,
    [
      [0.22, 0.1, -0.42],
      [0.3, 0.35, -0.7],
      [0.2, 1.0, -0.9],
    ],
    0.035,
    M.blue,
  );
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
  cylX(valve, 0.06, 0.06, 0, 0.12, 0, 0, P.brushed, 16);
  box(valve, 0.12, 0.17, -0.03, 0.03, -0.25, 0.04, M.blue);
  hitProxy(valve, 0.22, 0.14, 0, -0.1);

  // ================= referenčná guľa a zásobník snímačov =================
  const [sx, sy, sz] = [640, 820, 150];
  const gula = grp('gula');
  const [wx, , wz] = t2w(sx, sy, 0);
  rbox(gula, wx - 0.3, wx + 0.3, GT, GT + 0.22, wz - 0.22, wz + 0.22, M.black, 0.03); // magnetická pätka
  box(gula, wx + 0.3, wx + 0.33, GT + 0.06, GT + 0.16, wz - 0.03, wz + 0.03, P.chrome);
  rbox(gula, wx + 0.33, wx + 0.45, GT + 0.08, GT + 0.14, wz - 0.05, wz + 0.05, M.red, 0.02); // páčka zapnutia magnetu
  cylY(gula, 0.1, 0.1, GT + 0.22, GT + 0.4, wx, wz, P.hardened, 20);
  cylY(gula, 0.06, 0.06, GT + 0.4, GT + sz / 100 - 0.12, wx, wz, P.hardened, 16);
  add(gula, new THREE.SphereGeometry(0.075, 16, 12), P.chrome, wx, GT + 0.62, wz); // kĺb
  rbox(gula, wx + 0.06, wx + 0.18, GT + 0.57, GT + 0.67, wz - 0.03, wz + 0.03, P.anodDark, 0.015);
  const sphere = add(gula, new THREE.SphereGeometry(0.15, 36, 24), M.ceramic, wx, GT + sz / 100, wz);
  sphere.userData.noMerge = true;
  sphere.name = 'reference-sphere';
  // zásobník: dva stĺpiky, nosník s vidlicami otvorenými dopredu a číslami, senzor obsadenia
  const rack = sub(gula);
  {
    const bx = RACK.beam.x.map((v) => PM.TX0 + v / 100),
      [bz1, bz0] = RACK.beam.y.map((v) => PM.TZ0 - v / 100),
      [by0, by1] = RACK.beam.z.map((v) => GT + v / 100);
    for (const x of [bx[0] + 0.1, bx[1] - 0.1]) {
      rbox(rack, x - 0.2, x + 0.2, GT, GT + 0.08, bz0 - 0.18, bz1 + 0.18, P.anodDark, 0.02);
      cylY(rack, 0.07, 0.07, GT + 0.08, by0, x, (bz0 + bz1) / 2, P.anodized, 20);
      cylY(rack, 0.1, 0.1, by0 - 0.06, by0, x, (bz0 + bz1) / 2, P.anodDark, 20);
    }
    rbox(rack, bx[0], bx[1], by0, by1, bz0, bz1, P.anodized, 0.02);
    STYLUS_KEYS.forEach((key) => {
      const [x, y, z] = t2w(RACK.x(key), RACK.y, RACK.z);
      for (const q of [-1, 1]) {
        rbox(
          rack,
          x + q * 0.17 - 0.05,
          x + q * 0.17 + 0.05,
          y - 0.07,
          y - 0.002,
          bz1 - 0.02,
          z + 0.24,
          P.anodDark,
          0.01,
        );
        cylY(rack, 0.02, 0.02, y - 0.002, y + 0.02, x + q * 0.17, z + 0.21, P.chrome, 10); // poistný kolík
      }
      decal(
        rack,
        0.2,
        0.13,
        text(String(STYLI[key].no), '#eef1f3', { size: 0.8 }),
        x + 0.33,
        (by0 + by1) / 2,
        bz1 + 0.004,
        0,
        64,
      );
      const lamp = box(
        rack,
        x - 0.36,
        x - 0.3,
        (by0 + by1) / 2 - 0.02,
        (by0 + by1) / 2 + 0.02,
        bz1,
        bz1 + 0.006,
        P.ledGreen,
      );
      lamp.userData.noMerge = true;
    });
  }
  // presun snímača medzi hlavou a zásobníkom
  const place = (tool) => {
    onHead = tool;
    for (const key of STYLUS_KEYS) {
      const g = styli[key],
        to = key === tool ? stylusHome : rack;
      if (g.parent !== to) to.add(g);
      g.position.set(...(key === tool ? [0, 0, 0] : t2w(RACK.x(key), RACK.y, RACK.z)));
    }
  };
  place('T1');

  // ================= obrobky =================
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
  // vzorový kontrolný diel: ložisková skriňa priamo na granite
  {
    const g = sub(wp),
      cast = new THREE.MeshStandardMaterial({ color: srgb(0x7f868b), roughness: 0.82, metalness: 0.3 }),
      machined = new THREE.MeshStandardMaterial({ color: srgb(0xc3c9ce), roughness: 0.34, metalness: 0.8 });
    cast.name = 'housing-cast';
    g.add(buildHousing({ cast, machined, dark: P.anodDark }));
    g.visible = false;
    parts.skrina = g;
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

  // ================= riadenie C99m a pracovisko s PC (CALYPSO) =================
  const desk = grp('pracovisko');
  desk.position.set(13.6, 0, 4.8);
  rbox(desk, -2.4, 2.4, 7.2, 7.45, -1.2, 1.2, M.deskTop, 0.03);
  [-2.25, 2.25].forEach((x) => {
    box(desk, x - 0.08, x + 0.08, 0.06, 7.2, -1.05, 1.05, M.grey);
    box(desk, x - 0.12, x + 0.12, 0, 0.06, -1.1, 1.1, P.anodDark);
  });
  box(desk, -2.2, 2.2, 6.6, 6.9, -1.05, -0.95, M.grey); // zadná priečka
  rbox(desk, 0.8, 2.1, 0, 4.6, -1.0, 0.9, M.cab, 0.05); // skriňa riadenia C99m
  louvres(kit, desk, 1.0, 1.9, 0.5, 1.6, 0.9, 6, M.grey, 0.015);
  seamRect(kit, desk, 0.88, 2.02, 0.15, 4.5, 0.9, seamM, 0.015);
  decal(desk, 0.8, 0.22, text('C99m', '#2b3035'), 1.45, 4.2, 0.91, 0, 256);
  box(desk, 1.85, 1.95, 3.9, 3.96, 0.9, 0.92, P.ledGreen);
  const mainSw = sub(desk);
  mainSw.position.set(1.45, 3.4, 0.92);
  rbox(mainSw, -0.18, 0.18, -0.18, 0.18, 0, 0.03, M.yellow, 0.03);
  const mainKnob = sub(mainSw);
  mainKnob.position.z = 0.03;
  cylZ(mainKnob, 0.11, 0.11, 0, 0.05, 0, 0, M.red, 20);
  box(mainKnob, -0.03, 0.03, -0.15, 0.15, 0.05, 0.1, M.red);
  hitProxy(mainSw, 0.25, 0, 0, 0.08);
  rbox(desk, -2.0, -1.2, 0, 4.4, -0.8, 0.6, M.black, 0.04); // PC
  louvres(kit, desk, -1.9, -1.3, 3.2, 4.1, 0.6, 5, P.anodDark, 0.01);
  box(desk, -1.75, -1.45, 3.0, 3.03, 0.6, 0.61, P.led);
  // monitor s CALYPSO
  const mon = sub(desk);
  mon.position.set(-0.3, 7.45, -0.55);
  mon.rotation.y = -0.35;
  cylY(mon, 0.32, 0.36, 0, 0.04, 0, 0, M.black, 28);
  box(mon, -0.07, 0.07, 0.04, 0.95, -0.12, -0.02, P.anodDark);
  rbox(mon, -1.55, 1.55, 0.85, 2.75, -0.07, 0.07, M.black, 0.03);
  decal(mon, 0.34, 0.08, text('ZEISS', '#9aa3ad', { size: 0.8 }), 0, 0.89, 0.072, 0, 128);
  const display = add(
    mon,
    new THREE.PlaneGeometry(2.95, 1.75),
    new THREE.MeshBasicMaterial({ color: 0x0c1622, toneMapped: false }),
    0,
    1.84,
    0.075,
  );
  display.userData.noMerge = true;
  rbox(desk, -1.2, 0.6, 7.45, 7.5, 0.15, 0.6, M.black, 0.02); // klávesnica
  rbox(desk, 0.9, 1.15, 7.45, 7.52, 0.25, 0.55, M.black, 0.04); // myš
  // stavový maják riadenia C99m na zadnej hrane stola
  const sig = sub(desk);
  sig.position.set(2.05, 7.45, -0.85);
  cylY(sig, 0.17, 0.19, 0, 0.08, 0, 0, P.anodDark, 24);
  cylY(sig, 0.045, 0.045, 0.08, 1.5, 0, 0, P.brushed, 16);
  const lamps = Object.fromEntries(
    [
      ['green', 0x14501f],
      ['yellow', 0x7a6510],
      ['red', 0x6a1410],
    ].map(([k, color], i) => {
      cylY(sig, 0.135, 0.135, 1.5 + i * 0.3, 1.53 + i * 0.3, 0, 0, P.anodDark, 24);
      const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.35, metalness: 0.02 });
      return [k, cylY(sig, 0.125, 0.125, 1.53 + i * 0.3, 1.8 + i * 0.3, 0, 0, mat, 24)];
    }),
  );
  cylY(sig, 0.135, 0.1, 2.4, 2.47, 0, 0, P.anodDark, 24);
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
    get ball() {
      return balls[onHead || 'T1'][onHead ? onTip : 0];
    },
    styli,
    bellows,
    chain,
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
    lamps,
    // poloha stredu guľôčky v súradniciach stola (mm)
    setTip: (x, y, z, tool = 'T1', ix = 0) => {
      if (tool !== onHead) place(tool);
      onTip = ix;
      const { off } = tipOf(tool, ix);
      const [wx2, wy2, wz2] = t2w(x - off[0], y - off[1], z - off[2]); // dosadacia plocha snímača
      bridge.position.z = wz2;
      carriage.position.x = wx2;
      ram.position.y = wy2 + PM.HEAD + 0.12; // spodok pinoly
      // mechy osi X: medzi stĺpmi a vozíkom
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
        if (m.material.map) m.material.map.repeat.set(Math.max(1, w * 6), 1);
      });
      // mechy osi Y na pravej skrini: pred a za pätkou pravého stĺpa
      yBellows.forEach(({ m, side }) => {
        const a = side < 0 ? GZ0 : wz2 + 0.92,
          b = side < 0 ? wz2 - 0.92 : GZ1,
          w = Math.max(0.05, b - a);
        m.scale.z = w;
        m.position.z = (a + b) / 2;
        if (m.material.map) m.material.map.repeat.set(1, Math.max(1, w * 6));
      });
      // energetická reťaz osi X
      chain.set(0.3, wx2);
    },
  };
}
