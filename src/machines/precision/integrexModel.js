// 3D model multifunkčného stroja MAZAK INTEGREX e-500H-S 3000U (mierka 1 = 100 mm, obsluha vpredu +z).
// Podľa fotografií rady INTEGREX e-H (Mazak, 2024): biela kapotáž s tmavým soklom na nivelačných pätkách, dvojité
// posuvné dvere s oranžovo-čiernym prechodom, hliníkovým rámom a bezpečnostným oknom, v strede široký pracovný
// priestor s nerezovými stenami, LED osvetlením, šnekovým dopravníkom triesok a teleskopickými krytmi osi W;
// hlavné vreteno so skľučovadlom 15" (hlavné + mäkké stupňovité čeľuste) vľavo, druhé vreteno na osi W vpravo,
// frézovacia hlava s osou B (bubon s tesneniami, vretenový nos, prstenec chladiacich dýz) na zvislom ramene
// (os X zvisle, Y naprieč – mech k zadnej stene, Z pozdĺž lôžka), ovládací panel MAZATROL SmoothAi na otočnom
// ramene, vľavo biely kryt so znakom Mazak a signálny stĺpik, vpravo skriňa bubnového zásobníka nástrojov,
// vzadu rozvádzač s klimatizáciou, hydraulický agregát, nádrž chladiacej emulzie s čerpadlami a dopravník triesok.
import * as THREE from 'three';
import {
  bellowsTex,
  boltCircle,
  canvasTex,
  louvres,
  makeDecal,
  pbrMats,
  seamRect,
  telescopic,
  texRepeat,
  textDraw as text,
} from './precisionDetail';

export const IM = {
  AX: 11.5, // os vretien nad podlahou (1 150 mm)
  X0: -17.6, // čelo skľučovadla SP1 (Zm = 0)
  FRONT: 8.4, // čelo kapotáže
  BACK: -13.5,
  L0: -30.5, // ľavý koniec
  R1: 25.5, // pravý koniec
  OP0: -17.2, // otvor dverí
  OP1: 9.2,
  OPY0: 7.4,
  OPY1: 24.2,
  TOP: 26.2,
  NOSE: 250, // mm – od osi B po čelo vretena
};
// súradnice stroja (Zm, X, Y v mm) → svet
export const m2w = (zm, x, y = 0) => [IM.X0 + zm / 100, IM.AX + x / 100, y / 100];

export const MAZAK_ORANGE = '#e8501b';

export function buildIntegrex({ kit, det, M, grp }) {
  const { add, box, cylX, cylY, cylZ, hitProxy } = kit;
  const { rbox, cable } = det;
  const { AX, X0, FRONT, BACK, L0, R1, OP0, OP1, OPY0, OPY1, TOP } = IM;
  const P = pbrMats();
  const decal = makeDecal(add);
  const sub = (p) => {
    const g = new THREE.Group();
    p.add(g);
    return g;
  };
  const seam = M.whiteGrey;
  const lin = (hex) => new THREE.Color(hex).convertSRGBToLinear(); // rovnako ako std() v kit.js
  // Profily v rovine (z, y) vytiahnuté pozdĺž x. Súradnica tvaru sx = −z (dozadu kladná),
  // rotateY(π/2) ju vráti na z a smer extrúzie na +x.
  const alongX = (shape, x0, x1, mat, p, seg = 28) => {
    const geo = new THREE.ExtrudeGeometry(shape, { depth: x1 - x0, bevelEnabled: false, curveSegments: seg });
    geo.rotateY(Math.PI / 2);
    return add(p, geo, mat, x0, 0, 0);
  };
  // Ohnutý plech: zvislá časť od y0 po os oblúka (zc, yc), oblúk s vnútorným polomerom r
  // dozadu na strechu a vodorovná časť dĺžky d. Hrúbka t, predná plocha na z = zc + r + t.
  const bentSheet = (p, x0, x1, y0, zc, yc, r, t, d, mat) => {
    const c = -zc,
      sh = new THREE.Shape();
    sh.moveTo(c - r - t, y0);
    sh.lineTo(c - r, y0);
    sh.lineTo(c - r, yc);
    sh.absarc(c, yc, r, Math.PI, Math.PI / 2, true);
    sh.lineTo(c + d, yc + r);
    sh.lineTo(c + d, yc + r + t);
    sh.lineTo(c, yc + r + t);
    sh.absarc(c, yc, r + t, Math.PI / 2, Math.PI, false);
    sh.closePath();
    return alongX(sh, x0, x1, mat, p);
  };
  // Pás na oblúku (lišta, tesnenie): uhly od čela (0) nahor (π/2)
  const arcBand = (p, x0, x1, zc, yc, r0, r1, a0, a1, mat) => {
    const c = -zc,
      sh = new THREE.Shape();
    sh.absarc(c, yc, r1, Math.PI - a0, Math.PI - a1, true);
    sh.absarc(c, yc, r0, Math.PI - a1, Math.PI - a0, false);
    sh.closePath();
    return alongX(sh, x0, x1, mat, p, 12);
  };
  // Blok so zaoblenou hornou prednou hranou s veľkým polomerom
  const roundTop = (p, x0, x1, y0, y1, z0, z1, R, mat) => {
    const sh = new THREE.Shape();
    sh.moveTo(-z1, y0);
    sh.lineTo(-z0, y0);
    sh.lineTo(-z0, y1);
    sh.lineTo(-z1 + R, y1);
    sh.absarc(-z1 + R, y1 - R, R, Math.PI / 2, Math.PI, false);
    sh.closePath();
    return alongX(sh, x0, x1, mat, p);
  };
  // Čelo kapotáže nad otvorom: krídla dverí sa veľkým polomerom ohýbajú až na strechu.
  // Spoločná os oblúkov (sústredné krídla na dvoch koľajach a pevné plochy za nimi).
  const DR = 2.0, // vnútorný polomer predných krídiel (200 mm)
    DD = 3.0, // dĺžka časti krídla na streche
    DZC = FRONT - 0.12 - DR, // os oblúka (z)
    DYC = TOP + 0.22 - DR, // os oblúka (y) – zadné krídla ležia tesne nad strechou
    ROOF_Z = DZC - DD - 0.3; // koniec pevnej strechy nad otvorom (štrbina pre žeriav)
  const steelPanels = canvasTex(512, 256, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, '#d7dbde');
    gr.addColorStop(1, '#9aa1a6');
    g.fillStyle = gr;
    g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(40,44,48,.45)';
    for (let x = 0; x < w; x += w / 6) g.fillRect(x, 0, 3, h);
    for (let i = 0; i < 600; i++) {
      g.fillStyle = `rgba(255,255,255,${((i * 37) % 60) / 1000})`;
      g.fillRect((i * 131) % w, 0, 1, h);
    }
    g.fillStyle = 'rgba(30,32,35,.5)';
    for (let x = w / 12; x < w; x += w / 6)
      for (const y of [h * 0.12, h * 0.88]) {
        g.beginPath();
        g.arc(x, y, 2.5, 0, Math.PI * 2);
        g.fill();
      }
  });
  const wallMat = new THREE.MeshStandardMaterial({ map: steelPanels, roughness: 0.32, metalness: 0.7 });
  const lamp = (p, x0, x1, y, z0, z1) => {
    box(p, x0, x1, y - 0.12, y, z0, z1, M.darkGrey);
    box(p, x0 + 0.08, x1 - 0.08, y - 0.14, y - 0.12, z0 + 0.08, z1 - 0.08, M.lampLight);
  };

  // ================= podstavec a kapotáž =================
  const kryt = grp('kryt');
  box(kryt, L0 + 0.2, R1 - 0.2, 0.3, 1.25, BACK + 0.3, FRONT - 0.35, M.plinth);
  box(kryt, L0 + 0.5, R1 - 0.5, 0, 0.32, BACK + 0.6, FRONT - 0.7, P.anodDark); // ustúpená soklová lišta
  // nivelačné pätky s kotvami
  for (const x of [L0 + 1.2, -12, 4, R1 - 1.2])
    for (const z of [BACK + 1.0, FRONT - 1.2]) {
      cylY(kryt, 0.42, 0.42, 0, 0.1, x, z, P.castIron, 24);
      cylY(kryt, 0.14, 0.14, 0.1, 0.34, x, z, P.chrome, 6);
    }
  // ľavý koncový kryt so znakom Mazak, servisnými dvierkami a odvetraním
  // čierny lesklý sokel po výšku prahu dverí, nad ním biela kapotáž so zaoblenou hranou
  const baseBlack = new THREE.MeshStandardMaterial({ color: lin(0x17191b), roughness: 0.4, metalness: 0.2 });
  const BB = 6.8;
  box(kryt, L0, -23.6, 1.25, BB, BACK, FRONT + 0.2, baseBlack);
  roundTop(kryt, L0, -23.6, BB, TOP, BACK, FRONT + 0.2, 2.2, M.white);
  // leštená nerezová lišta na zvislej prednej hrane ľavého krytu, prechádza oblúkom na strechu
  {
    const zf = FRONT + 0.2,
      pts = [];
    for (let i = 0; i <= 6; i++) pts.push(new THREE.Vector3(L0, BB + ((TOP - 2.2 - BB) * i) / 6, zf));
    for (let i = 1; i <= 14; i++) {
      const a = (i / 14) * (Math.PI / 2);
      pts.push(new THREE.Vector3(L0, TOP - 2.2 + 2.2 * Math.sin(a), zf - 2.2 + 2.2 * Math.cos(a)));
    }
    for (let i = 1; i <= 6; i++) pts.push(new THREE.Vector3(L0, TOP, zf - 2.2 - ((zf - 2.2 - BACK) * i) / 6));
    const tube = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, 'centripetal'), 120, 0.2, 12);
    add(kryt, tube, P.chrome, 0, 0, 0).name = 'left-cover-edge-trim';
  }
  arcBand(kryt, L0 + 0.02, -23.62, FRONT + 0.2 - 2.2, TOP - 2.2, 2.2, 2.215, 1.05, 1.2, M.orangeTrim);
  decal(kryt, 3.4, 1.1, text('Mazak', MAZAK_ORANGE, { size: 0.82, italic: true }), -27.7, 19.2, FRONT + 0.22);
  decal(kryt, 3.0, 0.42, text('SmoothAi', '#5b5f63', { size: 0.7, italic: true }), -27.9, 18.3, FRONT + 0.22);
  seamRect(kit, kryt, -29.9, -24.2, BB + 0.4, 16.6, FRONT + 0.2, seam, 0.04);
  louvres(kit, kryt, -29.6, -28.4, 9.6, 12.2, FRONT + 0.2, 7, M.darkGrey, 0.05);
  box(kryt, -26.6, -26.45, 4.5, 9.5, FRONT + 0.18, FRONT + 0.23, M.whiteGrey);
  for (const y of [5.5, 8.5]) cylZ(kryt, 0.1, 0.1, FRONT + 0.2, FRONT + 0.26, -24.7, y, P.chrome, 16); // zámky
  // bok ľavého krytu: veľká odvetrávacia mriežka a servisný panel
  const lside = sub(kryt);
  lside.position.set(L0, 0, 0);
  lside.rotation.y = -Math.PI / 2;
  seamRect(kit, lside, -10, 5, BB + 0.5, 18, 0, seam, 0.05);
  louvres(kit, lside, -6, 0, 12, 15.5, 0, 12, M.darkGrey, 0.05);
  // spodná zástera pod otvorom s pozdĺžnou drážkou a tmavým pásom
  rbox(kryt, -23.6, 15.6, 1.25, OPY0, FRONT - 0.6, FRONT, baseBlack, 0.12);
  box(kryt, OP0 + 0.5, OP1 - 0.5, 4.8, 5.05, FRONT - 0.01, FRONT + 0.03, M.darkGrey);
  box(kryt, -23.6, 15.6, 1.25, 1.75, FRONT - 0.62, FRONT - 0.55, M.plinth);
  box(kryt, OP0 - 0.4, OP1 + 0.4, OPY0 - 0.25, OPY0, FRONT - 0.62, FRONT + 0.05, P.brushed); // nerezový prah
  // horný nosník nad dverami, strecha a vodiaca lišta dverí s kladkami
  box(kryt, -23.6, 15.6, TOP - 0.2, TOP, BACK, ROOF_Z, M.white);
  box(kryt, -23.6, 15.6, TOP - 0.02, TOP + 0.42, ROOF_Z - 0.02, ROOF_Z + 0.22, M.whiteGrey); // horné vedenie krídiel
  box(kryt, -23.6, 15.6, TOP + 0.42, TOP + 0.46, ROOF_Z + 0.02, ROOF_Z + 0.18, P.rubber);
  box(kryt, -23.6, 15.6, OPY0 - 0.04, OPY0 + 0.06, FRONT - 0.48, FRONT - 0.4, P.rail); // spodná vodiaca lišta
  // pevné plochy po stranách otvoru (za otvorenými krídlami)
  for (const [x0, x1] of [
    [-23.6, OP0],
    [OP1, 15.6],
  ]) {
    const r = FRONT - 0.57 - DZC;
    bentSheet(kryt, x0, x1, OPY0, DZC, DYC, r, 0.15, DZC - ROOF_Z, baseBlack); // tmavý rám dverí
  }
  // jednotka odsávania emulznej hmly na streche s potrubím
  rbox(kryt, -9.5, -5.5, TOP, TOP + 1.9, -6.5, -2.5, M.whiteGrey, 0.15);
  cylY(kryt, 1.1, 1.1, TOP + 1.9, TOP + 2.0, -7.5, -4.5, M.darkGrey, 32);
  cylY(kryt, 0.95, 0.95, TOP + 2.0, TOP + 2.04, -7.5, -4.5, P.anodized, 32);
  cylY(kryt, 0.35, 0.35, TOP - 0.1, TOP + 0.4, -3.5, -4.5, M.darkGrey, 20);
  cable(
    kryt,
    [
      [-5.5, TOP + 1.0, -4.5],
      [-4.5, TOP + 1.0, -4.5],
      [-3.5, TOP + 0.4, -4.5],
    ],
    0.32,
    M.darkGrey,
  );
  // pravá vysoká skriňa (zásobník nástrojov) s policou, oknom a pomocným panelom zásobníka
  // skriňa je dutá: zadný blok, plášť s dutinou pre bubon (tmavé obloženie) a čelný panel s oknom
  rbox(kryt, 15.6, R1, 1.25, TOP + 0.6, BACK, 1.8, M.white, 0.25);
  const shell = (x0, x1, y0, y1, hx0, hx1, hy0, hy1, z0, z1) => {
    const s2 = new THREE.Shape();
    s2.moveTo(x0, y0);
    s2.lineTo(x1, y0);
    s2.lineTo(x1, y1);
    s2.lineTo(x0, y1);
    s2.closePath();
    const h = new THREE.Path();
    h.moveTo(hx0, hy0);
    h.lineTo(hx0, hy1);
    h.lineTo(hx1, hy1);
    h.lineTo(hx1, hy0);
    h.closePath();
    s2.holes.push(h);
    return add(kryt, new THREE.ExtrudeGeometry(s2, { depth: z1 - z0, bevelEnabled: false }), M.white, 0, 0, z0);
  };
  shell(15.6, R1, 1.25, TOP + 0.6, 17.0, 24.4, 12.8, 23.6, 1.7, FRONT);
  shell(15.6, R1, 1.25, TOP + 0.6, 18.2, 23.2, 14.5, 21.5, FRONT - 0.02, FRONT + 0.4).name = 'atc-window-panel';
  box(kryt, 17.0, 24.4, 12.8, 23.6, 1.8, 1.85, M.darkGrey); // zadná stena dutiny
  box(kryt, 17.0, 17.05, 12.8, 23.6, 1.8, FRONT, M.darkGrey);
  box(kryt, 24.35, 24.4, 12.8, 23.6, 1.8, FRONT, M.darkGrey);
  box(kryt, 17.0, 24.4, 12.8, 12.85, 1.8, FRONT, M.darkGrey);
  box(kryt, 17.0, 24.4, 23.55, 23.6, 1.8, FRONT, M.darkGrey);
  lamp(kryt, 18.0, 23.4, 23.55, 4.0, 5.0);
  box(kryt, 15.9, 16.05, 2, TOP, FRONT + 0.38, FRONT + 0.46, M.whiteGrey);
  seamRect(kit, kryt, 16.4, R1 - 0.5, BB + 0.4, 12.8, FRONT + 0.4, seam, 0.04);
  box(kryt, 15.62, R1 + 0.02, 1.25, BB, BACK - 0.02, FRONT + 0.42, baseBlack); // sokel skrine zásobníka
  rbox(kryt, R1 - 0.4, R1 + 2.6, 13.6, 14.2, -2.2, 3.4, M.white, 0.1); // odkladacia polica
  rbox(kryt, R1 - 0.2, R1 + 0.6, 10.4, 13.6, -1.2, 2.4, M.whiteGrey, 0.08);
  louvres(kit, kryt, 17.0, 19.0, BB + 0.6, BB + 2.6, FRONT + 0.4, 6, M.darkGrey, 0.04);
  for (const [x0, x1, y0, y1] of [
    [17.8, 23.6, 21.5, 21.9],
    [17.8, 23.6, 14.1, 14.5],
    [17.8, 18.2, 14.5, 21.5],
    [23.2, 23.6, 14.5, 21.5],
  ])
    rbox(kryt, x0, x1, y0, y1, FRONT + 0.38, FRONT + 0.5, P.anodDark, 0.04); // rám okna
  box(kryt, 18.2, 23.2, 14.5, 21.5, FRONT + 0.36, FRONT + 0.42, M.glass);
  decal(kryt, 3.2, 0.36, text('TOOL MAGAZINE', '#6b7075', { size: 0.6 }), 20.7, 22.5, FRONT + 0.42);
  const atcPanel = sub(kryt);
  atcPanel.position.set(23.9, 11.6, FRONT + 0.4);
  rbox(atcPanel, -0.9, 0.9, -1.2, 1.2, 0, 0.22, P.anodDark, 0.06);
  for (let i = 0; i < 6; i++)
    cylZ(
      atcPanel,
      0.12,
      0.12,
      0.22,
      0.28,
      -0.4 + (i % 2) * 0.8,
      0.7 - Math.floor(i / 2) * 0.55,
      i ? M.keyGrey : M.btnGreen,
      16,
    );
  // vnútorné steny pracovného priestoru (nerez) a ľavá stena nad vretenníkom
  const wall = add(
    kryt,
    new THREE.PlaneGeometry(OP1 - OP0 + 1.2, OPY1 - OPY0 + 2),
    wallMat,
    (OP0 + OP1) / 2,
    (OPY0 + OPY1) / 2 + 0.6,
    -7.6,
  );
  wall.userData.noMerge = true;
  box(kryt, OP0 - 2.6, OP1 + 6.2, OPY0 - 0.3, OPY0, -7.6, FRONT - 0.7, M.darkGrey); // dno – zberač triesok
  // šikmé kryty lôžka pri zadnej stene
  const slope = add(kryt, new THREE.BoxGeometry(OP1 - OP0 + 7, 0.12, 3.4), M.steelInt, (OP0 + OP1) / 2 + 2, 8.6, -5.2);
  slope.rotation.x = 0.55;
  // žľab so šnekom dopravníka triesok pri prednej stene (pred dráhou vozíka SP2)
  const ax0 = OP0 - 2.4,
    ax1 = OP1 + 6,
    az = 5.6;
  box(kryt, ax0, ax1, OPY0, OPY0 + 0.55, az - 0.62, az - 0.55, P.brushed);
  box(kryt, ax0, ax1, OPY0, OPY0 + 0.55, az + 0.55, az + 0.62, P.brushed);
  box(kryt, ax0, ax1, OPY0, OPY0 + 0.03, az - 0.55, az + 0.55, P.anodDark);
  cylX(kryt, 0.08, 0.08, ax0, ax1, OPY0 + 0.42, az, P.hardened, 12);
  {
    const pts = [],
      L = ax1 - ax0,
      n = Math.round((L / 0.6) * 16);
    for (let i = 0; i <= n; i++) {
      const t = (i / 16) * Math.PI * 2;
      pts.push(new THREE.Vector3(ax0 + (i / n) * L, OPY0 + 0.42 + Math.sin(t) * 0.36, az + Math.cos(t) * 0.36));
    }
    const auger = add(kryt, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), n, 0.045, 6, false), P.hardened);
    auger.name = 'chip-auger';
  }
  // strop: LED svietidlá pracovného priestoru
  for (let i = 0; i < 3; i++) lamp(kryt, -14 + i * 8.4, -8.6 + i * 8.4, TOP - 0.2, -3.2, -1.2);
  // flexibilné chladiace hadice (Loc-Line) pri hlavnom vretene
  for (const [z, bend] of [
    [-2.6, 0.5],
    [2.4, -0.5],
  ]) {
    const pts = [];
    const n = 18;
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      pts.push([X0 - 1.6 + t * 1.7, 15.6 - t * 2.0 - t * t * 0.5, z + bend * t * t]);
    }
    pts.forEach(([x, y, zz], i) =>
      add(kryt, new THREE.SphereGeometry(i % 2 ? 0.075 : 0.095, 10, 8), M.coolTube, x, y, zz),
    );
    cylX(kryt, 0.05, 0.03, pts[n][0] + 0.06, pts[n][0] + 0.3, pts[n][1] - 0.04, pts[n][2], P.chrome, 10);
  }
  // zadná strana: rozvádzač s klimatizáciou, hydraulický agregát, nádrž emulzie s čerpadlami, dopravník triesok
  rbox(kryt, -29.8, -19.4, 1.25, 19.5, BACK - 2.0, BACK + 0.1, M.whiteGrey, 0.12);
  for (const x of [-27.2, -21.9]) {
    seamRect(kit, kryt, x - 2.5, x + 2.5, 1.6, 19.1, BACK - 2.01, seam, 0.04);
    cylZ(kryt, 0.12, 0.12, BACK - 2.08, BACK - 2.0, x + 2.0, 10, P.chrome, 16);
  }
  {
    const ac = sub(kryt);
    ac.position.set(-27.2, 14.8, BACK - 2.0);
    ac.rotation.y = Math.PI;
    rbox(ac, -1.6, 1.6, -2.6, 2.6, 0, 0.9, M.white, 0.1);
    louvres(kit, ac, -1.3, 1.3, -2.2, 0.8, 0.9, 10, M.darkGrey, 0.04);
    cylZ(ac, 0.9, 0.9, 0.9, 0.95, 0, 1.6, M.darkGrey, 32);
  }
  rbox(kryt, -18.8, -13.6, 1.25, 4.2, BACK - 2.6, BACK + 0.1, P.anodDark, 0.1); // hydraulická nádrž
  cylX(kryt, 0.85, 0.85, -18.2, -15.6, 5.15, BACK - 1.2, M.darkGrey, 28); // motor čerpadla
  for (let i = 0; i < 8; i++)
    cylX(kryt, 0.92, 0.92, -18.0 + i * 0.3, -17.9 + i * 0.3, 5.15, BACK - 1.2, M.darkGrey, 28);
  cylY(kryt, 0.45, 0.45, 4.2, 6.8, -14.6, BACK - 1.6, M.sigYellow, 24); // akumulátor
  cylY(kryt, 0.45, 0.2, 6.8, 7.15, -14.6, BACK - 1.6, M.sigYellow, 24);
  cable(
    kryt,
    [
      [-15.0, 4.6, BACK - 0.6],
      [-14.0, 6.0, BACK + 0.1],
      [-13.0, 9.0, BACK + 0.15],
    ],
    0.08,
    P.cable,
  );
  rbox(kryt, 14.5, 22.0, 1.25, 6.5, BACK - 3.2, BACK + 0.1, M.whiteGrey, 0.08); // nádrž emulzie
  for (const x of [15.8, 17.6]) {
    cylY(kryt, 0.45, 0.45, 6.5, 8.0, x, BACK - 2.2, P.anodized, 24); // čerpadlá
    cylY(kryt, 0.5, 0.5, 8.0, 8.25, x, BACK - 2.2, M.darkGrey, 24);
  }
  cylY(kryt, 0.6, 0.6, 6.5, 8.4, 20.0, BACK - 2.2, M.whiteGrey, 24); // filter
  const conv = add(kryt, new THREE.BoxGeometry(2.0, 0.6, 6.0), M.darkGrey, 22.3, 7.6, BACK - 1.4);
  conv.rotation.z = 0.5;
  box(kryt, 23.2, 25.4, 1.25, 3.5, BACK - 3.0, BACK - 0.2, M.plinth); // vozík na triesky
  for (const x of [23.5, 25.1]) cylZ(kryt, 0.25, 0.25, BACK - 3.0, BACK - 2.8, x, 1.0, M.black, 16);
  // signálny stĺpik: pätka, tri segmenty a biela čiapka
  const sig = sub(kryt);
  sig.position.set(-29.2, TOP, 3.6);
  cylY(sig, 0.22, 0.26, 0, 0.12, 0, 0, P.anodDark, 18);
  cylY(sig, 0.1, 0.1, 0.12, 0.6, 0, 0, P.chrome, 12);
  const lamps = [M.sigRed, M.sigYellow, M.sigGreen].map((m, i) => {
    cylY(sig, 0.235, 0.235, 0.58 + i * 0.42, 0.62 + i * 0.42, 0, 0, M.white, 18);
    return cylY(sig, 0.22, 0.22, 0.62 + i * 0.42, 0.98 + i * 0.42, 0, 0, m, 18);
  });
  cylY(sig, 0.235, 0.18, 1.88, 2.0, 0, 0, M.white, 18);

  // ================= dvojité posuvné dvere (dve krídla na každej strane) =================
  const doorTex = () =>
    canvasTex(256, 512, (g, W, H) => {
      const gr = g.createLinearGradient(0, 0, 0, H);
      gr.addColorStop(0, MAZAK_ORANGE);
      gr.addColorStop(0.18, '#d23a1c');
      gr.addColorStop(0.42, '#3a120c');
      gr.addColorStop(0.58, '#121314');
      gr.addColorStop(1, '#0c0d0e');
      g.fillStyle = gr;
      g.fillRect(0, 0, W, H);
    });
  const dvere = grp('dvere');
  const leafW = (OP1 - OP0) / 4;
  const leafY0 = OPY0 + 0.15,
    leafH = DYC - leafY0; // zvislá časť krídla po začiatok oblúka
  const capMat = new THREE.MeshStandardMaterial({ color: lin(MAZAK_ORANGE), roughness: 0.3, metalness: 0.2 });
  const frameM = P.anodized;
  const leaf = (label, zL) => {
    const g = sub(dvere);
    const r = zL - DZC; // vnútorný polomer oblúka tohto krídla (sústredné koľaje)
    const s = new THREE.Shape();
    s.moveTo(0, 0);
    s.lineTo(leafW, 0);
    s.lineTo(leafW, leafH);
    s.lineTo(0, leafH);
    s.closePath();
    const wx0 = leafW * 0.34,
      wx1 = leafW * 0.66,
      wy0 = leafH * 0.2,
      wy1 = leafH * 0.64;
    const hole = new THREE.Path();
    hole.moveTo(wx0, wy0);
    hole.lineTo(wx0, wy1);
    hole.lineTo(wx1, wy1);
    hole.lineTo(wx1, wy0);
    hole.closePath();
    s.holes.push(hole);
    const geo = new THREE.ExtrudeGeometry(s, { depth: 0.12, bevelEnabled: false });
    const tx = doorTex();
    if (tx) tx.repeat.set(1 / leafW, 1 / leafH);
    const mat = new THREE.MeshStandardMaterial({
      map: tx,
      color: tx ? 0xffffff : 0xe8501b,
      roughness: 0.2, // lesklý lak – odráža halu ako na fotografiách
      metalness: 0.2,
    });
    add(g, geo, mat, -leafW / 2, 0, 0);
    // hliníkový obvodový rám krídla
    const hw = leafW / 2;
    box(g, -hw, hw, 0, 0.12, 0.12, 0.2, frameM);
    // horná časť krídla: oblúk s veľkým polomerom a vodorovná časť na streche
    bentSheet(g, -hw, hw, leafH, -r, leafH, r, 0.12, DD, capMat);
    arcBand(g, -hw, -hw + 0.1, -r, leafH, r + 0.12, r + 0.18, 0, Math.PI / 2, frameM);
    arcBand(g, hw - 0.1, hw, -r, leafH, r + 0.12, r + 0.18, 0, Math.PI / 2, frameM);
    box(g, -hw, -hw + 0.1, leafH + r + 0.12, leafH + r + 0.18, -r - DD, -r, frameM);
    box(g, hw - 0.1, hw, leafH + r + 0.12, leafH + r + 0.18, -r - DD, -r, frameM);
    box(g, -hw, hw, leafH + r - 0.04, leafH + r + 0.16, -r - DD, -r - DD + 0.1, P.seal); // zadná hrana so stieračom
    box(g, -hw, -hw + 0.1, 0.12, leafH - 0.12, 0.12, 0.18, frameM);
    box(g, hw - 0.1, hw, 0.12, leafH - 0.12, 0.12, 0.18, frameM);
    // biely rám okna, bezpečnostné sklo s tmavým potlačeným okrajom
    const fr = 0.14;
    box(g, wx0 - hw - fr, wx1 - hw + fr, wy0 - fr, wy0, 0.12, 0.17, M.white);
    box(g, wx0 - hw - fr, wx1 - hw + fr, wy1, wy1 + fr, 0.12, 0.17, M.white);
    box(g, wx0 - hw - fr, wx0 - hw, wy0, wy1, 0.12, 0.17, M.white);
    box(g, wx1 - hw, wx1 - hw + fr, wy0, wy1, 0.12, 0.17, M.white);
    box(g, wx0 - hw, wx1 - hw, wy0, wy0 + 0.08, 0.05, 0.09, P.seal);
    box(g, wx0 - hw, wx1 - hw, wy1 - 0.08, wy1, 0.05, 0.09, P.seal);
    const gl = box(g, wx0 - hw, wx1 - hw, wy0, wy1, 0.04, 0.08, M.glass);
    gl.castShadow = false;
    box(g, -hw, -hw + 0.08, 0.2, leafH - 0.2, 0.12, 0.16, M.darkGrey); // tesnenie hrany
    box(g, -hw + 0.02, -hw + 0.06, 0.25, leafH - 0.25, -0.02, 0.0, P.rubber); // stierač na vnútornej strane
    if (label)
      decal(g, leafW * 0.62, 0.62, text(label, '#f2f2f2', { size: 0.5, font: '600' }), 0, leafH * 0.74, 0.13, 0, 512);
    return g;
  };
  // [krídlo, zatvorená poloha x (stred), otvorená poloha x, z]
  const leaves = [
    [OP0 + leafW * 0.5, -23.6 + leafW * 0.5 + 0.05, FRONT - 0.32],
    [OP0 + leafW * 1.5, -23.6 + leafW * 0.5 + 0.05, FRONT - 0.12],
    [OP0 + leafW * 2.5, 15.6 - leafW * 0.5 - 0.05, FRONT - 0.12],
    [OP0 + leafW * 3.5, 15.6 - leafW * 0.5 - 0.05, FRONT - 0.32, 'INTEGREX e-500H-S'],
  ].map(([xc, xo, z, label]) => [leaf(label || null, z), xc, xo, z]);
  // zvislý oranžový pás na hrane, kde sa stredné krídla stretávajú (cez oblúk až na strechu)
  {
    const g = leaves[2][0],
      x0 = -leafW / 2,
      x1 = x0 + 0.16;
    box(g, x0, x1, 0, leafH, 0.12, 0.21, M.orangeTrim);
    arcBand(g, x0, x1, -DR, leafH, DR + 0.12, DR + 0.21, 0, Math.PI / 2, M.orangeTrim);
    box(g, x0, x1, leafH + DR + 0.12, leafH + DR + 0.21, -DR - DD, -DR, M.orangeTrim);
  }
  leaves.forEach(([g, xc, , z]) => g.position.set(xc, leafY0, z));
  // zvislé rukoväte (chróm) s držiakmi na vnútorných krídlach
  [leaves[1][0], leaves[2][0]].forEach((g, i) => {
    const hx = (i ? -1 : 1) * (leafW / 2 - 0.35);
    cylY(g, 0.07, 0.07, leafH * 0.3, leafH * 0.6, hx, 0.38, P.chrome, 14);
    for (const y of [leafH * 0.32, leafH * 0.58])
      box(g, hx - 0.05, hx + 0.05, y - 0.04, y + 0.04, 0.18, 0.38, P.chrome);
    hitProxy(g, 0.55, hx, leafH * 0.45, 0.4);
  });
  const setDoor = (u) =>
    leaves.forEach(([g, xc, xo]) => {
      g.position.x = xc + (xo - xc) * u;
    });

  // ================= skľučovadlo (hlavné + mäkké stupňovité čeľuste) =================
  function buildChuck(g, side) {
    // side −1: skľučovadlo za čelom (SP1, telo v −x), +1: SP2 (telo v +x)
    const spin = sub(g);
    const R = 1.905,
      s = side;
    const bx = (a, b) => (s < 0 ? [-b, -a] : [a, b]); // úsek telesa za čelom (0 = čelo)
    cylX(spin, R, R, ...bx(0.08, 1.15), 0, 0, M.chuck, 64);
    if (s < 0) cylX(spin, R, R - 0.08, -0.08, 0, 0, 0, M.chuck, 64);
    else cylX(spin, R - 0.08, R, 0, 0.08, 0, 0, M.chuck, 64);
    cylX(spin, R * 0.94, R * 0.94, ...bx(1.15, 1.32), 0, 0, P.anodDark, 56); // príruba adaptéra
    cylX(spin, R * 0.8, R * 0.8, -0.012, 0.012, 0, 0, M.steelDark, 48); // čelná doska
    cylX(spin, 0.42, 0.42, -0.02, 0.02, 0, 0, M.black, 28); // priechod ťažnej rúry
    cylX(spin, 0.5, 0.5, -0.016, 0.016, 0, 0, P.hardened, 28);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.5;
      cylX(spin, 0.09, 0.09, -0.04, 0.04, Math.cos(a) * 1.55, Math.sin(a) * 1.55, M.steelDark, 10);
    }
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2 + Math.PI / 3;
      cylX(spin, 0.07, 0.07, -0.03, 0.03, Math.cos(a) * 0.78, Math.sin(a) * 0.78, P.screw, 6);
    }
    const jaws = [];
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      const jg = sub(spin);
      jg.rotation.x = a;
      box(jg, -0.02, 0.02, 0.5, R - 0.06, -0.22, 0.22, M.black); // T-drážka hlavnej čeľuste
      const j = sub(jg);
      const f = (a0, a1) => (s < 0 ? [a0, a1] : [-a1, -a0]); // úsek pred čelom smerom k obrobku
      box(j, ...f(0, 0.2), 0.05, 0.85, -0.2, 0.2, M.jaw); // hlavná čeľusť v drážke
      box(j, ...f(0, 0.7), 0, 0.55, -0.32, 0.32, M.jaw); // mäkká čeľusť – spodný stupeň
      box(j, ...f(0, 0.35), 0.55, 0.85, -0.26, 0.26, M.jaw); // horný stupeň
      box(j, ...f(-0.05, 0.9), -0.04, 0.02, -0.34, 0.34, M.steelDark); // upínacia lišta
      for (const zz of [-0.15, 0.15]) {
        const [x0, x1] = f(0.7, 0.73);
        cylX(j, 0.07, 0.07, x0, x1, 0.3, zz, P.screw, 6);
      }
      jaws.push(j);
    }
    return { spin, jaws, set: (r) => jaws.forEach((j) => (j.position.y = r)) };
  }

  // ================= hlavné vreteno SP1 =================
  const sp1 = grp('sp1');
  rbox(sp1, -23.4, X0 - 1.6, OPY0, 17.2, -7.4, FRONT - 0.8, M.white, 0.3); // vretenník
  cylX(sp1, 2.75, 2.75, X0 - 1.6, X0 - 1.5, AX, 0, M.white, 56); // nálitok skrine vretena
  cylX(sp1, 2.3, 2.3, X0 - 1.7, X0 - 1.35, AX, 0, M.whiteGrey, 56);
  cylX(sp1, 2.02, 2.02, X0 - 1.35, X0 - 1.3, AX, 0, P.seal, 48); // labyrintové tesnenie
  boltCircle(kit, sp1, 'x', 12, 2.15, [AX, 0], X0 - 1.35, 0.07, 0.04, P.screw);
  decal(sp1, 2.4, 0.42, text('MAIN SPINDLE', '#7a7f84', { size: 0.5 }), X0 - 1.58, 15.8, 2.6, Math.PI / 2);
  box(sp1, -23.4, X0 - 1.6, 17.2, 17.32, -7.4, FRONT - 0.8, P.brushed); // kryt vretenníka
  const chuck1 = sub(sp1);
  chuck1.position.set(X0, AX, 0);
  const jaws1 = buildChuck(chuck1, -1);

  // ================= druhé vreteno SP2 (os W) =================
  const sp2 = grp('sp2');
  const sp2Car = sub(sp2); // posúva sa po osi W, lokálne x = čelo skľučovadla
  rbox(sp2Car, 1.6, 9.0, OPY0 + 0.2, 15.6, -4.2, 4.0, M.white, 0.3);
  box(sp2Car, 1.4, 9.2, OPY0 + 0.2, OPY0 + 0.7, -4.4, 4.2, M.whiteGrey);
  for (const z of [-3.3, -2.3]) box(sp2Car, 1.5, 9.1, OPY0 + 0.1, OPY0 + 0.25, z - 0.3, z + 0.3, P.anodDark); // vozíky vedení
  cylX(sp2Car, 2.75, 2.75, 1.5, 1.6, AX, 0, M.white, 56);
  cylX(sp2Car, 2.3, 2.3, 1.35, 1.7, AX, 0, M.whiteGrey, 56);
  cylX(sp2Car, 2.02, 2.02, 1.3, 1.35, AX, 0, P.seal, 48);
  boltCircle(kit, sp2Car, 'x', 12, 2.15, [AX, 0], 1.31, 0.07, 0.04, P.screw);
  seamRect(kit, sp2Car, 1.9, 8.7, OPY0 + 0.9, 15.3, 4.0, seam, 0.03);
  louvres(kit, sp2Car, 6.4, 8.2, 13.0, 14.6, 4.0, 5, M.darkGrey, 0.03);
  decal(sp2Car, 2.4, 0.5, text('2nd SPINDLE', '#7a7f84', { size: 0.5 }), 5.3, 14.5, 4.02);
  box(sp2Car, 1.6, 9.0, 15.6, 15.72, -4.2, 4.0, P.brushed); // kryt proti trieskam
  const chuck2 = sub(sp2Car);
  chuck2.position.set(0, AX, 0);
  const jaws2 = buildChuck(chuck2, 1);
  // teleskopické kryty osi W: od vretenníka k vozíku SP2 a od vozíka k pravej stene
  const coverW = telescopic(kryt, M.steelInt, {
    n: 6,
    y0: OPY0,
    y1: OPY0 + 0.6,
    z0: -3.7,
    z1: 0.9,
    step: 0.05,
    lmin: 1.0,
    name: 'w-axis-telescopic-cover',
  });
  const coverW2 = telescopic(kryt, M.steelInt, {
    n: 4,
    y0: OPY0,
    y1: OPY0 + 0.6,
    z0: -3.7,
    z1: 0.9,
    step: 0.05,
    lmin: 0.8,
    name: 'w-axis-telescopic-cover-right',
  });

  // ================= frézovacia hlava s osou B (stĺp Z, saně Y, rameno X) =================
  const hlava = grp('hlava');
  const colZ = sub(hlava); // posúva sa po x (Zm)
  box(colZ, -2.4, 2.4, OPY1 - 0.6, OPY1 + 1.2, -9.8, -6.9, M.darkGrey); // vrchné saně na zadnej stene
  box(colZ, -2.0, 2.0, 9.6, OPY1 - 0.6, -9.6, -7.7, M.steelInt);
  // mech osi Y medzi zadnou stenou a saňami (dĺžka sa mení so zdvihom Y)
  const ybMat = new THREE.MeshStandardMaterial({
    map: texRepeat(bellowsTex('#4a4e53', '#121315', 'u'), 8, 1),
    roughness: 0.8,
  });
  const yBellows = add(colZ, new THREE.BoxGeometry(3.2, OPY1 - 11.2, 1), ybMat, 0, (10.4 + OPY1 - 0.8) / 2, -7.6);
  yBellows.userData.noMerge = true;
  yBellows.name = 'y-axis-bellows';
  const ySlide = sub(colZ); // posúva sa po z
  rbox(ySlide, -1.7, 1.7, 10.2, OPY1 - 0.9, -7.7, -5.6, M.ramGrey, 0.08);
  for (const x of [-1.45, 1.45]) box(ySlide, x - 0.1, x + 0.1, 10.4, OPY1 - 1.1, -5.62, -5.5, P.rail); // vedenia osi X
  const ram = sub(ySlide); // posúva sa po y (os X)
  rbox(ram, -1.15, 1.15, 0, 9.5, -5.9, -2.4, M.ramGrey, 0.1);
  rbox(ram, -1.18, 1.18, 1.4, 9.3, -2.55, -2.32, M.white, 0.06); // biely čelný kryt ramena
  box(ram, -1.2, 1.2, 0, 0.3, -6.0, -2.3, M.darkGrey);
  for (const x of [-1.16, 1.16]) box(ram, x - 0.02, x + 0.02, 0.6, 9.2, -5.6, -2.7, seam);
  cable(
    ram,
    [
      [0.8, 9.0, -3.0],
      [1.0, 4.0, -2.5],
      [0.9, 1.2, -1.2],
    ],
    0.09,
    M.coolTube,
  );
  const bHead = sub(ram); // otáča sa okolo z (os B); počiatok = os B
  bHead.position.set(0, 0, 0);
  // bubon osi B s tesniacimi krúžkami a čelným vekom
  cylZ(bHead, 1.55, 1.55, -2.32, 0.62, 0, 0, M.white, 64);
  cylZ(bHead, 1.6, 1.6, -2.42, -2.32, 0, 0, P.seal, 64);
  cylZ(bHead, 1.5, 1.42, 0.62, 0.78, 0, 0, M.white, 64);
  cylZ(bHead, 1.25, 1.25, 0.78, 0.95, 0, 0, M.whiteGrey, 48);
  cylZ(bHead, 0.5, 0.5, 0.95, 1.0, 0, 0, P.anodDark, 32);
  boltCircle(kit, bHead, 'z', 8, 1.08, [0, 0], 0.95, 0.05, 0.04, P.screw);
  decal(bHead, 1.1, 0.26, text('INTEGREX', '#5b6066', { size: 0.62, italic: true }), 0, -0.62, 1.0, 0, 256);
  // teleso vretena (rotačný profil so zaobleniami) a vretenový nos
  const prof = [
    [0, -0.6],
    [1.02, -0.6],
    [1.02, -1.25],
    [0.98, -1.5],
    [0.88, -1.85],
    [0.78, -2.15],
    [0.7, -2.3],
    [0, -2.3],
  ]
    .reverse()
    .map(([r, y]) => new THREE.Vector2(r, y));
  add(bHead, new THREE.LatheGeometry(prof, 56), M.white);
  rbox(bHead, -1.05, 1.05, -1.6, 0.4, -1.2, 1.0, M.white, 0.25);
  cylY(bHead, 0.66, 0.66, -2.42, -2.3, 0, 0, P.seal, 40); // tesnenie nosa
  cylY(bHead, 0.62, 0.62, -2.5, -2.42, 0, 0, M.chuck, 40); // čelo vretena
  for (const x of [-0.45, 0.45]) box(bHead, x - 0.06, x + 0.06, -2.54, -2.5, -0.12, 0.12, P.hardened); // unášacie kamene
  boltCircle(kit, bHead, 'y', 6, 0.53, [0, 0], -2.46, 0.035, 0.04, P.screw);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.6;
    add(bHead, new THREE.SphereGeometry(0.07, 10, 8), M.steelDark, Math.cos(a) * 0.82, -2.0, Math.sin(a) * 0.82);
  }
  // prstenec chladiacich dýz okolo nosa a dve nastaviteľné dýzy
  const ring = add(bHead, new THREE.TorusGeometry(0.8, 0.05, 8, 40), M.coolTube, 0, -2.36, 0);
  ring.rotation.x = Math.PI / 2;
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.25;
    cylY(bHead, 0.035, 0.025, -2.5, -2.36, Math.cos(a) * 0.8, Math.sin(a) * 0.8, P.chrome, 8);
  }
  const nozzles = [];
  for (const s of [-1, 1]) {
    const n = sub(bHead);
    n.position.set(s * 0.72, -2.4, 0.5);
    cylY(n, 0.045, 0.045, -0.35, 0, 0, 0, M.coolTube, 8);
    cylY(n, 0.03, 0.02, -0.42, -0.35, 0, 0, P.chrome, 8);
    nozzles.push(n);
  }
  const toolMount = sub(bHead);
  toolMount.position.set(0, -IM.NOSE / 100, 0);
  // prúd emulzie (kužeľ od dýzy k špičke)
  const jetMat = new THREE.MeshStandardMaterial({
    color: 0xcfeaff,
    transparent: true,
    opacity: 0.35,
    roughness: 0.1,
    emissive: 0x2f5f80,
    emissiveIntensity: 0.3,
    depthWrite: false,
  });
  const jet = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.06, 1, 8, 1, true), jetMat);
  jet.userData.noMerge = true;
  jet.visible = false;
  bHead.add(jet);
  cable(
    hlava,
    [
      new THREE.Vector3(0, OPY1 + 1.2, -8.4),
      new THREE.Vector3(0, OPY1 + 2.2, -9.6),
      new THREE.Vector3(0, OPY1 + 2.6, -12),
    ],
    0.12,
  );

  // ================= nástroje (os nástroja = lokálne −y, špička v −L) =================
  const fluteTex = canvasTex(
    64,
    256,
    (g, w, h) => {
      g.fillStyle = '#8d949a';
      g.fillRect(0, 0, w, h);
      g.strokeStyle = '#2a2e32';
      g.lineWidth = 9;
      for (let y = -h; y < h * 2; y += 64) {
        g.beginPath();
        g.moveTo(0, y);
        g.lineTo(w, y + 40);
        g.stroke();
      }
    },
    { key: 'itx:flute' },
  );
  const fluteMat = new THREE.MeshStandardMaterial({ map: texRepeat(fluteTex, 2, 2), roughness: 0.28, metalness: 0.85 });
  let toolObj = null;
  const toolMats = { holder: M.steelDark, body: M.chuck, insert: M.insert, carbide: M.carbide };
  // upínač nástroja: príruba s drážkou pre chápadlo, kužeľ, telo s maticou klieštiny
  const holderBody = (g, nut) => {
    cylY(g, 0.5, 0.5, -0.12, 0, 0, 0, toolMats.holder, 32);
    cylY(g, 0.44, 0.44, -0.2, -0.12, 0, 0, P.anodDark, 32);
    cylY(g, 0.5, 0.5, -0.32, -0.2, 0, 0, toolMats.holder, 32);
    cylY(g, 0.38, 0.32, -0.45, -0.32, 0, 0, toolMats.holder, 28);
    if (nut) cylY(g, 0.36, 0.34, -0.62, -0.45, 0, 0, P.hardened, 6);
  };
  const setTool = (T) => {
    if (toolObj) {
      toolMount.remove(toolObj);
      toolObj.traverse((o) => o.geometry?.dispose?.());
    }
    toolObj = null;
    if (!T) return;
    const g = new THREE.Group();
    const L = T.len / 100;
    if (T.kind === 'turn') {
      holderBody(g, false);
      box(g, -0.22, 0.22, -L + 0.25, -0.45, -0.22, 0.22, toolMats.holder);
      box(g, -0.18, 0.18, -L + 0.16, -L + 0.45, -0.16, 0.16, toolMats.body);
      // vymeniteľná doštička (CNMG 80° / VNMG 35°) s upínacou skrutkou
      const ang = /VNMG/.test(T.sk || '') ? (35 * Math.PI) / 180 : (80 * Math.PI) / 180;
      const d = 0.16,
        hs = new THREE.Shape();
      hs.moveTo(d, 0);
      hs.lineTo(0, d * Math.tan(ang / 2) * 0.9);
      hs.lineTo(-d, 0);
      hs.lineTo(0, -d * Math.tan(ang / 2) * 0.9);
      hs.closePath();
      const ins = add(
        g,
        new THREE.ExtrudeGeometry(hs, { depth: 0.045, bevelEnabled: false }),
        toolMats.insert,
        0,
        -L + d,
        0.12,
      );
      ins.rotation.set(0, 0, Math.PI / 2);
      cylZ(g, 0.035, 0.035, 0.165, 0.19, 0, -L + d, P.screw, 6);
    } else {
      holderBody(g, true);
      const r = T.d / 200;
      cylY(g, Math.max(r * 1.15, 0.2), Math.max(r * 1.15, 0.2), -L * 0.55, -0.62, 0, 0, P.hardened, 24); // stopka
      const fl = L - L * 0.55 - (T.kind === 'drill' ? r * 0.6 : 0);
      const cut = add(g, new THREE.CylinderGeometry(r, r, fl, 24), fluteMat, 0, -L * 0.55 - fl / 2, 0);
      cut.name = 'tool-flutes';
      if (T.kind === 'drill')
        add(g, new THREE.ConeGeometry(r, r * 0.6, 24).rotateX(Math.PI), toolMats.carbide, 0, -L + r * 0.3, 0);
      else cylY(g, r * 0.98, r, -L, -L + 0.02, 0, 0, toolMats.carbide, 24);
    }
    g.traverse((o) => (o.userData.noMerge = true));
    toolMount.add(g);
    toolObj = g;
  };

  // ================= bubnový zásobník nástrojov v pravej skrini =================
  const atc = grp('zasobnik');
  const drum = sub(atc);
  drum.position.set(20.7, 18.0, 2.8);
  cylZ(drum, 2.6, 2.6, -0.4, 0.2, 0, 0, M.darkGrey, 56);
  cylZ(drum, 0.7, 0.7, 0.2, 0.5, 0, 0, P.anodized, 32);
  boltCircle(kit, drum, 'z', 8, 0.5, [0, 0], 0.5, 0.05, 0.04, P.screw);
  box(atc, 20.4, 21.0, 12.4, 15.4, 2.2, 2.6, M.darkGrey); // nosník bubna
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * Math.PI * 2,
      x = Math.cos(a) * 2.2,
      y = Math.sin(a) * 2.2;
    cylZ(drum, 0.36, 0.36, 0.2, 0.55, x, y, M.steelDark, 18); // kapsa
    if (i % 5 === 3) continue; // voľná kapsa
    cylZ(drum, 0.3, 0.3, 0.55, 0.7, x, y, P.anodDark, 18); // príruba upínača
    cylZ(drum, 0.26, 0.22, 0.7, 0.95, x, y, i % 4 ? M.steelDark : M.chuck, 16);
    const len = 0.6 + ((i * 7) % 5) * 0.25,
      r = 0.06 + ((i * 3) % 4) * 0.04;
    cylZ(drum, r, r, 0.95, 0.95 + len, x, y, i % 3 ? M.carbide : P.hardened, 12);
  }

  // ================= ovládací panel MAZATROL SmoothAi na otočnom ramene =================
  const panelG = grp('panel');
  const pnl = sub(panelG);
  pnl.position.set(6.6, 0, FRONT + 2.1);
  rbox(pnl, -0.9, 0.9, 0, 0.12, -0.9, 0.9, M.plinth, 0.04);
  cylY(pnl, 0.22, 0.22, 0.12, 9.2, 0, 0, M.darkGrey, 20);
  cylY(pnl, 0.3, 0.3, 8.4, 8.8, 0, 0, P.anodDark, 20); // otočný kĺb
  box(pnl, -0.15, 0.15, 8.6, 9.4, -2.2, 0, M.darkGrey); // rameno ku kapotáži
  cable(
    pnl,
    [
      [0.25, 0.2, 0.2],
      [0.25, 4.0, 0.24],
      [0.25, 8.4, 0.24],
    ],
    0.06,
    P.cable,
  );
  const head = sub(pnl);
  head.position.set(0, 9.2, 0);
  head.rotation.y = -0.18;
  rbox(head, -2.0, 2.0, 0, 7.4, -0.45, 0.25, M.panelBody, 0.12);
  box(head, -2.0, 2.0, 7.1, 7.4, -0.44, 0.27, M.orangeTrim);
  rbox(head, -1.8, 1.8, 2.15, 6.85, 0.2, 0.27, M.black, 0.04); // rám displeja
  decal(head, 1.2, 0.22, text('MAZATROL', '#c9ced3', { size: 0.62, italic: true }), -1.1, 6.98, 0.272, 0, 256);
  decal(head, 1.1, 0.22, text('SmoothAi', MAZAK_ORANGE, { size: 0.62, italic: true }), 1.15, 6.98, 0.272, 0, 256);
  // displej (na výšku) a horný malý monitor
  const display = add(
    head,
    new THREE.PlaneGeometry(3.3, 4.4),
    new THREE.MeshBasicMaterial({ color: 0x0b0f14, toneMapped: false }),
    0,
    4.5,
    0.275,
  );
  display.userData.noMerge = true;
  rbox(head, -1.2, 1.2, 7.6, 9.2, -0.35, 0.05, M.panelBody, 0.08);
  const cam = add(
    head,
    new THREE.PlaneGeometry(2.1, 1.3),
    new THREE.MeshBasicMaterial({ color: 0x1c2a36, toneMapped: false }),
    0,
    8.4,
    0.07,
  );
  cam.userData.noMerge = true;
  box(head, -0.3, 0.3, 7.4, 7.6, -0.2, -0.05, P.anodDark);
  // oranžové akcenty na ráme displeja (zvislé linky a zalomené rohy) a chrómové madlo na pravom boku
  for (const sx of [-1, 1]) {
    box(head, sx * 1.76 - 0.025, sx * 1.76 + 0.025, 2.9, 6.1, 0.27, 0.278, M.orangeTrim);
    for (const [y, dy] of [
      [6.1, 1],
      [2.9, -1],
    ]) {
      const b = box(head, -0.025, 0.025, 0, 0.36, 0.27, 0.278, M.orangeTrim);
      b.position.set(sx * 1.7, y + dy * 0.1, 0.274);
      b.rotation.z = sx * dy * 0.9;
    }
  }
  cylY(head, 0.075, 0.075, 1.6, 6.6, 2.3, -0.1, P.chrome, 16);
  for (const y of [1.7, 6.5]) box(head, 1.98, 2.3, y - 0.07, y + 0.07, -0.16, -0.04, P.chrome);
  // tlačidlá pod displejom
  const btn = (x, y, mat, r = 0.16) => {
    const g = sub(head);
    g.position.set(x, y, 0.25);
    cylZ(g, r * 1.25, r * 1.25, -0.02, 0.02, 0, 0, M.steelDark, 18);
    cylZ(g, r, r, 0, 0.07, 0, 0, mat, 18);
    hitProxy(g, r * 1.5, 0, 0, 0.05);
    return g;
  };
  const keys = {
    start: btn(-1.2, 1.55, M.btnGreen, 0.24),
    hold: btn(-0.55, 1.55, M.sigYellow, 0.22),
    reset: btn(0.1, 1.55, M.whiteGrey, 0.18),
    door: btn(0.65, 1.55, M.blueKey, 0.18),
  };
  // klávesnica: dva rady funkčných kláves a otočné prepínače korekcií
  rbox(head, -1.85, 1.85, 0.3, 1.2, 0.2, 0.25, P.anodDark, 0.03);
  for (let i = 0; i < 8; i++) box(head, -1.6 + i * 0.38, -1.34 + i * 0.38, 0.85, 1.1, 0.24, 0.3, M.keyGrey);
  for (let i = 0; i < 8; i++)
    box(head, -1.6 + i * 0.38, -1.34 + i * 0.38, 0.45, 0.7, 0.24, 0.3, i === 3 ? M.orangeTrim : M.keyGrey);
  // núdzový STOP
  const estopG = sub(head);
  estopG.position.set(1.45, 1.55, 0.25);
  cylZ(estopG, 0.36, 0.36, -0.02, 0.06, 0, 0, M.sigYellow, 24);
  const estop = sub(estopG);
  cylZ(estop, 0.16, 0.16, 0.06, 0.18, 0, 0, M.red, 18);
  cylZ(estop, 0.3, 0.27, 0.18, 0.34, 0, 0, M.red, 24);
  hitProxy(estopG, 0.4, 0, 0, 0.2);
  // ručné koliesko (MPG) s rukoväťou a stupnicou
  const knob = sub(head);
  knob.position.set(-1.35, 2.35, 0.25);
  cylZ(knob, 0.34, 0.34, -0.02, 0.02, 0, 0, P.anodized, 32);
  cylZ(knob, 0.3, 0.3, 0, 0.16, 0, 0, M.black, 32);
  box(knob, -0.03, 0.03, 0.1, 0.27, 0.16, 0.19, M.white);
  cylZ(knob, 0.05, 0.05, 0.16, 0.32, 0.18, -0.12, P.chrome, 10);
  hitProxy(knob, 0.35, 0, 0, 0.1);
  // hlavný vypínač na ľavom kryte
  const mainSw = sub(kryt);
  mainSw.position.set(-25.0, 12.8, FRONT + 0.22);
  box(mainSw, -0.32, 0.32, -0.32, 0.32, -0.02, 0.02, M.sigYellow);
  const mainKnob = sub(mainSw);
  cylZ(mainKnob, 0.2, 0.2, 0, 0.08, 0, 0, M.black, 24);
  box(mainKnob, -0.05, 0.05, -0.24, 0.24, 0.08, 0.2, M.red);
  hitProxy(mainSw, 0.36, 0, 0, 0.08);

  // ---------- obrobok (skupina; geometriu dodá simulátor) ----------
  const partG = grp('obrobok');

  // kryty závislé od polôh osí (volá simulátor po nastavení osí)
  const sync = () => {
    const xs = sp2Car.position.x;
    coverW.set(X0 - 1.6, xs + 1.4);
    coverW2.set(OP1 + 6.2, Math.min(OP1 + 6.2, xs + 9.2));
    const back = -7.7 + ySlide.position.z,
      d = back - -7.6;
    yBellows.visible = d > 0.05;
    if (yBellows.visible) {
      yBellows.scale.z = d;
      yBellows.position.z = -7.6 + d / 2;
      if (ybMat.map) ybMat.map.repeat.set(Math.max(1, d * 6), 1);
    }
  };
  sync();

  return {
    sp1,
    chuck1: { spin: jaws1.spin, set: jaws1.set },
    sp2Car,
    chuck2: { spin: jaws2.spin, set: jaws2.set },
    colZ,
    ySlide,
    ram,
    bHead,
    toolMount,
    jet,
    nozzles,
    setTool,
    setDoor,
    sync,
    leaves,
    lamps,
    display,
    cam,
    keys,
    estop,
    estopG,
    knob,
    mainSw,
    mainKnob,
    partG,
    drum,
    head,
  };
}
