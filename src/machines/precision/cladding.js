// Detail krytov moderných strojov: škáry plechov, servisné panely s rýchlouzávermi, dvere s pántami a
// otočnou kľučkou, filtračné ventilátory, žalúzie, strešné poklopy, závesné oká, štítky a výstrahy.
// Každý stroj má v DRESS zoznam plôch; plocha = strana (F, B, L, R, T), jej poloha v scéne a nosná skupina.
// Rozloženie je podľa fotografií výrobcov len približné, polohy menších prvkov sú odhad.
import * as THREE from 'three';
import { std } from '../../core/kit';
import { canvasTex } from './precisionDetail';

const SIDE = {
  F: { ax: 2, s: 1, u: 0, v: 1, rot: [0, 0] },
  B: { ax: 2, s: -1, u: 0, v: 1, rot: [0, Math.PI] },
  L: { ax: 0, s: -1, u: 2, v: 1, rot: [0, -Math.PI / 2] },
  R: { ax: 0, s: 1, u: 2, v: 1, rot: [0, Math.PI / 2] },
  T: { ax: 1, s: 1, u: 0, v: 2, rot: [-Math.PI / 2, 0] },
};

const warnDraw = (bolt) => (g, w, h) => {
  g.clearRect(0, 0, w, h);
  g.fillStyle = '#f4c414';
  g.strokeStyle = '#15171a';
  g.lineWidth = w * 0.07;
  g.lineJoin = 'round';
  g.beginPath();
  g.moveTo(w / 2, h * 0.09);
  g.lineTo(w * 0.94, h * 0.88);
  g.lineTo(w * 0.06, h * 0.88);
  g.closePath();
  g.fill();
  g.stroke();
  g.fillStyle = '#15171a';
  g.beginPath();
  if (bolt)
    [
      [0.55, 0.32],
      [0.4, 0.58],
      [0.5, 0.58],
      [0.44, 0.8],
      [0.62, 0.5],
      [0.52, 0.5],
    ].forEach(([x, y], i) => (i ? g.lineTo(x * w, y * h) : g.moveTo(x * w, y * h)));
  else {
    g.rect(w * 0.465, h * 0.34, w * 0.07, h * 0.28);
    g.rect(w * 0.465, h * 0.68, w * 0.07, h * 0.08);
  }
  g.fill();
};
const plateDraw = (title, rows) => (g, w, h) => {
  g.fillStyle = '#c9ced2';
  g.fillRect(0, 0, w, h);
  g.strokeStyle = '#5a6268';
  g.lineWidth = 4;
  g.strokeRect(6, 6, w - 12, h - 12);
  g.fillStyle = '#1b1f23';
  g.font = `bold ${h * 0.17}px Arial, sans-serif`;
  g.fillText(title, w * 0.06, h * 0.25);
  g.font = `${h * 0.115}px Arial, sans-serif`;
  rows.forEach((r, i) => g.fillText(r, w * 0.06, h * (0.45 + i * 0.16)));
};
const textDecal = (t, color) => (g, w, h) => {
  g.clearRect(0, 0, w, h);
  g.fillStyle = color;
  g.font = `bold ${h * 0.6}px Arial, sans-serif`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(t, w / 2, h / 2, w * 0.96);
};

// materiály podľa odtieňa stroja (svetlý / tmavý kryt)
const mats = (dark, skin = dark ? 0x24282c : 0xdfe2e4) => ({
  seam: std(dark ? 0x050607 : 0x5d656b, 0.9, 0),
  skin: std(skin, 0.55, 0.08),
  rim: std(dark ? 0x3b4147 : 0xb9bfc4, 0.45, 0.35),
  black: std(0x17191b, 0.5, 0.1),
  slot: std(0x0b0c0d, 0.95, 0),
  metal: std(0xa9b0b6, 0.3, 0.85),
  brass: std(0xc79b45, 0.35, 0.85),
  yellow: std(0xf0c419, 0.5, 0.05),
  red: std(0xc8202b, 0.45, 0.05),
  blue: std(0x2a63b8, 0.5, 0.05),
  hose: std(0x202326, 0.7, 0),
  glass: std(0x1a2126, 0.12, 0.3),
  white: std(0xf4f5f5, 0.7, 0),
});

function faceTools(p, side, at, M) {
  const S = SIDE[side];
  const place = (u, v, d) => {
    const o = [0, 0, 0];
    o[S.u] = u;
    o[S.v] = v;
    o[S.ax] = at + S.s * d;
    return o;
  };
  const add = (geo, mat, u, v, d, cast = false) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(...place(u, v, d));
    m.castShadow = cast;
    m.receiveShadow = true;
    p.add(m);
    return m;
  };
  const box = (u0, u1, v0, v1, d0, d1, mat) => {
    const dim = [0, 0, 0];
    dim[S.u] = u1 - u0;
    dim[S.v] = v1 - v0;
    dim[S.ax] = d1 - d0;
    return add(new THREE.BoxGeometry(...dim), mat, (u0 + u1) / 2, (v0 + v1) / 2, (d0 + d1) / 2, d1 > 0.25);
  };
  const cyl = (u, v, r, d0, d1, mat, n = 16) => {
    const m = add(new THREE.CylinderGeometry(r, r, d1 - d0, n), mat, u, v, (d0 + d1) / 2, d1 > 0.25);
    if (S.ax === 2) m.rotation.x = Math.PI / 2;
    if (S.ax === 0) m.rotation.z = Math.PI / 2;
    return m;
  };
  const decal = (u, v, w, h, key, draw, px = 256) => {
    const map = canvasTex(px, Math.max(8, Math.round((px * h) / w)), draw, { key });
    if (!map) return;
    const m = add(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshStandardMaterial({ map, transparent: true, roughness: 0.5, depthWrite: false }),
      u,
      v,
      0.07,
    );
    m.rotation.set(S.rot[0], S.rot[1], 0, 'YXZ');
    m.renderOrder = 2;
    m.userData.noMerge = true;
  };
  const T = {
    box,
    cyl,
    // škáry: zvislá (u) a vodorovná (v)
    seamV: (u, v0, v1) => box(u - 0.02, u + 0.02, v0, v1, 0, 0.02, M.seam),
    seamH: (v, u0, u1) => box(u0, u1, v - 0.02, v + 0.02, 0, 0.02, M.seam),
    // rýchlouzáver s drážkou
    lock: (u, v, d = 0.05) => {
      cyl(u, v, 0.13, 0, d + 0.03, M.metal);
      box(u - 0.08, u + 0.08, v - 0.015, v + 0.015, d + 0.03, d + 0.04, M.slot);
    },
    // otočná kľučka rozvádzača so zámkom
    latch: (u, v) => {
      box(u - 0.17, u + 0.17, v - 0.75, v + 0.75, 0.03, 0.12, M.black);
      box(u - 0.09, u + 0.09, v - 0.6, v + 0.3, 0.12, 0.24, M.black);
      cyl(u, v + 0.5, 0.09, 0.12, 0.17, M.metal);
    },
    hinge: (u, v) => box(u - 0.08, u + 0.08, v - 0.3, v + 0.3, 0.02, 0.16, M.black),
    // skrutkovaný panel: tenký plech so škárou okolo
    panel: (u0, u1, v0, v1, { locks = true, skin = true } = {}) => {
      box(u0 - 0.05, u1 + 0.05, v0 - 0.05, v1 + 0.05, 0, 0.02, M.seam);
      if (skin) box(u0, u1, v0, v1, 0.02, 0.06, M.skin);
      if (locks) for (const u of [u0 + 0.35, u1 - 0.35]) for (const v of [v0 + 0.35, v1 - 0.35]) T.lock(u, v);
    },
    // dvere: panel, pánty na strane h (0 = u0, 1 = u1), kľučka na opačnej
    door: (u0, u1, v0, v1, h = 0) => {
      T.panel(u0, u1, v0, v1, { locks: false });
      const uh = h ? u1 - 0.02 : u0 + 0.02;
      for (const v of [v0 + 0.8, (v0 + v1) / 2, v1 - 0.8]) T.hinge(uh, v);
      T.latch(h ? u0 + 0.45 : u1 - 0.45, (v0 + v1) / 2);
    },
    // žalúzia: rám, tmavá dutina a lamely
    vent: (u0, u1, v0, v1) => {
      box(u0 - 0.1, u1 + 0.1, v0 - 0.1, v1 + 0.1, 0.02, 0.08, M.rim);
      box(u0, u1, v0, v1, 0.08, 0.09, M.slot);
      const n = Math.max(3, Math.round((v1 - v0) / 0.32));
      for (let i = 0; i < n; i++) {
        const v = v0 + ((i + 0.5) * (v1 - v0)) / n;
        box(u0, u1, v - 0.07, v + 0.07, 0.09, 0.15, M.skin);
      }
    },
    // filtračný ventilátor rozvádzača
    fan: (u, v, a = 1.25) => {
      box(u - a, u + a, v - a, v + a, 0.02, 0.14, M.rim);
      box(u - a * 0.84, u + a * 0.84, v - a * 0.84, v + a * 0.84, 0.14, 0.15, M.slot);
      for (let i = -4; i <= 4; i++)
        box(u - a * 0.84, u + a * 0.84, v + i * a * 0.185 - 0.05, v + i * a * 0.185 + 0.05, 0.15, 0.2, M.rim);
    },
    // strešný poklop s madlami
    hatch: (u0, u1, v0, v1) => {
      box(u0 - 0.05, u1 + 0.05, v0 - 0.05, v1 + 0.05, 0, 0.03, M.seam);
      box(u0, u1, v0, v1, 0.03, 0.22, M.skin);
      const v = (v0 + v1) / 2;
      for (const u of [u0 + 0.6, u1 - 0.6]) {
        box(u - 0.06, u + 0.06, v - 0.7, v + 0.7, 0.42, 0.52, M.black);
        for (const q of [-0.62, 0.62]) box(u - 0.06, u + 0.06, v + q - 0.07, v + q + 0.07, 0.22, 0.42, M.black);
      }
      for (const u of [u0 + 0.3, u1 - 0.3]) for (const q of [v0 + 0.3, v1 - 0.3]) T.lock(u, q, 0.22);
    },
    // závesné oko (len strecha)
    eye: (u, v) => {
      cyl(u, v, 0.24, 0, 0.12, M.metal, 6);
      const m = add(new THREE.TorusGeometry(0.24, 0.07, 8, 20), M.brass, u, v, 0.36, true);
      if (side !== 'T') m.rotation.y = S.rot[1];
    },
    // výrez na vidly vysokozdvižného vozíka
    fork: (u, v) => {
      box(u - 1.1, u + 1.1, v - 0.5, v + 0.5, 0.01, 0.05, M.rim);
      box(u - 0.95, u + 0.95, v - 0.36, v + 0.36, 0.05, 0.06, M.slot);
    },
    // hlavný vypínač (žltý podklad, červená kľučka)
    mainSwitch: (u, v) => {
      box(u - 0.4, u + 0.4, v - 0.4, v + 0.4, 0.02, 0.1, M.yellow);
      cyl(u, v, 0.27, 0.1, 0.18, M.red);
      box(u - 0.08, u + 0.08, v - 0.3, v + 0.3, 0.18, 0.34, M.red);
    },
    // rad káblových vývodiek na plechu
    glands: (u, v, n = 4) => {
      const w = n * 0.32;
      box(u - w, u + w, v - 0.4, v + 0.4, 0.01, 0.07, M.rim);
      for (let i = 0; i < n; i++) {
        const x = u - w + 0.32 + i * 0.64;
        cyl(x, v, 0.2, 0.07, 0.22, M.black, 6);
        cyl(x, v, 0.11, 0.22, 0.5, M.hose, 10);
      }
    },
    // vzduchová jednotka: filter, regulátor s manometrom a olejovač
    air: (u, v) => {
      box(u - 1.1, u + 1.1, v - 0.2, v + 1, 0.02, 0.08, M.rim);
      for (const k of [-0.6, 0, 0.6]) {
        box(u + k - 0.24, u + k + 0.24, v + 0.35, v + 0.85, 0.08, 0.5, M.metal);
        if (k) box(u + k - 0.18, u + k + 0.18, v - 0.45, v + 0.35, 0.12, 0.46, M.blue);
      }
      cyl(u, v + 0.6, 0.22, 0.5, 0.6, M.black);
      cyl(u, v + 0.6, 0.18, 0.6, 0.61, M.white);
    },
    window: (u0, u1, v0, v1) => {
      box(u0 - 0.18, u1 + 0.18, v0 - 0.18, v1 + 0.18, 0.05, 0.12, M.black);
      box(u0, u1, v0, v1, 0.12, 0.14, M.glass);
    },
    warn: (u, v, bolt = true, a = 0.95) => decal(u, v, a, a, `clad:warn:${bolt}`, warnDraw(bolt), 128),
    plate: (u, v, title, rows, w = 1.9) =>
      decal(u, v, w, w * 0.58, `clad:plate:${title}:${rows.join('|')}`, plateDraw(title, rows)),
    text: (u, v, t, w, h, color) => decal(u, v, w, h, `clad:text:${t}:${color}`, textDecal(t, color)),
  };
  return T;
}

const SUPPLY = ['3/PE ~ 400 V  50 Hz', 'CE'];
// zadná skriňa Hermle: servisné kryty bokov, strecha s poklopom a horný zadný plech kabíny
const hermleFaces = ({ half, top, rear, body, roof, back = -12.5 }) => {
  const mid = (rear + back) / 2;
  return [
    ...['L', 'R'].map((s) => [
      s,
      s === 'L' ? -half : half,
      'kabina',
      (f) => {
        f.panel(rear + 0.8, mid - 0.2, 2.4, top - 1, { locks: false });
        f.panel(mid + 0.2, back - 1.6, 2.4, top - 1, { locks: false });
        for (const [u, h] of [
          [rear + 0.82, 0],
          [back - 1.62, 1],
        ]) {
          for (const v of [3.6, top / 2, top - 2.4]) f.hinge(u, v);
          f.latch(mid + (h ? 0.7 : -0.7), top / 2 + 0.6);
        }
        for (const u of [(rear + 0.8 + mid) / 2, (mid + back - 1.6) / 2]) {
          f.fan(u, top - 4.4);
          f.vent(u - 1.8, u + 1.8, 3.6, 5.8);
        }
        f.warn(mid - 3, top / 2 + 1.6);
      },
    ]),
    [
      'T',
      top,
      'kabina',
      (f) => {
        f.hatch(1.5 - half, half - 1.5, rear + 1.6, mid - 0.6);
        f.vent(2 - half, half - 2, mid + 1.2, back - 2.6);
        for (const x of [0.7 - half, half - 0.7]) for (const z of [rear + 0.7, back - 0.9]) f.eye(x, z);
      },
    ],
    [
      'B',
      back,
      'kabina',
      (f) => {
        f.panel(1 - body, -0.4, top + 0.9, roof - 1);
        f.panel(0.4, body - 1, top + 0.9, roof - 1);
      },
    ],
  ];
};
// [strana, poloha, nosná skupina, kresba]
export const DRESS = {
  // C 32 U a C 42 U majú rozdielne rozmery zadnej skrine a kabíny
  c32: { dark: false, faces: hermleFaces({ half: 8.12, top: 19.92, rear: -27.94, body: 11.35, roof: 26.6 }) },
  c42: {
    dark: false,
    faces: hermleFaces({ half: 8.76, top: 17.5, rear: -31.14, back: -15.35, body: 12.25, roof: 26.5 }),
  },
  roeders: {
    dark: false,
    faces: [
      [
        'L',
        -16.24,
        'kabina',
        (f) => {
          f.seamH(25.6, -22.7, 4.1);
          f.seamV(-9.6, 7.4, 35.3);
          f.panel(-21.6, -11, 27, 34.4);
          f.vent(-19.6, -13, 28.6, 31);
          f.panel(-8.4, 3, 27, 34.4);
          f.warn(-2.6, 32.2, false);
        },
      ],
      [
        'R',
        11.09,
        'kabina',
        (f) => {
          f.door(-20.4, -10, 8.4, 24.4, 0);
          f.vent(-18.8, -12.6, 9.8, 12);
          f.warn(-15.2, 20.6);
          f.seamH(25.6, -22.7, 4.1);
          f.seamV(-8.8, 7.4, 35.3);
          f.panel(-7.8, 3.2, 27, 34.4);
          f.plate(0.8, 21, 'RXU 1001 DSH', SUPPLY);
        },
      ],
      [
        'B',
        -22.9,
        'kabina',
        (f) => {
          f.door(-15.4, -7.8, 8.4, 24, 1);
          f.warn(-11.6, 20.6);
          f.vent(-14, -9.2, 9.8, 12);
          f.panel(-15.4, -7.8, 26.4, 34.4);
          f.panel(-4.6, 2.8, 26.4, 34.4);
        },
      ],
      [
        'B',
        -37.1,
        'kabina',
        (f) => {
          for (const x of [-4.5, 0, 5.5]) {
            f.fan(x, 4.4, 1.2);
            f.warn(x, 19.6);
          }
          f.fan(-4.5, 22.2, 1.2);
          f.fan(0, 22.2, 1.2);
        },
      ],
      [
        'T',
        35.52,
        'kabina',
        (f) => {
          f.hatch(-14.6, -3.6, -20.8, 2);
          f.hatch(-1.6, 9.4, -20.8, 2);
          for (const x of [-15.5, 10.2]) for (const z of [-22, 3.4]) f.eye(x, z);
        },
      ],
      ['F', 4.22, 'kabina', (f) => f.seamV(-2.6, 28.1, 35.3)],
    ],
  },
  oscarmax: {
    dark: false,
    skin: 0xc3c8c7,
    faces: [
      [
        'L',
        -8.68,
        'lozko',
        (f) => {
          f.vent(-11.2, -5.8, 1.7, 2.9);
          f.vent(-2.8, 2.6, 1.7, 2.9);
          f.latch(-4.9, 5.2);
          f.latch(3.3, 5.2);
          f.plate(-8.6, 6.8, 'EX500', SUPPLY);
        },
      ],
      [
        'B',
        -13.12,
        'lozko',
        (f) => {
          f.panel(-8, -2.5, 1.9, 8);
          f.panel(-1.8, 3.7, 1.9, 8);
          f.vent(-7, -3.5, 5.6, 7);
          f.air(1, 4.2);
          f.glands(-5.2, 3, 4);
        },
      ],
      [
        'B',
        -14.07,
        'generator',
        (f) => {
          f.door(4.8, 9, 1.8, 13.8, 0);
          f.fan(6.9, 11.2);
          f.warn(6.4, 8.4);
          f.vent(5.5, 8.3, 2.6, 4);
        },
      ],
      [
        'F',
        4.24,
        'lozko',
        (f) => {
          f.panel(-5.4, 4.8, 1.9, 7.4);
          f.seamV(-6.3, 1.1, 8.4);
          f.warn(6.5, 6.4, false, 0.8);
        },
      ],
      ['B', -11.53, 'sloped-C-frame', (f) => f.panel(-1.4, 1.4, 9.8, 16.6)],
    ],
  },
  bystronic: {
    dark: false,
    faces: [
      [
        'L',
        -26.39,
        'ram',
        (f) => {
          f.door(-13.4, -4.6, 8.4, 21.2, 0);
          f.vent(-12, -6.6, 9.8, 12.4);
          f.warn(-9.4, 18.6);
          f.seamV(-3.9, 7.5, 21.9);
          f.panel(-13.4, 1.8, 23.2, 30.6);
          f.plate(-0.6, 18.6, 'Xpert Pro', SUPPLY);
          f.fork(-10.4, 2.4);
          f.fork(-1.4, 2.4);
        },
      ],
      [
        'R',
        26.39,
        'ram',
        (f) => {
          f.door(-13.4, -4.6, 8.4, 21.2, 0);
          f.fan(-11, 11, 1.5);
          f.fan(-11, 18.4, 1.5);
          f.mainSwitch(-1, 14);
          f.warn(-1, 16);
          f.seamV(-3.9, 7.5, 21.9);
          f.panel(-13.4, 1.8, 23.2, 30.6);
          f.air(-1.2, 9.4);
          f.fork(-10.4, 2.4);
          f.fork(-1.4, 2.4);
        },
      ],
      [
        'T',
        31.72,
        'ram',
        (f) => {
          for (const x of [-17.6, 0, 17.6]) f.hatch(x - 7.6, x + 7.6, -12.6, -3.4);
          for (const x of [-8.8, 8.8]) f.seamV(x, -14.4, 5.4);
          for (const x of [-13.2, 13.2]) f.vent(x - 3.4, x + 3.4, -1.6, 2.4);
          for (const x of [-25.4, 25.4]) for (const z of [-13.6, 4.4]) f.eye(x, z);
        },
      ],
      [
        'B',
        -14.68,
        'servis',
        (f) => {
          for (const x of [-14, 0, 14]) f.warn(x, 20.4);
          f.glands(0, 1.7, 5);
        },
      ],
    ],
  },
  integrex: {
    dark: true,
    faces: [
      [
        'L',
        -30.52,
        'kryt',
        (f) => {
          f.panel(-12.4, -3.4, 19.4, 25.2);
          f.panel(-2.6, 6.6, 19.4, 25.2);
          f.warn(-11.6, 13.4);
          f.latch(5.4, 12);
          f.plate(-11, 9.4, 'INTEGREX', SUPPLY);
          f.fork(-9, 3.2);
          f.fork(3, 3.2);
        },
      ],
      [
        'R',
        25.52,
        'kryt',
        (f) => {
          f.door(-12.6, -2.4, 7.4, 25, 0);
          f.window(-11, -4.8, 14, 23.2);
          f.warn(-9.8, 10.4, false);
          f.text(-7.9, 24, 'TOOL MAGAZINE', 3.6, 0.5, '#23282c');
          f.vent(3, 7.6, 18.4, 22);
        },
        false,
      ],
      ['R', 25.52, 'kryt', (f) => f.vent(-11.6, -3.6, 2.2, 4.4)],
      [
        'T',
        26.22,
        'kryt',
        (f) => {
          f.hatch(-28.4, -20.6, -12, -6);
          f.hatch(3, 13, -12, -6);
          f.seamV(-18, -13.4, 2.8);
          f.seamV(-0.8, -13.4, 2.8);
          for (const x of [-29.4, 14.4]) for (const z of [-12.6, 1.8]) f.eye(x, z);
        },
        false,
      ],
      ['T', 26.82, 'kryt', (f) => f.hatch(17, 24, -11.6, -3), false],
      [
        'F',
        8.42,
        'kryt',
        (f) => {
          f.panel(-22.4, -13, 2, 5);
          f.panel(-12, -2.6, 2, 5);
          f.panel(-1.6, 6, 2, 5);
        },
      ],
    ],
  },
  amada: {
    dark: true,
    faces: [
      [
        'B',
        -15.84,
        'kryt',
        (f) => {
          f.door(5.2, 10.8, 7.4, 17.4, 1);
          f.vent(6.6, 10, 8.4, 10.4);
          f.fan(8.4, 15, 1.1);
          f.panel(-10.8, -7.4, 7.4, 17.4);
          f.warn(-9.1, 14.6, false, 1.2);
          f.plate(-9.1, 11.4, 'BREVIS 1212 AJ', SUPPLY);
        },
      ],
      [
        'L',
        -11.57,
        'kryt',
        (f) => {
          f.vent(-14.2, -9.2, 6, 8.6);
          f.latch(-8.5, 11.6);
          f.warn(-11.6, 15.2);
        },
      ],
      [
        'R',
        11.62,
        'kryt',
        (f) => {
          f.fan(-13, 14.6, 1.2);
          f.fan(-10, 14.6, 1.2);
          f.vent(-14.2, -8.8, 6, 8.6);
          f.warn(-11.5, 11.2);
        },
      ],
      ...['L', 'R'].map((s) => [
        s,
        s === 'L' ? -11.32 : 11.32,
        'podstavec',
        (f) => {
          f.fork(-9.4, 2.2);
          f.fork(7.4, 2.2);
          f.panel(-6.4, 4.4, 1.2, 4);
        },
      ]),
      [
        'T',
        17.52,
        'kryt',
        (f) => {
          f.hatch(-5.4, 10.4, -14.4, -9);
        },
      ],
      [
        'B',
        -21.62,
        'prislusenstvo',
        (f) => {
          f.panel(-8, -3.3, 1, 5.8);
          f.vent(-7.3, -4, 1.8, 3.4);
          f.text(-5.6, 4.9, 'DUST COLLECTOR', 2.6, 0.36, '#2a2f34');
        },
        false,
      ],
      [
        'B',
        -21.02,
        'prislusenstvo',
        (f) => {
          f.panel(3.3, 8, 1, 5.6);
          f.fan(5.65, 2.7, 1.2);
          f.text(5.65, 4.7, 'CHILLER', 1.8, 0.4, '#2a2f34');
        },
        false,
      ],
      ['T', 6.61, 'prislusenstvo', (f) => f.hatch(-7.8, -3.5, -20.7, -18), false],
      ['T', 6.22, 'prislusenstvo', (f) => f.fan(4.6, -19.1, 1.2), false],
      ['T', 6.22, 'prislusenstvo', (f) => f.fan(7.1, -19.1, 1), false],
    ],
  },
  agie: {
    dark: true,
    faces: [
      [
        'T',
        25.46,
        'zadna',
        (f) => {
          f.hatch(-9.6, -0.8, -24, -15.4);
          f.hatch(0.8, 9.6, -21.6, -15.4);
          f.vent(-7.4, 7.4, -12.6, -7.4);
          for (const x of [-10, 10]) for (const z of [-13.8, -5]) f.eye(x, z);
        },
      ],
      [
        'B',
        -26.03,
        'zadna',
        (f) => {
          f.fan(6, 19, 1.5);
          f.fan(-6, 19, 1.5);
          f.warn(6, 15.4);
          f.warn(-6, 15.4);
          f.latch(1.9, 12);
          f.latch(-1.9, 12);
          f.plate(6, 12.6, 'CUT F 600', SUPPLY);
          f.glands(-6, 3.6, 5);
        },
      ],
      ...['L', 'R'].map((s) => [
        s,
        s === 'L' ? -11.14 : 11.04,
        'kryt',
        (f) => {
          f.panel(-1.4, 6.2, 2.5, 7.4);
          f.vent(0.2, 4.6, 3.4, 4.8);
        },
        false,
      ]),
      ...['L', 'R'].map((s) => [s, s === 'L' ? -2.72 : 2.72, 'kryt', (f) => f.panel(-1.2, 6.4, 23.5, 26.2), false]),
    ],
  },
  prismo: {
    dark: false,
    faces: [
      [
        'R',
        7.92,
        'podstavec',
        (f) => {
          f.panel(-6, -1, 3.1, 9.4);
          f.vent(-5, -2, 4, 5.6);
          f.plate(-3.5, 7.6, 'PRISMO 7/9/5', SUPPLY);
        },
      ],
      [
        'B',
        -6.82,
        'podstavec',
        (f) => {
          f.panel(-5.4, -0.7, 2.1, 6.4);
          f.panel(-0.2, 4.2, 2.1, 6.4);
          f.panel(4.9, 7.6, 2.1, 9.6);
          f.vent(0.6, 3.4, 2.9, 4.2);
          f.glands(6.25, 3.2, 3);
          f.warn(6.25, 7.6, true, 0.8);
        },
      ],
    ],
  },
};

// doplní detaily na hotový model; vráti počet osadených plôch
export function dressMachine(id, root, G) {
  const D = DRESS[id];
  if (!D) return 0;
  root.updateMatrixWorld(true);
  const tones = {},
    inv = new THREE.Matrix4(),
    toRoot = new THREE.Matrix4();
  let n = 0;
  for (const [side, at, part, draw, dark = D.dark] of D.faces) {
    const parent = G[part] || root.getObjectByName(part);
    if (!parent) continue;
    const g = new THREE.Group();
    g.name = `kryt-detail-${side}`;
    // súradnice plôch platia v sústave stroja, aj keď je nosná skupina posunutá
    toRoot.copy(root.matrixWorld);
    inv.copy(parent.matrixWorld).invert().multiply(toRoot);
    inv.decompose(g.position, g.quaternion, g.scale);
    draw(faceTools(g, side, at, (tones[dark] ||= mats(dark, D.skin))));
    parent.add(g);
    n++;
  }
  return n;
}
