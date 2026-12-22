// 3D model multifunkčného stroja MAZAK INTEGREX e-500H-S 3000U (mierka 1 = 100 mm, obsluha vpredu +z).
// Podľa fotografií rady INTEGREX e-H (Mazak, 2024): biela kapotáž s tmavým soklom na nivelačných pätkách, dvojité
// posuvné dvere s oranžovo-čiernym prechodom, hliníkovým rámom a bezpečnostným oknom, v strede široký pracovný
// priestor so sendvičovou zadnou stenou z nerezových panelov, LED osvetlením, šnekovým dopravníkom triesok a teleskopickými krytmi osi W;
// hlavné vreteno so skľučovadlom 15" (hlavné + mäkké stupňovité čeľuste) vľavo, druhé vreteno na osi W vpravo,
// frézovacia hlava s osou B (bubon s tesneniami, vretenový nos, prstenec chladiacich dýz) na zvislom ramene
// (os X zvisle, Y naprieč – mech k zadnej stene, Z pozdĺž lôžka), ovládací panel MAZATROL SmoothAi na otočnom
// ramene, vľavo biely kryt so znakom Mazak a signálny stĺpik, vpravo skriňa bubnového zásobníka nástrojov,
// vzadu čierne opláštenie, rozvádzač s klimatizáciou, káblový žľab, hydraulický a mazací agregát, nádrž chladiacej
// emulzie s čerpadlami a článkový dopravník triesok s vozíkom.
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
  lside.position.set(L0 - 0.03, 0, 0);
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
  // ---- zadná stena pracovného priestoru ako sendvič (pohľad zvnútra): čierna nosná vrstva, nerezové
  // brúsené panely so škárami, nitované krycie lišty, čierny obvodový rám, biely pás s LED a čierne horné
  // vedenie stĺpa; dole šikmé nerezové kryty, po ktorých triesky stekajú k šneku ----
  const brushedV = canvasTex(
    256,
    512,
    (g, w, h) => {
      const gr = g.createLinearGradient(0, 0, w, 0);
      gr.addColorStop(0, '#b4babf');
      gr.addColorStop(0.45, '#dde1e4');
      gr.addColorStop(1, '#a9afb4');
      g.fillStyle = gr;
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < 900; i++) {
        const c = i % 2 ? 255 : 30;
        g.fillStyle = `rgba(${c},${c},${c},${0.025 + ((i * 53) % 40) / 1000})`;
        g.fillRect((i * 97) % w, 0, 1, h);
      }
    },
    { key: 'itx-brushed-v' },
  );
  const skinMat = new THREE.MeshStandardMaterial({ map: brushedV, roughness: 0.3, metalness: 0.72 });
  const WZ = -7.6,
    WX0 = -22.6,
    WX1 = 15.4,
    WY0 = OPY0 - 0.3,
    WB = 21.2, // spodok bieleho pásu
    WJ = 14.8; // vodorovný spoj panelov
  box(kryt, WX0, WX1, WY0, TOP - 0.2, WZ - 0.12, WZ - 0.04, baseBlack); // nosná vrstva sendviča
  const NP = 14,
    px0 = WX0 + 0.5,
    pw = (WX1 - 0.5 - px0) / NP;
  for (let i = 0; i < NP; i++) {
    const x0 = px0 + i * pw + 0.03,
      x1 = px0 + (i + 1) * pw - 0.03;
    box(kryt, x0, x1, WY0, WJ - 0.05, WZ - 0.04, WZ + 0.02, skinMat);
    box(kryt, x0, x1, WJ + 0.05, WB, WZ - 0.04, WZ + 0.02, skinMat);
  }
  // krycie lišty škár s nitmi
  for (let i = 0; i <= NP; i++) {
    const x = px0 + i * pw;
    box(kryt, x - 0.11, x + 0.11, WY0, WB, WZ + 0.02, WZ + 0.06, P.brushed);
    for (let y = 9.9; y < WB - 0.2; y += 1.0) cylZ(kryt, 0.04, 0.04, WZ + 0.06, WZ + 0.09, x, y, P.chrome, 8);
  }
  box(kryt, px0, WX1 - 0.5, WJ - 0.12, WJ + 0.12, WZ + 0.02, WZ + 0.055, P.brushed);
  for (let i = 0; i < NP; i++) cylZ(kryt, 0.04, 0.04, WZ + 0.055, WZ + 0.085, px0 + (i + 0.5) * pw, WJ, P.chrome, 8);
  // čierny obvodový rám (stĺpiky pri bočných stenách)
  for (const [x0, x1] of [
    [WX0, px0],
    [WX1 - 0.5, WX1],
  ]) {
    box(kryt, x0, x1, WY0, TOP - 0.2, WZ - 0.04, WZ + 0.3, baseBlack);
    for (let y = 10.5; y < WB; y += 2.6) cylZ(kryt, 0.06, 0.06, WZ + 0.3, WZ + 0.34, (x0 + x1) / 2, y, P.anodDark, 6);
  }
  // biely rámový pás s LED pásikom
  box(kryt, px0, WX1 - 0.5, WB, WB + 2.2, WZ - 0.04, WZ + 0.16, M.white);
  box(kryt, px0, WX1 - 0.5, WB - 0.04, WB + 0.02, WZ + 0.02, WZ + 0.18, M.whiteGrey);
  box(kryt, px0 + 0.4, WX1 - 0.9, WB + 0.72, WB + 1.3, WZ + 0.16, WZ + 0.2, M.darkGrey);
  box(kryt, px0 + 0.5, WX1 - 1.0, WB + 0.8, WB + 1.22, WZ + 0.2, WZ + 0.215, M.lampLight);
  // čierne horné vedenie stĺpa s kalenými lištami a skrutkami
  box(kryt, WX0, WX1, WB + 2.2, TOP - 0.2, WZ - 0.04, WZ + 0.4, baseBlack);
  for (const y of [WB + 2.75, WB + 3.85]) box(kryt, px0, WX1 - 0.5, y, y + 0.16, WZ + 0.4, WZ + 0.44, P.rail);
  for (let x = px0 + 0.6; x < WX1 - 0.6; x += 1.5)
    cylZ(kryt, 0.07, 0.07, WZ + 0.4, WZ + 0.45, x, WB + 3.35, P.chrome, 6);
  box(kryt, OP0 - 2.6, OP1 + 6.2, OPY0 - 0.3, OPY0, WZ, FRONT - 0.7, M.darkGrey); // dno – zberač triesok
  // šikmé kryty lôžka: prekrývajúce sa nerezové dosky s ohnutou hranou a nitmi, siahajú až k stene
  {
    const sg = sub(kryt);
    sg.position.set(0, 8.6, -5.2);
    sg.rotation.x = 0.55;
    const sx0 = OP0 - 1.5,
      sx1 = OP1 + 5.5,
      ns = 6,
      sw = (sx1 - sx0) / ns;
    for (let i = 0; i < ns; i++) {
      const o = (i % 2) * 0.045;
      box(sg, sx0 + i * sw - (i ? 0.12 : 0), sx0 + (i + 1) * sw, -0.06 + o, 0.02 + o, -2.85, 1.7, skinMat);
      for (let k = 0; k < 4; k++)
        cylY(sg, 0.04, 0.04, 0.02 + o, 0.05 + o, sx0 + (i + 0.2 + k * 0.2) * sw, -2.6, P.chrome, 8);
    }
    box(sg, sx0 - 0.1, sx1, -0.32, 0.08, 1.64, 1.74, P.brushed); // ohnutá hrana nad žľabom
    for (const x of [sx0 - 0.1, sx1]) box(sg, x - 0.05, x + 0.05, -0.5, 0.12, -2.85, 1.74, baseBlack); // bočné plechy
  }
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
  // ================= zadná strana: čierne opláštenie, rozvádzač, káblový žľab, agregáty =================
  const rearBlack = new THREE.MeshStandardMaterial({ color: lin(0x1b1d20), roughness: 0.5, metalness: 0.25 });
  const RB = BACK - 0.03; // vonkajšia plocha čierneho obloženia
  // skupina otočená dozadu (lokálne +z = von zo zadnej steny, lokálne x = −x sveta)
  const rearG = (x, y, z) => {
    const g = sub(kryt);
    g.position.set(x, y, z);
    g.rotation.y = Math.PI;
    return g;
  };
  const warnDraw = (sym) => (g, w, h) => {
    g.fillStyle = '#f2c200';
    g.strokeStyle = '#111';
    g.lineWidth = w * 0.06;
    g.lineJoin = 'round';
    g.beginPath();
    g.moveTo(w / 2, h * 0.08);
    g.lineTo(w * 0.94, h * 0.9);
    g.lineTo(w * 0.06, h * 0.9);
    g.closePath();
    g.fill();
    g.stroke();
    g.fillStyle = '#111';
    if (sym === 'bolt') {
      g.beginPath();
      g.moveTo(w * 0.56, h * 0.3);
      g.lineTo(w * 0.4, h * 0.6);
      g.lineTo(w * 0.52, h * 0.6);
      g.lineTo(w * 0.44, h * 0.84);
      g.lineTo(w * 0.63, h * 0.52);
      g.lineTo(w * 0.51, h * 0.52);
      g.closePath();
      g.fill();
    } else {
      g.fillRect(w * 0.46, h * 0.34, w * 0.08, h * 0.3);
      g.fillRect(w * 0.46, h * 0.7, w * 0.08, h * 0.08);
    }
  };
  const dangerDraw = (g, w, h) => {
    g.fillStyle = '#f4f4f0';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#c8102e';
    g.fillRect(0, 0, w, h * 0.38);
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillStyle = '#fff';
    g.font = `bold ${Math.round(h * 0.28)}px Arial`;
    g.fillText('DANGER', w / 2, h * 0.2);
    g.fillStyle = '#111';
    g.font = `bold ${Math.round(h * 0.18)}px Arial`;
    g.fillText('HIGH VOLTAGE', w / 2, h * 0.56);
    g.font = `${Math.round(h * 0.11)}px Arial`;
    g.fillText('Disconnect power before opening', w / 2, h * 0.8);
  };
  const plateDraw = (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, w, h);
    gr.addColorStop(0, '#c9cdd1');
    gr.addColorStop(1, '#8f959a');
    g.fillStyle = gr;
    g.fillRect(0, 0, w, h);
    g.strokeStyle = '#555';
    g.lineWidth = 3;
    g.strokeRect(6, 6, w - 12, h - 12);
    g.textBaseline = 'middle';
    g.fillStyle = MAZAK_ORANGE;
    g.font = `italic bold ${Math.round(h * 0.24)}px Arial`;
    g.fillText('Mazak', w * 0.06, h * 0.22);
    g.fillStyle = '#1d1f22';
    g.font = `bold ${Math.round(h * 0.13)}px Arial`;
    g.fillText('INTEGREX e-500H-S 3000U', w * 0.06, h * 0.46);
    g.font = `${Math.round(h * 0.09)}px Arial`;
    ['NC: MAZATROL SmoothAi   400 V 3~ 50/60 Hz', 'SERIAL No. 312045   MASS 26 500 kg', 'MADE IN JAPAN'].forEach(
      (t, i) => g.fillText(t, w * 0.06, h * (0.64 + i * 0.12)),
    );
  };
  // pohľad do rozvádzača cez okienko: montážna doska, žľaby, DIN lišty s ističmi, stýkačmi a svorkami
  const cabInside = (g, w, h) => {
    g.fillStyle = '#c4c7c9';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#8a8f93';
    for (const y of [0.02, 0.44, 0.9]) g.fillRect(0, h * y, w, h * 0.07);
    g.fillRect(w * 0.02, 0, w * 0.06, h);
    g.fillRect(w * 0.92, 0, w * 0.06, h);
    const row = (y, items) => {
      g.fillStyle = '#9fa4a8';
      g.fillRect(w * 0.08, h * (y + 0.09), w * 0.84, h * 0.03);
      let x = w * 0.1;
      items.forEach(([c, ww, hh = 0.24]) => {
        g.fillStyle = c;
        g.fillRect(x, h * (y + 0.1 - hh / 2), w * ww, h * hh);
        g.fillStyle = 'rgba(0,0,0,.3)';
        g.fillRect(x, h * (y + 0.1 + hh / 2 - 0.03), w * ww, h * 0.03);
        x += w * ww + w * 0.01;
      });
    };
    row(0.14, [
      ['#ecebe6', 0.05],
      ['#ecebe6', 0.05],
      ['#ecebe6', 0.05],
      ['#2f6fb5', 0.09],
      ['#3a3d41', 0.13, 0.3],
      ['#3a3d41', 0.13, 0.3],
      ['#5b9a4a', 0.05],
      ['#ecebe6', 0.05],
      ['#e3a21a', 0.05],
    ]);
    row(0.6, [
      ...Array.from({ length: 14 }, (_, i) => [['#7b8085', '#2f6fb5', '#7b8085', '#c8b84a'][i % 4], 0.03, 0.18]),
      ['#24272b', 0.16, 0.32],
      ['#24272b', 0.12, 0.32],
    ]);
    g.strokeStyle = 'rgba(30,30,30,.55)';
    g.lineWidth = 2;
    for (let i = 0; i < 9; i++) {
      g.beginPath();
      g.moveTo(w * (0.12 + i * 0.09), h * 0.32);
      g.bezierCurveTo(w * (0.13 + i * 0.09), h * 0.4, w * (0.11 + i * 0.09), h * 0.44, w * (0.12 + i * 0.09), h * 0.5);
      g.stroke();
    }
  };
  // zadný kryt stredu stroja (uzatvára priestor stĺpa) a čierne zadné plochy bočných skríň
  box(kryt, -23.6, 15.6, 1.25, TOP - 0.2, BACK, BACK + 0.2, rearBlack);
  box(kryt, L0, -23.6, BB, TOP, RB, BACK, rearBlack);
  box(kryt, 15.6, R1, BB, TOP + 0.4, RB, BACK, rearBlack);
  // čierny bok ľavého krytu (biely zostáva len predný oblúk s lištou)
  roundTop(kryt, L0 - 0.03, L0, BB, TOP - 0.8, BACK, FRONT + 0.2 - 0.8, 1.4, rearBlack);
  // delenie zadného krytu na panely (vystúpené plechy so zaoblenými hranami)
  for (const [x0, x1, y0, y1] of [
    [-23.3, -13.4, 8.0, TOP - 0.5],
    [-13.2, -6.4, 1.6, TOP - 0.5],
    [4.4, 15.3, 1.6, TOP - 0.5],
    [-6.2, 4.2, 19.4, TOP - 0.5],
    [16.1, R1 - 0.4, BB + 0.3, TOP + 0.2],
  ])
    rbox(kryt, x0, x1, y0, y1, RB - 0.06, RB + 0.01, rearBlack, 0.05);
  // veľké dvojkrídlové servisné dvere do priestoru stĺpa s okienkom, kľučkami a pántmi
  for (const [x0, x1] of [
    [-6.0, -1.05],
    [-0.95, 4.0],
  ])
    rbox(kryt, x0, x1, 1.8, 19.1, RB - 0.1, RB + 0.01, rearBlack, 0.06);
  for (const x of [-1.45, -0.55]) {
    rbox(kryt, x - 0.16, x + 0.16, 10.0, 12.2, RB - 0.18, RB - 0.1, M.black, 0.05);
    box(kryt, x - 0.07, x + 0.07, 10.2, 11.5, RB - 0.3, RB - 0.18, P.anodDark);
    cylZ(kryt, 0.07, 0.07, RB - 0.24, RB - 0.18, x, 11.85, P.chrome, 16);
  }
  for (const x of [-6.06, 4.06])
    for (const y of [3.6, 10.4, 17.2]) cylY(kryt, 0.08, 0.08, y - 0.45, y + 0.45, x, RB - 0.08, P.chrome, 12);
  rbox(kryt, -4.8, -2.2, 12.6, 16.6, RB - 0.16, RB - 0.1, M.black, 0.08);
  box(kryt, -4.6, -2.4, 12.8, 16.4, RB - 0.11, RB - 0.1, P.anodDark);
  box(kryt, -4.6, -2.4, 12.8, 16.4, RB - 0.15, RB - 0.13, M.glass).userData.noMerge = true;
  {
    const g = rearG(0, 0, RB - 0.1);
    decal(g, 1.0, 0.9, warnDraw('bolt'), -2.6, 17.4, 0.01);
    decal(g, 1.0, 0.9, warnDraw('!'), 3.4, 17.4, 0.01);
    decal(g, 2.4, 0.8, dangerDraw, -2.5, 15.6, 0.01);
  }
  // ventilátor a odvetranie na paneli vľavo od dverí
  {
    const g = rearG(-9.8, 0, RB - 0.06);
    louvres(kit, g, -2.6, 2.6, 4.0, 8.4, 0.01, 10, M.darkGrey, 0.05);
    cylZ(g, 1.3, 1.3, 0, 0.12, 0, 15.2, P.anodDark, 40);
    cylZ(g, 1.05, 1.05, 0.1, 0.14, 0, 15.2, M.black, 40);
    for (let i = 0; i < 4; i++) {
      const r = 0.3 + i * 0.25;
      const ringG = new THREE.TorusGeometry(r, 0.025, 6, 40);
      add(g, ringG, P.chrome, 0, 15.2, 0.16);
    }
    box(g, -1.1, 1.1, 15.17, 15.23, 0.15, 0.18, P.chrome);
    box(g, -0.03, 0.03, 14.1, 16.3, 0.15, 0.18, P.chrome);
    decal(g, 2.6, 0.4, text('AIR OUTLET', '#8b9096', { size: 0.62 }), 0, 13.4, 0.02);
  }
  // pravý panel: výrobný štítok, odvetranie, priechodky káblov a nálepky
  {
    const g = rearG(9.85, 0, RB - 0.06);
    decal(g, 4.2, 2.1, plateDraw, 0, 21.4, 0.03, 0, 768);
    box(g, -2.15, 2.15, 20.3, 22.5, 0, 0.025, P.anodDark);
    louvres(kit, g, -4.2, 4.2, 3.0, 6.0, 0.01, 8, M.darkGrey, 0.05);
    rbox(g, -4.4, -1.0, 8.0, 9.4, 0, 0.12, P.anodDark, 0.05);
    for (let i = 0; i < 5; i++) cylZ(g, 0.22, 0.18, 0.12, 0.45, -4.0 + i * 0.7, 8.7, M.black, 16);
    decal(g, 1.0, 0.9, warnDraw('bolt'), 3.2, 17.0, 0.01);
    decal(g, 2.4, 0.8, dangerDraw, 2.6, 15.6, 0.01);
  }
  // mazací agregát a pneumatická jednotka nad hydraulikou
  {
    const g = rearG(-18.3, 0, RB - 0.06);
    rbox(g, -4.4, 4.4, 9.0, 16.2, 0, 0.1, P.anodized, 0.05); // montážna doska
    cylY(g, 0.75, 0.75, 9.6, 12.4, -2.6, 0.95, M.coolTube, 32); // nádržka centrálneho mazania
    cylY(g, 0.8, 0.8, 12.4, 13.0, -2.6, 0.95, M.darkGrey, 32);
    rbox(g, -3.5, -1.7, 13.0, 14.4, 0.1, 1.6, M.darkGrey, 0.06); // čerpadlo
    // filter, regulátor s manometrom a rozvádzač ventilov
    for (const [x, h] of [
      [0.4, 1.6],
      [1.4, 1.2],
    ]) {
      rbox(g, x - 0.35, x + 0.35, 13.3, 14.0, 0.1, 0.8, M.darkGrey, 0.05);
      cylY(g, 0.28, 0.24, 13.3 - h, 13.3, x, 0.45, M.coolTube, 20);
    }
    cylZ(g, 0.45, 0.45, 0.8, 0.95, 1.4, 14.7, M.white, 28);
    cylZ(g, 0.38, 0.38, 0.95, 0.97, 1.4, 14.7, M.glass, 28);
    for (let i = 0; i < 4; i++) {
      rbox(g, 2.3 + i * 0.5, 2.7 + i * 0.5, 12.2, 13.6, 0.1, 0.7, M.blueKey, 0.04);
      cylZ(g, 0.1, 0.1, 0.7, 0.85, 2.5 + i * 0.5, 13.3, M.black, 12);
    }
    for (let i = 0; i < 4; i++)
      cable(
        g,
        [
          [2.5 + i * 0.5, 12.2, 0.4],
          [2.5 + i * 0.5, 10.6, 0.5 + i * 0.05],
          [3.6, 9.6 - i * 0.1, 0.3],
        ],
        0.05,
        [M.blueKey, P.cable][i % 2],
      );
    decal(g, 3.0, 0.4, text('LUBRICATION / AIR', '#c9ced3', { size: 0.6 }), 0, 15.7, 0.11);
  }
  // rozvádzač: vysoká čierna skriňa s dvojkrídlovými dverami, kľučkami so zámkom, pántmi, okienkom,
  // klimatizačnou jednotkou, odvetraním a výstražnými nálepkami
  const EX0 = -29.8,
    EX1 = -19.4,
    EY1 = 22.6,
    EZ = BACK - 2.4,
    EM = (EX0 + EX1) / 2;
  box(kryt, EX0 + 0.15, EX1 - 0.15, 0.3, 1.25, EZ + 0.15, BACK, M.plinth);
  rbox(kryt, EX0, EX1, 1.25, EY1, EZ, BACK + 0.1, rearBlack, 0.12);
  rbox(kryt, EX0 - 0.08, EX1 + 0.08, EY1, EY1 + 0.25, EZ - 0.12, BACK + 0.1, rearBlack, 0.06);
  for (const [x0, x1] of [
    [EX0 + 0.15, EM - 0.04],
    [EM + 0.04, EX1 - 0.15],
  ])
    rbox(kryt, x0, x1, 1.6, EY1 - 0.3, EZ - 0.1, EZ + 0.02, rearBlack, 0.05);
  for (const x of [EM - 0.5, EM + 0.5]) {
    rbox(kryt, x - 0.17, x + 0.17, 10.2, 12.6, EZ - 0.18, EZ - 0.1, M.black, 0.05);
    box(kryt, x - 0.07, x + 0.07, 10.4, 11.9, EZ - 0.3, EZ - 0.18, P.anodDark);
    cylZ(kryt, 0.075, 0.075, EZ - 0.25, EZ - 0.18, x, 12.25, P.chrome, 16);
  }
  for (const x of [EX0 + 0.1, EX1 - 0.1])
    for (const y of [3.2, 11.4, 19.6]) cylY(kryt, 0.08, 0.08, y - 0.45, y + 0.45, x, EZ - 0.06, P.chrome, 12);
  {
    const g = rearG(0, 0, EZ - 0.1);
    const xr = -(EM + 2.6); // stred pravého krídla v lokálnych x (pohľad zozadu)
    // okienko s pohľadom na prístroje
    rbox(g, xr - 1.3, xr + 1.3, 13.2, 17.4, 0, 0.08, M.black, 0.08);
    decal(g, 2.3, 3.9, cabInside, xr, 15.3, 0.085, 0, 256);
    box(g, xr - 1.15, xr + 1.15, 13.35, 17.25, 0.1, 0.11, M.glass).userData.noMerge = true;
    louvres(kit, g, xr - 1.8, xr + 1.8, 2.4, 4.6, 0.01, 7, M.darkGrey, 0.05);
    decal(g, 1.1, 1.0, warnDraw('bolt'), xr, 19.6, 0.01);
    decal(g, 2.6, 0.86, dangerDraw, xr, 11.0 - 2.2, 0.01);
    decal(g, 1.1, 1.0, warnDraw('bolt'), -(EM - 2.6), 21.1, 0.01);
    louvres(kit, g, -(EM - 2.6) - 1.8, -(EM - 2.6) + 1.8, 2.4, 4.6, 0.01, 7, M.darkGrey, 0.05);
  }
  {
    // klimatizácia rozvádzača na ľavom krídle
    const ac = rearG(EM - 2.6, 13.6, EZ - 0.1);
    rbox(ac, -1.7, 1.7, -3.4, 3.4, 0, 0.9, P.anodDark, 0.1);
    louvres(kit, ac, -1.35, 1.35, -3.0, -0.2, 0.9, 10, M.black, 0.04);
    cylZ(ac, 1.0, 1.0, 0.9, 0.95, 0, 1.6, M.black, 32);
    for (let i = 0; i < 3; i++) add(ac, new THREE.TorusGeometry(0.35 + i * 0.28, 0.025, 6, 32), P.chrome, 0, 1.6, 0.97);
    decal(ac, 2.2, 0.32, text('COOLING UNIT', '#8b9096', { size: 0.62 }), 0, 2.95, 0.91);
  }
  // káblový žľab z rozvádzača do stroja s konzolami a ohybnými chráničkami
  rbox(kryt, -26.0, 1.6, EY1 + 0.25, EY1 + 1.25, BACK - 1.7, BACK - 0.5, M.darkGrey, 0.06);
  box(kryt, -26.0, 1.6, EY1 + 1.25, EY1 + 1.3, BACK - 1.6, BACK - 0.6, P.anodDark);
  for (let x = -24.6; x < 1.6; x += 1.8)
    box(kryt, x, x + 0.06, EY1 + 0.25, EY1 + 1.32, BACK - 1.72, BACK - 1.66, P.anodDark);
  rbox(kryt, 0.4, 1.6, EY1 - 1.0, EY1 + 1.25, BACK - 0.5, BACK, M.darkGrey, 0.05); // vstup do zadného krytu
  for (const x of [-16, -8, 0]) {
    box(kryt, x - 0.06, x + 0.06, EY1 - 0.6, EY1 + 0.25, BACK - 1.5, BACK - 0.02, P.anodDark);
    box(kryt, x - 0.06, x + 0.06, EY1 - 0.6, EY1 - 0.48, BACK - 1.5, BACK - 0.02, P.anodDark);
  }
  for (const [x, z] of [
    [-12.4, -0.9],
    [-11.8, -1.3],
  ])
    cable(
      kryt,
      [
        [x, EY1 + 0.3, BACK + z],
        [x - 0.2, EY1 - 1.6, BACK + z - 0.1],
        [x - 0.6, 8.6, BACK - 0.6],
        [x - 0.8, 7.6, BACK - 0.06],
      ],
      0.11,
      P.cable,
    );
  // hydraulický agregát
  rbox(kryt, -18.8, -13.6, 1.25, 4.2, BACK - 2.6, BACK + 0.1, P.anodDark, 0.1);
  cylX(kryt, 0.85, 0.85, -18.2, -15.6, 5.15, BACK - 1.2, M.darkGrey, 28); // motor čerpadla
  for (let i = 0; i < 8; i++)
    cylX(kryt, 0.92, 0.92, -18.0 + i * 0.3, -17.9 + i * 0.3, 5.15, BACK - 1.2, M.darkGrey, 28);
  cylY(kryt, 0.45, 0.45, 4.2, 6.8, -14.6, BACK - 1.6, M.sigYellow, 24); // akumulátor
  cylY(kryt, 0.45, 0.2, 6.8, 7.15, -14.6, BACK - 1.6, M.sigYellow, 24);
  cylZ(kryt, 0.32, 0.32, BACK - 2.72, BACK - 2.6, -16.0, 3.3, M.white, 20); // manometer
  cylZ(kryt, 0.26, 0.26, BACK - 2.74, BACK - 2.72, -16.0, 3.3, M.glass, 20);
  cable(
    kryt,
    [
      [-15.0, 4.6, BACK - 0.6],
      [-14.0, 6.0, BACK - 0.1],
      [-13.0, 7.6, BACK - 0.06],
    ],
    0.08,
    P.cable,
  );
  // nádrž chladiacej emulzie s čerpadlami, filtrom, stavoznakom a vekom
  const tankMat = new THREE.MeshStandardMaterial({ color: lin(0x3a3e43), roughness: 0.55, metalness: 0.3 });
  rbox(kryt, 14.5, 22.0, 1.25, 6.5, BACK - 3.2, BACK + 0.1, tankMat, 0.08);
  for (const x of [17.8, 19.9]) box(kryt, x - 0.03, x + 0.03, 6.5, 6.56, BACK - 3.2, BACK - 0.1, P.anodDark);
  box(kryt, 15.0, 15.25, 2.0, 5.6, BACK - 3.24, BACK - 3.2, M.coolTube); // stavoznak
  box(kryt, 15.0, 15.25, 2.0, 3.9, BACK - 3.25, BACK - 3.24, M.btnGreen);
  for (const x of [15.8, 17.0]) {
    cylY(kryt, 0.45, 0.45, 6.5, 8.0, x, BACK - 2.2, P.anodized, 24); // čerpadlá
    cylY(kryt, 0.5, 0.5, 8.0, 8.25, x, BACK - 2.2, M.darkGrey, 24);
    cable(
      kryt,
      [
        [x, 7.6, BACK - 1.75],
        [x, 8.6, BACK - 0.8],
        [x - 0.4, 9.6, BACK - 0.06],
      ],
      0.1,
      M.coolTube,
    );
  }
  cylY(kryt, 0.6, 0.6, 6.5, 8.4, 20.6, BACK - 2.2, M.darkGrey, 24); // filter
  cylY(kryt, 0.66, 0.66, 8.4, 8.6, 20.6, BACK - 2.2, P.anodized, 24);
  // článkový dopravník triesok: vodorovná časť popri nádrži, šikmá časť, hlava s motorom a výsypka nad vozíkom
  const CX0 = 22.4,
    CX1 = 24.4;
  box(kryt, CX0, CX1, 1.25, 2.6, BACK - 3.0, BACK, M.darkGrey);
  {
    const y0 = 1.9,
      z0 = BACK - 3.0,
      y1 = 8.4,
      z1 = BACK - 6.6;
    const len = Math.hypot(y1 - y0, z1 - z0);
    const inc = add(
      kryt,
      new THREE.BoxGeometry(CX1 - CX0, 1.3, len),
      M.darkGrey,
      (CX0 + CX1) / 2,
      (y0 + y1) / 2,
      (z0 + z1) / 2,
    );
    inc.rotation.x = Math.atan2(y1 - y0, z0 - z1);
    for (const x of [CX0 - 0.03, CX1 + 0.03]) {
      const lip = add(kryt, new THREE.BoxGeometry(0.06, 0.3, len), P.anodDark, x, (y0 + y1) / 2 + 0.6, (z0 + z1) / 2);
      lip.rotation.x = inc.rotation.x;
    }
  }
  box(kryt, CX0, CX1, 7.7, 9.3, BACK - 7.5, BACK - 6.0, M.darkGrey); // hlava
  box(kryt, CX0 + 0.2, CX1 - 0.2, 5.8, 7.7, BACK - 7.6, BACK - 6.6, P.anodDark); // výsypka
  cylX(kryt, 0.5, 0.5, CX1, CX1 + 1.1, 8.5, BACK - 6.8, M.darkGrey, 24); // motor s prevodovkou
  rbox(kryt, CX1, CX1 + 0.5, 7.8, 9.2, BACK - 7.4, BACK - 6.2, P.anodDark, 0.06);
  cylX(kryt, 0.4, 0.4, CX1 + 1.1, CX1 + 1.4, 8.5, BACK - 6.8, P.anodDark, 24);
  // vozík na triesky s kolieskami a rukoväťou
  rbox(kryt, 21.9, 24.9, 0.6, 5.0, BACK - 8.6, BACK - 5.8, M.blueKey, 0.06);
  box(kryt, 22.0, 24.8, 4.85, 5.0, BACK - 8.5, BACK - 5.9, M.darkGrey);
  for (const x of [22.2, 24.6])
    for (const z of [BACK - 8.3, BACK - 6.1]) cylX(kryt, 0.3, 0.3, x - 0.1, x + 0.1, 0.32, z, M.black, 16);
  cylX(kryt, 0.07, 0.07, 22.2, 24.6, 4.4, BACK - 8.9, P.chrome, 12);
  for (const x of [22.2, 24.6]) box(kryt, x - 0.05, x + 0.05, 4.35, 4.45, BACK - 8.9, BACK - 8.6, P.chrome);
  // zadná plocha skrine zásobníka: servisné dvere s kľučkou a odvetranie
  rbox(kryt, 17.0, 24.4, 8.0, 22.6, RB - 0.12, RB - 0.05, rearBlack, 0.06);
  rbox(kryt, 17.6, 17.94, 14.0, 16.4, RB - 0.2, RB - 0.12, M.black, 0.05);
  cylZ(kryt, 0.075, 0.075, RB - 0.27, RB - 0.2, 17.77, 16.05, P.chrome, 16);
  for (const y of [9.4, 15.2, 21.0]) cylY(kryt, 0.08, 0.08, y - 0.45, y + 0.45, 24.46, RB - 0.1, P.chrome, 12);
  {
    const g = rearG(20.7, 0, RB - 0.12);
    louvres(kit, g, -2.6, 2.6, 9.0, 11.0, 0.01, 6, M.darkGrey, 0.05);
    decal(g, 1.0, 0.9, warnDraw('!'), 0, 20.4, 0.01);
    decal(g, 3.4, 0.4, text('TOOL MAGAZINE – SERVICE', '#8b9096', { size: 0.6 }), 0, 19.2, 0.01);
  }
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
      let top = -L * 0.55; // tu sa začína skrutkovica
      if (T.slim) {
        // štíhly predĺžený držiak: upínač, dlhá stopka a na konci zverná hlavica s vrtákom
        const rs = T.slim / 100,
          grip = -(T.len - T.ext) / 100;
        top = -L + T.flute / 100;
        cylY(g, rs * 1.5, 0.42, grip, -0.4, 0, 0, P.hardened, 32);
        cylY(g, rs, rs, top + 0.12, grip, 0, 0, P.hardened, 32);
        cylY(g, r * 1.1, rs, top, top + 0.12, 0, 0, P.anodDark, 32);
        for (let k = 1; k < 4; k++)
          cylY(g, rs * 1.01, rs * 1.01, top + k * 0.9, top + k * 0.9 + 0.03, 0, 0, P.anodDark, 32); // krúžky po 90 mm
      } else cylY(g, Math.max(r * 1.15, 0.2), Math.max(r * 1.15, 0.2), top, -0.62, 0, 0, P.hardened, 24); // stopka
      const fl = L + top - (T.kind === 'drill' ? r * 0.6 : 0);
      const cut = add(g, new THREE.CylinderGeometry(r, r, fl, 24), fluteMat, 0, top - fl / 2, 0);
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
  // jedno čierne teleso s chrómovým zaobleným rámom: hore široký horný displej (na šírku) zabudovaný priamo
  // v telese, pod ním oranžový pás s nápisom, hlavný dotykový displej na výšku, klávesnica s oranžovými
  // a červenými popismi, NC tlačidlá, núdzový STOP, prepínače korekcií, kľúčový spínač a zavesený ručný
  // ovládač s kolieskom; vzadu kryt s odvetraním, montážna doska ramena a priechodka káblov
  const panelG = grp('panel');
  const pnl = sub(panelG);
  pnl.position.set(6.6, 0, FRONT + 2.1);
  const HY0 = -3.1, // spodok telesa (lokálne v hlave)
    HY1 = 10.3; // vrch telesa s horným displejom
  rbox(pnl, -0.9, 0.9, 0, 0.12, -1.8, 0, M.plinth, 0.04);
  cylY(pnl, 0.22, 0.22, 0.12, 9.2 + HY0 + 0.2, 0, -0.9, M.darkGrey, 20);
  cylY(pnl, 0.3, 0.3, 0.12, 0.5, 0, -0.9, P.anodDark, 20);
  rbox(pnl, -0.15, 0.15, 8.6, 9.4, -2.3, -1.0, M.darkGrey, 0.05); // rameno ku kapotáži
  cylY(pnl, 0.3, 0.3, 8.4, 9.6, 0, -2.2, P.anodDark, 20); // otočný kĺb pri kapotáži
  cable(
    pnl,
    [
      [0.25, 0.2, -0.7],
      [0.25, 3.0, -0.66],
      [0.2, 9.2 + HY0 + 0.3, -0.75],
    ],
    0.06,
    P.cable,
  );
  const head = sub(pnl);
  head.position.set(0, 9.2, 0);
  head.rotation.y = -0.18;
  const rrect = (s, x0, x1, y0, y1, r) => {
    s.moveTo(x0 + r, y0);
    s.lineTo(x1 - r, y0);
    s.quadraticCurveTo(x1, y0, x1, y0 + r);
    s.lineTo(x1, y1 - r);
    s.quadraticCurveTo(x1, y1, x1 - r, y1);
    s.lineTo(x0 + r, y1);
    s.quadraticCurveTo(x0, y1, x0, y1 - r);
    s.lineTo(x0, y0 + r);
    s.quadraticCurveTo(x0, y0, x0 + r, y0);
    return s;
  };
  const frameRing = (p, x0, x1, y0, y1, r, w, z0, z1, mat) => {
    const s = rrect(new THREE.Shape(), x0, x1, y0, y1, r);
    s.holes.push(rrect(new THREE.Path(), x0 + w, x1 - w, y0 + w, y1 - w, Math.max(0.02, r - w)));
    return add(
      p,
      new THREE.ExtrudeGeometry(s, { depth: z1 - z0, bevelEnabled: false, curveSegments: 8 }),
      mat,
      0,
      0,
      z0,
    );
  };
  rbox(head, -2.0, 2.0, HY0, HY1, -0.45, 0.25, M.panelBody, 0.14);
  frameRing(head, -2.04, 2.04, HY0 - 0.04, HY1 + 0.04, 0.2, 0.12, 0.2, 0.31, P.chrome); // chrómový rám telesa
  // horný displej na šírku cez celú šírku telesa
  rbox(head, -1.86, 1.86, 7.62, HY1 - 0.16, 0.2, 0.27, M.black, 0.06);
  frameRing(head, -1.8, 1.8, 7.7, HY1 - 0.24, 0.08, 0.05, 0.27, 0.3, P.chrome);
  const monTex = canvasTex(
    560,
    344,
    (g, w, h) => {
      g.fillStyle = '#101317';
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#1d2026';
      g.fillRect(0, 0, w, 34);
      g.fillStyle = MAZAK_ORANGE;
      g.fillRect(0, 34, w, 3);
      g.font = 'bold 17px Arial';
      g.fillStyle = '#f2f2f2';
      g.fillText('SMOOTH MONITOR', 12, 23);
      g.fillStyle = '#2e9b4a';
      g.fillRect(w - 112, 8, 100, 20);
      g.fillStyle = '#fff';
      g.font = 'bold 12px Arial';
      g.fillText('OPERATING', w - 98, 22);
      const tile = (x, y, tw, th, title) => {
        g.fillStyle = '#191c21';
        g.fillRect(x, y, tw, th);
        g.strokeStyle = MAZAK_ORANGE;
        g.lineWidth = 2;
        g.strokeRect(x + 1, y + 1, tw - 2, th - 2);
        g.fillStyle = '#9aa3ad';
        g.font = '12px Arial';
        g.fillText(title, x + 8, y + 16);
      };
      tile(8, 46, 180, 140, 'UTILIZATION');
      g.lineWidth = 16;
      g.strokeStyle = '#2a2f36';
      g.beginPath();
      g.arc(98, 126, 42, 0, Math.PI * 2);
      g.stroke();
      g.strokeStyle = '#2fa34f';
      g.beginPath();
      g.arc(98, 126, 42, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * 0.86);
      g.stroke();
      g.fillStyle = '#f4f6f8';
      g.font = 'bold 20px Arial';
      g.textAlign = 'center';
      g.fillText('86 %', 98, 133);
      g.textAlign = 'left';
      tile(196, 46, 356, 140, 'SPINDLE LOAD / TOOL LIFE');
      [
        ['SP1', 0.42, '#2fa34f'],
        ['SP2', 0.18, '#2fa34f'],
        ['MILL', 0.66, '#e3a21a'],
        ['T07', 0.91, '#d23a31'],
        ['T12', 0.35, '#2f8fd6'],
      ].forEach(([k, v, c], i) => {
        const y = 72 + i * 22;
        g.fillStyle = '#c9d0d7';
        g.font = 'bold 12px Arial';
        g.fillText(k, 208, y + 11);
        g.fillStyle = '#2a2f36';
        g.fillRect(250, y, 250, 13);
        g.fillStyle = c;
        g.fillRect(250, y, 250 * v, 13);
        g.fillStyle = '#c9d0d7';
        g.fillText(`${Math.round(v * 100)}`, 510, y + 11);
      });
      tile(8, 194, 544, 142, 'PRODUCTION');
      const bars = [6, 8, 7, 9, 8, 10, 9, 11, 10, 12, 11, 9];
      bars.forEach((b, i) => {
        g.fillStyle = i === bars.length - 1 ? MAZAK_ORANGE : '#4f87b8';
        g.fillRect(24 + i * 26, 322 - b * 9, 18, b * 9);
      });
      g.fillStyle = '#f4f6f8';
      g.font = 'bold 26px Arial';
      g.fillText('248 / 300', 360, 262);
      g.fillStyle = '#9aa3ad';
      g.font = '12px Arial';
      g.fillText('PARTS · SHIFT 2', 362, 284);
    },
    { key: 'itx-smooth-monitor' },
  );
  const cam = add(
    head,
    new THREE.PlaneGeometry(3.5, (3.5 * 344) / 560),
    new THREE.MeshBasicMaterial({ color: monTex ? 0xffffff : 0x1c2a36, map: monTex, toneMapped: false }),
    0,
    (7.75 + HY1 - 0.29) / 2,
    0.275,
  );
  cam.userData.noMerge = true;
  // oranžový pás s nápisom medzi displejmi
  box(head, -1.96, 1.96, 7.12, 7.5, 0.2, 0.29, M.orangeTrim);
  decal(head, 1.4, 0.3, text('MAZATROL', '#1b1d20', { size: 0.66, italic: true }), -1.05, 7.31, 0.292, 0, 256);
  decal(head, 1.3, 0.3, text('SmoothAi', '#ffffff', { size: 0.66, italic: true }), 1.15, 7.31, 0.292, 0, 256);
  rbox(head, -1.8, 1.8, 2.15, 6.95, 0.2, 0.27, M.black, 0.04); // rám hlavného displeja
  // hlavný displej (na výšku)
  const display = add(
    head,
    new THREE.PlaneGeometry(3.3, 4.4),
    new THREE.MeshBasicMaterial({ color: 0x0b0f14, toneMapped: false }),
    0,
    4.55,
    0.275,
  );
  display.userData.noMerge = true;
  // oranžové akcenty na ráme displeja (zvislé linky a zalomené rohy) a chrómové madlo na pravom boku
  for (const sx of [-1, 1]) {
    box(head, sx * 1.76 - 0.025, sx * 1.76 + 0.025, 2.9, 6.2, 0.27, 0.278, M.orangeTrim);
    for (const [y, dy] of [
      [6.2, 1],
      [2.9, -1],
    ]) {
      const b = box(head, -0.025, 0.025, 0, 0.36, 0.27, 0.278, M.orangeTrim);
      b.position.set(sx * 1.7, y + dy * 0.1, 0.274);
      b.rotation.z = sx * dy * 0.9;
    }
  }
  cylY(head, 0.075, 0.075, 1.6, 6.6, 2.32, -0.1, P.chrome, 16);
  for (const y of [1.7, 6.5]) box(head, 1.98, 2.32, y - 0.07, y + 0.07, -0.16, -0.04, P.chrome);
  // softvérové klávesy pod displejom
  for (let i = 0; i < 8; i++) rbox(head, -1.68 + i * 0.425, -1.36 + i * 0.425, 1.88, 2.06, 0.22, 0.29, M.black, 0.03);
  // modul klávesnice: zapustená doska, mriežka čiernych kláves s popismi
  rbox(head, -1.88, 1.88, HY0 + 0.14, 1.78, 0.2, 0.25, P.anodDark, 0.05);
  box(head, -1.88, 1.88, 1.79, 1.82, 0.2, 0.28, P.chrome); // chrómová deliaca linka
  const KC = [-1.55, -1.16, -0.77, -0.38, 0.01, 0.4],
    KR = [1.5, 1.18, 0.86, 0.54, 0.22];
  const legends = [
    ['MEM', 'MDI', 'EDIT', 'JOG', 'HNDL', 'ZRN'],
    ['7', '8', '9', 'X', 'Y', 'Z'],
    ['4', '5', '6', 'B', 'C', 'W'],
    ['1', '2', '3', 'F', 'S', 'T'],
    ['−', '0', '.', 'M', 'INP', 'ALM'],
  ];
  for (const y of KR) for (const x of KC) rbox(head, x - 0.15, x + 0.15, y - 0.12, y + 0.12, 0.25, 0.32, M.black, 0.03);
  decal(
    head,
    2.4,
    1.6,
    (g, w, h) => {
      const sx = w / 2.4,
        sy = h / 1.6;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      KR.forEach((y, r) =>
        KC.forEach((x, c) => {
          const cx = (x + 1.775) * sx,
            cy = (1.62 - y) * sy,
            lab = legends[r][c];
          const col = r === 0 ? MAZAK_ORANGE : lab === 'ALM' ? '#e0332a' : c > 2 ? MAZAK_ORANGE : '#e8eaec';
          g.fillStyle = col;
          g.font = `bold ${Math.round(sy * (lab.length > 2 ? 0.085 : 0.12))}px Arial`;
          g.fillText(lab, cx, cy - sy * 0.015);
          g.fillRect(cx - sx * 0.1, cy + sy * 0.07, sx * 0.2, sy * 0.012);
        }),
      );
    },
    -0.575,
    0.82,
    0.322,
    0,
    600,
  );
  // NC tlačidlá (CYCLE START, FEED HOLD, RESET, dvere)
  const btn = (x, y, mat, r = 0.16) => {
    const g = sub(head);
    g.position.set(x, y, 0.25);
    cylZ(g, r * 1.25, r * 1.25, -0.02, 0.03, 0, 0, P.chrome, 20);
    cylZ(g, r, r, 0, 0.08, 0, 0, mat, 20);
    hitProxy(g, r * 1.5, 0, 0, 0.05);
    return g;
  };
  const keys = {
    start: btn(-1.4, -0.55, M.btnGreen, 0.25),
    hold: btn(-0.72, -0.55, M.sigYellow, 0.22),
    reset: btn(-0.1, -0.55, M.whiteGrey, 0.18),
    door: btn(0.45, -0.55, M.blueKey, 0.18),
  };
  decal(
    head,
    2.4,
    0.2,
    (g, w, h) => {
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillStyle = '#e8eaec';
      g.font = `bold ${Math.round(h * 0.36)}px Arial`;
      [
        ['CYCLE START', -1.4],
        ['FEED HOLD', -0.72],
        ['RESET', -0.1],
        ['DOOR', 0.45],
      ].forEach(([t, x]) => g.fillText(t, ((x + 1.775) / 2.4) * w, h / 2));
    },
    -0.575,
    -0.98,
    0.252,
    0,
    512,
  );
  // núdzový STOP vpravo od klávesnice
  const estopG = sub(head);
  estopG.position.set(1.3, 1.0, 0.25);
  cylZ(estopG, 0.46, 0.46, -0.02, 0.06, 0, 0, M.sigYellow, 28);
  const estop = sub(estopG);
  cylZ(estop, 0.18, 0.18, 0.06, 0.2, 0, 0, M.red, 18);
  cylZ(estop, 0.37, 0.33, 0.2, 0.38, 0, 0, M.red, 28);
  hitProxy(estopG, 0.48, 0, 0, 0.2);
  // kľúčový spínač (ochrana programu) a tlačidlá zapnutia/vypnutia NC
  cylZ(head, 0.17, 0.17, 0.25, 0.32, 0.95, 0.12, P.chrome, 20);
  box(head, -0.025 + 0.95, 0.025 + 0.95, 0.02, 0.22, 0.32, 0.34, M.black);
  rbox(head, 0.89, 1.01, 0.06, 0.18, 0.34, 0.62, M.sigYellow, 0.02); // kľúč
  for (const [y, m] of [
    [0.32, M.btnGreen],
    [-0.02, M.red],
  ]) {
    cylZ(head, 0.13, 0.13, 0.25, 0.28, 1.62, y, P.chrome, 16);
    cylZ(head, 0.1, 0.1, 0.28, 0.33, 1.62, y, m, 16);
  }
  // USB a karta pamäte
  rbox(head, 1.0, 1.84, -0.74, -0.36, 0.25, 0.29, M.black, 0.03);
  box(head, 1.1, 1.38, -0.6, -0.5, 0.29, 0.3, P.chrome);
  box(head, 1.48, 1.76, -0.58, -0.52, 0.29, 0.3, P.chrome);
  // prepínače korekcií so stupnicami: posuv (interaktívny), vreteno, rýchloposuv
  const dial = (x, y, r, marks) => {
    decal(
      head,
      r * 2.7,
      r * 2.7,
      (g, w) => {
        const c = w / 2;
        g.strokeStyle = MAZAK_ORANGE;
        g.lineWidth = w * 0.03;
        g.beginPath();
        g.arc(c, c, w * 0.44, Math.PI * 0.75, Math.PI * 2.25);
        g.stroke();
        g.fillStyle = '#e8eaec';
        g.font = `bold ${Math.round(w * 0.085)}px Arial`;
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        marks.forEach((m, i) => {
          const a = Math.PI * 0.75 + (i / (marks.length - 1)) * Math.PI * 1.5;
          g.fillRect(c + Math.cos(a) * w * 0.4 - 1, c + Math.sin(a) * w * 0.4 - 1, 3, 3);
          g.fillText(m, c + Math.cos(a) * w * 0.33, c + Math.sin(a) * w * 0.33);
        });
      },
      x,
      y,
      0.252,
      0,
      256,
    );
  };
  dial(-1.15, -1.95, 0.42, ['0', '30', '60', '90', '120', '150']);
  dial(0.05, -1.95, 0.36, ['50', '70', '90', '110', '120']);
  dial(1.2, -1.95, 0.36, ['F0', '25', '50', '100']);
  const knob = sub(head);
  knob.position.set(-1.15, -1.95, 0.25);
  cylZ(knob, 0.3, 0.3, -0.02, 0.03, 0, 0, P.chrome, 32);
  cylZ(knob, 0.25, 0.22, 0, 0.2, 0, 0, M.black, 32);
  box(knob, -0.03, 0.03, 0.06, 0.24, 0.2, 0.23, M.orangeTrim);
  hitProxy(knob, 0.35, 0, 0, 0.1);
  for (const x of [0.05, 1.2]) {
    cylZ(head, 0.24, 0.24, 0.23, 0.28, x, -1.95, P.chrome, 28);
    cylZ(head, 0.2, 0.17, 0.28, 0.44, x, -1.95, M.black, 28);
    box(head, x - 0.025, x + 0.025, -1.92, -1.76, 0.44, 0.46, M.white);
  }
  // oranžové akcenty na module klávesnice
  for (const sx of [-1, 1]) box(head, sx * 1.84 - 0.025, sx * 1.84 + 0.025, HY0 + 0.4, 1.5, 0.25, 0.258, M.orangeTrim);
  box(head, -1.6, 1.6, HY0 + 0.26, HY0 + 0.31, 0.25, 0.258, M.orangeTrim);
  // zadná strana: kryt s odvetraním, montážna doska ramena, priechodka káblov a štítok
  rbox(head, -1.84, 1.84, HY0 + 0.2, HY1 - 0.2, -0.72, -0.4, M.panelBody, 0.12);
  {
    const back = sub(head);
    back.position.z = -0.72;
    back.rotation.y = Math.PI;
    louvres(kit, back, -1.3, 1.3, 7.9, 9.7, 0.01, 8, M.black, 0.04);
    louvres(kit, back, -1.3, 1.3, 3.6, 6.2, 0.01, 11, M.black, 0.04);
    louvres(kit, back, -1.3, 1.3, -2.6, -1.2, 0.01, 6, M.black, 0.04);
    decal(
      back,
      1.2,
      0.6,
      (g, w, h) => {
        g.fillStyle = '#e9eaeb';
        g.fillRect(0, 0, w, h);
        g.fillStyle = '#111';
        g.font = `bold ${Math.round(h * 0.15)}px Arial`;
        g.fillText('MAZATROL SmoothAi', w * 0.06, h * 0.3);
        g.font = `${Math.round(h * 0.13)}px Arial`;
        g.fillText('24 V DC  ·  IP54', w * 0.06, h * 0.58);
        g.fillText('S/N 2304-1187', w * 0.06, h * 0.8);
      },
      0,
      2.4,
      0.012,
      0,
      256,
    );
  }
  rbox(head, -0.9, 0.9, -0.9, 0.9, -0.92, -0.72, P.anodized, 0.06); // montážna doska ramena
  for (const x of [-0.65, 0.65])
    for (const y of [-0.65, 0.65]) cylZ(head, 0.07, 0.07, -0.98, -0.92, x, y, P.chrome, 10);
  cylY(head, 0.16, 0.16, HY0 - 0.25, HY0 + 0.05, 0.6, -0.2, M.black, 16); // priechodka
  // hák a zavesený ručný ovládač s kolieskom (MPG) na špirálovom kábli
  box(head, -2.2, -2.0, 0.1, 0.3, -0.2, 0.0, P.chrome);
  cylZ(head, 0.05, 0.05, -0.2, 0.15, -2.22, 0.24, P.chrome, 10);
  const pend = sub(head);
  pend.position.set(-2.58, -1.25, -0.05);
  pend.rotation.z = 0.04;
  rbox(pend, -0.36, 0.36, -1.0, 1.0, -0.2, 0.2, M.panelBody, 0.12);
  box(pend, -0.37, 0.37, 0.78, 0.92, -0.21, 0.21, M.orangeTrim);
  cylZ(pend, 0.3, 0.3, 0.2, 0.25, 0, -0.35, P.chrome, 32);
  cylZ(pend, 0.27, 0.27, 0.25, 0.32, 0, -0.35, M.black, 32);
  cylZ(pend, 0.05, 0.05, 0.32, 0.46, 0.15, -0.47, P.chrome, 10);
  add(pend, new THREE.TorusGeometry(0.285, 0.018, 6, 40), P.chrome, 0, -0.35, 0.32);
  for (const [x, m] of [
    [-0.16, M.black],
    [0.16, M.black],
  ]) {
    cylZ(pend, 0.1, 0.1, 0.2, 0.3, x, 0.3, m, 16);
    box(pend, x - 0.015, x + 0.015, 0.3, 0.4, 0.3, 0.31, M.white);
  }
  cylZ(pend, 0.1, 0.1, 0.2, 0.3, 0, 0.62, M.red, 16);
  for (const sx of [-1, 1]) box(pend, sx * 0.36 - 0.03, sx * 0.36 + 0.03, -0.6, 0.3, -0.1, 0.1, M.sigYellow); // potvrdzovacie tlačidlá
  {
    const pts = [];
    const a = new THREE.Vector3(-2.58, -2.25, -0.05),
      b = new THREE.Vector3(-1.5, HY0 + 0.05, -0.2);
    const n = 160;
    for (let i = 0; i <= n; i++) {
      const t = i / n,
        sag = Math.sin(t * Math.PI) * 0.9,
        ph = t * Math.PI * 2 * 14;
      pts.push(
        new THREE.Vector3(
          a.x + (b.x - a.x) * t + Math.cos(ph) * 0.07,
          a.y + (b.y - a.y) * t - sag + Math.sin(ph) * 0.07,
          a.z + (b.z - a.z) * t + Math.sin(ph) * 0.07,
        ),
      );
    }
    add(head, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 400, 0.022, 6, false), M.black).name =
      'pendant-coil';
  }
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
