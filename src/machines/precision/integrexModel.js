// 3D model multifunkčného stroja MAZAK INTEGREX e-500H-S 3000U (mierka 1 = 100 mm, obsluha vpredu +z).
// Podľa fotografií rady INTEGREX e-H (Mazak, 2024): biela kapotáž s tmavým soklom, dvojité posuvné dvere
// s oranžovo-čiernym prechodom a bielym rámom okna, v strede široký pracovný priestor s nerezovými stenami,
// hlavné vreteno so skľučovadlom 15" vľavo, druhé vreteno na osi W vpravo, frézovacia hlava s osou B
// na zvislom ramene (os X zvisle, Y naprieč, Z pozdĺž lôžka), ovládací panel MAZATROL SmoothAi
// na stojane pred dverami, vľavo biely kryt so znakom Mazak a signálny stĺpik, vpravo skriňa zásobníka nástrojov.
import * as THREE from 'three';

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
export const MAZAK_ORANGE = '#e8501b';

export function buildIntegrex({ kit, det, M, grp }) {
  const { add, box, cylX, cylY, cylZ, hitProxy } = kit;
  const { rbox, cable } = det;
  const { AX, X0, FRONT, BACK, L0, R1, OP0, OP1, OPY0, OPY1, TOP } = IM;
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
    (t, color, { size = 0.62, font = 'bold', italic = false, align = 'center' } = {}) =>
    (g, w, h) => {
      g.fillStyle = color;
      g.font = `${italic ? 'italic ' : ''}${font} ${Math.round(h * size)}px Arial, sans-serif`;
      g.textAlign = align;
      g.textBaseline = 'middle';
      g.fillText(t, align === 'left' ? w * 0.03 : w / 2, h / 2);
    };
  const steelPanels = canvasTex(512, 256, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, '#d7dbde');
    gr.addColorStop(1, '#9aa1a6');
    g.fillStyle = gr;
    g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(40,44,48,.45)';
    for (let x = 0; x < w; x += w / 6) g.fillRect(x, 0, 3, h);
    for (let i = 0; i < 600; i++) {
      g.fillStyle = `rgba(255,255,255,${Math.random() * 0.06})`;
      g.fillRect(Math.random() * w, 0, 1, h);
    }
  });
  const wallMat = new THREE.MeshStandardMaterial({ map: steelPanels, roughness: 0.32, metalness: 0.7 });

  // ---------- podstavec a kapotáž ----------
  const kryt = grp('kryt');
  box(kryt, L0 + 0.2, R1 - 0.2, 0, 1.25, BACK + 0.3, FRONT - 0.35, M.plinth);
  // ľavý koncový kryt so znakom Mazak
  rbox(kryt, L0, -23.6, 1.25, TOP - 1.6, BACK, FRONT + 0.2, M.white, 0.25);
  decal(kryt, 3.4, 1.1, text('Mazak', MAZAK_ORANGE, { size: 0.82, italic: true }), -27.7, 19.2, FRONT + 0.22);
  decal(kryt, 3.0, 0.42, text('SmoothAi', '#5b5f63', { size: 0.7, italic: true }), -27.9, 18.3, FRONT + 0.22);
  // vetracie mriežky a servisné dvierka
  for (let i = 0; i < 3; i++)
    box(kryt, -29.6, -29.2, 11.5 - i * 0.9, 11.8 - i * 0.9, FRONT + 0.18, FRONT + 0.24, M.darkGrey);
  box(kryt, -26.6, -26.45, 4.5, 9.5, FRONT + 0.18, FRONT + 0.23, M.whiteGrey);
  // spodná zástera pod otvorom s pozdĺžnou drážkou a tmavým pásom
  rbox(kryt, -23.6, 15.6, 1.25, OPY0, FRONT - 0.6, FRONT, M.white, 0.12);
  box(kryt, OP0 + 0.5, OP1 - 0.5, 4.8, 5.05, FRONT - 0.01, FRONT + 0.03, M.darkGrey);
  box(kryt, -23.6, 15.6, 1.25, 1.75, FRONT - 0.62, FRONT - 0.55, M.plinth);
  // horný nosník nad dverami a strecha
  rbox(kryt, -23.6, 15.6, OPY1, TOP, FRONT - 0.9, FRONT - 0.2, M.white, 0.12);
  box(kryt, -23.6, 15.6, TOP - 0.2, TOP, BACK, FRONT - 0.9, M.white);
  box(kryt, OP0 + 1.0, OP1 - 1.0, OPY1 - 0.4, OPY1 - 0.2, FRONT - 0.95, FRONT - 0.88, M.darkGrey); // vodiaca lišta dverí
  // pevné plochy po stranách otvoru (za otvorenými krídlami)
  box(kryt, -23.6, OP0, OPY0, OPY1, FRONT - 0.75, FRONT - 0.6, M.white);
  box(kryt, OP1, 15.6, OPY0, OPY1, FRONT - 0.75, FRONT - 0.6, M.white);
  // pravá vysoká skriňa (zásobník nástrojov) s policou
  rbox(kryt, 15.6, R1, 1.25, TOP + 0.6, BACK, FRONT + 0.4, M.white, 0.25);
  box(kryt, 15.9, 16.05, 2, TOP, FRONT + 0.38, FRONT + 0.46, M.whiteGrey);
  rbox(kryt, R1 - 0.4, R1 + 2.6, 13.6, 14.2, -2.2, 3.4, M.white, 0.1); // odkladacia polica
  rbox(kryt, R1 - 0.2, R1 + 0.6, 10.4, 13.6, -1.2, 2.4, M.whiteGrey, 0.08);
  // okno zásobníka
  box(kryt, 18.2, 23.2, 14.5, 21.5, FRONT + 0.36, FRONT + 0.42, M.glass);
  // vnútorné steny pracovného priestoru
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
  // šikmé kryty lôžka a dopravník triesok pozdĺž zadnej steny
  const slope = add(kryt, new THREE.BoxGeometry(OP1 - OP0 + 7, 0.12, 3.4), M.steelInt, (OP0 + OP1) / 2 + 2, 8.6, -5.2);
  slope.rotation.x = 0.55;
  box(kryt, OP0 - 2.2, OP1 + 6, OPY0, OPY0 + 0.18, -1.2, 2.6, M.steelInt);
  box(kryt, OP0 - 1.6, OP1 + 6, 8.7, 9.2, -3.4, -2.2, M.ways); // vedenie osi W (spodné)
  // strop a osvetlenie pracovného priestoru
  for (let i = 0; i < 3; i++) box(kryt, -13 + i * 8, -9 + i * 8, OPY1 - 0.6, OPY1 - 0.45, -3, -1.5, M.lampLight);
  // dopravník triesok vzadu vpravo a nádrž emulzie
  rbox(kryt, 14.5, 22.0, 1.25, 6.5, BACK - 3.2, BACK + 0.1, M.whiteGrey, 0.08);
  const conv = add(kryt, new THREE.BoxGeometry(2.0, 0.6, 6.0), M.darkGrey, 22.3, 7.6, BACK - 1.4);
  conv.rotation.z = 0.5;
  box(kryt, 23.2, 25.4, 1.25, 3.5, BACK - 3.0, BACK - 0.2, M.plinth); // vozík na triesky
  // signálny stĺpik
  const sig = sub(kryt);
  sig.position.set(-29.2, TOP - 1.6, 3.6);
  cylY(sig, 0.14, 0.14, 0, 0.6, 0, 0, M.steelDark, 12);
  const lamps = [M.sigRed, M.sigYellow, M.sigGreen].map((m, i) =>
    cylY(sig, 0.22, 0.22, 0.6 + i * 0.42, 0.98 + i * 0.42, 0, 0, m, 18),
  );

  // ---------- dvojité posuvné dvere (dve krídla na každej strane) ----------
  const doorTex = (w, h) =>
    canvasTex(256, 512, (g, W, H) => {
      const gr = g.createLinearGradient(0, 0, 0, H);
      gr.addColorStop(0, MAZAK_ORANGE);
      gr.addColorStop(0.3, '#d9471a');
      gr.addColorStop(0.58, '#3a1a10');
      gr.addColorStop(0.72, '#141414');
      gr.addColorStop(1, '#5e6266');
      g.fillStyle = gr;
      g.fillRect(0, 0, W, H);
    });
  const dvere = grp('dvere');
  const leafW = (OP1 - OP0) / 4;
  const leafH = OPY1 - OPY0 - 0.3;
  const leaf = (label) => {
    const g = sub(dvere);
    const s = new THREE.Shape();
    s.moveTo(0, 0);
    s.lineTo(leafW, 0);
    s.lineTo(leafW, leafH);
    s.lineTo(0, leafH);
    s.closePath();
    const wx0 = leafW * 0.3,
      wx1 = leafW * 0.7,
      wy0 = leafH * 0.2,
      wy1 = leafH * 0.55;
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
      roughness: 0.42,
      metalness: 0.15,
    });
    add(g, geo, mat, -leafW / 2, 0, 0);
    // biely rám okna a sklo
    const fr = 0.14;
    box(g, wx0 - leafW / 2 - fr, wx1 - leafW / 2 + fr, wy0 - fr, wy0, 0.12, 0.17, M.white);
    box(g, wx0 - leafW / 2 - fr, wx1 - leafW / 2 + fr, wy1, wy1 + fr, 0.12, 0.17, M.white);
    box(g, wx0 - leafW / 2 - fr, wx0 - leafW / 2, wy0, wy1, 0.12, 0.17, M.white);
    box(g, wx1 - leafW / 2, wx1 - leafW / 2 + fr, wy0, wy1, 0.12, 0.17, M.white);
    const gl = box(g, wx0 - leafW / 2, wx1 - leafW / 2, wy0, wy1, 0.04, 0.08, M.glass);
    gl.castShadow = false;
    box(g, -leafW / 2, -leafW / 2 + 0.08, 0.2, leafH - 0.2, 0.12, 0.16, M.darkGrey); // tesnenie hrany
    if (label)
      decal(g, leafW * 0.62, 0.62, text(label, '#f2f2f2', { size: 0.5, font: '600' }), 0, leafH * 0.74, 0.13, 0, 512);
    return g;
  };
  // [krídlo, zatvorená poloha x (stred), otvorená poloha x, z]
  const leaves = [
    [leaf(null), OP0 + leafW * 0.5, -23.6 + leafW * 0.5 + 0.05, FRONT - 0.32],
    [leaf(null), OP0 + leafW * 1.5, -23.6 + leafW * 0.5 + 0.05, FRONT - 0.12],
    [leaf(null), OP0 + leafW * 2.5, 15.6 - leafW * 0.5 - 0.05, FRONT - 0.12],
    [leaf('INTEGREX e-500H-S'), OP0 + leafW * 3.5, 15.6 - leafW * 0.5 - 0.05, FRONT - 0.32],
  ];
  leaves.forEach(([g, xc, , z]) => g.position.set(xc, OPY0 + 0.15, z));
  // rukoväte na vnútorných krídlach
  [leaves[1][0], leaves[2][0]].forEach((g, i) => {
    cylY(g, 0.07, 0.07, leafH * 0.3, leafH * 0.6, (i ? -1 : 1) * (leafW / 2 - 0.35), 0.38, M.steelDark, 10);
    box(
      g,
      (i ? -1 : 1) * (leafW / 2 - 0.35) - 0.04,
      (i ? -1 : 1) * (leafW / 2 - 0.35) + 0.04,
      leafH * 0.32,
      leafH * 0.34,
      0.12,
      0.38,
      M.steelDark,
    );
    hitProxy(g, 0.55, (i ? -1 : 1) * (leafW / 2 - 0.35), leafH * 0.45, 0.4);
  });
  const setDoor = (u) =>
    leaves.forEach(([g, xc, xo]) => {
      g.position.x = xc + (xo - xc) * u;
    });

  // ---------- hlavné vreteno SP1 ----------
  const sp1 = grp('sp1');
  rbox(sp1, -23.4, X0 - 1.6, OPY0, 17.2, -7.4, FRONT - 0.8, M.white, 0.3); // vretenník
  cylX(sp1, 2.3, 2.3, X0 - 1.7, X0 - 1.35, AX, 0, M.whiteGrey, 40);
  const chuck1 = sub(sp1);
  chuck1.position.set(X0, AX, 0);
  const jaws1 = buildChuck(chuck1, -1);
  // ---------- druhé vreteno SP2 (os W) ----------
  const sp2 = grp('sp2');
  const sp2Car = sub(sp2); // posúva sa po osi W, lokálne x = čelo skľučovadla
  rbox(sp2Car, 1.6, 9.0, OPY0 + 0.2, 15.6, -4.2, 4.0, M.white, 0.3);
  box(sp2Car, 1.4, 9.2, OPY0 + 0.2, OPY0 + 0.7, -4.4, 4.2, M.whiteGrey);
  cylX(sp2Car, 2.3, 2.3, 1.35, 1.7, AX, 0, M.whiteGrey, 40);
  decal(sp2Car, 2.4, 0.5, text('2nd SPINDLE', '#7a7f84', { size: 0.5 }), 5.3, 14.5, 4.02);
  const chuck2 = sub(sp2Car);
  chuck2.position.set(0, AX, 0);
  const jaws2 = buildChuck(chuck2, 1);

  function buildChuck(g, side) {
    // side −1: skľučovadlo za čelom (SP1, telo v −x), +1: SP2 (telo v +x)
    const spin = sub(g);
    const R = 1.905;
    cylX(spin, R, R, side < 0 ? -1.3 : 0, side < 0 ? 0 : 1.3, 0, 0, M.chuck, 48);
    cylX(spin, R * 0.82, R * 0.82, side < 0 ? -0.02 : -0.02, 0.02, 0, 0, M.steelDark, 40);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.5;
      cylX(spin, 0.09, 0.09, -0.04, 0.04, Math.cos(a) * 1.55, Math.sin(a) * 1.55, M.steelDark, 10);
    }
    const jaws = [];
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      const jg = sub(spin);
      jg.rotation.x = a;
      const j = sub(jg);
      box(j, side < 0 ? 0 : -0.7, side < 0 ? 0.7 : 0, 0, 0.55, -0.32, 0.32, M.jaw);
      box(j, side < 0 ? 0 : -0.35, side < 0 ? 0.35 : 0, 0.55, 0.85, -0.26, 0.26, M.jaw);
      box(j, side < 0 ? -0.05 : -0.9, side < 0 ? 0.9 : 0.05, -0.04, 0.02, -0.34, 0.34, M.steelDark);
      jaws.push(j);
    }
    return { spin, jaws, set: (r) => jaws.forEach((j) => (j.position.y = r)) };
  }

  // ---------- frézovacia hlava s osou B (stĺp Z, saně Y, rameno X) ----------
  const hlava = grp('hlava');
  const colZ = sub(hlava); // posúva sa po x (Zm)
  box(colZ, -2.4, 2.4, OPY1 - 0.6, OPY1 + 1.2, -9.8, -6.9, M.darkGrey); // vrchné saně na zadnej stene
  box(colZ, -2.0, 2.0, 9.6, OPY1 - 0.6, -9.6, -7.7, M.steelInt);
  const ySlide = sub(colZ); // posúva sa po z
  rbox(ySlide, -1.7, 1.7, 10.2, OPY1 - 0.9, -7.7, -5.6, M.ramGrey, 0.08);
  const ram = sub(ySlide); // posúva sa po y (os X)
  rbox(ram, -1.15, 1.15, 0, 9.5, -5.9, -2.4, M.ramGrey, 0.1);
  box(ram, -1.2, 1.2, 0, 0.3, -6.0, -2.3, M.darkGrey);
  const bHead = sub(ram); // otáča sa okolo z (os B); počiatok = os B
  bHead.position.set(0, 0, 0);
  cylZ(bHead, 1.55, 1.55, -2.5, 0.75, 0, 0, M.white, 48);
  cylZ(bHead, 1.25, 1.25, 0.75, 0.95, 0, 0, M.whiteGrey, 40);
  rbox(bHead, -1.05, 1.05, -1.6, 0.4, -1.2, 1.0, M.white, 0.25);
  cylY(bHead, 0.95, 0.75, -2.35, -1.1, 0, 0, M.white, 36);
  cylY(bHead, 0.62, 0.62, -2.5, -2.35, 0, 0, M.chuck, 32); // čelo vretena
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.6;
    ball(bHead, 0.07, Math.cos(a) * 0.82, -2.0, Math.sin(a) * 0.82);
  }
  function ball(p, r, x, y, z) {
    return add(p, new THREE.SphereGeometry(r, 10, 8), M.steelDark, x, y, z);
  }
  // dýzy chladenia
  const nozzles = [];
  for (const s of [-1, 1]) {
    const n = sub(bHead);
    n.position.set(s * 0.72, -2.4, 0.5);
    cylY(n, 0.045, 0.045, -0.35, 0, 0, 0, M.coolTube, 8);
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

  // nástroj podľa typu (os nástroja = lokálne −y)
  let toolObj = null;
  const toolMats = { holder: M.steelDark, body: M.chuck, insert: M.insert, carbide: M.carbide };
  const setTool = (T) => {
    if (toolObj) {
      toolMount.remove(toolObj);
      toolObj.traverse((o) => o.geometry?.dispose?.());
    }
    toolObj = null;
    if (!T) return;
    const g = new THREE.Group();
    const L = T.len / 100;
    cylY(g, 0.5, 0.5, -0.45, 0, 0, 0, toolMats.holder, 24); // upínač (kužeľ)
    if (T.kind === 'turn') {
      box(g, -0.22, 0.22, -L + 0.25, -0.45, -0.22, 0.22, toolMats.holder);
      const ins = add(g, new THREE.BoxGeometry(0.22, 0.04, 0.22), toolMats.insert, 0, -L + 0.02, 0);
      ins.rotation.y = Math.PI / 4;
      box(g, -0.16, 0.16, -L + 0.04, -L + 0.3, -0.16, 0.16, toolMats.body);
    } else {
      cylY(g, 0.32, 0.32, -L * 0.55, -0.45, 0, 0, toolMats.holder, 20);
      const r = T.d / 200;
      cylY(g, r, r, -L + (T.kind === 'drill' ? r * 0.6 : 0), -L * 0.55, 0, 0, toolMats.carbide, 20);
      if (T.kind === 'drill')
        add(g, new THREE.ConeGeometry(r, r * 0.6, 20).rotateX(Math.PI), toolMats.carbide, 0, -L + r * 0.3, 0);
    }
    g.traverse((o) => (o.userData.noMerge = true));
    toolMount.add(g);
    toolObj = g;
  };

  // ---------- zásobník nástrojov v pravej skrini ----------
  const atc = grp('zasobnik');
  const drum = sub(atc);
  drum.position.set(20.7, 18.0, 2.8);
  cylZ(drum, 2.6, 2.6, -0.4, 0.2, 0, 0, M.darkGrey, 40);
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * Math.PI * 2;
    cylZ(drum, 0.32, 0.32, 0.2, 0.75, Math.cos(a) * 2.25, Math.sin(a) * 2.25, i % 4 ? M.steelDark : M.chuck, 14);
  }

  // ---------- ovládací panel MAZATROL SmoothAi na stojane ----------
  const panelG = grp('panel');
  const pnl = sub(panelG);
  pnl.position.set(6.6, 0, FRONT + 2.1);
  cylY(pnl, 0.22, 0.22, 0, 9.2, 0, 0, M.darkGrey, 16);
  box(pnl, -0.9, 0.9, 0, 0.12, -0.9, 0.9, M.plinth);
  box(pnl, -0.15, 0.15, 8.6, 9.4, -2.2, 0, M.darkGrey); // rameno ku kapotáži
  const head = sub(pnl);
  head.position.set(0, 9.2, 0);
  head.rotation.y = -0.18;
  rbox(head, -2.0, 2.0, 0, 7.4, -0.45, 0.25, M.panelBody, 0.12);
  box(head, -2.0, 2.0, 7.1, 7.4, -0.44, 0.27, M.orangeTrim);
  // displej (na výšku) a horný malý monitor
  const display = add(
    head,
    new THREE.PlaneGeometry(3.3, 4.4),
    new THREE.MeshBasicMaterial({ color: 0x0b0f14, toneMapped: false }),
    0,
    4.5,
    0.27,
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
  for (let i = 0; i < 8; i++) box(head, -1.6 + i * 0.38, -1.34 + i * 0.38, 0.85, 1.1, 0.24, 0.3, M.keyGrey);
  for (let i = 0; i < 8; i++) box(head, -1.6 + i * 0.38, -1.34 + i * 0.38, 0.45, 0.7, 0.24, 0.3, M.keyGrey);
  // núdzový STOP
  const estopG = sub(head);
  estopG.position.set(1.45, 1.55, 0.25);
  cylZ(estopG, 0.36, 0.36, -0.02, 0.06, 0, 0, M.sigYellow, 24);
  const estop = sub(estopG);
  cylZ(estop, 0.16, 0.16, 0.06, 0.18, 0, 0, M.red, 18);
  cylZ(estop, 0.3, 0.27, 0.18, 0.34, 0, 0, M.red, 24);
  hitProxy(estopG, 0.4, 0, 0, 0.2);
  // ručné koliesko (MPG) a override
  const knob = sub(head);
  knob.position.set(-1.35, 2.35, 0.25);
  cylZ(knob, 0.3, 0.3, 0, 0.16, 0, 0, M.black, 24);
  box(knob, -0.03, 0.03, 0.1, 0.27, 0.16, 0.19, M.white);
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
