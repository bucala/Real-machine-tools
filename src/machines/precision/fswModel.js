// 3D model bunky KUKA cell4_FSW (jeden robot KR 300 R2800-2 MT, dva stoly) podľa dodaných obrázkov a listu výrobcu:
// pôdorys 5 600 × 4 600 mm, výška 3 500 mm, rolovacie dvere, oplotenie, KR C5 triplecab, konzola s IPC a panel HMI.
// Mierka 1 = 100 mm; rozmery neuvedené v podkladoch sú odčítané z obrázkov. Nápisy sú vlastná jednoduchá kresba.
import * as THREE from 'three';
import { PARTS, SHOULDER } from './fswProcess';
import { HOME_Q, ROBOT, TABLES, TOP } from './fswRobot';
import { boltCircle, louvres, makeDecal, textDraw } from './precisionDetail';

export const FSW_PX = [1280, 720];
const DOOR = { z: 8.8, w: 9.1, h: 33 }; // rolovacie dvere v súradniciach stola: vzdialenosť, polovica šírky, výška
const FENCE = 20.5;

const warnTri = (g, w, h) => {
  g.clearRect(0, 0, w, h);
  g.fillStyle = '#f2c40f';
  g.strokeStyle = '#17191b';
  g.lineWidth = w * 0.06;
  g.lineJoin = 'round';
  g.beginPath();
  g.moveTo(w / 2, h * 0.1);
  g.lineTo(w * 0.92, h * 0.88);
  g.lineTo(w * 0.08, h * 0.88);
  g.closePath();
  g.fill();
  g.stroke();
  g.fillStyle = '#17191b';
  g.beginPath();
  [
    [0.56, 0.34],
    [0.4, 0.6],
    [0.5, 0.6],
    [0.44, 0.8],
    [0.62, 0.52],
    [0.52, 0.52],
  ].forEach(([x, y], i) => (i ? g.lineTo(x * w, y * h) : g.moveTo(x * w, y * h)));
  g.fill();
};

export function buildFsw({ kit, det, M, grp }) {
  const { add, box, cylX, cylY, cylZ, rod, hitProxy } = kit,
    { rbox, cable } = det;
  const v = (x, y, z) => new THREE.Vector3(x, y, z);
  const decal = makeDecal(add);
  const at = (p, x, y, z, ry = 0) => {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = ry;
    p.add(g);
    return g;
  };
  const word = (p, w, x, y, z, ry, color = '#e8590c', rx = 0) =>
    decal(p, w, w * 0.28, textDraw('KUKA', color, { size: 0.95, family: 'Arial Black, Arial' }), x, y, z, ry, 256, rx);
  // tvar v rovine zy vytiahnutý pozdĺž x od x0 po x1
  const slab = (p, pts, x0, x1, mat, bevel = 0.14) => {
    const sh = new THREE.Shape();
    pts(sh);
    const g = new THREE.ExtrudeGeometry(sh, {
      depth: x1 - x0 - 2 * bevel,
      bevelEnabled: true,
      bevelSize: bevel,
      bevelThickness: bevel,
      bevelSegments: 3,
      curveSegments: 20,
    });
    g.rotateY(-Math.PI / 2);
    return add(p, g, mat, x1 - bevel, 0, 0);
  };

  // ---------- robot ----------
  const robot = grp('robot');
  cylY(robot, 6.6, 6.6, 0, 0.3, 0, 0, M.steel, 72);
  boltCircle(kit, robot, 'y', 24, 6.1, [0, 0], 0.3, 0.14, 0.12, M.screw);
  cylY(robot, 4.6, 4.3, 0.3, 1.1, 0, 0, M.black, 48);
  cylY(robot, 3.5, 3.3, 1.1, 4, 0, 0, M.black, 48);
  for (let i = 0; i < 8; i++) {
    const g = at(robot, 0, 0, 0, (i / 8) * Math.PI * 2 + 0.2);
    rbox(g, 3, 4.7, 0.3, 2.3, -0.3, 0.3, M.black, 0.08);
    cylY(g, 0.2, 0.2, 0.9, 1.35, 4.1, 0.55, M.screw, 6);
  }
  rbox(robot, -1.6, 1.6, 0.6, 3.4, -5.4, -3, M.black, 0.15); // pripojenie káblov
  for (const x of [-0.9, 0, 0.9]) cylZ(robot, 0.34, 0.34, -5.9, -5.4, x, 2.1, M.steelDark, 16);

  const col = new THREE.Group(); // A1
  col.name = 'A1';
  robot.add(col);
  const { H, off, L2, L3, flange, tool } = ROBOT;
  cylY(col, 3.7, 3.7, 4.05, 5.1, 0, 0, M.orange, 64);
  slab(
    col,
    (s) => {
      s.moveTo(-6, 5.1);
      s.lineTo(4.6, 5.1);
      s.quadraticCurveTo(6.4, 5.4, 6.6, 7.2);
      s.lineTo(5.5, 8.2);
      s.lineTo(1.4, 8.2);
      s.quadraticCurveTo(-0.4, 7.8, -2.4, 7.7);
      s.lineTo(-6, 7.7);
      s.quadraticCurveTo(-6.9, 6.4, -6, 5.1);
    },
    -2.9,
    2.9,
    M.orange,
    0.25,
  );
  for (const [a, b] of [
    [-3.2, -2.1],
    [2.1, 3.2],
  ])
    slab(
      col,
      (s) => {
        s.moveTo(1.2, 5.6);
        s.lineTo(6.2, 5.6);
        s.lineTo(off + 2.35, H - 0.6);
        s.absarc(off, H, 2.4, -0.25, Math.PI * 0.86, false);
        s.quadraticCurveTo(1.9, 9.6, 1.2, 5.6);
      },
      a,
      b,
      M.orange,
      0.12,
    );
  for (const sx of [-1, 1]) {
    cylX(col, 1.55, 1.55, sx > 0 ? 3.2 : -3.5, sx > 0 ? 3.5 : -3.2, H, off, M.black, 40);
    boltCircle(kit, col, 'x', 10, 1.2, [H, off], sx > 0 ? 3.5 : -3.56, 0.1, 0.06, M.screw);
  }
  // motory A1 a A2, kompenzátor
  for (const [x, z] of [
    [-1.5, -4],
    [1.5, -4],
  ]) {
    cylY(col, 0.95, 0.95, 7.7, 10.1, x, z, M.black, 28);
    cylY(col, 0.72, 0.6, 10.1, 10.45, x, z, M.black, 28);
    rbox(col, x - 0.35, x + 0.35, 9, 9.7, z - 1.35, z - 0.8, M.black, 0.08);
  }
  cylX(col, 0.95, 0.95, 3.5, 5.6, H, off, M.black, 28);
  cylX(col, 0.7, 0.6, 5.6, 5.95, H, off, M.black, 28);
  rod(col, v(-3.8, 6.4, -4.6), v(-3.8, 8.6, 1.6), 0.62, M.black, 20);
  rod(col, v(-3.8, 8.6, 1.6), v(-3.8, 9.7, 4), 0.22, M.chrome, 16);
  word(col, 2.2, 2.93, 6.5, -4, Math.PI / 2, '#1b1d1f');

  const arm = new THREE.Group(); // A2, rameno smeruje v osi +y
  arm.name = 'A2';
  arm.position.set(0, H, off);
  col.add(arm);
  const link = (s, r0, r1, l, back) => {
    s.moveTo(r0, 0);
    s.quadraticCurveTo(r0 * 0.72, l * 0.45, r1, l);
    s.absarc(0, l, r1, 0, Math.PI, false);
    s.quadraticCurveTo(-back, l * 0.5, -r0, 0);
    s.absarc(0, 0, r0, Math.PI, Math.PI * 2, false);
  };
  slab(arm, (s) => link(s, 2.3, 1.95, L2, 2.5), -1.95, 1.95, M.orange, 0.32);
  for (const sx of [-1, 1]) {
    // prelis na boku ramena
    const m = slab(arm, (s) => link(s, 1.3, 1, L2 - 4.4, 1.5), -0.1, 0.1, M.orangeDark, 0.03);
    m.position.set(sx * 1.98 + 0.07, 2.3, 0);
  }
  cylX(arm, 1.5, 1.5, 1.95, 2.35, L2, 0, M.black, 36);
  cylX(arm, 1.05, 1.05, -4.4, -1.95, L2, 0, M.black, 28);
  cylX(arm, 0.75, 0.6, -4.75, -4.4, L2, 0, M.black, 28);
  for (const y of [3.4, 8.2]) {
    rbox(arm, 1.9, 2.7, y - 0.35, y + 0.35, -1.35, -0.4, M.black, 0.1); // držiak hadíc
    cylY(arm, 0.6, 0.6, y - 0.25, y + 0.25, 2.75, -0.9, M.black, 24);
  }

  const fore = new THREE.Group(); // A3, predlaktie smeruje v osi +z
  fore.name = 'A3';
  fore.position.set(0, L2, 0);
  arm.add(fore);
  slab(
    fore,
    (s) => {
      s.moveTo(-3.2, -1.2);
      s.quadraticCurveTo(-1.6, -2.3, 0.8, -1.9);
      s.quadraticCurveTo(2.6, -1.5, 3.4, -1.35);
      s.lineTo(3.4, 1.45);
      s.lineTo(1, 1.95);
      s.lineTo(-3.2, 1.85);
      s.closePath();
    },
    -1.75,
    1.75,
    M.orange,
    0.3,
  );
  rbox(fore, -1.55, 1.55, -1.35, 1.7, -6, -3.3, M.black, 0.25);
  rbox(fore, -1.75, 1.75, -1.7, 2, -7.2, -6, M.black, 0.35);
  for (const [x, y] of [
    [-0.75, 0.85],
    [0.75, 0.85],
    [0, -0.55],
  ])
    cylZ(fore, 0.55, 0.5, -7.65, -7.2, x, y, M.black, 24);
  cylZ(fore, 1.42, 1.38, 3.3, 5.6, 0, 0, M.black, 40);
  for (const z of [3.7, 5.3]) cylZ(fore, 1.47, 1.47, z - 0.07, z + 0.07, 0, 0, M.steelDark, 40);
  for (const sx of [-1, 1]) word(fore, 2.7, sx * 1.77, 0.25, 0.4, (sx * Math.PI) / 2, '#1b1d1f');
  // zväzok hadíc na predlaktí
  const PACK = 2.95;
  for (const z of [-2.2, 1.6]) {
    rbox(fore, -0.3, 0.3, 1.8, PACK - 0.2, z - 0.25, z + 0.25, M.black, 0.06);
    cylZ(fore, 0.68, 0.68, z - 0.3, z + 0.3, 0, PACK, M.black, 24);
  }
  cylZ(fore, 0.5, 0.5, -3.2, 3.6, 0, PACK, M.cable, 24);
  word(fore, 1.6, 0, PACK + 0.02 + 0.5, -0.3, Math.PI / 2, '#e8590c', -Math.PI / 2);

  const wrist = new THREE.Group(); // A4 okolo osi +z
  wrist.name = 'A4';
  fore.add(wrist);
  cylZ(wrist, 1.4, 1.35, 5.6, 7.6, 0, 0, M.orange, 40);
  for (const sx of [-1, 1]) {
    rbox(wrist, sx > 0 ? 0.95 : -1.5, sx > 0 ? 1.5 : -0.95, -1.15, 1.15, 7.2, L3 + 0.2, M.orange, 0.2);
    cylX(wrist, 1.15, 1.15, sx > 0 ? 0.95 : -1.5, sx > 0 ? 1.5 : -0.95, 0, L3, M.orange, 36);
    cylX(wrist, 0.85, 0.8, sx > 0 ? 1.5 : -1.62, sx > 0 ? 1.62 : -1.5, 0, L3, M.black, 32);
  }
  const hand = new THREE.Group(); // A5, príruba smeruje v osi +z
  hand.name = 'A5';
  hand.position.set(0, 0, L3);
  wrist.add(hand);
  add(hand, new THREE.SphereGeometry(1.12, 32, 20), M.orange);
  cylZ(hand, 0.93, 1.2, 0, 2.15, 0, 0, M.orange, 40);
  cylZ(hand, 1.25, 1.25, 2.15, flange, 0, 0, M.steel, 40);

  // ---------- hlava FSW ----------
  const head = grp('hlava', hand);
  const TIP = flange + tool;
  cylZ(head, 1.65, 1.65, flange, flange + 0.35, 0, 0, M.black, 48);
  boltCircle(kit, head, 'z', 12, 1.45, [0, 0], flange + 0.35, 0.08, 0.07, M.screw);
  cylZ(head, 1.4, 1.4, flange + 0.35, 6.3, 0, 0, M.spindle, 48);
  cylZ(head, 1.4, 1.05, 6.3, 6.9, 0, 0, M.spindle, 48);
  for (const z of [3.9, 5.7]) cylZ(head, 1.44, 1.44, z - 0.06, z + 0.06, 0, 0, M.steelDark, 48);
  cylZ(head, 0.98, 0.98, 6.9, 7.1, 0, 0, M.steel, 40);
  rbox(head, -0.6, 0.6, 1.3, 2.1, 3.6, 5.4, M.black, 0.12); // motor vretena s konektormi
  for (const [i, x] of [-0.35, 0, 0.35].entries())
    cable(
      head,
      [v(x, 1.7, 3.7), v(x * 1.6, 2.5, 3.1), v(x * 1.8, 2.4, 1.6), v(x, 1.6, 0.4)],
      0.09,
      i % 2 ? M.blue : M.cable,
    );
  // laserový snímač polohy spoja
  rbox(head, -0.4, 0.4, -2.05, -1.3, 5.2, 6.6, M.steelDark, 0.08);
  box(head, -0.25, 0.25, -1.85, -1.5, 6.6, 6.63, M.glass);
  const spin = new THREE.Group();
  spin.name = 'fsw-tool';
  head.add(spin);
  cylZ(spin, 0.72, 0.72, 7.1, 7.9, 0, 0, M.steel, 32);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    cylZ(spin, 0.11, 0.11, 7.2, 7.8, Math.cos(a) * 0.68, Math.sin(a) * 0.68, M.black, 10);
  }
  cylZ(spin, 0.5, 0.32, 7.9, 8.6, 0, 0, M.steelDark, 32);
  // jednotkové tvary nástroja; veľkosť podľa ramena a hrotu
  const unitCyl = (p, r0, r1, m, seg = 32) => {
    const o = cylZ(p, r0, r1, 0, 1, 0, 0, m, seg);
    o.geometry.translate(0, 0, 0.5);
    o.position.set(0, 0, 0);
    o.userData.noMerge = true;
    return o;
  };
  const shoulder = unitCyl(spin, 1.5, 1, M.toolSteel),
    pin = unitCyl(spin, 1, 0.72, M.toolSteel, 20),
    flat = box(spin, -0.5, 0.5, -0.03, 0.03, 0, 1, M.black); // rysky, na ktorých vidno otáčanie
  flat.geometry.translate(0, 0, 0.5);
  flat.userData.noMerge = true;
  flat.position.set(0, 0, 0);
  const statS = unitCyl(head, 2.4, 1, M.steel);
  const setTool = (p) => {
    const r = SHOULDER[p.pin] / 200,
      stat = p.kind === 'stat',
      z0 = 8.6;
    shoulder.scale.set(r * (stat ? 0.55 : 1), r * (stat ? 0.55 : 1), TIP - z0);
    shoulder.position.z = z0;
    pin.scale.set(r * 0.34, r * 0.34, p.pin / 100);
    pin.position.z = TIP;
    flat.scale.set(r * 2.6, 0.4, TIP - z0 - 0.04);
    flat.position.z = z0;
    flat.visible = !stat;
    statS.visible = stat;
    statS.scale.set(r, r, TIP - z0);
    statS.position.z = z0;
  };
  // čiara lasera na diele
  const laser = new THREE.Mesh(
    new THREE.PlaneGeometry(0.5, 0.012),
    new THREE.MeshBasicMaterial({ color: 0xff2a1c, toneMapped: false }),
  );
  const fan = new THREE.Mesh(
    new THREE.BufferGeometry(),
    new THREE.MeshBasicMaterial({
      color: 0xff2a1c,
      transparent: true,
      opacity: 0.16,
      side: THREE.DoubleSide,
      depthWrite: false,
      toneMapped: false,
    }),
  );
  fan.geometry.setAttribute(
    'position',
    new THREE.BufferAttribute(new Float32Array([0, -1.7, 6.65, -0.25, 0, TIP + 0.6, 0.25, 0, TIP + 0.6]), 3),
  );
  laser.position.set(0, 0, TIP + 0.597);
  laser.rotation.y = Math.PI;
  for (const o of [laser, fan]) {
    o.userData.noMerge = o.userData.excludeFromExport = true;
    o.raycast = () => {};
    o.visible = false;
    head.add(o);
  }

  // pohyblivé hadice medzi osami: body sa berú zo skupín robota
  const hoses = [
    [
      0.52,
      () => [
        [robot, 1.2, 3, -4.8],
        [col, 3.4, 5.4, -3],
        [col, 4.2, 7.4, 0.8],
        [arm, 3, 1.6, -1.4],
        [arm, 2.75, 3.4, -0.9],
      ],
    ],
    [
      0.52,
      () => [
        [arm, 2.75, 3.4, -0.9],
        [arm, 2.75, 5.8, -0.9],
        [arm, 2.75, 8.2, -0.9],
      ],
    ],
    [
      0.52,
      () => [
        [arm, 2.75, 8.2, -0.9],
        [arm, 2.75, 10.4, -1.6],
        [fore, 2.3, 0.6, -5.4],
        [fore, 1.2, 4, -6.6],
        [fore, 0, 4.1, -4.9],
        [fore, 0, PACK, -3],
      ],
    ],
    [
      0.46,
      () => [
        [fore, 0, PACK, 3.4],
        [fore, 0, PACK + 0.25, 5.6],
        [wrist, 0, 3, L3 - 1.6],
        [hand, 0, 2.7, 0.6],
        [hand, 0, 2.3, 2.6],
        [hand, 0, 1.75, 3.7],
      ],
    ],
  ].map(([r, pts]) => {
    const geo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([v(0, 0, 0), v(0, 1, 0)]), 36, r, 10);
    const m = new THREE.Mesh(geo, M.cable);
    m.castShadow = m.receiveShadow = true;
    m.userData.noMerge = true;
    m.frustumCulled = false;
    m.name = 'hose';
    robot.add(m);
    return { m, r, pts };
  });
  const updateHoses = () => {
    robot.updateWorldMatrix(true, true);
    const inv = robot.matrixWorld.clone().invert();
    for (const { m, r, pts } of hoses) {
      const c = new THREE.CatmullRomCurve3(
        pts().map(([g, x, y, z]) => v(x, y, z).applyMatrix4(g.matrixWorld).applyMatrix4(inv)),
        false,
        'centripetal',
      );
      const t = new THREE.TubeGeometry(c, 36, r, 10);
      for (const k of ['position', 'normal']) {
        m.geometry.attributes[k].copy(t.attributes[k]);
        m.geometry.attributes[k].needsUpdate = true;
      }
      t.dispose();
    }
  };
  let lastQ = null;
  const setPose = (q) => {
    if (lastQ && q.every((a, i) => Math.abs(a - lastQ[i]) < 1e-7)) return;
    lastQ = [...q];
    col.rotation.y = q[0];
    arm.rotation.x = q[1];
    fore.rotation.x = -q[2] - q[1];
    wrist.rotation.z = q[3];
    hand.rotation.x = q[4];
    updateHoses();
  };

  // ---------- stoly, dvere a obrobky ----------
  const stoly = grp('stoly'),
    dvere = grp('dvere'),
    work = grp('obrobok');
  const seamRibbon = () => {
    const U = [-1, -0.92, -0.5, 0, 0.5, 0.92, 1],
      NP = U.length,
      MAX = 1300;
    const geo = new THREE.BufferGeometry();
    const at3 = (n, k) => new THREE.BufferAttribute(new Float32Array(MAX * NP * n), n).setUsage(k);
    const aPos = at3(3, THREE.DynamicDrawUsage),
      aNor = at3(3, THREE.DynamicDrawUsage),
      aFsw = at3(4, THREE.DynamicDrawUsage); // poloha pozdĺž, naprieč, teplota, chyba
    const aIdx = new THREE.BufferAttribute(new Uint32Array(MAX * (NP - 1) * 6), 1).setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute('position', aPos);
    geo.setAttribute('normal', aNor);
    geo.setAttribute('aFsw', aFsw);
    geo.setIndex(aIdx);
    geo.setDrawRange(0, 0);
    const uMap = { value: 0 },
      uTemp = { value: 0 };
    const mat = new THREE.MeshStandardMaterial({
      color: 0xc3c8cc,
      roughness: 0.34,
      metalness: 0.85,
      side: THREE.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    mat.onBeforeCompile = (s) => {
      s.uniforms.uMap = uMap;
      s.uniforms.uTemp = uTemp;
      s.vertexShader = s.vertexShader
        .replace('#include <common>', '#include <common>\nattribute vec4 aFsw;\nvarying vec4 vFsw;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvFsw = aFsw;');
      // oblúkové stopy ramena; teplotná mapa je falošná farba (hliník pri 500 °C viditeľne nežiari)
      s.fragmentShader = s.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>
          varying vec4 vFsw;
          uniform float uMap;
          uniform float uTemp;
          vec3 fswHeat(float t) {
            return clamp(vec3(1.5 * t * t + 0.9 * t, 1.6 * t * t * t, 0.42 * (1.0 - t) + 0.45 * sin(t * 4.2) + max(0.0, t - 0.85) * 3.0), 0.0, 1.0);
          }`,
        )
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
          float arc = vFsw.x + 4.0 * sqrt(max(0.0, 1.0 - vFsw.y * vFsw.y));
          float rip = 0.5 + 0.5 * sin(arc * 2.6);
          float edge = smoothstep(0.82, 0.98, abs(vFsw.y));
          diffuseColor.rgb *= (0.3 + 0.55 * rip) * (1.0 - 0.6 * edge);
          float bad = step(0.5, vFsw.w);
          float groove = bad * (1.0 - smoothstep(0.05, 0.3, abs(vFsw.y - 0.25)));
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.03), groove * step(vFsw.w, 1.5) * (0.45 + 0.45 * sin(vFsw.x * 0.9)));
          diffuseColor.rgb = mix(diffuseColor.rgb, bad > 0.5 ? vec3(0.95, 0.05, 0.03) : vec3(0.05, 0.6, 0.18), uMap * 0.85);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.0), uTemp);`,
        )
        .replace(
          '#include <emissivemap_fragment>',
          `#include <emissivemap_fragment>
          totalEmissiveRadiance += fswHeat(vFsw.z) * uTemp * 1.4;`,
        );
    };
    const mesh = new THREE.Mesh(geo, mat);
    mesh.frustumCulled = false;
    mesh.receiveShadow = true;
    mesh.name = 'fsw-seam';
    mesh.userData.noMerge = mesh.userData.excludeFromExport = true;
    mesh.raycast = () => {};
    let n = 0,
      lastSeam = -1,
      hot = 0;
    const flush = (a, from, to) => {
      a.clearUpdateRanges();
      a.addUpdateRange(from * a.itemSize, (to - from) * a.itemSize);
      a.needsUpdate = true;
    };
    return {
      mesh,
      setView: (map, temp) => {
        uMap.value = map ? 1 : 0;
        uTemp.value = temp ? 1 : 0;
      },
      count: () => n,
      clear() {
        n = hot = 0;
        lastSeam = -1;
        geo.setDrawRange(0, 0);
      },
      // nové vzorky procesu pribudnú za nástrojom, staré chladnú (ts = zrýchlenie simulácie)
      update(samples, dt) {
        const from = n;
        for (; n < Math.min(samples.length, MAX); n++) {
          const o = samples[n],
            flash = o.bad.includes('flash'),
            code = !o.bad.length ? 0 : o.bad.includes('tunnel') ? 1 : 2;
          for (let j = 0; j < NP; j++) {
            const u = U[j],
              i = n * NP + j,
              e = Math.abs(u) > 0.95,
              // dno stopy leží mierne pod povrchom, okraj je na úrovni dielu; výronok ho zdvihne
              h =
                (e
                  ? flash
                    ? 0.35 + 0.35 * Math.sin(n * 2.3 + j)
                    : 0
                  : flash && Math.abs(u) > 0.9
                    ? 0.5
                    : -o.d * 0.4) / 100;
            // naprieč: kolmica na smer dráhy v rovine stola
            const x = o.x - o.ty * u * (o.w / 2),
              y = o.y + o.tx * u * (o.w / 2);
            aPos.setXYZ(i, x / 100, h + 0.0045, -y / 100);
            aNor.setXYZ(i, 0, 1, 0);
            aFsw.setXYZW(i, o.s, u, 1, code);
          }
          const brk = o.i !== lastSeam || (n && Math.abs(o.s - samples[n - 1].s) > 14);
          lastSeam = o.i;
          for (let j = 0; j < NP - 1; j++) {
            const k = (n * (NP - 1) + j) * 6,
              a = (n - 1) * NP + j,
              b = n * NP + j;
            const f = !n || brk ? [0, 0, 0, 0, 0, 0] : [a, b, a + 1, b, b + 1, a + 1];
            aIdx.array.set(f, k);
          }
        }
        if (n > from) {
          flush(aPos, from * NP, n * NP);
          flush(aNor, from * NP, n * NP);
          flush(aIdx, from * (NP - 1) * 6, n * (NP - 1) * 6);
          geo.setDrawRange(0, n * (NP - 1) * 6);
        }
        const k = Math.exp(-dt * 0.55),
          start = hot;
        for (let i = start; i < n; i++) {
          const c = aFsw.getZ(i * NP),
            q = i >= from ? c : c * k < 0.02 ? 0 : c * k;
          if (q !== c) for (let j = 0; j < NP; j++) aFsw.setZ(i * NP + j, q);
          if (!q && i === hot) hot++;
        }
        if (n > start) flush(aFsw, start * NP, n * NP);
      },
    };
  };

  const buildPart = (id, g) => {
    // súradnice: x pozdĺž dverí, y nahor od hornej plochy, z k dverám
    const P = PARTS[id],
      [w, d] = P.size.map((q) => q / 200),
      h = P.h / 100;
    const joint = (pts) => {
      // škára spoja ako tenká tmavá čiara
      const n = pts.length,
        pos = new Float32Array(n * 6),
        idx = [];
      pts.forEach(([x, y, tx, ty], i) => {
        for (const s of [0, 1]) {
          const q = (s ? 1 : -1) * 0.45;
          pos.set([(x - ty * q) / 100, 0.002, -(y + tx * q) / 100], (i * 2 + s) * 3);
        }
        if (i) idx.push(i * 2 - 2, i * 2, i * 2 - 1, i * 2 - 1, i * 2, i * 2 + 1);
      });
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      geo.setIndex(idx);
      geo.computeVertexNormals();
      const m = new THREE.Mesh(geo, M.joint);
      m.userData.noMerge = m.userData.excludeFromExport = true;
      m.name = 'joint';
      g.add(m);
    };
    const pit = (x, z, r) => {
      const m = new THREE.Mesh(new THREE.CircleGeometry(r, 20), M.black);
      m.rotation.x = -Math.PI / 2;
      m.position.set(x, 0.003, z);
      m.userData.noMerge = m.userData.excludeFromExport = true;
      g.add(m);
    };
    if (id === 'chladic') {
      rbox(g, -w, w, -h, 0, -d, d, M.partA, 0.03);
      // veko: jemne odlišný odtieň, prelis a dve nátrubky na boku
      const sh = new THREE.Shape();
      const [a, b, r] = [1.5, 1, 0.3];
      sh.moveTo(-a + r, -b);
      sh.lineTo(a - r, -b);
      sh.absarc(a - r, -b + r, r, -Math.PI / 2, 0, false);
      sh.absarc(a - r, b - r, r, 0, Math.PI / 2, false);
      sh.absarc(-a + r, b - r, r, Math.PI / 2, Math.PI, false);
      sh.absarc(-a + r, -b + r, r, Math.PI, Math.PI * 1.5, false);
      const lid = new THREE.Mesh(new THREE.ShapeGeometry(sh, 10), M.partB);
      lid.rotation.x = -Math.PI / 2;
      lid.position.y = 0.0012;
      lid.receiveShadow = true;
      lid.userData.noMerge = true;
      g.add(lid);
      for (const x of [-0.9, -0.3, 0.3, 0.9]) rbox(g, x - 0.2, x + 0.2, -0.01, 0.02, -0.62, 0.62, M.partB, 0.01);
      for (const x of [-1.74, 1.74]) for (const z of [-1.24, 1.24]) pit(x, z, 0.055);
      for (const x of [-0.8, 0.8]) {
        cylZ(g, 0.12, 0.12, d, d + 0.3, x, -h / 2, M.steel, 20);
        cylZ(g, 0.15, 0.15, d + 0.2, d + 0.26, x, -h / 2, M.steel, 20);
      }
      const pts = [];
      for (let s = 0; s <= P.seams[0].len; s += 4) {
        const q = P.seams[0].at(s);
        if (q[1] >= -100.01) pts.push(q);
      }
      joint(pts);
    } else if (id === 'vana') {
      for (let i = 0; i < 4; i++) {
        const z0 = -d + (i * 2 * d) / 4;
        rbox(g, -w, w, -h, 0, z0 + 0.004, z0 + (2 * d) / 4 - 0.004, i % 2 ? M.partB : M.partA, 0.008);
        // komory vytláčaného profilu na čele
        for (let j = 0; j < 6; j++)
          for (const sx of [-1, 1])
            box(
              g,
              sx * w - 0.003,
              sx * w + 0.003,
              -h + 0.04,
              -0.04,
              z0 + 0.05 + j * 0.257,
              z0 + 0.26 + j * 0.257,
              M.black,
            );
      }
      for (const s of P.seams)
        joint([0, s.len].map((q) => s.at(q)).map(([x, ...o], i) => [i ? w * 100 : -w * 100, ...o]));
    } else {
      rbox(g, -w, w, -h, 0, -d, -0.002, M.partA, 0.005);
      rbox(g, -w, w, -h, 0, 0.002, d, M.partB, 0.005);
      joint([-160, 160].map((x) => [x, 0, 1, 0]));
    }
  };

  const tables = TABLES.map(({ o, th }, k) => {
    const T = at(stoly, o[0], 0, o[2], th),
      y1 = TOP - 0.62; // upínacia doska
    T.name = `table-${k}`;
    // doska so skosenými rohmi, rám, nohy a vystužené bočnice
    const sh = new THREE.Shape();
    const [a, b, q] = [7.3, 5.2, 1.4];
    [
      [-a + q, -b],
      [a - q, -b],
      [a, -b + q],
      [a, b - q],
      [a - q, b],
      [-a + q, b],
      [-a, b - q],
      [-a, -b + q],
    ].forEach(([x, z], i) => (i ? sh.lineTo(x, z) : sh.moveTo(x, z)));
    const plate = new THREE.ExtrudeGeometry(sh, {
      depth: 0.7,
      bevelEnabled: true,
      bevelSize: 0.08,
      bevelThickness: 0.08,
      bevelSegments: 2,
    });
    plate.rotateX(-Math.PI / 2);
    add(T, plate, M.table, 0, y1 - 0.78, 0);
    for (let i = -4; i <= 4; i++) box(T, -6.6, 6.6, y1 - 0.02, y1 + 0.004, i - 0.05, i + 0.05, M.slot);
    for (const x of [-5.6, 5.6])
      for (const z of [-3.8, 3.8]) {
        rbox(T, x - 0.6, x + 0.6, 0.3, y1 - 0.78, z - 0.6, z + 0.6, M.table, 0.1);
        rbox(T, x - 0.95, x + 0.95, 0, 0.3, z - 0.95, z + 0.95, M.table, 0.06);
      }
    for (const y of [1.4, y1 - 1.9]) {
      for (const z of [-3.8, 3.8]) rbox(T, -5.4, 5.4, y, y + 0.9, z - 0.35, z + 0.35, M.table, 0.08);
      for (const x of [-5.6, 5.6]) rbox(T, x - 0.35, x + 0.35, y, y + 0.9, -3.6, 3.6, M.table, 0.08);
    }
    for (const z of [-3.9, 3.9])
      for (let i = 0; i < 5; i++) {
        // zásobné plechy a rozvody pod doskou
        rbox(T, -3.6, -0.4, 2.7 + i * 1.05, 3.2 + i * 1.05, z - 0.3, z + 0.3, M.tableDark, 0.08);
        rbox(T, 0.4, 3.6, 2.7 + i * 1.05, 3.2 + i * 1.05, z - 0.3, z + 0.3, M.tableDark, 0.08);
      }
    rbox(T, 6, 7, 6.2, 8.4, -1.6, 1.6, M.table, 0.1); // ventilový blok upínania
    for (let i = 0; i < 5; i++) cylX(T, 0.12, 0.12, 7, 7.25, 7.3, -1.2 + i * 0.6, M.blue, 12);

    // prípravky a upínky pre každý diel; vo výške hornej plochy dielu
    const W = at(work, o[0], TOP, o[2], th);
    W.name = `work-${k}`;
    const F = at(T, 0, TOP, 0),
      parts = {},
      fixtures = {},
      clampsOf = {};
    for (const id of Object.keys(PARTS)) {
      const P = PARTS[id],
        g = new THREE.Group();
      g.name = `part-${id}`;
      g.visible = false;
      W.add(g);
      buildPart(id, g);
      parts[id] = g;
      const f = new THREE.Group();
      f.visible = false;
      F.add(f);
      const [w, d] = P.size.map((n) => n / 200),
        hp = P.h / 100;
      rbox(f, -w - 0.45, w + 0.45, -0.62, -hp, -d - 0.45, d + 0.45, M.alu, 0.04);
      for (const [x, z] of [
        [-w - 0.14, -d * 0.6],
        [-w - 0.14, d * 0.6],
        [-w * 0.5, d + 0.14],
        [w * 0.5, d + 0.14],
      ])
        cylY(f, 0.1, 0.1, -hp, -hp + Math.min(0.3, hp * 0.8), x, z, M.steelDark, 16); // dorazové kolíky
      const cl = [];
      for (const [x, y, cw, cd, z] of P.clamps) {
        const c = new THREE.Group();
        c.position.set(x / 100, 0, -y / 100);
        f.add(c);
        rbox(c, -cw / 200, cw / 200, 0, z / 100 - 0.06, -cd / 200, cd / 200, M.clamp, 0.03);
        cylY(c, 0.075, 0.075, z / 100 - 0.06, z / 100, 0, 0, M.steelDark, 6);
        // upínka na okraji dielu má rameno a valec mimo dielu
        const ex = Math.abs(x) / P.size[0] > 0.42,
          ey = Math.abs(y) / P.size[1] > 0.42;
        if (ex || ey) {
          const [sx, sz] = ex ? [Math.sign(x), 0] : [0, -Math.sign(y)];
          const p1 = (ex ? P.size[0] / 2 - Math.abs(x) : P.size[1] / 2 - Math.abs(y)) / 100 + 0.26;
          const x0 = Math.min(0, sx * p1),
            z0 = Math.min(0, sz * p1);
          rbox(
            c,
            x0 - 0.09,
            Math.max(0, sx * p1) + 0.09,
            0.06,
            z / 100 - 0.07,
            z0 - 0.09,
            Math.max(0, sz * p1) + 0.09,
            M.clamp,
            0.02,
          );
          cylY(c, 0.13, 0.13, -0.6, 0.06, sx * p1, sz * p1, M.steelDark, 20);
          cylY(c, 0.06, 0.06, 0.05, z / 100, sx * p1, sz * p1, M.chrome, 12);
        }
        cl.push(c);
      }
      fixtures[id] = f;
      clampsOf[id] = cl;
    }
    // stopa zvaru a koncové diery patria k dielu, aby ostali na ňom aj pri prehliadke
    const seam = seamRibbon(),
      result = new THREE.Group();
    W.add(result);
    result.add(seam.mesh);
    const holes = Array.from({ length: 10 }, () => {
      const m = new THREE.Mesh(new THREE.CircleGeometry(1, 24), M.hole);
      m.rotation.x = -Math.PI / 2;
      m.visible = false;
      m.userData.noMerge = m.userData.excludeFromExport = true;
      m.raycast = () => {};
      result.add(m);
      return m;
    });

    // rolovacie dvere: biely portál, motor, oranžová plachta s čiernym spodkom
    const D = at(dvere, o[0], 0, o[2], th),
      { z, w, h } = DOOR;
    D.name = `door-${k}`;
    for (const s of [-1, 1]) {
      const x = s * (w + 0.45);
      rbox(D, x - 0.45, x + 0.45, 0.15, h, z - 0.55, z + 0.55, M.frame, 0.08);
      rbox(D, x - 0.9, x + 0.9, 0, 0.18, z - 0.9, z + 0.9, M.frame, 0.05);
      box(D, x - s * 0.47, x - s * 0.44, 2, 18, z - 0.12, z + 0.12, M.black); // svetelná závora
    }
    rbox(D, -w - 1, w + 1, h, h + 1.9, z - 0.85, z + 0.85, M.frame, 0.3);
    const inner = k ? -1 : 1; // motor je na strane medzi dverami
    rbox(
      D,
      inner * w + (inner > 0 ? 0.7 : -2.5),
      inner * w + (inner > 0 ? 2.5 : -0.7),
      h - 2.6,
      h + 1.5,
      z - 1.05,
      z + 1.05,
      M.frame,
      0.25,
    );
    const roll = new THREE.Mesh(new THREE.BoxGeometry(2 * w, 1, 0.08), M.curtain);
    const bar = new THREE.Mesh(new THREE.BoxGeometry(2 * w, 1.7, 0.16), M.black);
    for (const m of [roll, bar]) {
      m.position.z = z;
      m.castShadow = m.receiveShadow = true;
      m.userData.noMerge = true;
      D.add(m);
    }
    roll.name = 'roll-door';
    // nízka zábrana pred stolom
    for (const x of [-w + 0.3, 0, w - 0.3]) rbox(D, x - 0.2, x + 0.2, 0, 8, z - 1.5, z - 1.1, M.fence, 0.05);
    for (const y of [2.6, 5.2, 7.8]) rbox(D, -w + 0.3, w - 0.3, y - 0.1, y + 0.1, z - 1.4, z - 1.2, M.fence, 0.05);
    // tlačidlová skrinka pri dverách (von z bunky)
    const pad = at(D, inner * (w + 0.45), 12.4, z + 0.56);
    rbox(pad, -0.55, 0.55, -1.5, 1.5, 0, 0.5, M.frame, 0.08);
    const bDoor = at(pad, 0, 0.85, 0.5),
      bClamp = at(pad, 0, 0.05, 0.5);
    cylZ(bDoor, 0.24, 0.24, 0, 0.12, 0, 0, M.greenBtn, 24);
    cylZ(bClamp, 0.24, 0.24, 0, 0.12, 0, 0, M.white, 24);
    cylZ(pad, 0.27, 0.24, 0.5, 0.75, 0, -0.85, M.redLit, 24);
    hitProxy(bDoor, 0.4, 0, 0, 0.1);
    hitProxy(bClamp, 0.4, 0, 0, 0.1);
    decal(pad, 0.8, 0.22, textDraw(String(k + 1), '#20262a'), 0, 1.32, 0.52, 0, 96);

    let cur = null;
    return {
      T,
      W,
      D,
      parts,
      seam,
      roll,
      bar,
      bDoor,
      bClamp,
      clampsOf,
      setDoor(c) {
        // c = 1 zatvorené
        const y = 1.7 + (h - 3.2) * (1 - c);
        bar.position.y = y - 0.85;
        roll.scale.y = Math.max(0.01, h - y);
        roll.position.y = (h + y) / 2;
      },
      setPart(id, off2 = 0) {
        cur = id;
        for (const n of Object.keys(parts)) {
          parts[n].visible = n === id;
          fixtures[n].visible = n === id;
          parts[n].position.z = -off2 / 100; // kus nesedí v prípravku presne
        }
        if (id) parts[id].add(result);
        result.position.z = off2 / 100;
        seam.clear();
      },
      setClamp(c) {
        if (!cur) return;
        for (const g of clampsOf[cur]) {
          g.position.y = (1 - c) * 0.35;
          g.rotation.y = (1 - c) * 0.6;
        }
      },
      setHoles(list) {
        holes.forEach((m, i) => {
          const q = list[i];
          m.visible = !!q;
          if (!q) return;
          m.position.set(q.x / 100, 0.008, -q.y / 100);
          m.scale.setScalar(q.r / 100);
        });
      },
    };
  });

  // ---------- oplotenie ----------
  const plot = grp('plot');
  const fence = (x0, z0, x1, z1, n, h = FENCE) => {
    const len = Math.hypot(x1 - x0, z1 - z0),
      g = at(plot, x0, 0, z0, Math.atan2(-(z1 - z0), x1 - x0));
    for (let i = 0; i <= n; i++) {
      const x = (i * len) / n;
      rbox(g, x - 0.25, x + 0.25, 0, h, -0.25, 0.25, M.fence, 0.06);
      rbox(g, x - 0.5, x + 0.5, 0, 0.12, -0.5, 0.5, M.fence, 0.03);
    }
    for (const y of [1, h * 0.55, h - 0.3]) rbox(g, 0, len, y - 0.12, y + 0.12, -0.12, 0.12, M.fence, 0.04);
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(len, h - 1.4), M.pane);
    pane.position.set(len / 2, (h + 0.8) / 2, 0);
    pane.raycast = () => {};
    pane.userData.noMerge = pane.userData.excludeFromExport = true;
    pane.name = 'pane';
    g.add(pane);
    return g;
  };
  const XF = 27,
    ZB = -22;
  // vonkajší a vnútorný stĺpik dverí v scéne
  const jamb = (k, s) => {
    const { o, th } = TABLES[k],
      x = s * (DOOR.w + 1.3);
    return [o[0] + x * Math.cos(th) + DOOR.z * Math.sin(th), o[2] - x * Math.sin(th) + DOOR.z * Math.cos(th)];
  };
  for (const k of [0, 1]) {
    const s = k ? 1 : -1,
      [xo, zo] = jamb(k, s),
      [xi, zi] = jamb(k, -s);
    fence(s * XF, ZB, s * XF, zo - 1.2, 3);
    fence(s * XF, zo - 1.2, xo, zo, 1);
    fence(xi, zi, s * 3.6, 15.4, 1);
  }
  fence(-3.6, 15.4, 3.6, 15.4, 1);
  fence(XF, ZB, -11, ZB, 5);
  fence(-19, ZB, -XF, ZB, 1);
  // servisná brána so žltým zámkom
  const gate = fence(-11, ZB, -19, ZB, 1);
  rbox(gate, 7.2, 8.3, 10.4, 11.6, 0.25, 0.8, M.yellow, 0.08);
  rbox(gate, 6.4, 7.2, 10.8, 11.2, 0.25, 0.55, M.black, 0.05);

  // ---------- káblové kanály na podlahe ----------
  const duct = (pts) => {
    for (let i = 1; i < pts.length; i++) {
      const [x0, z0] = pts[i - 1],
        [x1, z1] = pts[i],
        L = Math.hypot(x1 - x0, z1 - z0),
        g = at(plot, x0, 0, z0, Math.atan2(-(z1 - z0), x1 - x0));
      box(g, -0.9, L + 0.9, 0, 0.55, -0.95, 0.95, M.black);
      box(g, -0.9, L + 0.9, 0.55, 0.62, -0.85, 0.85, M.alu);
    }
  };
  duct([
    [14, -20],
    [-16, -20],
  ]);
  duct([
    [0, -20],
    [0, -7],
  ]);
  duct([
    [14, -20],
    [23.5, -20],
    [23.5, 9],
    [20.5, 11],
  ]);
  duct([
    [-6.5, 2.5],
    [-9, 6.5],
  ]);

  // ---------- stanica nástroja: čistenie, zásobník a meranie ----------
  const clean = grp('cistenie');
  {
    const g = at(clean, -13, 0, -9.5, 0.75);
    slab(
      g,
      (s) => {
        s.moveTo(-2.2, 0.2);
        s.lineTo(1.6, 0.2);
        s.lineTo(0.9, 9.4);
        s.lineTo(-0.9, 10.9);
        s.lineTo(-2.6, 9.6);
        s.closePath();
      },
      -1.6,
      1.6,
      M.frame,
      0.12,
    );
    rbox(g, -1.9, 1.9, 0, 0.2, -2.6, 2, M.frame, 0.05);
    const top = new THREE.Group();
    top.position.set(0, 10.15, -0.02);
    top.rotation.x = 0.695 - Math.PI / 2;
    g.add(top);
    cylZ(top, 0.62, 0.62, 0, 0.35, 0, 0, M.steel, 32); // rotačná kefa
    cylZ(top, 0.34, 0.34, 0.35, 0.37, 0, 0, M.yellow, 24);
    word(g, 1.4, 0, 7.6, 1.42, 0, '#e8590c', -0.08);
    // nádoba na odpad
    rbox(g, -4.6, -1.9, 0.1, 7.2, -1.6, 1.2, M.fence, 0.15);
    rbox(g, -4.75, -1.75, 7, 7.4, -1.75, 1.35, M.fence, 0.12);
    box(g, -4.4, -2.1, 7.38, 7.42, -1.4, 1, M.black);
    // stĺpik so snímačom dĺžky hrotu
    const p = at(clean, 15, 0, -12);
    rbox(p, -0.9, 0.9, 0, 0.15, -0.9, 0.9, M.frame, 0.04);
    rbox(p, -0.45, 0.45, 0.15, 9.6, -0.45, 0.45, M.frame, 0.06);
    cylX(p, 0.3, 0.3, -0.7, 0.2, 9.9, 0, M.black, 20);
    rod(p, v(-0.6, 9.9, 0), v(-1.8, 10.2, 0), 0.1, M.yellow);
    // odkladací stojan nástrojov
    const r = at(clean, 21.5, 0, -24.6);
    rbox(r, -0.8, 0.8, 0, 0.15, -0.8, 0.8, M.frame, 0.04);
    rbox(r, -0.35, 0.35, 0.15, 8, -0.35, 0.35, M.frame, 0.05);
    rbox(r, -1.5, 1.5, 8, 8.4, -0.7, 0.7, M.frame, 0.06);
    for (const x of [-1, 0, 1]) {
      cylY(r, 0.36, 0.36, 8.4, 9.5, x, 0, M.steelDark, 20);
      cylY(r, 0.12, 0.09, 9.5, 10.1, x, 0, M.toolSteel, 16);
    }
  }

  // ---------- KR C5 triplecab ----------
  const krc = grp('krc');
  const K = at(krc, 13.6, 0, -26.6, Math.PI); // čelo von z bunky
  rbox(K, -3.1, 3.1, 0.5, 9.4, -3.2, 3.2, M.fence, 0.08);
  rbox(K, -3.1, 3.1, 9.6, 20.4, -3.2, 3.2, M.fence, 0.08);
  for (const x of [-2.5, 2.5])
    for (const z of [-2.6, 2.6]) rbox(K, x - 0.4, x + 0.4, 0, 0.5, z - 0.4, z + 0.4, M.black, 0.05);
  rbox(K, -2.75, 2.85, 9.9, 20.1, 3.2, 3.35, M.orange, 0.08);
  decal(K, 0.85, 0.8, warnTri, -0.2, 17.7, 3.37, 0, 160);
  word(K, 1.3, -1.7, 10.7, 3.37, 0, '#ffffff');
  rbox(K, -2.55, -2.25, 14.2, 15.8, 3.35, 3.6, M.black, 0.06);
  louvres(kit, K, -2.6, 2.6, 1.2, 8.6, 3.2, 18, M.fenceDark, 0.05);
  rbox(K, -0.7, 0.7, 5.2, 5.8, 3.25, 3.4, M.black, 0.08);
  const mainSw = at(K, 1.9, 13.4, 3.35);
  box(mainSw, -0.5, 0.5, -0.5, 0.5, 0, 0.04, M.yellow);
  hitProxy(mainSw, 0.65, 0, 0, 0.1);
  const mainKnob = new THREE.Group();
  mainSw.add(mainKnob);
  cylZ(mainKnob, 0.34, 0.34, 0.04, 0.16, 0, 0, M.black, 28);
  box(mainKnob, -0.08, 0.08, -0.36, 0.36, 0.16, 0.32, M.redLit);
  for (const [x, ry] of [[-3.1, -Math.PI / 2]]) {
    // mriežky na boku podľa obrázka
    const f = at(K, x, 0, 0, ry);
    for (const y of [12, 15.2])
      for (let i = 0; i < 5; i++) {
        box(f, -2.3 + i * 0.95, -1.6 + i * 0.95, y, y + 1.5, 0, 0.04, M.fenceDark);
      }
  }
  cable(krc, [v(12, 2, -23.4), v(9, 0.9, -21.8), v(4, 0.8, -20)], 0.22, M.cable);

  // ---------- rozvádzač s PLC ----------
  const cab = grp('rozvadzac');
  const E = at(cab, 4.4, 0, -26.2, Math.PI);
  rbox(E, -3.4, 3.4, 0, 1, -2.4, 2.4, M.cabDark, 0.04);
  rbox(E, -3.5, 3.5, 1, 19.6, -2.5, 2.5, M.cab, 0.06);
  box(E, -3.35, 3.35, 1.3, 19.3, 2.5, 2.54, M.cab);
  rbox(E, 2.75, 2.95, 9.6, 11.6, 2.54, 2.72, M.black, 0.05);
  rbox(E, -4.3, -3.5, 11.4, 16.6, -1.2, 1.2, M.cab, 0.08); // chladenie skrine
  louvres(kit, at(E, -4.3, 0, 0, -Math.PI / 2), -0.9, 0.9, 12, 16, 0, 9, M.cabDark, 0.04);
  decal(E, 0.6, 0.56, warnTri, -2.4, 17.6, 2.56, 0, 128);
  // stlačený vzduch s ventilom a chladenie vretena
  const media = at(cab, -1.2, 0, -24.4, Math.PI);
  rbox(media, -0.9, 0.9, 0, 0.2, -0.7, 0.7, M.fence, 0.04);
  rbox(media, -0.2, 0.2, 0.2, 12.6, -0.2, 0.2, M.fence, 0.04);
  rbox(media, -0.8, 0.8, 9.8, 12.2, 0.15, 0.45, M.cab, 0.08);
  for (const x of [-0.42, 0.32]) {
    cylY(media, 0.28, 0.28, 9, 10.2, x, 0.75, M.glassBowl, 20);
    rbox(media, x - 0.32, x + 0.32, 10.2, 10.9, 0.45, 1.05, M.black, 0.06);
  }
  cylZ(media, 0.36, 0.36, 1.05, 1.2, 0.32, 10.6, M.white, 24);
  const needle = at(media, 0.32, 10.6, 1.21);
  box(needle, -0.025, 0.025, -0.05, 0.28, 0, 0.02, M.redLit);
  const valve = at(media, -0.42, 11.6, 0.45);
  cylZ(valve, 0.18, 0.18, 0, 0.5, 0, 0, M.steel, 16);
  const valveKnob = new THREE.Group();
  valve.add(valveKnob);
  box(valveKnob, -0.09, 0.09, -0.1, 0.75, 0.5, 0.62, M.blue);
  hitProxy(valve, 0.75, 0, 0.2, 0.4);
  cable(cab, [v(-1.5, 9.4, -25.2), v(-1.9, 5, -25.4), v(-1.2, 1.4, -23.4), v(-0.6, 0.8, -20.5)], 0.13, M.blue);

  // ---------- konzola s IPC, monitorom a smartPADom ----------
  const ipc = grp('konzola');
  const I = at(ipc, -6.6, 0, -26, Math.PI);
  rbox(I, -2.9, 2.9, 0.4, 9.2, -2.6, 2.6, M.fence, 0.08);
  rbox(I, -3, 3, 9.2, 9.6, -2.7, 2.7, M.cab, 0.08);
  rbox(I, -2.7, 2.7, 0.7, 9, 2.6, 2.7, M.cab, 0.05);
  for (let i = 0; i < 4; i++) box(I, 0.5, 1.5, 1.8 + i * 1.6, 3 + i * 1.6, 2.7, 2.74, M.fence);
  cylZ(I, 0.3, 0.26, 2.7, 3, -0.4, 7.9, M.redLit, 24);
  word(I, 1.2, -1.8, 7.9, 2.72, 0);
  for (const x of [-2.2, 2.2]) for (const z of [-2, 2]) cylY(I, 0.35, 0.35, 0, 0.4, x, z, M.black, 16);
  const mon = at(I, 0, 12.2, 0.4);
  mon.rotation.set(-0.12, 0, 0);
  rod(I, v(0, 9.5, 0), v(0, 11.4, 0), 0.22, M.steelDark);
  rbox(mon, -2.45, 2.45, -1.42, 1.5, -0.35, 0, M.fence, 0.08);
  const screenOf = (p, w, x, y, z, name) => {
    const m = add(
      p,
      new THREE.PlaneGeometry(w, (w * 9) / 16),
      new THREE.MeshBasicMaterial({ color: 0x101418, toneMapped: false }),
      x,
      y,
      z,
    );
    m.userData.noMerge = true;
    m.name = name;
    m.castShadow = false;
    return m;
  };
  const monitor = screenOf(mon, 4.6, 0, 0.04, 0.012, 'ipc-display');
  // smartPAD na boku konzoly
  const pad = at(I, 2.96, 7.2, 1, Math.PI / 2);
  pad.rotation.z = -0.12;
  rbox(pad, -1.15, 1.15, -1.35, 1.35, 0.1, 0.5, M.black, 0.25);
  rbox(pad, -0.72, 0.72, -0.35, 1.02, 0.5, 0.52, M.lcd, 0.02);
  cylZ(pad, 0.2, 0.17, 0.5, 0.72, 0.88, 1.02, M.redLit, 20);
  for (let i = 0; i < 6; i++) box(pad, 0.84, 1.02, -0.3 + i * 0.2, -0.16 + i * 0.2, 0.5, 0.54, M.cab);
  for (let i = 0; i < 4; i++)
    box(pad, -0.7 + i * 0.36, -0.44 + i * 0.36, -0.95, -0.6, 0.5, 0.54, i ? M.cab : M.greenBtn);
  hitProxy(pad, 1.3, 0, 0, 0.3);
  cable(ipc, [v(-9.7, 6, -27), v(-10.4, 3.4, -27.4), v(-10.2, 1.6, -26.4), v(-9.4, 3, -25.4)], 0.09, M.cable);

  // ---------- panel HMI medzi dverami ----------
  const hmi = grp('hmi');
  const desk = at(hmi, 3.9, 0, 21.6, 0.18);
  rbox(desk, -0.95, 0.95, 0, 0.15, -0.9, 0.9, M.fence, 0.04);
  rbox(desk, -0.22, 0.22, 0.15, 13.2, -0.22, 0.22, M.black, 0.05);
  const face = at(desk, 0, 14.4, 0.3);
  face.rotation.set(-0.18, 0, 0);
  rbox(face, -2.95, 2.95, -2.35, 1.95, -0.42, 0, M.fence, 0.12);
  rbox(face, -2.8, 2.8, -1.4, 1.82, -0.02, 0.05, M.glass, 0.05);
  const display = screenOf(face, 5.3, 0, 0.21, 0.056, 'hmi-display');
  const keyBtn = {};
  [
    ['drives', M.white],
    ['home', M.blue],
    ['door', M.white],
    ['reset', M.black],
    ['start', M.greenBtn],
    ['stop', M.redLit],
  ].forEach(([k, m], i) => {
    const g = at(face, -2.35 + i * 0.66, -1.88, 0);
    cylZ(g, 0.18, 0.18, 0, 0.05, 0, 0, M.steelDark, 20);
    cylZ(g, 0.14, 0.14, 0.05, 0.13, 0, 0, m, 20);
    hitProxy(g, 0.27, 0, 0, 0.08);
    keyBtn[k] = g;
  });
  const estopG = at(face, 2.25, -1.88, 0);
  cylZ(estopG, 0.34, 0.34, 0, 0.05, 0, 0, M.yellow, 28);
  const estop = new THREE.Group();
  estopG.add(estop);
  cylZ(estop, 0.14, 0.14, 0.05, 0.18, 0, 0, M.black, 16);
  cylZ(estop, 0.25, 0.22, 0.18, 0.32, 0, 0, M.redLit, 28);
  hitProxy(estopG, 0.42, 0, 0, 0.15);

  // ---------- manipulátor bremien ----------
  const man = grp('manipulator');
  {
    const g = at(man, -2.4, 0, 20.4);
    rbox(g, -2.1, 2.1, 0, 0.25, -2.1, 2.1, M.frame, 0.06);
    cylY(g, 0.9, 0.9, 0.25, 21, 0, 0, M.frame, 32);
    for (const a of [0, 1, 2, 3]) {
      const s = new THREE.Shape();
      s.moveTo(0.8, 0);
      s.lineTo(2, 0);
      s.lineTo(0.8, 2.6);
      const f = at(g, 0, 0.25, 0, (a * Math.PI) / 2);
      add(f, new THREE.ExtrudeGeometry(s, { depth: 0.12, bevelEnabled: false }), M.frame, 0, 0, -0.06);
    }
    cylY(g, 1.25, 1.25, 21, 22, 0, 0, M.frame, 32);
    rbox(g, -1.1, 1.1, 22, 25, -1.1, 1.1, M.frame, 0.2);
    const E1 = v(-3, 24.6, 9),
      E2 = v(2.2, 24.4, 15.5);
    rod(g, v(0, 24.4, 0), E1, 0.42, M.frame, 20);
    rod(g, v(0, 22.8, 0), v(-3, 23.4, 9), 0.2, M.frame, 14);
    cylY(g, 0.85, 0.85, 22.9, 25.2, E1.x, E1.z, M.frame, 28);
    rod(g, E1, E2, 0.38, M.frame, 20);
    cylY(g, 0.5, 0.5, 19.4, 24.8, E2.x, E2.z, M.frame, 24);
    rbox(g, E2.x - 1.4, E2.x + 0.2, 20, 22.6, E2.z + 0.5, E2.z + 1.7, M.frame, 0.12);
    rbox(g, E2.x - 4.6, E2.x + 4.6, 19, 19.4, E2.z - 0.2, E2.z + 0.2, M.frame, 0.06);
    for (const x of [-4.3, -1.5, 1.5, 4.3]) {
      rbox(g, E2.x + x - 0.15, E2.x + x + 0.15, 18.7, 19, E2.z - 2.2, E2.z + 2.2, M.frame, 0.05);
      for (const z of [-2, 2]) cylY(g, 0.24, 0.32, 18.1, 18.7, E2.x + x, E2.z + z, M.frame, 16);
    }
  }

  // ---------- maják na portáli medzi dverami ----------
  const lampG = at(tables[0].D, DOOR.w - 0.6, DOOR.h + 1.9, DOOR.z);
  cylY(lampG, 0.12, 0.12, 0, 1, 0, 0, M.frame, 14);
  cylY(lampG, 0.36, 0.36, 1, 1.12, 0, 0, M.frame, 24);
  const lamps = {};
  ['green', 'yellow', 'red'].forEach(
    (k, i) => (lamps[k] = cylY(lampG, 0.32, 0.32, 1.12 + i * 0.52, 1.6 + i * 0.52, 0, 0, M[`lamp_${k}`], 24)),
  );
  cylY(lampG, 0.34, 0.24, 2.68, 2.84, 0, 0, M.frame, 24);

  setTool(PARTS.chladic.rec);
  setPose(HOME_Q);
  tables.forEach((t) => t.setDoor(0));

  return {
    robot,
    axes: { col, arm, fore, wrist, hand },
    head,
    spin,
    pin,
    TIP,
    laser: (on) => (laser.visible = fan.visible = on),
    setPose,
    setTool,
    tables,
    lamps,
    mainSw,
    mainKnob,
    valve,
    valveKnob,
    needle,
    display,
    monitor,
    smartPad: pad,
    keyBtn,
    estopG,
    estop,
    desk,
    krc: K,
    ipc: I,
  };
}

// paleta materiálov bunky (doplní základné materiály scény)
export const FSW_MATS = {
  orange: [0xe04a08, 0.42, 0.08],
  orangeDark: [0xb83a05, 0.5, 0.08],
  curtain: [0xc53a05, 0.62, 0],
  black: [0x15171a, 0.55, 0.15],
  cable: [0x121315, 0.6, 0.05],
  spindle: [0x202428, 0.38, 0.55],
  toolSteel: [0x8d8f92, 0.28, 0.9],
  steel: [0xb9bec3, 0.32, 0.85],
  steelDark: [0x5b6167, 0.4, 0.75],
  chrome: [0xe9edf0, 0.1, 1],
  screw: [0x8b9298, 0.35, 0.8],
  alu: [0xaeb4b9, 0.4, 0.75],
  fence: [0x3c4750, 0.5, 0.3],
  fenceDark: [0x232a30, 0.6, 0.25],
  frame: [0xd4d7d9, 0.5, 0.05],
  table: [0xcbcfd2, 0.52, 0.08],
  tableDark: [0xa9aeb2, 0.55, 0.1],
  slot: [0x6d7377, 0.7, 0.2],
  cab: [0xc6cacc, 0.5, 0.05],
  cabDark: [0x8f9599, 0.55, 0.1],
  clamp: [0x767d83, 0.4, 0.6],
  partA: [0xb4babf, 0.36, 0.8],
  partB: [0xc4c9cd, 0.32, 0.8],
  hole: [0x1a1c1e, 0.8, 0.2],
  joint: [0x24282b, 0.8, 0.1],
  white: [0xe9ebec, 0.45, 0.05],
  yellow: [0xf2c40f, 0.45, 0.05],
  redLit: [0xd8231a, 0.35, 0.05],
  greenBtn: [0x27a34e, 0.4, 0.05],
  blue: [0x1f6fd0, 0.4, 0.1],
  glass: [0x07090b, 0.12, 0.3],
  lcd: [0x9fb4c4, 0.3, 0],
  lamp_red: [0xb9635c, 0.35, 0],
  lamp_yellow: [0xc9a95c, 0.35, 0],
  lamp_green: [0x6aa97a, 0.35, 0],
};
export const fswGlass = () => ({
  pane: new THREE.MeshStandardMaterial({
    color: 0xcfe0ea,
    transparent: true,
    opacity: 0.07,
    roughness: 0.15,
    metalness: 0,
    side: THREE.DoubleSide,
    depthWrite: false,
  }),
  glassBowl: new THREE.MeshStandardMaterial({ color: 0xbfd3dd, transparent: true, opacity: 0.55, roughness: 0.15 }),
});
