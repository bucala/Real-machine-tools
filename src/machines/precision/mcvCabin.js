// Kabína MAS MCV 1000 (katalóg str. 1, 9, 11): tmavý spodok, biely ľavý panel s nápisom, dvojdielne červené dvere so
// spoločným čiernym rámom okna, kryt zásobníka s oblúkom, kryt stĺpa, dopravník triesok a rozvádzač vpravo vzadu.
import * as THREE from 'three';
import { MCV_LAYOUT as L } from './mcvLayout';

const roundRect = (x0, y0, x1, y1, r, Cls = THREE.Shape) => {
  const s = new Cls();
  s.moveTo(x0 + r, y0);
  s.lineTo(x1 - r, y0);
  s.absarc(x1 - r, y0 + r, r, -Math.PI / 2, 0);
  s.lineTo(x1, y1 - r);
  s.absarc(x1 - r, y1 - r, r, 0, Math.PI / 2);
  s.lineTo(x0 + r, y1);
  s.absarc(x0 + r, y1 - r, r, Math.PI / 2, Math.PI);
  s.lineTo(x0, y0 + r);
  s.absarc(x0 + r, y0 + r, r, Math.PI, Math.PI * 1.5);
  return s;
};

export function createMcvCabin({ cab, bed, M, tex, kit, extrude, seatY }) {
  const { group, box, cyl, rod } = kit;
  const W = L.right - L.left,
    F = L.front,
    T = F + 0.92; // čelo vane lícuje s bielym panelom
  const decal = (p, w, h, px, draw) => {
    const t = tex(px, Math.round((px * h) / w), (g, a, b) => {
      g.clearRect(0, 0, a, b);
      draw(g, a, b);
    });
    const o = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshStandardMaterial({ map: t.tx, transparent: true, roughness: 0.55, depthWrite: false }),
    );
    o.renderOrder = 2;
    o.userData.noMerge = true;
    p.add(o);
    return o;
  };
  const flat = (p, name, shape, depth, mat) => {
    const o = new THREE.Mesh(
      new THREE.ExtrudeGeometry(shape, {
        depth,
        bevelEnabled: true,
        bevelSize: 0.03,
        bevelThickness: 0.03,
        bevelSegments: 1,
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

  // ---------------- spodná vaňa ----------------
  const H = L.baseTop,
    b0 = L.trayBottom;
  // čelo a boky sa dole skosia k lôžku
  const tray = (name, pts, len, axis, pos) => {
    const o = extrude(cab, name, pts, len, M.anth, 0.03);
    if (axis === 'x') o.rotation.y = Math.PI / 2;
    o.position.set(...pos);
    return o;
  };
  tray(
    'tray-front',
    [
      [-T, H],
      [-T, b0 + 1.1],
      [-T + 0.7, b0],
      [-T + 1.3, b0],
      [-T + 0.6, b0 + 1.2],
      [-T + 0.6, H],
    ],
    W - 0.06,
    'x',
    [L.left + 0.03, 0, 0],
  );
  for (const s of [-1, 1]) box(cab, s * (L.right - 0.25), (H + b0 + 0.6) / 2, -2.4, 0.5, H - b0 - 0.6, 23.4, M.anth);
  box(cab, 0, b0 + 0.35, -3.1, W - 1, 0.3, 22.4, M.anth);
  box(cab, 0, 7.4, -14.6, W - 0.6, 4.4, 0.4, M.anth);
  // deliaca škára čela, skrutky a gumová lišta pod dverami
  box(cab, 1.2, (H + b0) / 2 + 0.5, T + 0.045, 0.05, H - b0 - 1, 0.03, M.black);
  box(cab, 0, H + 0.02, F + 0.12, W - 0.1, 0.1, 1.56, M.steelD);
  // šikmé nerezové plechy vedú triesky do žľabu dopravníka
  for (const [z, a, d] of [
    [5.9, 0.5, 4.4],
    [-5.4, -0.42, 3.6],
  ]) {
    const chute = box(cab, 0, 5.0, z, W - 1.2, 0.08, d, M.inox);
    chute.rotation.x = a;
  }
  for (const [x, z] of [
    [-12.4, 7.2],
    [12.4, 7.2],
    [-12.4, -13],
    [12.4, -13],
  ]) {
    cyl(cab, x, 1.5, z, 0.12, 2.6, M.steelD);
    cyl(cab, x, 0.16, z, 0.42, 0.32, M.black);
    box(cab, x, 2.5, z, 0.7, 0.35, 0.7, M.steelD);
  }

  // ---------------- horná časť ----------------
  const top = L.roof,
    mid = (H + top) / 2,
    hh = top - H;
  // plechy okolo zásobníka sú v samostatnej skupine: pohľad na zásobník ich skryje
  const enclosure = group('magazine-enclosure', cab);
  // biely ľavý panel: čelo, bok s oknom dvierok a tmavá zadná časť
  const pw = L.panelRight - L.left,
    ph = L.panelTop - H,
    py = (L.panelTop + H) / 2;
  box(enclosure, (L.left + L.panelRight) / 2, py, F + 0.92, pw, ph, 0.12, M.cab).name = 'white-front-panel';
  box(enclosure, L.left + 0.05, py, 1.68, 0.1, ph, 16.36, M.cab);
  box(
    enclosure,
    (L.left + L.panelRight) / 2,
    (L.panelTop + top) / 2,
    1.73,
    pw - 0.04,
    L.panelTop - top - 0.02,
    16.36,
    M.cab,
  );
  box(enclosure, L.left + 0.1, mid, -11, 0.2, hh, 9, M.anth);
  const sideDoor = group('magazine-service-door', enclosure);
  for (const [y, z, h, d] of [
    [H + 1.0, 0.4, 0.04, 9.2],
    [top - 1.3, 0.4, 0.04, 9.2],
    [mid - 0.15, 5, hh - 2.3, 0.04],
    [mid - 0.15, -4.2, hh - 2.3, 0.04],
  ])
    box(sideDoor, L.left - 0.015, y, z, 0.03, h, d, M.dark);
  box(sideDoor, L.left - 0.04, 18.2, 1.2, 0.06, 4.4, 2.9, M.black);
  const sideGlass = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 3.9), M.glass);
  sideGlass.rotation.y = -Math.PI / 2;
  sideGlass.position.set(L.left - 0.08, 18.2, 1.2);
  sideDoor.add(sideGlass);
  cyl(sideDoor, L.left - 0.06, 15.2, -3.4, 0.14, 0.1, M.black, 'x');
  // pravý bok, strecha s výrezom pre vreteník, vnútorná zadná stena
  box(cab, L.right - 0.05, mid, 0.6, 0.1, hh, 16.6, M.cab);
  box(cab, L.right - 0.1, mid, -11.6, 0.2, hh, 7.8, M.anth);
  const cw = 2.9;
  // zadná časť okolo stĺpa: tmavá strecha a zadná stena
  for (const s of [-1, 1]) {
    box(cab, (s * (cw + L.right)) / 2, top - 0.02, -12.5, L.right - cw, 0.1, 6.0, M.anth);
    box(cab, (s * (cw + L.right)) / 2, mid, -15.45, L.right - cw, hh, 0.1, M.anth);
  }
  box(cab, 0, mid, -15.45, cw * 2, hh, 0.1, M.anth);
  for (const s of [-1, 1])
    box(s < 0 ? enclosure : cab, (s * (cw + L.right)) / 2, top, -0.4, L.right - cw, 0.12, 18.2, M.cab);
  box(cab, 0, top, 5.9, cw * 2 + 0.1, 0.12, 5.8, M.cab);
  for (const s of [-1, 1]) box(cab, (s * (cw + L.right)) / 2, mid, -7.5, L.right - cw, hh - 0.02, 0.1, M.cab);
  // úzka biela lišta za hornou hranou dverí: začína pri bielom paneli a pred pravým rohom končí
  box(cab, (L.panelRight + 11.3) / 2, top + 0.1, 8.62, 11.3 - L.panelRight, 0.2, 0.6, M.cab).name = 'top-rail';
  // bočné steny výklenku vreteníka; kryt osi Z medzi nimi sa skladá podľa polohy vreteníka
  for (const s of [-1, 1]) box(cab, s * cw, 15.2, -6.8, 0.08, 15.2, 1.5, M.cab);
  const foldZ = Array.from({ length: 4 }, (_, i) => {
    const o = box(cab, 0, 10, -6.12 - i * 0.05, cw * 2 - 0.1, 1, 0.04, M.inox);
    o.userData.noMerge = true;
    return o;
  });
  box(cab, 0, 6.3, -7.4, W - 1, 6.6, 0.1, M.cab);
  // svietidlá pod stropom
  for (const s of [-1, 1]) {
    box(cab, s * 8.6, top - 0.2, 5.4, 5.4, 0.2, 0.7, M.cab2);
    box(cab, s * 8.6, top - 0.33, 5.4, 5, 0.08, 0.45, M.lamp);
  }

  // nápisy na bielom paneli: strieborný pruh, zvislé MCV a červené 1000
  box(enclosure, -10.9, 21.1, F + 0.985, 5.1, 1.7, 0.03, M.steel);
  decal(enclosure, 4.6, 1.2, 512, (g, w, h) => {
    g.fillStyle = '#d8281e';
    g.textAlign = 'right';
    g.textBaseline = 'middle';
    g.font = `bold ${h * 0.62}px Arial, sans-serif`;
    g.fillText('MAS', w * 0.97, h * 0.52);
    g.font = `${h * 0.26}px Arial, sans-serif`;
    g.fillStyle = '#3a4147';
    g.fillText('KOVOSVIT', w * 0.52, h * 0.55);
  }).position.set(-10.9, 21.1, F + 1.02);
  const word = (text, w, h, color, x, y) => {
    const o = decal(enclosure, w, h, 1024, (g, a, b) => {
      g.fillStyle = color;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.font = `italic 900 ${b * 1.05}px Arial, sans-serif`;
      g.fillText(text, a / 2, b * 0.54, a * 0.97);
    });
    o.rotation.z = Math.PI / 2;
    o.position.set(x, y, F + 1.02);
    return o;
  };
  word('MCV', 8.0, 2.3, '#434b52', -8.0, 15.6).name = 'MCV-lettering';
  word('1000', 4.3, 1.15, '#d8281e', -6.0, 17.6).name = '1000-lettering';

  // ---------------- dvojdielne dvere ----------------
  // vodiaca lišta nad dverami uzatvára škáru pod strechou, červený lem uzatvára pravý roh kabíny
  const dw = L.right - L.panelRight + 0.4;
  box(cab, L.right - dw / 2, top - 0.42, 8.78, dw, 0.94, 0.38, M.cab).name = 'door-header';
  box(cab, L.right - dw / 2, top - 1.0, 8.78, dw, 0.22, 0.34, M.steel);
  box(cab, L.right - dw / 2, L.leaf.bottom + 0.1, 8.78, dw, 0.3, 0.36, M.steelD);
  box(cab, L.right - 0.05, (L.leaf.top + L.leaf.bottom) / 2, 8.94, 0.14, L.leaf.top - L.leaf.bottom, 0.72, M.red).name =
    'red-corner';
  const doors = L.doors.map((d, i) => {
    const g = group(i ? 'door-right-leaf' : 'door-left-leaf', cab);
    g.position.set(d.x, L.leaf.bottom, d.z);
    g.userData = { s: -1, home: d.x, travel: d.travel };
    if (d.travel) g.userData.noMerge = true;
    const w = L.leaf.width,
      h = L.leaf.top - L.leaf.bottom, // obe polia sú rovnako vysoké
      // ľavé krídlo presahuje za biely panel aj pred pravé pole, takže nikde nie je škára
      e0 = i ? 0.02 : -L.leaf.overlap,
      edge = i ? w - 0.02 : w + L.leaf.overlap;
    // čierny rám okna je spoločný pre obe krídla: zaoblené rohy sú len na vonkajších stranách
    const y0 = 1.35,
      y1 = 9.7,
      f0 = i ? 0 : 1.9,
      f1 = i ? 7.7 : edge,
      g0 = i ? 1.35 : f0 + 0.45,
      g1 = i ? f1 - 0.45 : w - 0.9;
    const leaf = new THREE.Shape([
      new THREE.Vector2(e0, 0),
      new THREE.Vector2(edge, 0),
      new THREE.Vector2(edge, h),
      new THREE.Vector2(e0, h),
    ]);
    leaf.holes.push(roundRect(g0, y0 + 0.75, g1, y1 - 0.5, 0.12, THREE.Path));
    flat(g, 'red-leaf', leaf, 0.22, M.red);
    const r = 0.45,
      frame = new THREE.Shape();
    if (i) {
      frame.moveTo(f0, y0);
      frame.lineTo(1.4, y0);
      frame.lineTo(2.0, y0 - 0.45);
      frame.lineTo(f1 - r, y0 - 0.45);
      frame.absarc(f1 - r, y0 - 0.45 + r, r, -Math.PI / 2, 0);
      frame.lineTo(f1, y1 - r);
      frame.absarc(f1 - r, y1 - r, r, 0, Math.PI / 2);
      frame.lineTo(f0, y1);
    } else {
      frame.moveTo(f0 + r, y0);
      frame.lineTo(f1, y0);
      frame.lineTo(f1, y1);
      frame.lineTo(f0 + r, y1);
      frame.absarc(f0 + r, y1 - r, r, Math.PI / 2, Math.PI);
      frame.lineTo(f0, y0 + r);
      frame.absarc(f0 + r, y0 + r, r, Math.PI, Math.PI * 1.5);
    }
    frame.holes.push(roundRect(g0, y0 + 0.75, g1, y1 - 0.5, 0.12, THREE.Path));
    flat(g, 'black-window-frame', frame, 0.05, M.black).position.z = 0.24;
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(g1 - g0, y1 - y0 - 1.25), M.glass);
    glass.position.set((g0 + g1) / 2, (y0 + y1 + 0.25) / 2, 0.12);
    g.add(glass);
    if (i) {
      decal(g, 2.6, 0.24, 512, (q, a, b) => {
        q.fillStyle = '#e9ecee';
        q.font = `italic bold ${b * 0.8}px Arial, sans-serif`;
        q.textAlign = 'right';
        q.textBaseline = 'middle';
        q.fillText('5-AXIS · TTC 520', a - 6, b / 2);
      }).position.set(5.9, 1.3, 0.34);
    } else {
      // zvislé madlo pri pravom okraji; po otvorení ostane vedľa bieleho panela
      const hx = edge - 0.35;
      rod(g, [hx, 3.0, 0.75], [hx, 8.3, 0.75], 0.12, M.steel).name = 'door-handle';
      for (const y of [3.3, 8.0]) rod(g, [hx, y, 0.28], [hx, y, 0.75], 0.08, M.steelD);
      decal(g, 3.4, 0.3, 512, (q, a, b) => {
        q.fillStyle = '#e9ecee';
        q.font = `italic bold ${b * 0.82}px Arial, sans-serif`;
        q.textBaseline = 'middle';
        q.fillText('MCV 1000 SPRINT', 6, b / 2);
      }).position.set(4.1, 9.45, 0.34);
    }
    return g;
  });

  // ---------------- kryt zásobníka ----------------
  const hood = group('magazine-hood', enclosure),
    D = L.drum,
    R = 5.4;
  const shell = (x0, x1, r, mat) => {
    const m = mat.clone();
    m.side = THREE.DoubleSide;
    const o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, x1 - x0, 48, 1, true, 0, Math.PI), m);
    // polovica valca nad osou: os X, oblúk hore
    o.rotation.z = Math.PI / 2;
    o.position.set((x0 + x1) / 2, D.y, 0);
    o.castShadow = true;
    o.receiveShadow = true;
    hood.add(o);
    for (const s of [-1, 1]) box(hood, (x0 + x1) / 2, (top + D.y) / 2, s * r, x1 - x0, D.y - top, 0.06, mat);
    return o;
  };
  shell(-12.6, -6.4, R, M.cab).name = 'white-hood-arch';
  shell(-6.4, -5.0, R + 0.06, M.anth).name = 'dark-hood-ring';
  const capShape = (r) => {
    const s = new THREE.Shape();
    s.moveTo(-r, top - D.y);
    s.lineTo(r, top - D.y);
    s.lineTo(r, 0);
    s.absarc(0, 0, r, 0, Math.PI);
    s.lineTo(-r, top - D.y);
    return s;
  };
  for (const [x, r, mat] of [
    [-12.6, R, M.cab],
    [-5.0, R + 0.06, M.anth],
  ]) {
    const o = flat(hood, 'hood-end', capShape(r), 0.05, mat);
    o.rotation.y = -Math.PI / 2;
    o.position.set(x, D.y, 0);
  }
  extrude(
    hood,
    'dark-transfer-box',
    [
      [-3.4, top],
      [3.6, top],
      [3.6, 27.6],
      [2.8, 28.3],
      [-3.4, 28.3],
    ],
    2.2,
    M.anth,
    0.03,
  ).rotation.y = -Math.PI / 2;
  hood.children.at(-1).position.x = -2.85;
  // priestor kotúča je od pracovného priestoru oddelený stenou s posuvnou clonou
  box(enclosure, -8.3, (top + 16) / 2, -4.3, 0.1, top - 16, 6.4, M.cab);
  box(enclosure, -8.3, (top + 16) / 2, 5.1, 0.1, top - 16, 7.6, M.cab);
  box(cab, -10.9, 16, 0.6, 5.2, 0.1, 16.2, M.cab);
  const shutter = box(enclosure, -8.22, (top + 16) / 2, 0.1, 0.06, top - 16.1, 2.6, M.inox);
  shutter.name = 'ATC-shutter';
  shutter.userData.noMerge = true;

  enclosure.traverse((o) => o.isMesh && (o.userData.noMerge = true));

  // ---------------- kryt stĺpa ----------------
  const cover = group('column-cover', cab),
    ch = L.coverTop - top,
    cy = (L.coverTop + top) / 2;
  box(cover, 0, cy, 3.0, cw * 2, ch, 0.12, M.cab);
  for (const s of [-1, 1]) box(cover, s * cw, cy, -6, 0.1, ch, 18, M.cab);
  box(cover, 0, L.coverTop, -6, cw * 2 + 0.1, 0.12, 18.1, M.cab);
  box(cover, 0, cy, -15, cw * 2, ch, 0.12, M.anth);
  for (const [y, z] of [
    [L.coverTop - 0.35, 3.08],
    [top + 2.4, 3.08],
  ])
    for (const x of [-2.4, -0.9, 0.9, 2.4]) cyl(cover, x, y, z, 0.07, 0.04, M.steelD, 'z');
  for (const s of [-1, 1])
    for (const z of [1.8, -3, -8, -13]) cyl(cover, s * 2.97, L.coverTop - 0.4, z, 0.07, 0.04, M.steelD, 'x');

  // ---------------- maják ----------------
  const beacon = group('signal-beacon', cab);
  cyl(beacon, 4.6, top + 0.55, F - 1.2, 0.3, 0.8, M.black);
  const light = (y, color) =>
    cyl(
      beacon,
      4.6,
      y,
      F - 1.2,
      0.27,
      0.55,
      new THREE.MeshStandardMaterial({ color, roughness: 0.35, transparent: true, opacity: 0.9 }),
    );
  const lamps = {
    green: light(top + 1.25, 0x1f9d4c),
    yellow: light(top + 1.85, 0xd99a12),
    red: light(top + 2.45, 0xc4261d),
  };
  cyl(beacon, 4.6, top + 2.8, F - 1.2, 0.29, 0.14, M.black);

  // ---------------- dopravník triesok a rozvádzač vpravo ----------------
  const conv = group('chip-conveyor', bed),
    a0 = [13.6, 4.2],
    a1 = [18.4, 13.2];
  box(conv, 6, 3.7, 1.2, 15.6, 0.9, 3.4, M.anth);
  const ramp = extrude(
    conv,
    'conveyor-incline',
    [
      [a0[0] - 0.6, a0[1] - 1.1],
      [a0[0] + 1.4, a0[1] - 1.1],
      [a1[0] + 1.0, a1[1] - 1.2],
      [a1[0] + 1.0, a1[1] + 0.6],
      [a1[0] - 0.6, a1[1] + 0.8],
      [a0[0] - 0.6, a0[1] + 1.2],
    ],
    3.6,
    M.anth,
  );
  ramp.position.z = -4.4;
  extrude(
    conv,
    'conveyor-spout',
    [
      [a1[0] + 0.9, a1[1] + 0.6],
      [a1[0] + 2.1, a1[1] - 0.4],
      [a1[0] + 2.1, a1[1] - 2.8],
      [a1[0] + 0.9, a1[1] - 2.4],
    ],
    3.2,
    M.black,
  ).position.z = -4.2;
  cyl(conv, a1[0] - 0.2, a1[1] - 0.2, -4.9, 0.55, 0.9, M.steelD, 'z');
  // nádoba na triesky a nádrž chladenia s čerpadlom
  const bin = group('chip-bin', conv);
  for (const x of [18.7, 22.3]) box(bin, x, 5.1, -2.6, 0.12, 5.2, 4.2, M.steelD);
  for (const z of [-4.7, -0.5]) box(bin, 20.5, 5.1, z, 3.7, 5.2, 0.12, M.steelD);
  box(bin, 20.5, 2.5, -2.6, 3.7, 0.12, 4.2, M.steelD);
  for (const x of [19.2, 21.8]) for (const z of [-4.2, -1.0]) cyl(bin, x, 1.4, z, 0.45, 0.3, M.black, 'x');
  for (const x of [19.2, 21.8]) for (const z of [-4.2, -1.0]) box(bin, x, 2.1, z, 0.5, 0.7, 0.4, M.steelD);
  box(bed, 15.6, 2.3, -9.6, 4.2, 3.4, 6.6, M.anth).name = 'coolant-tank';
  cyl(bed, 15.2, 4.9, -8, 0.55, 1.9, M.steelD);
  cyl(bed, 15.2, 6.1, -8, 0.45, 0.6, M.black);
  rod(bed, [15.2, 4.4, -8.4], [13.5, 6.4, -8.4], 0.16, M.rubber);
  const el = group('electric-cabinet', cab);
  box(el, 15.3, 14.4, -10.4, 3.4, 16.6, 9.4, M.anth);
  box(el, 17.03, 14.4, -10.4, 0.06, 15.8, 8.8, M.anth);
  box(el, 17.12, 14.4, -6.8, 0.12, 1.5, 0.3, M.black);
  box(el, 17.1, 20.6, -10.4, 0.1, 1.8, 4.6, M.black);
  for (let i = 0; i < 5; i++) box(el, 17.17, 20 + i * 0.3, -10.4, 0.05, 0.1, 4.3, M.steelD);
  box(el, 17.12, 16.6, -13.2, 0.08, 0.8, 0.8, M.yellow);
  cyl(el, 17.24, 16.6, -13.2, 0.26, 0.2, M.red, 'x');

  // ručná pištoľ na oplach visí na vnútornej strane zadnej steny vpravo
  const gun = group('hand-wash-gun', cab);
  box(gun, 8.6, 19.4, -7.35, 0.5, 0.7, 0.2, M.black);
  rod(gun, [8.6, 19.5, -7.1], [9.5, 19.1, -6.9], 0.09, M.steelD);
  const coil = [];
  for (let i = 0; i <= 72; i++) {
    const a = (i / 72) * Math.PI * 12;
    coil.push(new THREE.Vector3(8.6 + Math.cos(a) * 0.28, 18.9 - (i / 72) * 2.2, -7.1 + Math.sin(a) * 0.22));
  }
  gun.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(coil), 180, 0.06, 6), M.black));

  return {
    doors,
    lamps,
    enclosure,
    setDoors(k) {
      for (const d of doors) d.position.x = d.userData.home - d.userData.travel * k;
    },
    // y – spodok vreteníka
    setFold(y) {
      const h = (y - 7.6) / 4;
      foldZ.forEach((o, i) => {
        o.scale.y = h * 1.06;
        o.position.y = 7.6 + h * (i + 0.5);
      });
    },
    setShutter(k) {
      shutter.position.z = 0.1 - Math.min(1, k * 3) * 2.7;
    },
    update() {},
    seatY,
  };
}
