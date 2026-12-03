// 3D model drôtovej elektroerózie Agie Charmilles CUT F 600 (mierka 1 = 100 mm, obsluha vpredu +z).
// Podľa fotografií: biela predná časť s čiernou zadnou skriňou (generátor a dielektrická jednotka),
// biela výklopná stena nádrže s tmavým perforovaným oknom lemovaným modrou, čierny pás so štítkom,
// nad ním čierne perforované okno pracovného priestoru, hore biela skriňa pohonu drôtu so žltým znakom,
// biely sokel s čiernym oblúkovým výklenkom, signálna anténa so zeleným svetlom a ovládacia konzola
// s dotykovým displejom na výšku na bielom esovitom ramene vpravo (s odkladacou doskou a diaľkovým ovládačom).
import * as THREE from 'three';

export const AG = {
  TY: 9.4, // horná plocha upínacieho rámu (940 mm)
  ZC: 1.5, // stred stola (svet z)
  FRONT: 7.6,
  BACK: -26,
  W: 10.8, // polovica šírky
  TOP: 25.2,
  TANK: [-6.3, 6.3, -3.7, 6.0], // vnútro nádrže x0, x1, z0, z1
  TF: 8.9, // dno nádrže
};
// súradnice stroja (X, Y, Z v mm) → svet; Z je výška trysky nad stolom
export const m2w = (X, Y, Z = 0) => [(X - 300) / 100, AG.TY + Z / 100, AG.ZC - (Y - 200) / 100];

const canvasTex = (w, h, draw) => {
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
  return t;
};
export const AGIE_BLUE = '#1f5fbf';

export function buildAgie({ kit, det, M, grp }) {
  const { add, box, cylX, cylY, cylZ, hitProxy } = kit;
  const { rbox, cable } = det;
  const { TY, ZC, FRONT, BACK, W, TOP, TANK, TF } = AG;
  const sub = (p) => {
    const g = new THREE.Group();
    p.add(g);
    return g;
  };
  const decal = (p, w, h, draw, x, y, z, ry = 0, px = 512) => {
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
    m.rotation.y = ry;
    m.userData.noMerge = true;
    m.castShadow = false;
    m.renderOrder = 2;
    return m;
  };
  const text =
    (t, color, { size = 0.62, font = 'bold', align = 'center', x = null } = {}) =>
    (g, w, h) => {
      g.fillStyle = color;
      g.font = `${font} ${Math.round(h * size)}px Arial, sans-serif`;
      g.textAlign = align;
      g.textBaseline = 'middle';
      g.fillText(t, x != null ? w * x : align === 'left' ? w * 0.03 : w / 2, h / 2);
    };
  // perforovaný plech: tmavé pozadie s otvormi (priehľadné), voliteľne modrý lem
  const perfTex = (edge) =>
    canvasTex(512, 384, (g, w, h) => {
      g.fillStyle = 'rgba(14,16,20,0.92)';
      g.fillRect(0, 0, w, h);
      g.globalCompositeOperation = 'destination-out';
      for (let y = 10; y < h; y += 12)
        for (let x = 10 + ((y / 12) % 2) * 6; x < w; x += 12) {
          g.beginPath();
          g.arc(x, y, 4.2, 0, Math.PI * 2);
          g.fill();
        }
      g.globalCompositeOperation = 'source-over';
      if (edge) {
        g.strokeStyle = edge;
        g.lineWidth = 14;
        g.strokeRect(7, 7, w - 14, h - 14);
      }
    });
  const perfMat = (edge) =>
    new THREE.MeshStandardMaterial({
      map: perfTex(edge),
      transparent: true,
      roughness: 0.5,
      metalness: 0.3,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
  const steelTex = canvasTex(256, 256, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, w, h);
    gr.addColorStop(0, '#cfd4d8');
    gr.addColorStop(1, '#9aa1a6');
    g.fillStyle = gr;
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 400; i++) {
      g.fillStyle = `rgba(255,255,255,${Math.random() * 0.08})`;
      g.fillRect(Math.random() * w, 0, 1, h);
    }
  });
  const steelWall = new THREE.MeshStandardMaterial({ map: steelTex, roughness: 0.35, metalness: 0.7 });

  // ---------- sokel, bočné stĺpy, štítok, horná skriňa ----------
  const kryt = grp('kryt');
  rbox(kryt, -W, W, 0, 8.0, -6, FRONT, M.white, 0.2);
  box(kryt, -W + 0.2, W - 0.2, 0, 0.35, -6, FRONT - 0.3, M.plinth);
  // čierny oblúkový výklenok v sokli
  decal(
    kryt,
    11.2,
    6.6,
    (g, w, h) => {
      g.fillStyle = '#121417';
      const r = w * 0.18;
      g.beginPath();
      g.moveTo(w * 0.04, h);
      g.lineTo(w * 0.04, r + h * 0.08);
      g.quadraticCurveTo(w * 0.04, h * 0.08, w * 0.04 + r, h * 0.08);
      g.lineTo(w * 0.96 - r, h * 0.08);
      g.quadraticCurveTo(w * 0.96, h * 0.08, w * 0.96, r + h * 0.08);
      g.lineTo(w * 0.96, h);
      g.closePath();
      g.fill();
    },
    0,
    3.65,
    FRONT + 0.02,
  );
  // bočné stĺpy vedľa nádrže a pracovného priestoru
  rbox(kryt, -W, -6.6, 8.0, 21.0, -6, FRONT - 0.1, M.white, 0.18);
  rbox(kryt, 6.6, W, 8.0, 21.0, -6, FRONT - 0.1, M.white, 0.18);
  for (let i = 0; i < 4; i++)
    box(kryt, -9.9, -7.6, 17.6 - i * 0.45, 17.8 - i * 0.45, FRONT - 0.1, FRONT - 0.04, M.whiteGrey);
  // čierny pás so štítkom
  box(kryt, -W + 0.05, W - 0.05, 13.65, 14.45, FRONT - 0.2, FRONT, M.black);
  decal(
    kryt,
    7.4,
    0.62,
    text('AGIE CHARMILLES  CUT F 600', '#f2f4f6', { size: 0.6, align: 'left' }),
    -6.6,
    14.05,
    FRONT + 0.01,
  );
  decal(
    kryt,
    6.4,
    0.5,
    text('UNITED MACHINING SOLUTIONS', '#aeb5bc', { size: 0.5, font: '600', align: 'right', x: 0.97 }),
    6.8,
    14.05,
    FRONT + 0.01,
  );
  // horná skriňa pohonu drôtu so žltým znakom
  rbox(kryt, -W, W, 21.0, TOP, -6, FRONT - 0.15, M.white, 0.25);
  box(kryt, -W + 0.3, W - 0.3, 20.9, 21.1, FRONT - 0.5, FRONT - 0.1, M.whiteGrey);
  decal(
    kryt,
    3.6,
    1.25,
    (g, w, h) => {
      g.fillStyle = '#f3c300';
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#141414';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.font = `bold ${Math.round(h * 0.5)}px Arial, sans-serif`;
      g.fillText('AGIE', w / 2, h * 0.36);
      g.font = `bold ${Math.round(h * 0.24)}px Arial, sans-serif`;
      g.fillText('CHARMILLES', w / 2, h * 0.76);
    },
    -6.6,
    23.4,
    FRONT - 0.13,
  );
  decal(kryt, 4.2, 0.5, text('CUT F 600', '#5b6168', { size: 0.8 }), 6.4, 23.4, FRONT - 0.13);
  // zadná čierna skriňa (generátor IPG, dielektrická jednotka 1 130 l, filtre a ionomeničová živica)
  const zadna = grp('zadna');
  rbox(zadna, -W, W, 0, 19.0, BACK, -6, M.panelBody, 0.25);
  box(zadna, -W + 0.2, W - 0.2, 0, 0.35, BACK + 0.2, -6.2, M.plinth);
  for (let i = 0; i < 7; i++) box(zadna, W, W + 0.04, 3 + i * 1.8, 3.9 + i * 1.8, -22, -10, M.darkGrey);
  for (let i = 0; i < 2; i++) {
    cylY(zadna, 0.9, 0.9, 19.0, 21.2, -6 + i * 2.4, -20, M.whiteGrey, 20); // filtre
    cylY(zadna, 0.95, 0.95, 21.2, 21.5, -6 + i * 2.4, -20, M.darkGrey, 20);
  }
  cylY(zadna, 1.3, 1.3, 19.0, 22.4, 4.5, -20, M.blueKey, 24); // nádoba živice
  cylY(zadna, 1.35, 1.35, 22.4, 22.7, 4.5, -20, M.darkGrey, 24);

  // ---------- pracovná nádrž ----------
  const nadrz = grp('nadrz');
  const [tx0, tx1, tz0, tz1] = TANK;
  box(nadrz, tx0, tx1, TF - 0.15, TF, tz0, tz1, M.darkGrey);
  const back = add(nadrz, new THREE.PlaneGeometry(tx1 - tx0, 12.0), steelWall, 0, TF + 6.0, tz0 + 0.02);
  back.userData.noMerge = true;
  box(nadrz, tx0 - 0.15, tx0, TF, 21, tz0, tz1, M.steelInt);
  box(nadrz, tx1, tx1 + 0.15, TF, 21, tz0, tz1, M.steelInt);
  box(nadrz, tx0, tx1, 20.8, 21, tz0, tz1, M.darkGrey); // strop priestoru
  // upínací rám a mostík pre dosku
  const fr = sub(nadrz);
  fr.position.set(0, 0, ZC);
  for (const z of [-4.2, 4.2]) box(fr, -5.8, 5.8, TY - 0.25, TY, z - 0.15, z + 0.15, M.steelInt);
  for (const x of [-5.8, 5.8]) box(fr, x - 0.15, x + 0.15, TY - 0.25, TY, -4.2, 4.2, M.steelInt);
  for (const x of [-0.42, 0.42]) box(fr, x - 0.05, x + 0.05, TY - 0.25, TY, -4.2, 4.2, M.steelInt);
  for (const [x, z] of [
    [-5.8, -4.2],
    [5.8, -4.2],
    [-5.8, 4.2],
    [5.8, 4.2],
  ])
    box(fr, x - 0.2, x + 0.2, TF, TY - 0.25, z - 0.2, z + 0.2, M.steelDark);
  // upínky
  for (const x of [-0.42, 0.42])
    for (const z of [-0.28, 0.28]) {
      box(fr, x - 0.08, x + 0.08, TY + 0.4, TY + 0.48, z - 0.06, z + 0.06, M.black);
      cylY(fr, 0.03, 0.03, TY + 0.4, TY + 0.7, x, z, M.steelDark, 8);
    }
  // dielektrikum (výška podľa hladiny)
  const waterMat = new THREE.MeshStandardMaterial({
    color: 0x6fa8d8,
    transparent: true,
    opacity: 0.28,
    roughness: 0.05,
    metalness: 0.1,
    depthWrite: false,
  });
  const water = add(
    nadrz,
    new THREE.BoxGeometry(tx1 - tx0 - 0.04, 1, tz1 - tz0 - 0.04),
    waterMat,
    0,
    TF,
    (tz0 + tz1) / 2,
  );
  water.userData.noMerge = true;
  water.castShadow = false;
  water.renderOrder = 3;
  const setLevel = (mm) => {
    const h = Math.max(0.001, TY - TF + mm / 100);
    water.visible = mm > 1;
    water.scale.y = h;
    water.position.y = TF + h / 2;
  };
  setLevel(0);

  // ---------- výklopné dvere nádrže (biele, okno s modrým lemom) ----------
  const dvere = grp('dvere');
  const door = sub(dvere);
  door.position.set(0, 8.0, FRONT - 0.35);
  rbox(door, -6.6, 6.6, 0, 5.6, -0.12, 0.12, M.white, 0.1);
  const win = add(door, new THREE.PlaneGeometry(9.8, 3.4), perfMat(AGIE_BLUE), 0, 2.95, 0.13);
  win.userData.noMerge = true;
  const winIn = add(door, new THREE.PlaneGeometry(9.8, 3.4), M.glass, 0, 2.95, -0.13);
  winIn.userData.noMerge = true;
  box(door, -2.0, 2.0, 5.15, 5.35, 0.12, 0.42, M.steelDark); // madlo
  for (const x of [-2.0, 2.0]) box(door, x - 0.08, x + 0.08, 5.15, 5.35, 0.12, 0.3, M.steelDark);
  const handle = sub(door);
  handle.position.set(0, 5.25, 0.35);
  hitProxy(handle, 0.6, 0, 0, 0);
  const setDoor = (u) => {
    door.rotation.x = u * 1.45;
  };
  // horné čierne perforované okno (pevné, priehľadné)
  const upper = add(kryt, new THREE.PlaneGeometry(13.2, 6.4), perfMat(null), 0, 17.65, FRONT - 0.3);
  upper.userData.noMerge = true;
  box(kryt, -6.6, 6.6, 20.85, 21.0, FRONT - 0.4, FRONT - 0.1, M.black);

  // ---------- osi X/Y s hornou a dolnou hlavou ----------
  const osi = grp('osi');
  const ax = sub(osi); // pohyb X a Y (posun na stred stola v update)
  // horné rameno (zboku tmavé, vpredu biely kryt)
  rbox(ax, -0.7, 0.7, TY + 6.2, TY + 7.6, -9.5, 0.9, M.whiteGrey, 0.12);
  box(ax, -0.72, 0.72, TY + 6.0, TY + 6.2, -9.5, -2, M.black);
  // os Z (pinola) s hlavou U/V
  const zq = sub(ax);
  rbox(zq, -0.5, 0.5, 0.55, 7.0, -0.55, 0.55, M.ramGrey, 0.08);
  const uv = sub(zq);
  rbox(uv, -0.42, 0.42, 0.22, 0.55, -0.42, 0.42, M.darkGrey, 0.05);
  cylY(uv, 0.08, 0.16, 0.0, 0.22, 0, 0, M.steelInt, 20); // horná tryska
  cylY(uv, 0.03, 0.03, -0.02, 0.0, 0, 0, M.blueKey, 10);
  cable(
    ax,
    [
      [0.4, TY + 7.0, 0.4],
      [0.7, TY + 6.6, 0.6],
      [0.6, TY + 5.4, 0.5],
    ],
    0.05,
    M.blueKey,
  );
  // dolné rameno pod obrobkom
  box(ax, -0.45, 0.45, TY - 1.15, TY - 0.32, -9.5, 0.45, M.steelDark);
  cylY(ax, 0.16, 0.08, TY - 0.32, TY - 0.01, 0, 0, M.steelInt, 20); // dolná tryska
  // zvislý stĺp vzadu (spája ramená – skrytý v kapotáži)
  box(ax, -1.2, 1.2, TY - 1.2, TY + 7.6, -10.5, -9.5, M.ramGrey);

  // drôt medzi vodičmi
  const wireMat = new THREE.MeshStandardMaterial({ color: 0xd8b04a, roughness: 0.3, metalness: 0.8 });
  const wire = add(osi, new THREE.CylinderGeometry(0.012, 0.012, 1, 6), wireMat);
  wire.userData.noMerge = true;
  wire.castShadow = false;

  // ---------- cievka drôtu a vedenie (ľavý bok) ----------
  const cievka = grp('cievka');
  const spool = sub(cievka);
  spool.position.set(-W - 0.9, 17.6, 1.4);
  cylX(spool, 1.25, 1.25, -0.6, -0.5, 0, 0, M.black, 32);
  cylX(spool, 1.25, 1.25, 0.5, 0.6, 0, 0, M.black, 32);
  const coil = cylX(spool, 1.0, 1.0, -0.5, 0.5, 0, 0, wireMat, 32);
  cylX(spool, 0.35, 0.35, -0.75, 0.75, 0, 0, M.steelDark, 16);
  box(cievka, -W - 0.3, -W, 16.0, 19.2, 0.2, 2.6, M.whiteGrey); // držiak
  cable(
    cievka,
    [
      [-W - 0.9, 18.6, 1.4],
      [-W - 0.4, 21.4, 1.0],
      [-W + 1.0, 22.6, 0.8],
    ],
    0.02,
    wireMat,
  );

  // ---------- signálna anténa so zeleným svetlom ----------
  const lampMats = [M.sigRed, M.sigYellow, M.sigGreen].map((m) => m.clone());
  cylY(kryt, 0.06, 0.06, TOP, TOP + 1.4, W - 1.0, -4.5, M.black, 10);
  const lamps = lampMats.map((m, i) =>
    cylY(kryt, 0.13, 0.13, TOP + 1.4 + i * 0.32, TOP + 1.7 + i * 0.32, W - 1.0, -4.5, m, 16),
  );
  lamps.reverse(); // [červená, žltá, zelená] zhora nadol → index 0 = červená hore
  lamps.forEach((l) => (l.userData.noMerge = true));

  // ---------- ovládacia konzola na esovitom ramene vpravo ----------
  const panelG = grp('panel');
  const arm = new THREE.CatmullRomCurve3(
    [
      [W - 0.1, 19.6, 2.6],
      [W + 1.2, 19.8, 3.0],
      [W + 2.1, 19.4, 5.0],
      [W + 2.0, 18.9, 6.8],
      [W + 2.0, 18.35, 7.3],
    ].map((q) => new THREE.Vector3(...q)),
  );
  add(panelG, new THREE.TubeGeometry(arm, 48, 0.22, 14, false), M.white);
  rbox(panelG, W - 0.15, W + 0.2, 18.8, 20.4, 1.8, 3.4, M.white, 0.08);
  const con = sub(panelG);
  con.position.set(W + 2.0, 15.7, 7.4);
  con.rotation.y = -0.35;
  rbox(con, -0.3, 0.3, 2.45, 2.75, -0.3, 0.3, M.white, 0.08);
  rbox(con, -1.85, 1.85, -2.45, 2.5, -0.22, 0.16, M.panelBody, 0.12);
  const display = add(
    con,
    new THREE.PlaneGeometry(3.0, 4.0),
    new THREE.MeshBasicMaterial({ color: 0x0b0f14, toneMapped: false }),
    0,
    0.08,
    0.17,
  );
  display.userData.noMerge = true;
  decal(con, 1.6, 0.22, text('AC CUT HMI', '#9aa3ad', { size: 0.8 }), 0, -2.28, 0.17);
  // odkladacia doska s tlačidlami
  rbox(con, -2.0, 2.0, -3.45, -3.25, -0.2, 1.7, M.white, 0.08);
  box(con, -1.6, 1.6, -3.25, -3.18, 0.3, 1.3, M.black); // klávesnica
  const btn = (x, mat, r = 0.14) => {
    const g = sub(con);
    g.position.set(x, -3.18, 1.48);
    cylY(g, r * 1.25, r * 1.25, -0.02, 0.02, 0, 0, M.steelDark, 18);
    cylY(g, r, r, 0, 0.07, 0, 0, mat, 18);
    hitProxy(g, r * 1.6, 0, 0.05, 0);
    return g;
  };
  const keys = {
    start: btn(-1.5, M.btnGreen, 0.16),
    hold: btn(-1.0, M.sigYellow, 0.15),
    reset: btn(-0.5, M.whiteGrey, 0.13),
  };
  const estopG = sub(con);
  estopG.position.set(1.45, -3.18, 1.45);
  cylY(estopG, 0.28, 0.28, -0.02, 0.05, 0, 0, M.sigYellow, 24);
  const estop = sub(estopG);
  cylY(estop, 0.12, 0.12, 0.05, 0.14, 0, 0, M.red, 18);
  cylY(estop, 0.24, 0.21, 0.14, 0.27, 0, 0, M.red, 24);
  hitProxy(estopG, 0.34, 0, 0.15, 0);
  // diaľkový ovládač zavesený na boku
  const pend = sub(con);
  pend.position.set(-2.35, -4.2, 0.6);
  rbox(pend, -0.28, 0.28, -0.75, 0.75, -0.14, 0.14, M.panelBody, 0.1);
  box(pend, -0.2, 0.2, 0.2, 0.6, 0.14, 0.16, M.blueKey);
  for (let i = 0; i < 3; i++)
    for (let j = 0; j < 2; j++) cylZ(pend, 0.06, 0.06, 0.14, 0.19, -0.1 + j * 0.2, -0.05 - i * 0.22, M.keyGrey, 10);
  cable(
    con,
    [
      [-2.35, -3.45, 0.6],
      [-2.1, -3.2, 0.9],
      [-1.9, -3.32, 0.6],
    ],
    0.03,
    M.black,
  );
  // hlavný vypínač na pravom stĺpe
  const mainSw = sub(kryt);
  mainSw.position.set(8.7, 11.6, FRONT - 0.08);
  box(mainSw, -0.36, 0.36, -0.36, 0.36, -0.02, 0.03, M.sigYellow);
  const mainKnob = sub(mainSw);
  cylZ(mainKnob, 0.22, 0.22, 0.03, 0.11, 0, 0, M.black, 24);
  box(mainKnob, -0.05, 0.05, -0.27, 0.27, 0.11, 0.24, M.red);
  hitProxy(mainSw, 0.4, 0, 0, 0.1);

  // ---------- obrobok (geometriu dodá simulátor) ----------
  const partG = grp('obrobok');
  partG.position.set(0, TY, ZC);

  // ---------- pohyb ----------
  const top = new THREE.Vector3(),
    bot = new THREE.Vector3(),
    dir = new THREE.Vector3(),
    yAxis = new THREE.Vector3(0, 1, 0);
  // X, Y, Z (mm stroja), U, V (mm posun horného vodiča)
  const setAxes = (X, Y, Z, U = 0, V = 0, threaded = true) => {
    const [x, , z] = m2w(X, Y);
    ax.position.set(x, 0, z - ZC);
    ax.position.z = z;
    zq.position.set(0, TY + Z / 100, 0);
    uv.position.set(U / 100, 0, -V / 100);
    bot.set(x, TY - 0.01, z);
    top.set(x + U / 100, TY + Z / 100, z - V / 100);
    wire.visible = threaded;
    if (threaded) {
      dir.subVectors(top, bot);
      const len = dir.length();
      wire.position.copy(bot).addScaledVector(dir, 0.5);
      wire.quaternion.setFromUnitVectors(yAxis, dir.normalize());
      wire.scale.set(1, len, 1);
    }
  };
  return {
    setAxes,
    setDoor,
    setLevel,
    door,
    handle,
    lamps,
    display,
    keys,
    estop,
    estopG,
    mainSw,
    mainKnob,
    partG,
    spool,
    coil,
    con,
    wireTop: top,
    wireBot: bot,
  };
}
