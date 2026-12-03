// Spoločné stavebné prvky detailných modelov ZEISS PRISMO a MAZAK INTEGREX: textúry z plátna,
// nálepky s textom, PBR paleta (elox, kalená oceľ, chróm, guma, keramika…), skladané mechy, energetická reťaz,
// teleskopické kryty, vetracie mriežky a kruhy skrutiek. Mierka 1 = 100 mm. Bez DOM (testy) vracajú textúry null.
import * as THREE from 'three';

const cache = new Map();
// textúra z plátna; s kľúčom sa nakreslí raz a zdieľa (len deterministické kresby)
export const canvasTex = (w, h, draw, { key = null, repeat = null } = {}) => {
  if (key && cache.has(key)) return cache.get(key);
  if (typeof document === 'undefined') return null;
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  const g = cv.getContext('2d');
  if (!g) return null;
  draw(g, w, h);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if (repeat) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeat[0], repeat[1]);
  }
  if (key) cache.set(key, t);
  return t;
};
// kópia zdieľanej textúry s vlastným opakovaním (mechy rôznej dĺžky)
export const texRepeat = (t, rx, ry) => {
  if (!t) return null;
  const c = t.clone();
  c.wrapS = c.wrapT = THREE.RepeatWrapping;
  c.repeat.set(rx, ry);
  c.needsUpdate = true;
  return c;
};

// kresba textu (jednoriadková nálepka)
export const textDraw =
  (t, color, { size = 0.62, font = 'bold', bg = null, align = 'center', italic = false, family = 'Arial' } = {}) =>
  (g, w, h) => {
    if (bg) {
      g.fillStyle = bg;
      g.fillRect(0, 0, w, h);
    }
    g.fillStyle = color;
    g.font = `${italic ? 'italic ' : ''}${font} ${Math.round(h * size)}px ${family}, sans-serif`;
    g.textAlign = align;
    g.textBaseline = 'middle';
    g.fillText(t, align === 'left' ? w * 0.04 : align === 'right' ? w * 0.96 : w / 2, h / 2);
  };

// nálepka: priehľadná rovina s textúrou, otočená k +z (ry, rx v poradí YXZ)
export const makeDecal =
  (add) =>
  (p, w, h, draw, x, y, z, ry = 0, px = 512, rx = 0) => {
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
    m.receiveShadow = false;
    m.renderOrder = 2;
    return m;
  };

// nálepka ovinutá na valci s osou y (polomer r, stred výšky y, výška h, uhol oblúka arc, stred oblúka smerom k +z)
export const makeWrapDecal =
  (add) =>
  (p, r, y, h, arc, draw, px = 512, x = 0, z = 0) => {
    const tx = canvasTex(px, Math.max(8, Math.round((px * h) / (r * arc))), draw);
    if (!tx) return null;
    const m = add(
      p,
      new THREE.CylinderGeometry(r, r, h, 32, 1, true, -arc / 2, arc),
      new THREE.MeshStandardMaterial({
        map: tx,
        transparent: true,
        roughness: 0.45,
        metalness: 0.1,
        depthWrite: false,
      }),
      x,
      y,
      z,
    );
    m.userData.noMerge = true;
    m.castShadow = false;
    m.receiveShadow = false;
    m.renderOrder = 2;
    return m;
  };

const std = (hex, roughness, metalness, o = {}) =>
  new THREE.MeshStandardMaterial({ color: new THREE.Color(hex).convertSRGBToLinear(), roughness, metalness, ...o });

// brúsený povrch: jemné pozdĺžne ryhy (hliník, nerez)
const brushedTex = () =>
  canvasTex(
    256,
    256,
    (g, w, h) => {
      g.fillStyle = '#c4c8cc';
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < 1400; i++) {
        const v = 165 + ((i * 97) % 80);
        g.fillStyle = `rgba(${v},${v + 3},${v + 6},0.12)`;
        g.fillRect(0, (i * 53) % h, w, 1);
      }
    },
    { key: 'mk:brushed', repeat: [1, 1] },
  );

// PBR paleta materiálov – každá stavba dostane vlastné inštancie (scéna ich pri zatvorení uvoľní)
export function pbrMats() {
  const brushed = brushedTex();
  return {
    castIron: std(0x4a4e52, 0.82, 0.35), // liatina (surový odliatok)
    anodized: std(0xb3b9be, 0.36, 0.85), // eloxovaný hliník (prírodný)
    anodDark: std(0x2b2f34, 0.42, 0.65), // čierny elox
    brushed: std(0xd2d6d9, 0.3, 0.9, { map: brushed }), // brúsený hliník / nerez
    chrome: std(0xeef1f3, 0.07, 1.0), // chróm (tyče, matice)
    hardened: std(0xa2a8ae, 0.2, 0.95), // kalená brúsená oceľ
    rail: std(0x2f3439, 0.24, 0.85), // tmavé lineárne vedenie
    rubber: std(0x151617, 0.92, 0.0), // guma (tlmiče, tesnenia)
    seal: std(0x222426, 0.8, 0.0),
    gold: std(0xd0a24a, 0.26, 0.95), // pozlátený krúžok
    ceramic: std(0xf3f1ea, 0.22, 0.0),
    plastic: std(0x26282b, 0.55, 0.05), // plastová energetická reťaz
    cable: std(0x18191b, 0.6, 0.05),
    screw: std(0x6f767c, 0.35, 0.85),
    copper: std(0xb06a3c, 0.32, 0.9),
    led: new THREE.MeshBasicMaterial({ color: 0xf4f9ff, toneMapped: false }),
    ledGreen: new THREE.MeshBasicMaterial({ color: 0x38f07a, toneMapped: false }),
    smoked: std(0x0d1114, 0.08, 0.2, { transparent: true, opacity: 0.55, depthWrite: false }),
  };
}

// skladaný mech: pruhy kolmé na smer stláčania (axis 'u' – záhyby sa opakujú pozdĺž u, 'v' – pozdĺž v)
export const bellowsTex = (light = '#4a4e53', dark = '#0b0c0d', axis = 'v') =>
  canvasTex(
    64,
    64,
    (g, w, h) => {
      const gr = axis === 'u' ? g.createLinearGradient(0, 0, w, 0) : g.createLinearGradient(0, 0, 0, h);
      gr.addColorStop(0, dark);
      gr.addColorStop(0.45, light);
      gr.addColorStop(0.55, light);
      gr.addColorStop(1, dark);
      g.fillStyle = gr;
      g.fillRect(0, 0, w, h);
    },
    { key: `mk:bellows:${light}:${dark}:${axis}` },
  );

// optické pravítko (sklenené meradlo) – jemné rysky opakované pozdĺž u ('u') alebo v ('v'); rx × ry opakovaní
export const scaleTex = (axis = 'u', rx = 1, ry = 1) => {
  const t = canvasTex(
    axis === 'u' ? 1024 : 32,
    axis === 'u' ? 32 : 1024,
    (g, w, h) => {
      g.fillStyle = '#2a2b22';
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#c9c29a';
      const n = axis === 'u' ? w : h,
        m = axis === 'u' ? h : w;
      for (let i = 0; i < n; i += 4) {
        const a = i % 40 === 0 ? 4 : 12;
        if (axis === 'u') g.fillRect(i, a, 1, m - 2 * a);
        else g.fillRect(a, i, m - 2 * a, 1);
      }
    },
    { key: `mk:scale:${axis}` },
  );
  return texRepeat(t, rx, ry);
};

// vetracia mriežka: rad vodorovných štrbín (k +z) v rodičovi
export function louvres(kit, p, x0, x1, y0, y1, z, n, mat, depth = 0.04) {
  const h = (y1 - y0) / n;
  for (let i = 0; i < n; i++) kit.box(p, x0, x1, y0 + i * h + h * 0.25, y0 + i * h + h * 0.75, z, z + depth, mat);
}
// škára medzi plechmi (tmavá drážka) – obdĺžnikový obrys v rovine z = const
export function seamRect(kit, p, x0, x1, y0, y1, z, mat, t = 0.025) {
  kit.box(p, x0, x1, y0, y0 + t, z, z + 0.01, mat);
  kit.box(p, x0, x1, y1 - t, y1, z, z + 0.01, mat);
  kit.box(p, x0, x0 + t, y0, y1, z, z + 0.01, mat);
  kit.box(p, x1 - t, x1, y0, y1, z, z + 0.01, mat);
}
// kruh skrutiek so šesťhrannou hlavou; axis = os kruhu ('x' | 'y' | 'z'), c = stred, a = poloha čela na osi
export function boltCircle(kit, p, axis, n, R, c, a, r, h, mat, phase = 0) {
  for (let i = 0; i < n; i++) {
    const t = phase + (i / n) * Math.PI * 2,
      u = Math.cos(t) * R,
      v = Math.sin(t) * R;
    if (axis === 'x') kit.cylX(p, r, r, a, a + h, c[0] + u, c[1] + v, mat, 6);
    else if (axis === 'y') kit.cylY(p, r, r, a, a + h, c[0] + u, c[1] + v, mat, 6);
    else kit.cylZ(p, r, r, a, a + h, c[0] + u, c[1] + v, mat, 6);
  }
}

// energetická reťaz v rovine xy rodiča: spodná vetva leží od pevného bodu F, slučka s polomerom r,
// horná vetva končí v pohyblivom bode P (oba na osi x); dir = strana slučky (+1 / −1), len = dĺžka reťaze
export function energyChain(p, mat, { len, r, pitch = 0.11, w = 0.28, h = 0.1, dir = 1 }) {
  const n = Math.ceil(len / pitch);
  const geo = new THREE.BoxGeometry(pitch * 0.9, h, w);
  const mesh = new THREE.InstancedMesh(geo, mat, n);
  mesh.userData.noMerge = true;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  mesh.name = 'energy-chain';
  p.add(mesh);
  const m4 = new THREE.Matrix4(),
    q = new THREE.Quaternion(),
    z = new THREE.Vector3(0, 0, 1),
    v = new THREE.Vector3(),
    one = new THREE.Vector3(1, 1, 1);
  const set = (F, P) => {
    const xL = (F + P) / 2 + (dir * (len - Math.PI * r)) / 2;
    const A = Math.max(0, (xL - F) * dir);
    for (let i = 0; i < n; i++) {
      const s = (i + 0.5) * pitch;
      let ang = 0;
      if (s < A) v.set(F + dir * s, 0, 0);
      else if (s < A + Math.PI * r) {
        const t = (s - A) / r;
        v.set(xL + dir * r * Math.sin(t), r - r * Math.cos(t), 0);
        ang = dir * t;
      } else {
        v.set(xL - dir * (s - A - Math.PI * r), 2 * r, 0);
        ang = Math.PI;
      }
      q.setFromAxisAngle(z, ang);
      mesh.setMatrixAt(i, m4.compose(v, q, one));
    }
    mesh.instanceMatrix.needsUpdate = true;
  };
  set(0, 0);
  return { mesh, set };
}

// teleskopický kryt pozdĺž osi x: n vnorených plechových dielov medzi a (pevný koniec, najväčší diel) a b;
// prierez y0…y1 × z0…z1, každý ďalší diel je o step nižší a užší; vráti set(a, b)
export function telescopic(p, mat, { n = 5, y0, y1, z0, z1, step = 0.05, lmin = 0.6, name = 'telescopic-cover' }) {
  const g = new THREE.Group();
  g.name = name;
  p.add(g);
  const segs = [];
  for (let i = 0; i < n; i++) {
    const hy = y1 - y0 - i * step,
      dz = z1 - z0 - 2 * i * step;
    const m = new THREE.Mesh(new THREE.BoxGeometry(1, hy, dz), mat);
    m.position.set(0, y0 + hy / 2, (z0 + z1) / 2);
    m.castShadow = m.receiveShadow = true;
    m.userData.noMerge = true;
    g.add(m);
    // stierač na čele dielu
    const lip = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.04, dz + 0.02), mat);
    lip.position.set(0, hy / 2 + 0.01, 0);
    m.add(lip);
    segs.push(m);
  }
  const set = (a, b) => {
    const S = Math.abs(b - a),
      d = Math.sign(b - a) || 1;
    g.visible = S > 0.05;
    if (!g.visible) return;
    const L = Math.min(S, Math.max(lmin, (S + (n - 1) * 0.12) / n));
    segs.forEach((m, i) => {
      const s0 = a + d * i * ((S - L) / Math.max(1, n - 1));
      m.scale.x = L;
      m.position.x = s0 + (d * L) / 2;
      // stierač na voľnom čele dielu (lokálne ±0.5 = koniec dielu, mierka sa vyrovná)
      m.children[0].position.x = d * 0.5;
      m.children[0].scale.x = 1 / L;
    });
  };
  return { group: g, segs, set };
}
