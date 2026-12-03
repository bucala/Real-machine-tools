// 3D model drôtovej elektroerózie Agie Charmilles CUT F 600 (mierka 1 = 100 mm, obsluha vpredu +z).
// Podľa produktových fotografií: čierny antracitový korpus (generátor IPG, dielektrická jednotka) so
// zaoblenými zvislými hranami a perforovanými vetracími panelmi, pred ním biela predná sekcia – dva
// biele stĺpy so zaoblenými hornými rohmi, medzi nimi spúšťacie dvere nádrže s tmavým perforovaným
// oknom lemovaným modrými zátvorkami, čierny pás so strieborným štítkom CUT F 600. Pracovný priestor nad
// dverami podľa katalógov CUT E 350/600 a CUT P Pro (tvar; farby ostávajú čierno-biele s modrými lemami
// namiesto oranžových): zhora otvorený (nakladanie žeriavom, nad ním nie je strecha korpusu), po bokoch pevné
// tmavé perforované presklenie, spredu pohyblivé presklené čelo – horná časť dvojdielnych spúšťacích dverí,
// ktorá sa pri otvorení zasunie za biele dvere a s nimi klesne k stolu. Nad čelom biela hlava ako most od
// zadnej skrine so zaskleným oknom pohonu drôtu (cievka, kladky), žltým znakom a modrým spodným lemom; na
// pravom stĺpe dva manometre. Biely sokel s nízkym tmavým lichobežníkovým
// výrezom stojí na tmavom ráme s nivelačnými pätkami; vzadu vpravo hore je tenký stavový maják a vpravo
// vpredu stojí ovládací pult s dotykovým displejom na bielom lomenom stojane vychádzajúcom od päty stroja.
import * as THREE from 'three';
import { pbrMats, seamRect } from './precisionDetail';

export const AG = {
  TY: 9.4, // horná plocha upínacieho rámu (940 mm)
  ZC: 1.5, // stred stola (svet z)
  FRONT: 7.6, // čelo sokla
  BACK: -26,
  W: 10.8, // polovica šírky korpusu
  TOP: 25.4, // strecha korpusu
  TANK: [-6.3, 6.3, -3.7, 6.0], // vnútro nádrže x0, x1, z0, z1
  TF: 8.9, // dno nádrže
  PLY: 8.35, // horná hrana sokla
  DOOR: [10.7, 17.0], // spúšťacie dvere nádrže (y spodok, vrch v zatvorenej polohe)
  DOOR_DROP: 7.6, // o koľko dvere klesnú pri otvorení (vrch na úroveň stola)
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
  const { TY, ZC, FRONT, BACK, W, TOP, TANK, TF, PLY, DOOR, DOOR_DROP } = AG;
  const P = pbrMats();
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
  // perforovaný plech: tmavé pozadie s otvormi (priehľadné)
  const perfTex = (rx = 1) =>
    canvasTex(512, 384, (g, w, h) => {
      g.fillStyle = 'rgba(14,16,20,0.93)';
      g.fillRect(0, 0, w, h);
      g.globalCompositeOperation = 'destination-out';
      const st = 12 / rx;
      for (let y = 8; y < h; y += st)
        for (let x = 8 + ((Math.round(y / st) % 2) * st) / 2; x < w; x += st) {
          g.beginPath();
          g.arc(x, y, 4.0 / rx, 0, Math.PI * 2);
          g.fill();
        }
    });
  const perfMat = (rx) =>
    new THREE.MeshStandardMaterial({
      map: perfTex(rx),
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
      g.fillStyle = `rgba(255,255,255,${((i * 53) % 80) / 1000})`;
      g.fillRect((i * 97) % w, 0, 1, h);
    }
  });
  const steelWall = new THREE.MeshStandardMaterial({ map: steelTex, roughness: 0.35, metalness: 0.7 });
  // antracitový lak korpusu a tmavý vetrací plech s otvormi
  const body = M.panelBody;
  const ventTex = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#2b2e32';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#07080a';
    for (let y = 6; y < h; y += 12) for (let x = 6; x < w; x += 22) g.fillRect(x + ((y / 12) % 2) * 11, y, 14, 5); // podlhovasté otvory
  });
  const ventMat = new THREE.MeshStandardMaterial({ map: ventTex, color: 0xffffff, roughness: 0.6, metalness: 0.3 });
  const seam = M.darkGrey;

  // ---- profily: tvar v rovine (x, z) vytiahnutý pozdĺž y (zaoblené zvislé hrany korpusu) ----
  // tvar: sx = x, sy = −z; rotateX(−π/2) vráti extrúziu na +y
  const alongY = (shape, y0, y1, mat, p, seg = 16) => {
    const geo = new THREE.ExtrudeGeometry(shape, { depth: y1 - y0, bevelEnabled: false, curveSegments: seg });
    geo.rotateX(-Math.PI / 2);
    return add(p, geo, mat, 0, y0, 0);
  };
  // obdĺžnik x0..x1 × z0..z1 so zaoblenými prednými rohmi (rl vľavo, rr vpravo)
  const frontRounded = (x0, x1, z0, z1, rl, rr) => {
    const sh = new THREE.Shape();
    sh.moveTo(x0, -z0);
    sh.lineTo(x1, -z0);
    if (rr > 0) {
      sh.lineTo(x1, -z1 + rr);
      sh.absarc(x1 - rr, -z1 + rr, rr, 0, -Math.PI / 2, true);
    } else sh.lineTo(x1, -z1);
    if (rl > 0) {
      sh.lineTo(x0 + rl, -z1);
      sh.absarc(x0 + rl, -z1 + rl, rl, -Math.PI / 2, -Math.PI, true);
    } else sh.lineTo(x0, -z1);
    sh.closePath();
    return sh;
  };
  // čelný profil (x, y) vytiahnutý pozdĺž z s jemnou fazetou hrán
  const alongZ = (shape, z0, z1, mat, p, bevel = 0.06) => {
    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: z1 - z0 - 2 * bevel,
      bevelEnabled: bevel > 0,
      bevelSize: bevel,
      bevelThickness: bevel,
      bevelSegments: 3,
      curveSegments: 16,
    });
    return add(p, geo, mat, 0, 0, z0 + bevel);
  };

  // ================= rám s nivelačnými pätkami a biely sokel =================
  const kryt = grp('kryt');
  box(kryt, -W + 0.25, W - 0.25, 0.35, 1.62, BACK + 0.3, FRONT - 0.45, M.plinth);
  box(kryt, -W + 0.2, W - 0.2, 1.1, 1.2, FRONT - 0.47, FRONT - 0.43, M.darkGrey);
  const feet = [-9.9, -5.6, 5.5, 9.7].map((x) => [x, FRONT - 1.0]);
  for (const z of [-4, -14, BACK + 1.2]) feet.push([-9.9, z], [9.7, z]);
  for (const [x, z] of feet) {
    cylY(kryt, 0.55, 0.62, 0, 0.16, x, z, P.rubber, 20); // tlmiaca podložka
    cylY(kryt, 0.4, 0.4, 0.16, 0.24, x, z, M.plinth, 6); // šesťhran
    cylY(kryt, 0.14, 0.14, 0.24, 0.4, x, z, P.screw, 10); // závitová tyč
  }
  // sokel: čelný profil s nízkym lichobežníkovým výrezom (presvitá tmavý podvozok)
  {
    const sh = new THREE.Shape(),
      r = 0.35,
      x0 = -W - 0.2,
      x1 = W + 0.1,
      y0 = 1.62,
      y1 = PLY;
    sh.moveTo(x0, y0);
    sh.lineTo(-8.3, y0);
    sh.lineTo(-7.0, 3.2);
    sh.lineTo(7.2, 3.2);
    sh.lineTo(8.4, y0);
    sh.lineTo(x1, y0);
    sh.lineTo(x1, y1 - r);
    sh.absarc(x1 - r, y1 - r, r, 0, Math.PI / 2, false);
    sh.lineTo(x0 + r, y1);
    sh.absarc(x0 + r, y1 - r, r, Math.PI / 2, Math.PI, false);
    sh.closePath();
    alongZ(sh, FRONT - 10, FRONT, M.white, kryt, 0.12).name = 'agie-plinth';
    // tmavý podvozok vo výreze
    box(kryt, -8.3, 8.4, 1.62, 3.25, FRONT - 10, FRONT - 0.9, M.plinth);
    box(kryt, -8.0, 8.1, 1.62, 1.66, FRONT - 0.9, FRONT - 0.1, P.rubber);
    // škáry servisných krytov na čele a boku sokla
    for (const x of [-W + 0.6, W - 0.6])
      box(kryt, x - 0.02, x + 0.02, 3.6, PLY - 0.4, FRONT + 0.005, FRONT + 0.02, seam);
    const ls = sub(kryt);
    ls.position.set(-W - 0.2, 0, 0);
    ls.rotation.y = -Math.PI / 2;
    seamRect(kit, ls, -FRONT + 0.8, -FRONT + 9.0, 2.2, PLY - 0.5, 0.005, seam, 0.03);
    const rs = sub(kryt);
    rs.position.set(W + 0.1, 0, 0);
    rs.rotation.y = Math.PI / 2;
    seamRect(kit, rs, FRONT - 9.0, FRONT - 0.8, 2.2, PLY - 0.5, 0.005, seam, 0.03);
  }

  // ================= čierny korpus so zaoblenými zvislými hranami =================
  const zadna = grp('zadna');
  const ZB = FRONT - 2.2; // čelo čierneho korpusu za bielou prednou sekciou
  const RB = 1.2; // polomer zvislých hrán
  const GY0 = 17.0, // spodok presklenia pracovného priestoru (vrch spúšťacích dverí)
    GY1 = 22.8; // horná hrana presklenia (zhora je priestor otvorený)
  rbox(zadna, -W, W, 1.6, TOP, BACK, -4, body, 0.3);
  // bočné piliere len po pevné bočné presklenie; nad pracovným priestorom nie je strecha (zhora otvorený)
  alongY(frontRounded(-W, -6.5, -4.05, ZB, RB, 0), 1.6, GY0, body, zadna);
  alongY(frontRounded(6.5, W, -4.05, ZB, 0, RB), 1.6, GY0, body, zadna);
  box(zadna, -W + 0.4, W - 0.4, TOP, TOP + 0.04, BACK + 0.4, -4.4, M.plinth); // strecha zadnej skrine – tmavší pás
  // bočné steny: perforované vetracie panely, servisné dvere so zámkami
  for (const sx of [-1, 1]) {
    const sd = sub(zadna);
    sd.position.set(sx * (W + 0.005), 0, 0);
    sd.rotation.y = sx * (Math.PI / 2);
    const zz = (z) => -sx * z; // svet z → lokálne x
    for (const [y0, y1] of [
      [4.2, 10.6],
      [12.0, 18.4],
    ]) {
      const a = zz(-21.5),
        b = zz(-14.5);
      const v = add(sd, new THREE.PlaneGeometry(Math.abs(b - a), y1 - y0), ventMat, (a + b) / 2, (y0 + y1) / 2, 0.01);
      v.userData.noMerge = true;
      seamRect(kit, sd, Math.min(a, b) - 0.25, Math.max(a, b) + 0.25, y0 - 0.25, y1 + 0.25, 0.005, seam, 0.03);
    }
    const d0 = zz(-12.5),
      d1 = zz(-5.0);
    seamRect(kit, sd, Math.min(d0, d1), Math.max(d0, d1), 2.6, 21.6, 0.005, seam, 0.03); // servisné dvere
    seamRect(kit, sd, Math.min(zz(-24.8), zz(-13.5)), Math.max(zz(-24.8), zz(-13.5)), 2.6, 21.6, 0.005, seam, 0.03);
    for (const y of [8.0, 16.0]) cylZ(sd, 0.12, 0.12, 0, 0.06, zz(-5.6), y, P.chrome, 16);
  }
  // zadná stena: dve servisné dvere a prívod
  {
    const rb = sub(zadna);
    rb.position.set(0, 0, BACK - 0.005);
    rb.rotation.y = Math.PI;
    seamRect(kit, rb, -9.8, -0.2, 2.6, 22.0, 0, seam, 0.03);
    seamRect(kit, rb, 0.2, 9.8, 2.6, 22.0, 0, seam, 0.03);
    for (const x of [-0.8, 0.8]) for (const y of [8, 16]) cylZ(rb, 0.12, 0.12, 0, 0.06, x, y, P.chrome, 16);
    const v = add(rb, new THREE.PlaneGeometry(6, 4), ventMat, -5, 5, 0.01);
    v.userData.noMerge = true;
  }

  // ================= biela predná sekcia: stĺpy, štítok, horná zábrana, hlava =================
  const PZ0 = ZB - 0.2,
    PZ1 = FRONT - 0.3; // hĺbka bielych stĺpov
  for (const sx of [-1, 1]) {
    const sh = new THREE.Shape(),
      xi = sx * 6.5,
      xo = sx * 9.6,
      r = 0.75,
      y0 = PLY,
      y1 = 22.8;
    sh.moveTo(xi, y0);
    sh.lineTo(xo, y0);
    sh.lineTo(xo, y1 - r);
    sh.absarc(xo - sx * r, y1 - r, r, sx > 0 ? 0 : Math.PI, Math.PI / 2, sx < 0);
    sh.lineTo(xi, y1);
    sh.closePath();
    alongZ(sh, PZ0, PZ1, M.white, kryt);
  }
  // spodná biela lišta a čierny pás so strieborným štítkom (pevné – dvere klesajú za ne)
  box(kryt, -6.5, 6.5, PLY, 8.62, FRONT - 0.45, PZ1, M.white);
  box(kryt, -6.5, 6.5, 8.62, DOOR[0], FRONT - 0.45, PZ1 - 0.02, M.black);
  {
    // strieborný lichobežník s logom a typom
    const sh = new THREE.Shape();
    sh.moveTo(-3.8, DOOR[0]);
    sh.lineTo(3.8, DOOR[0]);
    sh.lineTo(3.2, 9.78);
    sh.lineTo(-3.2, 9.78);
    sh.closePath();
    const tab = add(kryt, new THREE.ExtrudeGeometry(sh, { depth: 0.04, bevelEnabled: false }), P.brushed);
    tab.position.z = PZ1 - 0.02;
    decal(
      kryt,
      6.2,
      0.72,
      (g, w, h) => {
        g.textBaseline = 'middle';
        g.fillStyle = '#3c4249';
        g.beginPath();
        g.arc(h * 0.42, h / 2, h * 0.3, Math.PI * 0.35, Math.PI * 1.75);
        g.lineWidth = h * 0.1;
        g.strokeStyle = '#3c4249';
        g.stroke();
        g.font = `${Math.round(h * 0.5)}px Arial Narrow, Arial, sans-serif`;
        g.textAlign = 'left';
        g.fillText('AGIE CHARMILLES', h * 0.85, h / 2);
        g.fillStyle = '#123a8c';
        g.font = `bold ${Math.round(h * 0.52)}px Arial Narrow, Arial, sans-serif`;
        g.textAlign = 'right';
        g.fillText('CUT F 600', w * 0.97, h / 2);
      },
      0,
      10.25,
      PZ1 + 0.03,
    );
    decal(
      kryt,
      5.2,
      0.36,
      text('UNITED MACHINING SOLUTIONS', '#c4cad0', { size: 0.62, font: '600' }),
      0,
      9.2,
      PZ1 - 0.01,
    );
  }
  // ---- pracovný priestor podľa katalógov CUT E / CUT P Pro: zhora otvorený, po bokoch pevné tmavé
  // perforované presklenie, čelo (horná časť spúšťacích dverí) je pohyblivé; nad ním biela hlava ----
  const accent = new THREE.MeshStandardMaterial({
    color: new THREE.Color(0x1c3f9e).convertSRGBToLinear(),
    roughness: 0.3,
    metalness: 0.35,
  });
  // tónované sklo za perforáciou
  const tint = new THREE.MeshStandardMaterial({
    color: 0x0d1014,
    transparent: true,
    opacity: 0.22,
    roughness: 0.08,
    metalness: 0.6,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  // perforovaný presklený panel v rovine (u, y) skupiny p; čelom k +z lokálne
  const glazed = (p, u0, u1, y0, y1, rx = 1) => {
    const w = u1 - u0,
      h = y1 - y0,
      um = (u0 + u1) / 2,
      ym = (y0 + y1) / 2;
    const m = add(p, new THREE.PlaneGeometry(w, h), perfMat(rx), um, ym, 0.01);
    m.userData.noMerge = true;
    m.castShadow = false;
    const g = add(p, new THREE.PlaneGeometry(w, h), tint, um, ym, -0.03);
    g.userData.noMerge = true;
    g.castShadow = false;
    // čierny rám
    box(p, u0, u1, y0, y0 + 0.12, -0.06, 0.05, M.black);
    box(p, u0, u1, y1 - 0.12, y1, -0.06, 0.05, M.black);
    box(p, u0, u0 + 0.12, y0, y1, -0.06, 0.05, M.black);
    box(p, u1 - 0.12, u1, y0, y1, -0.06, 0.05, M.black);
  };
  // pevné bočné presklenie (ľavý a pravý bok pracovného priestoru, za bielymi stĺpmi)
  for (const sx of [-1, 1]) {
    const sd = sub(kryt);
    sd.position.set(sx * W, 0, 0);
    sd.rotation.y = sx * (Math.PI / 2);
    const zz = (z) => -sx * z; // svet z → lokálne u
    const u0 = Math.min(zz(-4.05), zz(ZB - RB)),
      u1 = Math.max(zz(-4.05), zz(ZB - RB));
    glazed(sd, u0, u1, GY0, GY1, 0.9);
    // modrý spodný lem a čierna horná hrana bočnej steny
    box(sd, u0, u1, GY0 - 0.1, GY0 + 0.02, -0.02, 0.08, accent);
    // zaoblený roh piliera nahradí zvislý čierny stĺpik a krátke čelné presklenie k bielemu stĺpu
    box(kryt, sx * W - 0.12, sx * W + 0.12, GY0, GY1, ZB - RB - 0.1, ZB, M.black);
    const fr = sub(kryt);
    fr.position.set(0, 0, ZB);
    glazed(fr, sx > 0 ? 9.6 : -W, sx > 0 ? W : -9.6, GY0, GY1, 0.6);
    box(kryt, sx > 0 ? 6.5 : -W, sx > 0 ? W : -6.5, GY0 - 0.05, GY0, -4.05, ZB, M.plinth); // dno bočnej časti
    box(kryt, sx > 0 ? 9.55 : -W + 0.05, sx > 0 ? W - 0.05 : -9.55, GY1 - 0.12, GY1, -4.05, ZB, M.black); // horná hrana
  }
  // biela hlava pohonu drôtu: most od zadnej skrine ponad otvorený priestor, okno ukazuje cievku a kladky
  const HZ1 = FRONT - 0.2,
    HZK = HZ1 - 1.7, // zadná stena komory pohonu drôtu
    HY0 = GY1, // spodok hlavy
    HY1 = TOP + 1.5, // vrch hlavy (vyčnieva nad zadnú skriňu)
    WY0 = 23.25,
    WY1 = 25.75; // okno
  rbox(kryt, -2.7, 2.7, HY0, HY1, -4.5, HZK, M.white, 0.14);
  for (const [x0, x1] of [
    [-2.7, -2.15],
    [2.15, 2.7],
  ])
    rbox(kryt, x0, x1, HY0, HY1, HZK - 0.2, HZ1, M.white, 0.1);
  box(kryt, -2.2, 2.2, WY1 + 0.05, HY1 - 0.05, HZK - 0.2, HZ1, M.white);
  box(kryt, -2.2, 2.2, HY0 + 0.05, WY0 - 0.05, HZK - 0.2, HZ1, M.white);
  box(kryt, -2.15, 2.15, WY0 - 0.05, WY1 + 0.05, HZK, HZK + 0.05, M.darkGrey); // zadná stena komory
  const hglass = add(
    kryt,
    new THREE.PlaneGeometry(4.3, WY1 - WY0 + 0.1),
    new THREE.MeshStandardMaterial({
      color: 0x1a2430,
      transparent: true,
      opacity: 0.2,
      roughness: 0.05,
      metalness: 0.7,
      depthWrite: false,
    }),
    0,
    (WY0 + WY1) / 2,
    HZ1 + 0.012,
  );
  hglass.userData.noMerge = true;
  hglass.castShadow = false;
  hglass.renderOrder = 4;
  box(kryt, -2.2, 2.2, WY1, WY1 + 0.1, HZ1 - 0.02, HZ1 + 0.03, M.black);
  box(kryt, -2.2, 2.2, WY0 - 0.1, WY0, HZ1 - 0.02, HZ1 + 0.03, M.black);
  for (const x of [-2.2, 2.1]) box(kryt, x, x + 0.1, WY0 - 0.1, WY1 + 0.1, HZ1 - 0.02, HZ1 + 0.03, M.black);
  box(kryt, -2.72, 2.72, HY0 + 0.02, HY0 + 0.2, HZ1 - 0.12, HZ1 + 0.05, accent); // modrý spodný lem hlavy
  decal(
    kryt,
    0.8,
    0.8,
    (g, w, h) => {
      g.strokeStyle = '#f2c200';
      g.lineWidth = w * 0.06;
      g.beginPath();
      g.arc(w / 2, h / 2, w * 0.42, 0, Math.PI * 2);
      g.stroke();
      g.beginPath();
      g.moveTo(w * 0.28, h * 0.22);
      g.lineTo(w * 0.72, h * 0.78);
      g.moveTo(w * 0.28, h * 0.5);
      g.lineTo(w * 0.72, h * 0.5);
      g.stroke();
    },
    0,
    (WY1 + HY1) / 2,
    HZ1 + 0.02,
    0,
    256,
  );
  // dva manometre (vzduch navliekania, tlak výplachu) na pravom stĺpe hore
  for (const x of [7.45, 8.55]) {
    cylZ(kryt, 0.36, 0.36, PZ1, PZ1 + 0.1, x, 21.2, P.chrome, 28);
    cylZ(kryt, 0.3, 0.3, PZ1 + 0.1, PZ1 + 0.11, x, 21.2, M.whiteGrey, 28);
    box(kryt, x - 0.02, x + 0.02, 21.2, 21.45, PZ1 + 0.11, PZ1 + 0.12, M.red);
    box(kryt, x - 0.22, x + 0.22, 20.55, 20.7, PZ1, PZ1 + 0.05, M.darkGrey); // štítok
  }
  // skrutky na stĺpoch
  for (const x of [-6.75, 6.75])
    for (const y of [11.0, 16.5, 21.5]) cylZ(kryt, 0.06, 0.06, PZ1, PZ1 + 0.04, x, y, P.screw, 6);

  // ================= pracovná nádrž =================
  const nadrz = grp('nadrz');
  const [tx0, tx1, tz0, tz1] = TANK;
  box(nadrz, tx0, tx1, TF - 0.15, TF, tz0, tz1, M.darkGrey);
  box(nadrz, -6.5, 6.5, PLY, TF + 0.1, tz1, FRONT - 0.95, M.steelInt); // predná hrana nádrže pod dverami
  const back = add(nadrz, new THREE.PlaneGeometry(tx1 - tx0, GY0 - TF), steelWall, 0, (TF + GY0) / 2, tz0 + 0.02);
  back.userData.noMerge = true;
  box(nadrz, tx0 - 0.15, tx0, TF, GY0, tz0, tz1, M.steelInt);
  box(nadrz, tx1, tx1 + 0.15, TF, GY0, tz0, tz1, M.steelInt);
  // LED svetlo pod hlavou (strop nie je – priestor je zhora otvorený)
  box(nadrz, -2.4, 2.4, GY1 - 0.08, GY1, FRONT - 1.6, FRONT - 1.0, M.lampLight || M.whiteGrey);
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

  // ================= spúšťacie dvere nádrže (biele, okno s modrými zátvorkami) =================
  const dvere = grp('dvere');
  const door = sub(dvere);
  door.position.set(0, DOOR[0], FRONT - 0.55);
  const DH = DOOR[1] - DOOR[0];
  rbox(door, -6.45, 6.45, 0, DH, -0.1, 0.1, M.white, 0.06);
  // tmavé perforované okno a modré zátvorky po stranách so zaoblenými dolnými rohmi
  const wy0 = 1.5,
    wy1 = 5.1;
  const win = add(door, new THREE.PlaneGeometry(11.6, wy1 - wy0), perfMat(1.1), 0, (wy0 + wy1) / 2, 0.105);
  win.userData.noMerge = true;
  const winIn = add(door, new THREE.PlaneGeometry(11.6, wy1 - wy0), M.glass, 0, (wy0 + wy1) / 2, -0.105);
  winIn.userData.noMerge = true;
  const blue = new THREE.MeshStandardMaterial({
    color: new THREE.Color(0x1c3f9e).convertSRGBToLinear(),
    roughness: 0.3,
    metalness: 0.35,
  });
  for (const sx of [-1, 1]) {
    const sh = new THREE.Shape(),
      xo = 6.15,
      xi = 5.78,
      R = 0.75,
      cx = 6.15 - R,
      cy = wy0 + R;
    // vonkajšia hrana dole a oblúkom dovnútra, vnútorná hrana späť hore (kreslené pre +x a zrkadlené)
    const pts = [[xo, wy1]];
    for (let i = 0; i <= 10; i++) {
      const a = (-i / 10) * (Math.PI / 2);
      pts.push([cx + R * Math.cos(a), cy + R * Math.sin(a)]);
    }
    pts.push([cx - 0.5, wy0], [cx - 0.5, wy0 + 0.3]);
    for (let i = 10; i >= 0; i--) {
      const a = (-i / 10) * (Math.PI / 2);
      const r = R - (xo - xi);
      pts.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]);
    }
    pts.push([xi, wy1]);
    sh.moveTo(sx * pts[0][0], pts[0][1]);
    for (const [x, y] of pts.slice(1)) sh.lineTo(sx * x, y);
    sh.closePath();
    add(door, new THREE.ExtrudeGeometry(sh, { depth: 0.06, bevelEnabled: false }), blue, 0, 0, 0.09);
  }
  box(door, -5.8, 5.8, wy1, wy1 + 0.06, 0.09, 0.13, M.black); // horný okraj okna
  // zapustená úchytka vpravo dole (nesmie vyčnievať – dvere klesajú za čierny pás)
  box(door, 3.4, 5.7, 0.42, 0.62, 0.1, 0.12, M.whiteGrey);
  box(door, 3.5, 5.6, 0.47, 0.57, 0.1, 0.122, M.darkGrey);
  const handle = sub(door);
  handle.position.set(4.55, 0.55, 0.15);
  hitProxy(handle, 0.7, 0, 0, 0);
  // horné tmavé presklené čelo: pri otvorení sa najprv zasunie za biele dvere, potom klesnú spolu k stolu
  const UP0 = GY0, // spodok čela v zatvorenej polohe
    UP_IN = UP0 - (DOOR[0] + 0.3); // posun čela za biele dvere
  const front = sub(dvere);
  front.position.set(0, UP0, FRONT - 0.8);
  const UH = 22.48 - GY0;
  glazed(front, -6.45, 6.45, 0, UH, 1);
  box(front, -6.45, 6.45, -0.02, 0.1, 0.0, 0.08, accent); // modrý spodný lem (v katalógu oranžový)
  // čierna horná lišta s modrým lemom patrí k čelu a klesá s ním (pri zasunutí ostáva za bielymi dverami)
  box(front, -6.5, 6.5, UH, GY1 - UP0, -0.2, 0.12, M.black);
  box(front, -6.5, 6.5, UH + 0.03, UH + 0.14, 0.12, 0.14, accent);
  for (const x of [-2.15, 2.15]) box(front, x - 0.04, x + 0.04, 0.12, UH - 0.12, 0.0, 0.05, M.black); // delenie
  decal(
    front,
    0.7,
    0.62,
    (g, w, h) => {
      g.fillStyle = '#f2c200';
      g.strokeStyle = '#111';
      g.lineWidth = w * 0.06;
      g.beginPath();
      g.moveTo(w / 2, h * 0.06);
      g.lineTo(w * 0.96, h * 0.94);
      g.lineTo(w * 0.04, h * 0.94);
      g.closePath();
      g.fill();
      g.stroke();
      g.beginPath();
      g.moveTo(w * 0.54, h * 0.32);
      g.lineTo(w * 0.42, h * 0.62);
      g.lineTo(w * 0.56, h * 0.6);
      g.lineTo(w * 0.46, h * 0.86);
      g.stroke();
    },
    4.3,
    0.75,
    0.07,
    0,
    128,
  );
  const setDoor = (u) => {
    const a = Math.min(1, u * 2),
      b = Math.max(0, u * 2 - 1);
    door.position.y = DOOR[0] - b * DOOR_DROP;
    front.position.y = UP0 - a * UP_IN - b * DOOR_DROP;
  };

  // ================= osi X/Y s hornou a dolnou hlavou =================
  const osi = grp('osi');
  const ax = sub(osi); // pohyb X a Y (posun na stred stola v update)
  rbox(ax, -0.7, 0.7, TY + 6.2, TY + 7.6, -9.5, 0.9, M.whiteGrey, 0.12);
  box(ax, -0.72, 0.72, TY + 6.0, TY + 6.2, -9.5, -2, M.black);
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
  box(ax, -0.45, 0.45, TY - 1.15, TY - 0.32, -9.5, 0.45, M.steelDark); // dolné rameno
  cylY(ax, 0.16, 0.08, TY - 0.32, TY - 0.01, 0, 0, M.steelInt, 20); // dolná tryska
  box(ax, -1.2, 1.2, TY - 1.2, TY + 7.6, -10.5, -9.5, M.ramGrey); // zvislý stĺp (v korpuse)

  // drôt medzi vodičmi
  const wireMat = new THREE.MeshStandardMaterial({ color: 0xd8b04a, roughness: 0.3, metalness: 0.8 });
  const wire = add(osi, new THREE.CylinderGeometry(0.012, 0.012, 1, 6), wireMat);
  wire.userData.noMerge = true;
  wire.castShadow = false;

  // ================= pohon drôtu v zasklenej hlave: cievka a kladky =================
  const cievka = grp('cievka');
  const SP = [-1.0, 24.5, FRONT - 1.05];
  const holder = sub(cievka);
  holder.position.set(...SP);
  holder.rotation.y = Math.PI / 2; // os cievky (lokálne x) smeruje k obsluhe
  const spool = sub(holder);
  cylX(spool, 0.95, 0.95, -0.36, -0.3, 0, 0, M.black, 32);
  cylX(spool, 0.95, 0.95, 0.3, 0.36, 0, 0, M.black, 32);
  const coil = cylX(spool, 0.78, 0.78, -0.3, 0.3, 0, 0, wireMat, 32);
  cylX(spool, 0.28, 0.28, -0.45, 0.45, 0, 0, M.steelDark, 16);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    box(spool, 0.36, 0.42, Math.cos(a) * 0.55 - 0.1, Math.cos(a) * 0.55 + 0.1, -0.1, 0.1, P.anodized);
  }
  cylX(holder, 0.14, 0.14, -0.7, -0.45, 0, 0, P.chrome, 12); // os
  // kladky s chrómovým nábojom a brzda drôtu
  const pulleys = [
    [1.15, 25.25, SP[2] + 0.1, 0.4],
    [1.3, 24.25, SP[2] + 0.1, 0.34],
    [0.35, 23.6, SP[2] + 0.1, 0.24],
  ];
  for (const [x, y, z, r] of pulleys) {
    cylZ(cievka, r, r, z - 0.08, z + 0.08, x, y, M.whiteGrey, 28);
    cylZ(cievka, r * 0.7, r * 0.7, z + 0.08, z + 0.1, x, y, M.darkGrey, 28);
    cylZ(cievka, 0.1, 0.1, z - 0.3, z + 0.14, x, y, P.chrome, 12);
  }
  box(cievka, 1.85, 2.05, 23.3, 25.7, SP[2] - 0.5, SP[2] - 0.1, M.ramGrey);
  rbox(cievka, 1.7, 2.1, 24.6, 25.0, SP[2] - 0.1, SP[2] + 0.3, M.black, 0.05);
  cable(
    cievka,
    [
      [SP[0] + 0.2, SP[1] + 0.78, SP[2]],
      [1.15, 25.66, SP[2] + 0.1],
      [1.56, 25.25, SP[2] + 0.1],
      [1.65, 24.25, SP[2] + 0.1],
      [0.6, 23.6, SP[2] + 0.1],
      [0.45, 23.0, SP[2]],
      [0.2, 18.6, 3.0],
    ],
    0.02,
    wireMat,
  );

  // ================= stavový maják vzadu vpravo hore =================
  const BZ = BACK + 3.0;
  box(kryt, 8.92, 9.18, TOP, TOP + 0.25, BZ - 0.4, BZ + 0.4, M.plinth);
  box(kryt, 8.95, 9.15, TOP + 0.25, TOP + 3.1, BZ - 0.22, BZ + 0.22, P.plastic);
  const lampMats = [M.sigRed, M.sigYellow, M.sigGreen].map((m) => m.clone());
  // [červená hore, žltá, zelená dole] – poradie podľa jsx (index 0 = alarm)
  const lamps = lampMats.map((m, i) =>
    box(kryt, 8.93, 9.17, TOP + 2.35 - i * 0.62, TOP + 2.9 - i * 0.62, BZ - 0.24, BZ + 0.24, m),
  );
  lamps.forEach((l) => (l.userData.noMerge = true));

  // ================= ovládací pult na lomenom stojane vpravo vpredu =================
  const panelG = grp('panel');
  const AZ = FRONT + 1.3; // rovina stojana
  box(panelG, W - 0.2, W + 1.0, 0.45, 1.5, FRONT - 0.6, AZ + 0.5, M.plinth); // konzola na päte sokla
  const bar = (a, b, w, d, mat = M.white) => {
    const dx = b[0] - a[0],
      dy = b[1] - a[1],
      L = Math.hypot(dx, dy);
    const m = add(panelG, new THREE.BoxGeometry(L + w * 0.5, w, d), mat, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, AZ);
    m.rotation.z = Math.atan2(dy, dx);
    return m;
  };
  bar([W + 0.6, 1.0], [12.1, 1.0], 0.9, 0.9);
  bar([12.1, 1.0], [12.8, 2.9], 0.9, 0.9);
  rbox(panelG, 12.35, 13.25, 2.6, 10.4, AZ - 0.45, AZ + 0.45, M.white, 0.08);
  box(panelG, 12.36, 13.24, 9.0, 9.04, AZ - 0.46, AZ + 0.46, M.whiteGrey);
  cylY(panelG, 0.34, 0.34, 10.4, 12.0, 12.8, AZ, M.whiteGrey, 20); // otočný kĺb
  cylY(panelG, 0.38, 0.38, 11.0, 11.25, 12.8, AZ, P.anodDark, 20);
  const con = sub(panelG);
  con.position.set(12.4, 16.3, FRONT + 1.8);
  con.rotation.y = -0.15;
  // displej na výšku v čiernom ráme, krk k odkladacej doske
  rbox(con, -2.0, 2.0, -2.65, 2.65, -0.22, 0.16, M.panelBody, 0.12);
  const display = add(
    con,
    new THREE.PlaneGeometry(3.6, 4.8),
    new THREE.MeshBasicMaterial({ color: 0x0b0f14, toneMapped: false }),
    0,
    0,
    0.17,
  );
  display.userData.noMerge = true;
  box(con, 1.45, 1.85, -2.6, -2.45, 0.16, 0.19, M.red); // malé núdzové tlačidlo na ráme
  box(con, -0.9, -0.6, -4.1, -2.6, -0.15, 0.05, M.panelBody); // krk
  // čierna odkladacia doska s klávesnicou a tlačidlami
  rbox(con, -4.6, 3.6, -4.42, -4.1, -0.5, 1.9, M.panelBody, 0.08);
  box(con, -3.2, 0.4, -4.1, -4.06, 0.2, 1.4, M.black);
  for (let i = 0; i < 12; i++)
    for (let j = 0; j < 3; j++)
      box(con, -3.1 + i * 0.29, -2.88 + i * 0.29, -4.06, -4.03, 0.3 + j * 0.36, 0.56 + j * 0.36, M.keyGrey);
  const btn = (x, mat, r = 0.14) => {
    const g = sub(con);
    g.position.set(x, -4.1, 1.2);
    cylY(g, r * 1.25, r * 1.25, -0.02, 0.02, 0, 0, M.steelDark, 18);
    cylY(g, r, r, 0, 0.07, 0, 0, mat, 18);
    hitProxy(g, r * 1.6, 0, 0.05, 0);
    return g;
  };
  const keys = {
    start: btn(1.0, M.btnGreen, 0.16),
    hold: btn(1.55, M.sigYellow, 0.15),
    reset: btn(2.05, M.whiteGrey, 0.13),
  };
  const estopG = sub(con);
  estopG.position.set(2.9, -4.1, 1.1);
  cylY(estopG, 0.3, 0.3, -0.02, 0.05, 0, 0, M.sigYellow, 24);
  const estop = sub(estopG);
  cylY(estop, 0.12, 0.12, 0.05, 0.14, 0, 0, M.red, 18);
  cylY(estop, 0.25, 0.22, 0.14, 0.27, 0, 0, M.red, 24);
  hitProxy(estopG, 0.34, 0, 0.15, 0);
  // diaľkový ovládač zavesený na ľavom konci dosky so špirálovým káblom k päte stojana
  const pend = sub(con);
  pend.position.set(-4.85, -4.6, 1.5);
  rbox(pend, -0.32, 0.32, -0.7, 0.55, -0.16, 0.16, M.panelBody, 0.1);
  box(pend, -0.22, 0.22, 0.12, 0.42, 0.16, 0.18, M.whiteGrey);
  for (let i = 0; i < 3; i++)
    for (let j = 0; j < 2; j++) cylZ(pend, 0.06, 0.06, 0.16, 0.21, -0.11 + j * 0.22, -0.08 - i * 0.2, M.keyGrey, 10);
  box(con, -4.95, -4.6, -4.45, -4.1, 1.35, 1.65, M.black); // háčik
  {
    const pts = [],
      a = new THREE.Vector3(-4.85, -5.3, 1.5).applyEuler(con.rotation).add(con.position),
      b = new THREE.Vector3(W + 0.6, 1.2, AZ);
    for (let i = 0; i <= 40; i++) {
      const t = i / 40,
        sag = Math.sin(t * Math.PI) * 0.6;
      pts.push([a.x + (b.x - a.x) * t + 0.4 * sag, a.y + (b.y - a.y) * t, a.z + (b.z - a.z) * t + sag]);
    }
    cable(panelG, pts, 0.035, M.black);
  }
  // hlavný vypínač na pravom stĺpe
  const mainSw = sub(kryt);
  mainSw.position.set(8.05, 12.0, PZ1 + 0.03);
  box(mainSw, -0.36, 0.36, -0.36, 0.36, -0.02, 0.03, M.sigYellow);
  const mainKnob = sub(mainSw);
  cylZ(mainKnob, 0.22, 0.22, 0.03, 0.11, 0, 0, M.black, 24);
  box(mainKnob, -0.05, 0.05, -0.27, 0.27, 0.11, 0.24, M.red);
  hitProxy(mainSw, 0.4, 0, 0, 0.1);

  // ================= obrobok (geometriu dodá simulátor) =================
  const partG = grp('obrobok');
  partG.position.set(0, TY, ZC);

  // ================= pohyb =================
  const top = new THREE.Vector3(),
    bot = new THREE.Vector3(),
    dir = new THREE.Vector3(),
    yAxis = new THREE.Vector3(0, 1, 0);
  // X, Y, Z (mm stroja), U, V (mm posun horného vodiča)
  const setAxes = (X, Y, Z, U = 0, V = 0, threaded = true) => {
    const [x, , z] = m2w(X, Y);
    ax.position.set(x, 0, z);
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
