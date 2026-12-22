// Obrazovka riadenia HMI-T21 (plátno 1280 × 720): prehľad s rezom dielu, parametre návaru a záznam skutočných hodnôt.
// Rozloženie je zjednodušené podľa fotografie panela, nie je to kópia softvéru výrobcu. Bez three.js.
import { L } from '../../core/i18n';
import { clamp } from '../../core/util';
import { PARAMS, PARTS } from './cladProcess';

const W = 1280,
  H = 720;
const C = {
  bg: '#e4e8eb',
  card: '#ffffff',
  ink: '#1d252c',
  mut: '#66727c',
  line: '#c5ccd2',
  red: '#d3180f',
  dark: '#262d34',
  ok: '#2f9e4f',
  warn: '#e09a12',
  bad: '#d3322a',
  blue: '#2f6fc0',
};
export const PARAM_NAMES = () => ({
  I: [L('Prúd oblúka', 'Arc current'), 'A'],
  wf: [L('Podávanie drôtu', 'Wire feed'), 'm/min'],
  ih: [L('Prúd horúceho drôtu', 'Hot-wire current'), 'A'],
  v: [L('Rýchlosť navárania', 'Travel speed'), 'mm/min'],
  step: [L('Krok húseníc', 'Bead step'), 'mm'],
  gas: [L('Prietok argónu', 'Argon flow'), 'l/min'],
  pre: [L('Predohrev', 'Preheat'), '°C'],
  inter: [L('Max. medzivrstvová teplota', 'Max. interpass temperature'), '°C'],
  layers: [L('Počet vrstiev', 'Number of layers'), ''],
});
export const LOCKED = ['step', 'layers', 'pre'];
const num = (v, d = 0) => v.toFixed(d).replace('.', ',');
export const clock = (s) =>
  s >= 3600
    ? `${Math.floor(s / 3600)} h ${String(Math.floor((s % 3600) / 60)).padStart(2, '0')} min`
    : `${Math.floor(s / 60)} min ${String(Math.floor(s % 60)).padStart(2, '0')} s`;

const text = (g, t, x, y, { f = '16px', c = C.ink, a = 'left', b = false, w } = {}) => {
  g.font = `${b ? 'bold ' : ''}${f} Arial, sans-serif`;
  g.fillStyle = c;
  g.textAlign = a;
  g.textBaseline = 'middle';
  g.fillText(t, x, y, w);
  g.textAlign = 'left';
};
const card = (g, x, y, w, h, title) => {
  g.fillStyle = C.card;
  g.fillRect(x, y, w, h);
  g.strokeStyle = C.line;
  g.lineWidth = 1;
  g.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  if (title) text(g, title, x + 14, y + 20, { f: '16px', b: true, c: C.mut });
};
const bar = (g, x, y, w, k, col) => {
  g.fillStyle = '#dde2e6';
  g.fillRect(x, y, w, 7);
  g.fillStyle = col;
  g.fillRect(x, y, w * clamp(k, 0, 1), 7);
};

// rez dielom s návarom a horákom; miesto navárania je zväčšené v kruhovom výreze
function drawSection(g, x, y, w, h, d) {
  const P = d.part && PARTS[d.part];
  g.save();
  g.beginPath();
  g.rect(x, y, w, h);
  g.clip();
  if (!P) {
    text(g, L('Bez dielu', 'No part'), x + w / 2, y + h / 2, { a: 'center', c: C.mut });
    g.restore();
    return;
  }
  const R = Math.max(...P.outline.map((q) => q[0])),
    k = Math.min((w - 60) / (2 * R), (h - 78) / P.H),
    ox = x + w / 2,
    oy = y + h - 26;
  const X = (r) => ox + r * k,
    Y = (z) => oy - z * k;
  g.fillStyle = '#9aa3aa';
  g.fillRect(x + 20, oy, w - 40, 8);
  for (const s of [-1, 1]) {
    const body = new Path2D();
    P.outline.forEach(([r, z], i) => (i ? body.lineTo(X(s * r), Y(z)) : body.moveTo(X(s * r), Y(z))));
    body.closePath();
    g.fillStyle = '#b9c1c7';
    g.fill(body);
    g.save();
    g.clip(body);
    g.strokeStyle = '#8d979f';
    g.lineWidth = 1;
    g.beginPath();
    for (let q = -h; q < w; q += 9) {
      g.moveTo(x + q, y + h);
      g.lineTo(x + q + h, y);
    }
    g.stroke();
    g.restore();
    g.strokeStyle = C.dark;
    g.lineWidth = 1.6;
    g.stroke(body);
  }
  const o = P.op;
  // zóna navárania a hotové vrstvy (hrúbka 4 × prevýšená, aby bola čitateľná)
  const strip = (s, a, b, t0, t1, col) => {
    g.fillStyle = col;
    const T = 4 * k;
    if (o.kind === 'bore') {
      const r0 = X(s * o.r) - s * t0 * T,
        r1 = X(s * o.r) - s * t1 * T;
      g.fillRect(Math.min(r0, r1), Y(o.z0 + b), Math.abs(r1 - r0), (b - a) * k);
    } else {
      const x0 = X(s * (o.r0 + a)),
        x1 = X(s * (o.r0 + b));
      g.fillRect(Math.min(x0, x1), Y(P.H) - t1 * T, Math.abs(x1 - x0), (t1 - t0) * T);
    }
  };
  const Ls = o.kind === 'bore' ? o.z1 - o.z0 : o.r1 - o.r0;
  for (const s of [-1, 1]) {
    strip(s, 0, Ls, 0, 0.7, 'rgba(47,111,192,.55)');
    let b = 0;
    d.layers.forEach((l, i) => {
      strip(s, 0, i < d.layer ? Ls : d.s, b, b + l.h, ['#f0a92c', '#f7c763', '#fbdf9b'][i]);
      b += l.h;
    });
  }
  // os a horák
  g.setLineDash([12, 4, 3, 4]);
  g.strokeStyle = C.blue;
  g.lineWidth = 1;
  g.beginPath();
  g.moveTo(ox, y + 34);
  g.lineTo(ox, oy + 8);
  g.stroke();
  g.setLineDash([]);
  const tx = X(-d.q.x),
    tz = Y(d.q.z),
    ax = d.tool === 'bore' ? X(-(d.q.x - 35)) : tx;
  g.fillStyle = '#4b555e';
  g.fillRect(ax - 16 * k, y, 32 * k, Math.max(0, tz + (d.tool === 'bore' ? 13 * k : -26 * k) - y));
  g.strokeStyle = '#4b555e';
  g.lineWidth = Math.max(2, 12 * k);
  g.beginPath();
  g.moveTo(ax, d.tool === 'bore' ? tz : tz - 26 * k);
  g.lineTo(d.tool === 'bore' ? tx + 9 * k : tx, d.tool === 'bore' ? tz : tz - 8 * k);
  g.stroke();
  if (d.arc) {
    const q = g.createRadialGradient(tx, tz, 0, tx, tz, 26);
    q.addColorStop(0, '#fff');
    q.addColorStop(0.3, 'rgba(120,170,255,.8)');
    q.addColorStop(1, 'rgba(80,120,255,0)');
    g.fillStyle = q;
    g.fillRect(tx - 26, tz - 26, 52, 52);
  }
  g.restore();
}

const spark = (g, x, y, w, h, title, unit, log, key, lo, hi, set, digits = 0) => {
  card(g, x, y, w, h, title);
  const px = x + 54,
    pw = w - 70,
    py = y + 38,
    ph = h - 54;
  g.strokeStyle = '#e2e6ea';
  for (let i = 0; i <= 4; i++) {
    const yy = Math.round(py + (ph * i) / 4) + 0.5;
    g.beginPath();
    g.moveTo(px, yy);
    g.lineTo(px + pw, yy);
    g.stroke();
    text(g, num(hi - ((hi - lo) * i) / 4, digits), px - 6, yy, { f: '12px', c: C.mut, a: 'right' });
  }
  if (set != null) {
    const yy = py + ph * (1 - (set - lo) / (hi - lo));
    g.setLineDash([6, 4]);
    g.strokeStyle = C.red;
    g.beginPath();
    g.moveTo(px, yy);
    g.lineTo(px + pw, yy);
    g.stroke();
    g.setLineDash([]);
  }
  g.strokeStyle = C.blue;
  g.lineWidth = 2;
  g.beginPath();
  log.forEach((q, i) => {
    const xx = px + (pw * i) / Math.max(1, log.length - 1),
      yy = py + ph * (1 - clamp((q[key] - lo) / (hi - lo), 0, 1));
    if (i) g.lineTo(xx, yy);
    else g.moveTo(xx, yy);
  });
  g.stroke();
  g.lineWidth = 1;
  const last = log[log.length - 1];
  text(g, last ? `${num(last[key], digits)} ${unit}` : '–', x + w - 14, y + 20, { b: true, a: 'right' });
};

// d = stav stroja; vráti dotykové prvky { id, x, y, w, h }
export function drawHmi(g, d) {
  const hits = [];
  g.fillStyle = C.bg;
  g.fillRect(0, 0, W, H);
  // hlavička
  g.fillStyle = C.dark;
  g.fillRect(0, 0, W, 50);
  g.fillStyle = C.red;
  g.fillRect(0, 50, W, 4);
  text(g, 'HMI-T21', 20, 26, { f: '22px', b: true, c: '#fff' });
  text(g, d.job, 140, 26, { c: '#c9d1d8', w: 560 });
  g.fillStyle = d.alarm ? C.bad : d.busy ? C.ok : C.blue;
  g.fillRect(W - 300, 9, 284, 32);
  text(g, d.status, W - 158, 26, { b: true, c: '#fff', a: 'center', w: 270 });
  // karty
  [
    ['main', L('Prehľad', 'Overview')],
    ['par', L('Parametre', 'Parameters')],
    ['log', L('Záznam hodnôt', 'Data log')],
  ].forEach(([id, t], i) => {
    const x = 16 + i * 176;
    g.fillStyle = d.tab === id ? C.card : '#cdd4da';
    g.fillRect(x, 64, 170, 38);
    if (d.tab === id) {
      g.fillStyle = C.red;
      g.fillRect(x, 64, 170, 4);
    }
    text(g, t, x + 85, 85, { a: 'center', b: d.tab === id });
    hits.push({ id: `tab:${id}`, x, y: 64, w: 170, h: 38 });
  });
  if (d.msg) text(g, d.msg, 560, 84, { b: true, c: d.alarm ? C.bad : C.ink, w: 700 });

  const N = PARAM_NAMES(),
    p = d.p,
    n = d.now;
  if (d.tab === 'main') {
    card(g, 16, 110, 520, 520, 'X-Ray View');
    drawSection(g, 17, 140, 518, 488, d);
    // skutočné hodnoty
    card(g, 548, 110, 390, 520, L('Skutočné hodnoty', 'Actual values'));
    const live = d.arc,
      rows = [
        [N.I[0], live ? p.I : 0, 'A', 0, p.I / 350],
        [L('Napätie oblúka', 'Arc voltage'), live ? n.U : 0, 'V', 1, n.U / 20],
        [N.wf[0], live ? p.wf : 0, 'm/min', 1, p.wf / 6],
        [L('Teplota drôtu', 'Wire temperature'), live ? n.wireT : 20, '°C', 0, n.wireT / 1000],
        [N.v[0], live ? p.v : 0, 'mm/min', 0, p.v / 600],
        [L('Otáčky stola', 'Table speed'), live ? d.rpm : 0, 'min⁻¹', 2, d.rpm / 2],
        [N.gas[0], live ? p.gas : 0, 'l/min', 0, p.gas / 25],
        [L('Teplota dielu', 'Part temperature'), d.T, '°C', 0, d.T / 350],
      ];
    rows.forEach(([t, val, u, dg, k], i) => {
      const y = 158 + i * 58;
      text(g, t, 564, y, { c: C.mut, w: 210 });
      text(g, `${num(val, dg)} ${u}`, 922, y, { f: '20px', b: true, a: 'right' });
      bar(g, 564, y + 17, 358, live || i === 7 ? k : 0, i === 7 && d.T > p.inter ? C.bad : C.ok);
    });
    // vrstva a priebeh
    card(g, 950, 110, 314, 262, L('Návar', 'Overlay'));
    [
      [L('Vrstva', 'Layer'), `${Math.min(d.layer + 1, p.layers)} / ${p.layers}`],
      [L('Hrúbka vrstvy', 'Layer thickness'), `${num(n.h, 2)} mm`],
      [L('Zriedenie', 'Dilution'), `${num(n.dil * 100, 1)} %`],
      [L('Obsah Fe', 'Fe content'), `${num(n.fe, 1)} %`],
      [L('Výkon navárania', 'Deposition rate'), `${num(n.rate, 2)} kg/h`],
    ].forEach(([t, val], i) => {
      text(g, t, 966, 160 + i * 34, { c: C.mut });
      text(g, val, 1248, 160 + i * 34, { b: true, a: 'right' });
    });
    bar(g, 966, 334, 282, d.progress, C.ok);
    text(g, `${Math.round(d.progress * 100)} %`, 966, 354, { f: '14px', b: true });
    text(g, `${L('zostáva', 'left')} ${clock(d.left)}`, 1248, 354, { f: '14px', c: C.mut, a: 'right' });
    card(g, 950, 382, 314, 248, L('Pripravenosť', 'Readiness'));
    d.steps.forEach(([t, ok], i) => {
      const y = 424 + i * 33;
      g.fillStyle = ok ? C.ok : '#b6bfc7';
      g.beginPath();
      g.arc(976, y, 10, 0, Math.PI * 2);
      g.fill();
      text(g, ok ? '✓' : String(i + 1), 976, y + 1, { f: '13px', b: true, c: '#fff', a: 'center' });
      text(g, t, 996, y, { w: 256 });
    });
  } else if (d.tab === 'par') {
    card(g, 16, 110, 800, 520, L('Parametre návaru', 'Overlay parameters'));
    Object.keys(PARAMS).forEach((k, i) => {
      const y = 166 + i * 52,
        q = PARAMS[k],
        lock = d.busy && LOCKED.includes(k);
      if (i % 2 === 0) {
        g.fillStyle = '#f3f5f7';
        g.fillRect(18, y - 26, 796, 52);
      }
      text(g, N[k][0], 34, y, { f: '18px', w: 350, c: lock ? C.mut : C.ink });
      text(g, `${num(p[k], q[4])} ${N[k][1]}`.trim(), 560, y, { f: '20px', b: true, a: 'right' });
      [
        ['−', -1, 600],
        ['+', 1, 700],
      ].forEach(([t, sg, x]) => {
        g.fillStyle = lock ? '#c5ccd2' : C.dark;
        g.fillRect(x, y - 19, 88, 38);
        text(g, t, x + 44, y + 1, { f: '24px', b: true, c: '#fff', a: 'center' });
        if (!lock) hits.push({ id: `set:${k}:${sg}`, x, y: y - 19, w: 88, h: 38 });
      });
    });
    card(g, 828, 110, 436, 520, L('Vypočítaná húsenica', 'Calculated bead'));
    const bad = n.bad;
    [
      [L('Šírka húsenice', 'Bead width'), `${num(n.w, 1)} mm`, true],
      [L('Krok / šírka', 'Step / width'), `${Math.round(n.ratio * 100)} %`, !bad.includes('wave')],
      [L('Hrúbka vrstvy', 'Layer thickness'), `${num(n.h, 2)} mm`, n.hmin >= 2.5],
      [L('Najtenšie miesto', 'Thinnest spot'), `${num(n.hmin, 2)} mm`, n.hmin >= 2.5],
      [L('Zriedenie', 'Dilution'), `${num(n.dil * 100, 1)} %`, n.dil < 0.12],
      [L('Obsah Fe vo vrstve', 'Fe content of the layer'), `${num(n.fe, 1)} %`, n.fe <= 10],
      [L('Teplota drôtu', 'Wire temperature'), `${num(n.wireT)} °C`, !bad.includes('wire') && n.wireT >= 180],
      [L('Tepelný príkon', 'Heat input'), `${num(n.Q / 1000, 2)} kJ/mm`, !bad.includes('lof')],
      [L('Výkon navárania', 'Deposition rate'), `${num(n.rate, 2)} kg/h`, true],
      [L('Čas jednej vrstvy', 'Time per layer'), clock(d.layerTime), true],
    ].forEach(([t, val, ok], i) => {
      const y = 160 + i * 45;
      g.fillStyle = ok ? C.ok : C.bad;
      g.fillRect(844, y - 11, 6, 22);
      text(g, t, 862, y, { w: 220 });
      text(g, val, 1248, y, { f: '18px', b: true, a: 'right', c: ok ? C.ink : C.bad });
    });
  } else {
    const l = d.log;
    spark(g, 16, 110, 618, 254, N.I[0], 'A', l, 'I', 100, 340, p.I);
    spark(g, 646, 110, 618, 254, L('Napätie oblúka', 'Arc voltage'), 'V', l, 'U', 10, 16, n.U, 1);
    spark(g, 16, 376, 618, 254, L('Teplota dielu', 'Part temperature'), '°C', l, 'T', 0, 360, p.inter);
    spark(g, 646, 376, 618, 254, L('Obsah Fe v návare', 'Fe content of the overlay'), '%', l, 'fe', 0, 16, 10, 1);
  }
  // spodná lišta
  g.fillStyle = C.dark;
  g.fillRect(0, 642, W, 78);
  d.keys.forEach(([id, t, col], i) => {
    const w = 170,
      x = 16 + i * (w + 9.6);
    g.fillStyle = { go: C.ok, stop: C.bad, on: C.blue }[col] || '#4a545d';
    g.fillRect(x, 654, w, 54);
    text(g, t, x + w / 2, 682, { b: true, c: '#fff', a: 'center', w: w - 14 });
    hits.push({ id: `key:${id}`, x, y: 654, w, h: 54 });
  });
  return hits;
}
export function drawHmiOff(g) {
  g.fillStyle = '#06080a';
  g.fillRect(0, 0, W, H);
}
// displej ručného ovládača HMI-RC (256 × 160)
export function drawRc(g, d) {
  g.fillStyle = d.on ? '#0d2119' : '#07090a';
  g.fillRect(0, 0, 256, 160);
  if (!d.on) return;
  const c = '#86f5b4';
  text(g, `X ${num(d.q.x, 1)} mm`, 14, 34, { f: '24px', b: true, c });
  text(g, `Z ${num(d.q.z, 1)} mm`, 14, 68, { f: '24px', b: true, c });
  text(g, `C ${num((((d.q.c * 180) / Math.PI) % 360) + 0, 1)}°`, 14, 102, { f: '24px', b: true, c });
  text(g, d.status, 14, 138, { f: '18px', c: '#ffe08a', w: 230 });
}
