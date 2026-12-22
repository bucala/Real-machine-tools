// Pult MAS MCV 1000 podľa katalógu (str. 1, 9 a 11): tmavá plechová skrinka na stĺpiku, naklonená obrazovka, strmá
// klávesnica, strieborné madlo vpredu a ručné koliesko so skrúteným káblom na pravom boku.
import * as THREE from 'three';
import { bevelBox } from '../../core/bevel';
import { ITNC_CONTROL_LAYOUT as C, ITNC_MONITOR_LAYOUT as D, itncKeyLayout } from './itncLayout';

export const ITNC_SLOPE = (42 * Math.PI) / 180;

export function createItncPanel(parent, M, tex) {
  const box = (g, x, y, z, w, h, d, mat) => {
    const o = new THREE.Mesh(bevelBox(w, h, d), mat);
    o.position.set(x, y, z);
    o.castShadow = true;
    g.add(o);
    return o;
  };
  const cyl = (g, x, y, z, r, h, mat, axis = 'y') => {
    const o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 24), mat);
    o.position.set(x, y, z);
    if (axis === 'x') o.rotation.z = Math.PI / 2;
    if (axis === 'z') o.rotation.x = Math.PI / 2;
    o.castShadow = true;
    g.add(o);
    return o;
  };
  const color = (hex, rough = 0.5, metal = 0.12) =>
    new THREE.MeshStandardMaterial({
      color: new THREE.Color().setHex(hex).convertSRGBToLinear(),
      roughness: rough,
      metalness: metal,
    });
  const plate = color(0xb4b9bd, 0.42, 0.35);
  const caps = { white: color(0xeceeef), dark: color(0x30363b), orange: color(0xd0460f) };
  const g = new THREE.Group();
  g.name = 'iTNC-console';
  parent.add(g);

  // zadná hrana klávesnice (spoj s obrazovkou) je v počiatku skupiny
  const depth = C.depth + 0.3,
    frontY = -depth * Math.sin(ITNC_SLOPE),
    frontZ = depth * Math.cos(ITNC_SLOPE);
  const tilt = (-14 * Math.PI) / 180,
    topY = (D.height + 0.35) * Math.cos(tilt),
    topZ = (D.height + 0.35) * Math.sin(tilt);
  // bočný rez skrinky: obrazovka, klávesnica, zvislé čelo a šikmé dno
  const profile = [
    [topZ - 0.75, topY - 0.1],
    [topZ, topY],
    [0, 0],
    [frontZ, frontY],
    [frontZ + 0.1, frontY - 1.75],
    [frontZ - 1.2, frontY - 1.75],
    [-0.95, frontY + 1.2],
    [-0.95, 0.2],
  ];
  const s = new THREE.Shape(profile.map(([z, y]) => new THREE.Vector2(-z, y)));
  const body = new THREE.Mesh(
    new THREE.ExtrudeGeometry(s, {
      depth: 4.4,
      bevelEnabled: true,
      bevelSize: 0.03,
      bevelThickness: 0.03,
      bevelSegments: 1,
    }),
    M.anth,
  );
  body.name = 'iTNC-housing';
  body.rotation.y = Math.PI / 2;
  body.position.x = -2.2;
  body.castShadow = true;
  g.add(body);

  const deck = new THREE.Group();
  deck.name = 'iTNC-keyboard';
  deck.rotation.x = ITNC_SLOPE;
  deck.position.set(0, 0.03, 0.02);
  g.add(deck);
  box(deck, 0, 0.05, C.depth / 2 + 0.12, C.width, 0.06, C.depth, plate);
  const at = (z) => z + 0.12;
  box(deck, 1.24, 0.083, at(0.6), 1.28, 0.012, 0.94, caps.dark);
  const keys = itncKeyLayout(),
    controls = { buttons: {}, knobs: {} };
  for (const [name, mat] of Object.entries(caps)) {
    const list = keys.filter((k) => k.mat === name && !k.control),
      mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), mat, list.length),
      m = new THREE.Matrix4();
    mesh.name = `itnc-keycaps-${name}`;
    list.forEach((k, i) =>
      mesh.setMatrixAt(
        i,
        m.compose(new THREE.Vector3(k.x, 0.12, at(k.z)), new THREE.Quaternion(), new THREE.Vector3(k.w, 0.08, k.d)),
      ),
    );
    deck.add(mesh);
  }
  for (const k of keys.filter((k) => k.control)) {
    const b = new THREE.Group();
    b.position.set(k.x, 0, at(k.z));
    deck.add(b);
    box(b, 0, 0.12, 0, k.w, 0.08, k.d, caps[k.mat]);
    controls.buttons[k.control] = b;
  }
  if (tex) {
    const labels = tex(1024, Math.round((1024 * C.depth) / C.width), (q, w, h) => {
      q.clearRect(0, 0, w, h);
      q.textAlign = 'center';
      q.textBaseline = 'middle';
      const X = (x) => (x / C.width + 0.5) * w,
        Y = (z) => (z / C.depth) * h;
      for (const k of keys) {
        q.fillStyle = k.mat === 'white' ? '#23292e' : '#f1f3f4';
        q.font = `bold ${k.label.length > 3 ? 15 : k.label.length > 2 ? 18 : 24}px sans-serif`;
        q.fillText(k.label, X(k.x), Y(k.z));
      }
      q.fillStyle = '#4b5359';
      q.font = 'bold 26px sans-serif';
      q.fillText('HEIDENHAIN', X(C.brand.x), Y(C.brand.z));
      q.strokeStyle = '#30363b';
      q.lineWidth = 3;
      for (const [id, p] of Object.entries(C.dials)) {
        for (let i = 0; i <= 10; i++) {
          const a = ((-140 + i * 28) * Math.PI) / 180,
            r0 = (w * 0.2) / C.width,
            r1 = (w * 0.235) / C.width;
          q.beginPath();
          q.moveTo(X(p.x) + Math.sin(a) * r0, Y(p.z) - Math.cos(a) * r0);
          q.lineTo(X(p.x) + Math.sin(a) * r1, Y(p.z) - Math.cos(a) * r1);
          q.stroke();
        }
        q.font = 'bold 18px sans-serif';
        q.fillStyle = '#30363b';
        q.fillText(id === 'feed' ? 'F %' : 'FMAX %', X(p.x), Y(p.z + 0.32));
      }
    });
    const face = new THREE.Mesh(
      new THREE.PlaneGeometry(C.width, C.depth),
      new THREE.MeshBasicMaterial({ map: labels.tx, transparent: true, depthWrite: false, toneMapped: false }),
    );
    face.userData.controlPassThrough = true;
    face.rotation.x = -Math.PI / 2;
    face.position.set(0, 0.168, at(C.depth / 2));
    deck.add(face);
  }
  const e = C.buttons.emergency;
  cyl(deck, e.x, 0.12, at(e.z), e.r, 0.08, M.yellow);
  controls.buttons.emergency = cyl(deck, e.x, 0.25, at(e.z), 0.15, 0.2, M.red);
  for (const id of ['start', 'hold']) {
    const { x, z, r } = C.buttons[id];
    cyl(deck, x, 0.1, at(z), r, 0.06, M.steel);
    controls.buttons[id] = cyl(deck, x, 0.15, at(z), r * 0.78, 0.06, id === 'hold' ? M.red : color(0x2aa35a));
  }
  for (const [id, p] of Object.entries(C.dials)) {
    const k = new THREE.Group();
    k.position.set(p.x, 0, at(p.z));
    deck.add(k);
    cyl(k, 0, 0.11, 0, p.r, 0.07, M.steelD);
    cyl(k, 0, 0.24, 0, p.r * 0.72, 0.22, M.black);
    box(k, 0, 0.36, -0.03, 0.035, 0.02, 0.14, M.cab);
    controls.knobs[id] = k;
  }

  const monitor = new THREE.Group();
  monitor.name = 'iTNC-monitor';
  monitor.rotation.x = tilt;
  monitor.position.set(0, 0.16, 0.02);
  g.add(monitor);
  box(monitor, 0, D.height / 2, 0.04, D.width, D.height, 0.07, plate);
  box(monitor, D.screen.x, D.screen.y, 0.08, D.screen.width + 0.14, D.screen.height + 0.14, 0.02, M.black);
  const display = new THREE.Mesh(
    new THREE.PlaneGeometry(D.screen.width, D.screen.height),
    new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }),
  );
  display.position.set(D.screen.x, D.screen.y, 0.095);
  monitor.add(display);
  for (const k of D.keys) box(monitor, k.x, k.y, 0.1, k.width, k.height, 0.06, caps.white);

  // madlo pred skrinkou
  const hy = frontY - 0.75,
    hz = frontZ + 0.5;
  cyl(g, 0, hy, hz, 0.1, 4.7, M.steel, 'x').name = 'iTNC-front-handle';
  for (const x of [-1.9, 1.9]) box(g, x, hy, hz - 0.22, 0.14, 0.14, 0.5, M.black);

  // ručné koliesko HR na pravom boku
  const hr = new THREE.Group();
  hr.name = 'HR-handwheel';
  hr.position.set(2.52, topY - 1.6, topZ - 0.15);
  hr.rotation.z = 0;
  g.add(hr);
  box(hr, 0, 0, 0, 0.45, 2.3, 0.75, M.black);
  cyl(hr, 0.38, 0.55, 0, 0.36, 0.3, M.black, 'x');
  cyl(hr, 0.58, 0.72, 0.12, 0.06, 0.16, M.steel, 'x');
  cyl(hr, 0.3, 1.0, 0, 0.11, 0.22, M.red, 'x');
  for (let r = 0; r < 4; r++)
    for (const z of [-0.18, 0.18]) box(hr, 0.24, -0.1 - r * 0.22, z, 0.05, 0.15, 0.24, r ? caps.white : caps.orange);
  const pts = [new THREE.Vector3(2.52, topY - 2.75, topZ - 0.15), new THREE.Vector3(2.55, -0.6, -0.4)];
  for (let i = 0; i <= 120; i++) {
    const a = (i / 120) * Math.PI * 20;
    pts.push(new THREE.Vector3(2.55 + 0.14 * Math.cos(a), -1.1 - (i / 120) * 2.6, -0.3 + 0.14 * Math.sin(a)));
  }
  pts.push(new THREE.Vector3(2.2, -5.0, -0.1), new THREE.Vector3(1.2, -5.2, 0.5), new THREE.Vector3(0.3, -4.7, 0.9));
  const cable = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 300, 0.045, 6, false), M.black);
  cable.name = 'HR-coiled-cable';
  g.add(cable);
  return { group: g, display, deck, monitor, body, keys, controls, frontY, frontZ, bottomY: frontY - 1.75 };
}
