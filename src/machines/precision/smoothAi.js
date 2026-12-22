// Panel MAZATROL SmoothAi podľa fotografií (Mazak): horný monitor na kĺbe, pod ním naklonený pult s dotykovou
// obrazovkou a klávesnicou. Rozmery čela sú v jednotkách, kde šírka panela = 100; z nich vzniká 3D model
// (integrexModel.js) aj panel na celú obrazovku (integrexHmi.jsx), takže oba majú prvky na rovnakých miestach.
import { clamp } from '../../core/util';

export const MAZAK_ORANGE = '#e8501b';
const TEAL = '#22b3b8',
  GREEN = '#2fc043',
  INK = '#f3f5f6',
  DIM = '#8e979f';

export const FACE = {
  monitor: { h: 62, screen: [6, 4.5, 88, 49.5] },
  screen: { h: 74, screen: [11, 6, 78, 62.4] },
  keypad: { h: 78 },
};
export const MAIN = [1000, 800],
  MON = [960, 540];

// prvky klávesnice: [x, y, polomer]
export const KP = {
  estop: [10, 13, 7],
  rapid: [26, 9.4, 4.2],
  spindle: [38.6, 21.4, 4.2],
  wheel: [19.8, 33, 8.6],
  feed: [38, 41, 6.2],
  power: [10.5, 46, 2.6],
  mode: [13, 67.5, 4.6],
  door: [24.5, 65.5, 3.5],
  hold: [34, 65.5, 3.5],
  start: [45, 65.2, 3.8],
  lock: [89, 55.5, 3.3],
  mute: [95.6, 53.6, 2.1],
  reset: [90.3, 40.6, 2.5],
};
const HEX = [
  [53, 10, 'X−'],
  [61, 10, 'Y+'],
  [69, 10, 'B+'],
  [49, 17, 'Z−'],
  [57, 17, 'Z+'],
  [65, 17, 'W−'],
  [73, 17, 'W+'],
  [53, 24, 'X+'],
  [61, 24, 'Y−'],
  [69, 24, 'B−'],
];
const PAD = ['ESC', '7', '8', '9', 'TAB', '4', '5', '6', 'DEL', '1', '2', '3', '−', '0', '.', 'EOB'];
// dva pásy softvérových kláves pod displejom
export const STRIPS = [
  [50.4, 48.6, 30, 4.6],
  [50.4, 55.4, 30, 4.6],
];

const poly = (g, x, y, r, n, a0) => {
  g.beginPath();
  for (let i = 0; i < n; i++) {
    const a = a0 + (i / n) * Math.PI * 2;
    g.lineTo(x + r * Math.cos(a), y + r * Math.sin(a));
  }
  g.closePath();
};
const round = (g, x, y, w, h, r) => {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
};

// čierne lesklé čelo s oranžovými lomenými lištami po bokoch
function face(g, w, h, H, y0, y1) {
  const k = w / 100;
  g.save();
  g.scale(k, h / H);
  const bg = g.createLinearGradient(0, 0, 100, H);
  bg.addColorStop(0, '#1c1a1b');
  bg.addColorStop(0.4, '#0b0a0b');
  bg.addColorStop(1, '#121011');
  g.fillStyle = bg;
  g.fillRect(0, 0, 100, H);
  for (const s of [0, 1]) {
    const X = (x) => (s ? 100 - x : x),
      ym = (y0 + y1) / 2,
      cut = Math.min(6, (y1 - y0) * 0.12);
    const band = (pts, c) => {
      g.fillStyle = c;
      g.beginPath();
      pts.forEach(([x, y]) => g.lineTo(X(x), y));
      g.closePath();
      g.fill();
    };
    // hrubé rohy a tenká línia medzi nimi
    for (const e of [-1, 1]) {
      const yo = e < 0 ? y0 : y1,
        d = -e;
      band(
        [
          [1.2, yo],
          [3.4, yo],
          [5.4, yo + d * cut * 0.5],
          [5.4, yo + d * cut * 1.5],
          [3.2, yo + d * cut],
          [1.2, yo + d * cut],
        ],
        MAZAK_ORANGE,
      );
      band(
        [
          [1.2, yo + d * cut * 1.4],
          [2.6, yo + d * cut * 1.7],
          [2.6, ym + d * -cut * 0.2],
          [1.2, ym + d * -cut * 0.2],
        ],
        '#8f3212',
      );
    }
    band(
      [
        [3.3, ym - cut * 1.6],
        [4.5, ym - cut],
        [4.5, ym + cut],
        [3.3, ym + cut * 1.6],
      ],
      MAZAK_ORANGE,
    );
  }
}

export function drawMonitorFace(g, w, h) {
  face(g, w, h, FACE.monitor.h, 4, 54);
  g.textBaseline = 'middle';
  g.fillStyle = INK;
  g.font = 'bold 3.3px Arial';
  g.textAlign = 'right';
  g.fillText('MAZATROL', 52, 58.2);
  g.fillStyle = MAZAK_ORANGE;
  g.font = 'italic bold 4px Arial';
  g.textAlign = 'left';
  g.fillText('SMOOTH Ai', 54, 58.1);
  g.restore();
}
export function drawScreenFace(g, w, h) {
  face(g, w, h, FACE.screen.h, 4, 70);
  g.restore();
}
export function drawKeypadFace(g, w, h) {
  const H = FACE.keypad.h;
  g.save();
  g.scale(w / 100, h / H);
  const bg = g.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#121011');
  bg.addColorStop(1, '#191a1c');
  g.fillStyle = bg;
  g.fillRect(0, 0, 100, H);
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.strokeStyle = MAZAK_ORANGE;
  const line = (x0, x1, y) => {
    g.lineWidth = 0.35;
    g.beginPath();
    g.moveTo(x0, y);
    g.lineTo(x1, y);
    g.stroke();
  };
  line(4, 30, 2);
  line(45, 96, 2);
  line(48, 76.5, 30.5);
  line(46, 96, 46);
  // stupnice otočných prepínačov
  const scale = ([x, y, r], marks, title) => {
    g.fillStyle = INK;
    g.font = '1.75px Arial';
    marks.forEach((m, i) => {
      const a = Math.PI * (0.78 + (i / (marks.length - 1)) * 1.44),
        c = Math.cos(a),
        s = Math.sin(a);
      g.save();
      g.translate(x + c * (r + 0.9), y + s * (r + 0.9));
      g.rotate(a);
      g.fillRect(-0.6, -0.14, 1.2, 0.28);
      g.restore();
      g.fillText(m, x + c * (r + 2.7), y + s * (r + 2.4));
    });
    g.fillStyle = MAZAK_ORANGE;
    g.fillText(title, x, y + r + 1.9);
  };
  scale(KP.rapid, ['F0', '25', '50', '100'], 'RAPID %');
  scale(KP.spindle, ['50', '80', '100', '120'], 'SPINDLE %');
  scale(KP.feed, ['0', '30', '60', '90', '120', '150'], 'FEED %');
  // šesťhranné klávesy osí a biele znaky smerov medzi nimi
  for (const [x, y, t] of HEX) {
    g.fillStyle = '#1d0f0b';
    poly(g, x, y, 3.3, 6, 0);
    g.fill();
    g.lineWidth = 0.4;
    g.stroke();
    g.fillStyle = '#ff6a35';
    g.font = 'bold 2.7px Arial';
    g.fillText(t, x, y + 0.1);
  }
  g.fillStyle = INK;
  for (const x of [53, 61, 69])
    for (const [a, b] of [
      [0, -1],
      [0, 1],
      [-1, 0],
      [1, 0],
    ]) {
      poly(g, x + a * 0.6, 17 + b * 1.5, 0.36, 4, 0);
      g.fill();
    }
  const key = (x, y, s, t, hot = false) => {
    round(g, x - s, y - s, 2 * s, 2 * s, 0.7);
    g.fillStyle = hot ? '#e9edf0' : '#1d0f0b';
    g.fill();
    g.lineWidth = 0.35;
    g.stroke();
    g.fillStyle = hot ? '#1b1d20' : '#ff6a35';
    g.font = `bold ${t.length > 4 ? 1.3 : t.length > 1 ? 1.55 : 2.5}px Arial`;
    g.fillText(t, x, y + 0.1);
  };
  // skľučovadlo, chladenie, vreteno, dvere
  [
    [52, 38, '⊐'],
    [57.6, 38, '○'],
    [63.2, 38, '❘'],
    [68.8, 35, '△'],
    [68.8, 41, '▽'],
    [74.4, 38, '◯'],
  ].forEach(([x, y, t]) => key(x, y, 2.4, t));
  // číselný blok
  PAD.forEach((t, i) => key(80 + (i % 4) * 5.1, 8 + Math.floor(i / 4) * 6.4, 2.1, t));
  [
    ['MEM', 80, 33.8],
    ['MDI', 85.1, 33.8],
    ['EDIT', 90.2, 33.8],
    ['INP', 95.3, 33.8],
    ['SHFT', 80, 40.6],
    ['ALM', 85.1, 40.6],
  ].forEach(([t, x, y]) => key(x, y, 2.1, t));
  key(KP.reset[0], KP.reset[1], 2.4, 'RESET', true);
  key(95.6, 40.6, 2.1, 'HELP');
  // koncové klávesy pásov
  for (const [x, y, w0, h0] of STRIPS) {
    key(x - 3, y + h0 / 2, 2.1, '◀');
    key(x + w0 + 2.6, y + h0 / 2, 1.9, '▶');
  }
  // rámček malých kláves nad kľúčovým spínačom
  g.lineWidth = 0.3;
  round(g, 7, 53.6, 24, 4.6, 0.6);
  g.stroke();
  g.fillStyle = '#ff6a35';
  g.font = 'bold 1.7px Arial';
  g.fillText('F1', 11, 56);
  g.fillText('F2', 17, 56);
  g.fillText('LIGHT', 25, 56);
  g.fillStyle = INK;
  g.font = 'bold 1.65px Arial';
  g.fillText('NC POWER', 10.5, 50.6);
  g.fillText('PROGRAM LOCK', 13, 74.2);
  g.fillText('DOOR', KP.door[0], 71.4);
  g.fillText('FEED HOLD', KP.hold[0], 71.4);
  g.fillText('CYCLE START', KP.start[0], 71.4);
  g.fillText('ACCESS', KP.lock[0], 61.6);
  g.restore();
}

const txt = (g, s, x, y, font, color, align = 'left') => {
  g.fillStyle = color;
  g.font = font;
  g.textAlign = align;
  g.fillText(s, x, y);
  g.textAlign = 'left';
};
// stĺpec zo segmentov po boku obrazovky (vľavo priebeh programu, vpravo výkon)
const column = (g, x, y, h, v, color) => {
  const n = 5;
  for (let i = 0; i < n; i++) {
    const y1 = y + h - (i * h) / n,
      hh = h / n - 6,
      fill = clamp(v * n - i, 0, 1);
    g.fillStyle = '#20262a';
    g.fillRect(x, y1 - hh, 18, hh);
    g.fillStyle = color;
    g.fillRect(x, y1 - hh * fill, 18, hh * fill);
  }
};

// ---------- hlavná obrazovka (plátno 1000 × 800) ----------
export function drawMain(g, d) {
  const [W, H] = MAIN;
  g.textBaseline = 'alphabetic';
  const bg = g.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#2b2728');
  bg.addColorStop(0.35, '#161314');
  bg.addColorStop(1, '#0d0b0c');
  g.fillStyle = bg;
  g.fillRect(0, 0, W, H);
  txt(g, d.prog + ' · ' + d.mode, 500, 26, 'bold 17px Arial', '#c8ced3', 'center');
  // horný pás: program, stav
  g.fillStyle = '#1d3350';
  g.fillRect(240, 40, 270, 44);
  g.fillStyle = INK;
  g.beginPath();
  g.arc(262, 55, 6, 0, 7);
  g.arc(262, 74, 11, Math.PI, 0);
  g.fill();
  txt(g, d.progName, 284, 69, '17px Arial', INK);
  g.fillStyle = d.alarm ? '#c9252b' : d.phase === 'run' ? '#1f8a3d' : '#2b3136';
  g.fillRect(518, 40, 250, 44);
  txt(g, d.alarm ? 'ALARM' : d.status, 643, 69, 'bold 19px Arial', '#fff', 'center');
  g.fillStyle = MAZAK_ORANGE;
  g.fillRect(240, 88, 528, 5);
  // zaťaženie vretien a posuv
  d.gauges.forEach(([name, load, sub], i) => {
    const x = 252 + i * 132,
      top = 112,
      hh = 150;
    g.fillStyle = '#05080a';
    g.fillRect(x, top, 108, hh);
    for (let q = 1; q < 5; q++) {
      g.fillStyle = '#1b2328';
      g.fillRect(x, top + (hh * q) / 5, 108, 1);
    }
    const f = clamp(load, 0, 1.2) / 1.2,
      gr = g.createLinearGradient(0, top + hh, 0, top);
    gr.addColorStop(0, '#0f6a24');
    gr.addColorStop(0.62, '#46d95a');
    gr.addColorStop(0.8, '#e8b21c');
    gr.addColorStop(1, '#d5281f');
    g.fillStyle = gr;
    g.fillRect(x, top + hh * (1 - f), 108, hh * f);
    txt(g, name, x + 54, 302, 'bold 34px Arial', INK, 'center');
    txt(g, sub, x + 54, 326, '16px monospace', '#c8ced3', 'center');
  });
  // polohy osí
  g.fillStyle = '#060708';
  g.fillRect(240, 342, 528, 262);
  g.strokeStyle = '#4b5257';
  g.lineWidth = 2;
  g.strokeRect(240, 342, 528, 262);
  d.axes.forEach(([k, v, u], i) => {
    const x = 254 + (i % 2) * 262,
      y = 392 + Math.floor(i / 2) * 82;
    txt(g, k, x, y, 'bold 28px Arial', MAZAK_ORANGE);
    txt(g, v.toFixed(3), x + 238, y, 'bold 34px monospace', '#fff', 'right');
    g.fillStyle = '#333a3f';
    g.fillRect(x + 40, y + 12, 198, 8);
    g.fillStyle = '#e9ecee';
    g.fillRect(x + 40, y + 12, 198 * clamp(u, 0, 1), 8);
    g.fillStyle = MAZAK_ORANGE;
    g.fillRect(x + 38 + 196 * clamp(u, 0, 1), y + 8, 5, 16);
  });
  txt(g, d.tx.posNote, 254, 597, '14px Arial', DIM);
  column(g, 210, 46, 640, d.progress, TEAL);
  column(g, 780, 46, 640, clamp(d.kw / 30, 0, 1), GREEN);
  txt(g, `${Math.round(d.progress * 100)} %`, 219, 712, 'bold 14px Arial', TEAL, 'center');
  txt(g, `${d.kw.toFixed(1)} kW`, 789, 712, 'bold 14px Arial', GREEN, 'center');
  // nástroj a korekcie
  g.fillStyle = '#0a0c0e';
  g.fillRect(240, 616, 528, 74);
  txt(g, d.toolLine, 252, 645, 'bold 17px Arial', INK);
  txt(g, d.toolWear, 252, 674, '17px monospace', '#ffd2b8');
  // pravý stĺpec: časy, energia
  g.fillStyle = '#292628';
  for (let i = 0; i < 9; i++) g.fillRect(822, 46 + i * 9, 164, 5);
  d.info.forEach(([k, v], i) => {
    const y = 160 + i * 66;
    txt(g, k, 824, y, '14px Arial', DIM);
    txt(g, v, 984, y + 28, 'bold 22px monospace', INK, 'right');
    g.fillStyle = '#3a3436';
    g.fillRect(824, y + 38, 160, 1);
  });
  // hlásenie
  g.fillStyle = d.alarm ? '#c9252b' : '#1a1718';
  g.fillRect(210, 726, 588, 58);
  txt(g, (d.alarm ? d.alarmText : d.line).slice(0, 62), 222, 762, '17px monospace', d.alarm ? '#fff' : '#ffd2b8');
  // dotykové klávesy: ponuka vľavo, šesťhrany dole
  for (const w of d.widgets) {
    const cx = w.x + w.w / 2,
      cy = w.y + w.h / 2;
    g.lineWidth = 2;
    g.strokeStyle = w.on ? '#ffd2b8' : '#6b4a3c';
    g.fillStyle = w.on ? MAZAK_ORANGE : '#1a1415';
    if (w.hex) {
      g.beginPath();
      [
        [w.x + 18, w.y],
        [w.x + w.w - 18, w.y],
        [w.x + w.w, cy],
        [w.x + w.w - 18, w.y + w.h],
        [w.x + 18, w.y + w.h],
        [w.x, cy],
      ].forEach(([x, y]) => g.lineTo(x, y));
      g.closePath();
    } else round(g, w.x, w.y, w.w, w.h, 5);
    g.fill();
    g.stroke();
    txt(g, w.label, cx, cy + 6, 'bold 17px Arial', w.on ? '#fff' : '#ffb596', 'center');
  }
}

// ---------- horný monitor (plátno 960 × 540): nástroje a program, digitálne dvojča ----------
export const DOCK = [
  { id: 'list', x: 412, y: 482, w: 58, h: 52 },
  { id: 'twin', x: 476, y: 482, w: 58, h: 52 },
];
export function drawMonitor(g, d) {
  const [W, H] = MON;
  g.textBaseline = 'alphabetic';
  g.fillStyle = '#121314';
  g.fillRect(0, 0, W, H);
  const head = (x, w, title) => {
    g.fillStyle = '#c9ced2';
    g.fillRect(x, 12, w, 24);
    g.fillStyle = MAZAK_ORANGE;
    g.fillRect(x + w * 0.38, 12, w * 0.24, 24);
    txt(g, title, x + 8, 30, 'bold 15px Arial', '#1b1d20');
  };
  if (d.page === 'twin') {
    head(16, W - 32, d.tx.twin);
    const zEnd = Math.max(d.pos.z, ...d.profile.map(([zm]) => zm), d.holder === 1 ? d.pos.w : 0),
      k = (W - 120) / clamp(zEnd + 120, 300, 3400),
      rMax = Math.max(1, d.pos.x, ...d.profile.map(([, r]) => r)),
      kr = Math.min(k, 170 / rMax),
      ox = 70,
      oy = 262,
      gr = g.createLinearGradient(0, 44, 0, 474);
    gr.addColorStop(0, '#5a6066');
    gr.addColorStop(0.5, '#2f3438');
    gr.addColorStop(1, '#17191b');
    g.fillStyle = gr;
    g.fillRect(16, 44, W - 32, 430);
    const chuck = (x, dir) => {
      g.fillStyle = '#8d959c';
      g.fillRect(dir < 0 ? x - 44 : x, oy - 92, 44, 184);
      g.fillStyle = '#4a5057';
      for (const s of [-1, 1]) g.fillRect(dir < 0 ? x - 6 : x - 14, oy + s * 62 - 16, 20, 32);
    };
    chuck(ox, -1);
    if (ox + d.pos.w * k < W - 70) chuck(ox + d.pos.w * k, 1);
    d.profile.forEach(([zm, r]) => {
      const rr = r * kr,
        s = g.createLinearGradient(0, oy - rr, 0, oy + rr);
      s.addColorStop(0, '#7f8890');
      s.addColorStop(0.35, '#f2f5f7');
      s.addColorStop(1, '#5b646c');
      g.fillStyle = s;
      g.fillRect(ox + zm * k, oy - rr, Math.max(1, k * 11), 2 * rr);
    });
    const tx = ox + Math.min(d.pos.z * k, W - 110),
      ty = oy - Math.min(d.pos.x * kr, 205);
    g.fillStyle = MAZAK_ORANGE;
    g.beginPath();
    g.moveTo(tx, ty);
    g.lineTo(tx + 9, ty - 16);
    g.lineTo(tx - 9, ty - 16);
    g.fill();
    g.fillStyle = '#c3cad1';
    g.fillRect(tx - 9, Math.max(46, ty - 80), 18, Math.max(0, ty - 16 - Math.max(46, ty - 80)));
    txt(g, d.toolLine, 28, 462, 'bold 16px Arial', INK);
  } else {
    // vľavo nástroje, vpravo program
    head(16, 440, d.tx.tools);
    d.tools.forEach((t, i) => {
      const y = 44 + i * 33;
      if (y > 446) return;
      g.fillStyle = t.on ? '#1f6fb5' : i % 2 ? '#1c1f21' : '#24282b';
      g.fillRect(16, y, 440, 30);
      txt(g, `T${String(t.t).padStart(2, '0')}`, 24, y + 21, 'bold 16px monospace', t.on ? '#fff' : '#ff9468');
      txt(g, t.name.slice(0, 27), 68, y + 21, '15px Arial', INK);
      txt(g, t.wear, 448, y + 21, '14px monospace', '#ffd2b8', 'right');
    });
    head(472, 472, d.tx.program);
    g.fillStyle = '#050607';
    g.fillRect(472, 44, 472, 430);
    d.lines.forEach((l, i) => {
      const y = 66 + i * 23.4;
      if (l.cur) {
        g.fillStyle = '#7a2b12';
        g.fillRect(474, y - 16, 468, 22);
      }
      txt(g, String(l.n).padStart(4, ' '), 478, y, '15px monospace', DIM);
      txt(g, l.t.slice(0, 45), 524, y, '15px monospace', l.cur ? '#fff' : '#b8c4cd');
    });
  }
  // spodná lišta
  g.fillStyle = '#22344b';
  g.fillRect(0, 478, W, 62);
  txt(g, d.clock, W - 20, 516, 'bold 19px monospace', INK, 'right');
  txt(g, d.message, 20, 515, '15px Arial', '#d5dfe8');
  for (const b of DOCK) {
    const on = b.id === d.page,
      cx = b.x + b.w / 2,
      cy = b.y + b.h / 2;
    g.fillStyle = on ? MAZAK_ORANGE : '#1a2738';
    round(g, b.x, b.y, b.w, b.h, 6);
    g.fill();
    g.strokeStyle = INK;
    g.lineWidth = 2;
    g.beginPath();
    g.arc(cx, cy, 19, 0, 7);
    g.stroke();
    g.fillStyle = INK;
    if (b.id === 'list') for (let i = -1; i < 2; i++) g.fillRect(cx - 10, cy + i * 7 - 1.5, 20, 3);
    else {
      g.fillRect(cx - 12, cy - 7, 7, 14);
      g.fillRect(cx - 5, cy - 4, 16, 8);
    }
  }
}
export const drawOff = (g, [W, H], text) => {
  g.fillStyle = '#050506';
  g.fillRect(0, 0, W, H);
  if (text) txt(g, text, W / 2, H / 2, '22px Arial', '#454b52', 'center');
};
// natočenie ukazovateľa korekcie posuvu od zvislej (v smere hodinových ručičiek) podľa stupnice 0 – 150 %
export const feedAngle = (v) => Math.PI * (0.78 + (clamp(v, 0, 150) / 150) * 1.44 - 1.5);
