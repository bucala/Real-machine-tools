// Obrazovka HMI Advanced s monitorovaním procesu PCD (plátno 1280 × 720). Rozloženie je podľa snímok v brožúre
// výrobcu: tmavá hlavička so zeleným poľom, sivé menu vľavo, biely obsah so žltými poľami hodnôt. Bez three.js.
import { L } from '../../core/i18n';
import { clamp } from '../../core/util';
import { FSW, PARAMS, PARTS, PART_IDS, SHOULDER } from './fswProcess';

const W = 1280,
  H = 720,
  HEAD = 104,
  MENU = 206;
const C = {
  ink: '#101418',
  mut: '#5e676e',
  orange: '#e8590c',
  yellow: '#ffc800',
  green: '#1c7f2c',
  red: '#c8231b',
  line: '#c9ced2',
  sel: '#b9d3ee',
};
export const PARAM_NAMES = () => ({
  n: [L('Otáčky', 'Spindle speed'), 'min⁻¹'],
  v: [L('Rýchlosť zvárania', 'Welding speed'), 'mm/min'],
  F: [L('Prítlačná sila Z', 'Axial force Z'), 'kN'],
  tilt: [L('Náklon nástroja', 'Tool tilt'), '°'],
  dwell: [L('Výdrž po vnorení', 'Dwell after plunge'), 's'],
});
export const partName = (id) =>
  ({
    chladic: L('chladič výkonovej elektroniky', 'power electronics cooler'),
    vana: L('dno batériovej vane', 'battery tray floor'),
    plechy: L('dva plechy 5 mm', 'two 5 mm sheets'),
  })[id] || L('bez dielu', 'no part');
export const subName = (sub) =>
  ({
    move: L('Nájazd', 'Approach'),
    scan: L('Hľadanie spoja', 'Seam detection'),
    plunge: L('Vnáranie', 'Plunging'),
    dwell: L('Výdrž', 'Dwell'),
    weld: L('Zváranie', 'Welding'),
    retract: L('Odchod', 'Retraction'),
  })[sub] || L('Mimo procesu', 'Outside process');
// rozsahy, ktoré stráži monitorovanie: okolo odporúčaného programu dielu
export const limits = (id) => {
  const r = PARTS[id].rec;
  return {
    n: [r.n - 200, r.n + 200],
    v: [r.v - 200, r.v + 200],
    F: [+(r.F * 0.8).toFixed(1), +(r.F * 1.2).toFixed(1)],
    T: [Math.round(0.77 * FSW.Tm), Math.round(0.9 * FSW.Tm)],
  };
};
export const num = (v, d = 0) => v.toFixed(d).replace('.', ',');
export const clock = (s) => `${Math.floor(s / 60)} min ${String(Math.floor(s % 60)).padStart(2, '0')} s`;
// prúd motora vretena z mechanického výkonu (400 V, odhad)
export const spindleAmps = (n, M) => (n ? 2.4 + (2 * Math.PI * n * M) / 60 / 588 : 0);

const text = (g, t, x, y, { f = 16, c = C.ink, a = 'left', b = false, w } = {}) => {
  g.font = `${b ? 'bold ' : ''}${f}px Arial, sans-serif`;
  g.fillStyle = c;
  g.textAlign = a;
  g.textBaseline = 'middle';
  g.fillText(t, x, y, w);
  g.textAlign = 'left';
};
const field = (g, t, x, y, w, h = 30, bg = C.yellow) => {
  g.fillStyle = bg;
  g.fillRect(x, y - h / 2, w, h);
  g.strokeStyle = '#4c5358';
  g.lineWidth = 1.5;
  g.strokeRect(x, y - h / 2, w, h);
  text(g, t, x + w - 10, y + 1, { f: Math.round(h * 0.6), b: true, a: 'right', w: w - 14 });
};
const button = (g, hits, id, t, x, y, w, h, on, off) => {
  const gr = g.createLinearGradient(0, y, 0, y + h);
  gr.addColorStop(0, on ? '#ffd64a' : '#f4f5f6');
  gr.addColorStop(1, on ? '#f2b400' : '#cfd4d8');
  g.fillStyle = off ? '#e6e8ea' : gr;
  g.fillRect(x, y, w, h);
  g.strokeStyle = '#8c949a';
  g.lineWidth = 1;
  g.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  text(g, t, x + w / 2, y + h / 2 + 1, { f: 16, b: on, a: 'center', c: off ? '#a3a9ae' : C.ink, w: w - 12 });
  if (!off) hits.push({ id, x, y, w, h });
};
const dot = (g, x, y, col) => {
  g.fillStyle = col;
  g.beginPath();
  g.arc(x, y, 10, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = '#3c4348';
  g.lineWidth = 1;
  g.stroke();
};
const gear = (g, x, y, r, n = 8) => {
  g.beginPath();
  for (let i = 0; i < n * 4; i++) {
    const a = (i / (n * 4)) * Math.PI * 2,
      q = i % 4 < 2 ? r : r * 0.76;
    if (i) g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q);
    else g.moveTo(x + Math.cos(a) * q, y + Math.sin(a) * q);
  }
  g.closePath();
  g.moveTo(x + r * 0.36, y);
  g.arc(x, y, r * 0.36, 0, Math.PI * 2);
  g.stroke();
};
const ICONS = {
  act: (g) => {
    g.strokeRect(2, 1, 20, 24);
    g.beginPath();
    g.moveTo(5, 19);
    g.lineTo(10, 12);
    g.lineTo(14, 16);
    g.lineTo(19, 7);
    g.stroke();
  },
  osc: (g) => {
    g.beginPath();
    g.moveTo(0, 13);
    g.lineTo(6, 13);
    g.bezierCurveTo(9, 0, 12, 0, 13, 13);
    g.bezierCurveTo(14, 26, 18, 26, 20, 13);
    g.lineTo(26, 13);
    g.stroke();
  },
  par: (g) => {
    [6, 11, 17, 23].forEach((h, i) => g.strokeRect(1 + i * 6.4, 25 - h, 4, h));
  },
  parts: (g) => {
    g.beginPath();
    g.moveTo(2, 25);
    g.lineTo(2, 3);
    g.lineTo(8, 3);
    g.lineTo(8, 14);
    g.lineTo(15, 9);
    g.lineTo(15, 14);
    g.lineTo(23, 9);
    g.lineTo(23, 25);
    g.closePath();
    g.stroke();
  },
  msg: (g) => {
    g.strokeRect(2, 2, 21, 22);
    g.beginPath();
    for (const y of [8, 13, 18]) {
      g.moveTo(6, y);
      g.lineTo(19, y);
    }
    g.stroke();
  },
  set: (g) => gear(g, 12.5, 13, 12),
};
export const TABS = () => [
  ['act', L('Skutočné hodnoty', 'Actual values')],
  ['osc', L('Osciloskop', 'Oscilloscope')],
  ['par', L('Parametre', 'Parameters')],
  ['parts', L('Diely', 'Parts')],
  ['msg', L('Hlásenia', 'Messages')],
  ['set', L('Nastavenia', 'Settings')],
];

// graf s viacerými krivkami; každá má vlastnú stupnicu [min, max]
const plot = (g, x, y, w, h, title, log, curves, span) => {
  text(g, title, x + w / 2, y - 14, { f: 16, b: true, a: 'center' });
  g.fillStyle = '#fbfbfb';
  g.fillRect(x, y, w, h);
  g.strokeStyle = '#d9dde0';
  g.lineWidth = 1;
  g.beginPath();
  for (let i = 0; i <= 5; i++) {
    g.moveTo(x, y + (h * i) / 5);
    g.lineTo(x + w, y + (h * i) / 5);
  }
  for (let i = 0; i <= 8; i++) {
    g.moveTo(x + (w * i) / 8, y);
    g.lineTo(x + (w * i) / 8, y + h);
  }
  g.stroke();
  const [t0, t1] = span,
    X = (t) => x + ((t - t0) / (t1 - t0)) * w;
  for (let i = 0; i <= 8; i++)
    text(g, `${num(((t1 - t0) * i) / 8, t1 - t0 < 80 ? 1 : 0)}`, x + (w * i) / 8, y + h + 12, {
      f: 12,
      c: C.mut,
      a: 'center',
    });
  // zvislé čiary medzi úsekmi procesu
  let sec = null;
  for (const q of log) {
    const s = q.sec === 'dwell' ? 'plunge' : q.sec;
    if (s !== sec) {
      sec = s;
      g.setLineDash([5, 4]);
      g.strokeStyle = '#30363b';
      g.beginPath();
      g.moveTo(X(q.t), y);
      g.lineTo(X(q.t), y + h);
      g.stroke();
      g.setLineDash([]);
      text(g, subName(s), X(q.t) + 5, y + h - 11, { f: 12, c: C.mut });
    }
  }
  for (const [key, lo, hi, col] of curves) {
    g.strokeStyle = col;
    g.lineWidth = 2.2;
    g.beginPath();
    log.forEach((q, i) => {
      const yy = y + h * (1 - clamp((q[key] - lo) / (hi - lo), 0, 1));
      if (i) g.lineTo(X(q.t), yy);
      else g.moveTo(X(q.t), yy);
    });
    g.stroke();
  }
  curves.forEach(([key, , , col, name], i) => {
    const xx = x + w - 10 - (curves.length - i) * 176;
    g.fillStyle = col;
    g.fillRect(xx, y + 9, 16, 5);
    const q = log[log.length - 1];
    text(g, `${name} ${q ? num(q[key], key === 'F' || key === 'M' ? 1 : 0) : '–'}`, xx + 22, y + 12, { f: 13, w: 150 });
  });
};

// d = stav bunky; vráti dotykové prvky { id, x, y, w, h }
export function drawFswHmi(g, d) {
  const hits = [],
    t = d.tables[d.k],
    P = t.part && PARTS[t.part],
    p = t.part && d.prog[t.part],
    N = PARAM_NAMES(),
    live = d.active && d.activeK === d.k,
    last = t.log[t.log.length - 1];
  g.fillStyle = '#ffffff';
  g.fillRect(0, 0, W, H);
  // ---------- hlavička ----------
  g.fillStyle = '#596066';
  g.fillRect(0, 0, W, HEAD);
  g.fillStyle = d.alarm ? C.red : C.green;
  g.fillRect(0, 0, 112, HEAD);
  text(g, d.alarm ? L('Porucha', 'Fault') : L('Stráženie', 'Monitoring'), 56, 15, {
    f: 15,
    a: 'center',
    c: '#fff',
    w: 104,
  });
  g.strokeStyle = '#dfe5e1';
  g.lineWidth = 2.2;
  gear(g, 46, 62, 21);
  gear(g, 77, 78, 14);
  text(g, L('Hlásenie', 'Message'), 124, 15, { f: 15, c: '#ff9a52', b: true });
  g.fillStyle = d.alarm ? C.red : '#2f6fb8';
  g.beginPath();
  g.arc(140, 48, 14, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = '#fff';
  g.lineWidth = 2;
  g.stroke();
  text(g, d.alarm ? '!' : 'i', 140, 49, { f: 19, b: true, c: '#fff', a: 'center' });
  // správa sa zalomí najviac do troch riadkov
  {
    const words = d.msg.split(' '),
      rows = [''];
    g.font = '15px Arial, sans-serif';
    for (const q of words) {
      const s = `${rows[rows.length - 1]} ${q}`.trim();
      if (g.measureText(s).width > 330 && rows.length < 3) rows.push(q);
      else rows[rows.length - 1] = s;
    }
    rows.forEach((s, i) => text(g, s, 164, 40 + i * 20, { f: 15, c: '#fff', w: 340 }));
  }
  text(g, 'Proces', 520, 15, { f: 15, b: true, c: '#ff9a52' });
  text(g, 'FSW', 600, 15, { f: 15, b: true, c: '#ff9a52' });
  text(g, d.homed ? L('robot referencovaný', 'robot referenced') : L('robot čaká', 'robot waiting'), 880, 15, {
    f: 15,
    b: true,
    c: '#fff',
    w: 190,
  });
  [
    [L('Stôl', 'Table'), String(d.k + 1), 520],
    [L('Diel', 'Part'), t.part ? partName(t.part) : '–', 600],
    [L('Zvar', 'Seam'), P ? `${Math.min(t.seam + 1, P.seams.length)} / ${P.seams.length}` : '–', 800],
    [L('Úsek', 'Section'), subName(live ? d.sub : ''), 880],
  ].forEach(([a, b, x], i) => {
    text(g, a, x, 50, { f: 15, c: '#e4e8ea' });
    text(g, b, x, 78, { f: 16, c: '#fff', w: i === 1 ? 190 : 190 });
  });
  text(g, 'KUKA', 1258, 50, { f: 32, b: true, c: '#ff6a13', a: 'right' });
  // ---------- menu ----------
  g.fillStyle = '#6b7278';
  g.fillRect(0, HEAD, MENU, H - HEAD);
  TABS().forEach(([id, name], i) => {
    const y = HEAD + i * 58,
      on = d.tab === id;
    const gr = g.createLinearGradient(0, y, 0, y + 58);
    gr.addColorStop(0, on ? '#ffffff' : '#c3c8cb');
    gr.addColorStop(1, on ? '#ffffff' : '#989fa4');
    g.fillStyle = gr;
    g.fillRect(0, y, MENU, 57);
    g.save();
    g.translate(15, y + 16);
    g.strokeStyle = on ? C.orange : '#23292d';
    g.lineWidth = 2;
    ICONS[id](g);
    g.restore();
    text(g, name, 54, y + 29, { f: 16, w: MENU - 62 });
    hits.push({ id: `tab:${id}`, x: 0, y, w: MENU, h: 57 });
  });
  // ---------- obsah ----------
  const X0 = MENU + 24,
    sect = (s, x, y) => text(g, s, x, y, { f: 19, b: true, c: C.orange });
  // prepínač stola hore v obsahu
  [0, 1].forEach((k) =>
    button(g, hits, `table:${k}`, `${L('Stôl', 'Table')} ${k + 1}`, W - 262 + k * 124, HEAD + 12, 116, 34, d.k === k),
  );
  const act = {
    n: live && ['plunge', 'dwell', 'weld', 'retract'].includes(d.sub) ? p.n : 0,
    v: live && d.sub === 'weld' ? p.v : 0,
    F: live ? d.F : 0,
    T: live ? d.T : 20,
    M: live && last && d.F ? last.M : 0,
  };
  if (d.tab === 'act') {
    const vx = 640;
    sect(L('Údaje procesu', 'Process data'), X0 + 40, 176);
    [
      [N.n[0], num(act.n), '1/min'],
      [N.v[0], num(act.v / 1000, 3), 'm/min'],
      [L('Sila Z', 'Force Z'), num(act.F, 2), 'kN'],
      [L('Teplota pod nástrojom', 'Temperature under the tool'), num(act.T), '°C'],
      [L('Krútiaci moment', 'Torque'), num(act.M, 1), 'Nm'],
    ].forEach(([a, b, u], i) => {
      const y = 218 + i * 42;
      text(g, a, X0 + 40, y, { f: 19, b: true, w: 330 });
      field(g, b, vx, y, 150, 34);
      text(g, u, vx + 162, y, { f: 18, b: true });
    });
    sect(L('Prúd motora', 'Motor current'), X0 + 40, 446);
    text(g, L('Vreteno', 'Spindle'), X0 + 40, 488, { f: 19, b: true });
    field(g, num(spindleAmps(act.n, act.M), 2), vx, 488, 150, 34);
    text(g, 'A', vx + 162, 488, { f: 18, b: true });
    // priebeh oboch stolov
    d.tables.forEach((q, k) => {
      const y = 560 + k * 74;
      text(g, `${L('Stôl', 'Table')} ${k + 1}`, X0 + 40, y, { f: 18, b: true });
      text(g, q.part ? partName(q.part) : '–', X0 + 130, y, { f: 17, w: 270 });
      g.fillStyle = '#e2e6e8';
      g.fillRect(vx, y - 11, 360, 22);
      g.fillStyle = q.report ? (q.report.ok ? C.green : C.red) : C.orange;
      g.fillRect(vx, y - 11, 360 * q.progress, 22);
      text(
        g,
        q.report
          ? q.report.ok
            ? L('v poriadku', 'OK')
            : L('chybný', 'not OK')
          : `${Math.round(q.progress * 100)} % · ${clock(q.left)}`,
        vx + 374,
        y,
        { f: 16, b: true, w: 220 },
      );
      text(
        g,
        `${q.clamped ? L('upnutý', 'clamped') : L('neupnutý', 'not clamped')} · ${q.door ? L('dvere zatvorené', 'door closed') : L('dvere otvorené', 'door open')}`,
        X0 + 130,
        y + 24,
        { f: 14, c: C.mut },
      );
    });
  } else if (d.tab === 'osc') {
    const i = last?.i ?? 0,
      log = t.log.filter((q) => q.i === i),
      t0 = log[0]?.t || 0,
      span = [t0, Math.max(t0 + 8, log[log.length - 1]?.t || 0)];
    text(
      g,
      `${L('Diel', 'Part')}: ${t.part ? partName(t.part) : '–'}   ${L('Zvar', 'Seam')}: ${i + 1}`,
      X0,
      HEAD + 30,
      { f: 16, b: true },
    );
    plot(
      g,
      X0 + 6,
      194,
      W - X0 - 30,
      220,
      L('Údaje procesu (čas v s)', 'Process data (time in s)'),
      log,
      [
        ['n', 0, 3000, '#14843a', L('Otáčky', 'Speed')],
        ['v', 0, 1500, '#b3201a', L('Posuv', 'Feed')],
        ['F', 0, 10, '#e06a12', L('Sila', 'Force')],
      ],
      span,
    );
    plot(
      g,
      X0 + 6,
      480,
      W - X0 - 30,
      196,
      L('Teplota a krútiaci moment', 'Temperature and torque'),
      log,
      [
        ['T', 0, 600, '#d3222a', L('Teplota', 'Temperature')],
        ['M', 0, 40, '#c79a00', L('Moment', 'Torque')],
      ],
      span,
    );
  } else if (d.tab === 'par') {
    sect(L('Strážené hodnoty', 'Monitored values'), X0, HEAD + 30);
    if (P) {
      const lim = limits(t.part),
        heads = [
          L('min. hranica', 'min. limit'),
          L('min. skutočná', 'min. actual'),
          L('max. skutočná', 'max. actual'),
          L('max. hranica', 'max. limit'),
        ];
      const xs = [530, 660, 800, 930];
      heads.forEach((s, i) => text(g, s, xs[i] + 60, 172, { f: 14, a: 'center', w: 124 }));
      [
        ['n', '1/min', 0],
        ['v', 'mm/min', 0],
        ['F', 'kN', 2],
        ['T', '°C', 0],
      ].forEach(([k, u, dg], r) => {
        const y = 202 + r * 36,
          vals = t.samples.map((q) => q[k]),
          lo = vals.length ? Math.min(...vals) : null,
          hi = vals.length ? Math.max(...vals) : null,
          bad = (q) => q !== null && (q < lim[k][0] || q > lim[k][1]);
        text(g, k === 'T' ? L('Teplota pod nástrojom', 'Temperature under the tool') : N[k][0], X0, y, {
          f: 17,
          b: true,
          w: 290,
        });
        [lim[k][0], lo, hi, lim[k][1]].forEach((q, i) =>
          field(
            g,
            q === null ? '–' : num(q, dg),
            xs[i],
            y,
            120,
            28,
            i % 3 === 0 ? '#ffffff' : bad(q) ? '#ff8d7e' : C.yellow,
          ),
        );
        text(g, u, 1064, y, { f: 16 });
      });
      sect(L('Program zvaru', 'Weld program'), X0, 372);
      Object.entries(PARAMS).forEach(([k, q], i) => {
        const y = 410 + i * 42;
        text(g, N[k][0], X0, y, { f: 17, b: true, w: 290 });
        button(g, hits, `set:${k}:-1`, '−', 530, y - 17, 62, 34, false, d.locked);
        field(g, num(p[k], q[3]), 604, y, 140, 32);
        button(g, hits, `set:${k}:1`, '+', 756, y - 17, 62, 34, false, d.locked);
        text(g, N[k][1], 834, y, { f: 16 });
      });
      text(g, L('Nástroj', 'Tool'), X0, 626, { f: 17, b: true });
      Object.keys(SHOULDER).forEach((q, i) =>
        button(
          g,
          hits,
          `pin:${q}`,
          `${L('hrot', 'pin')} ${num(+q, 1)} mm`,
          530 + i * 136,
          609,
          128,
          34,
          p.pin === +q,
          d.locked,
        ),
      );
      [
        ['rot', L('rotujúce rameno', 'rotating shoulder')],
        ['stat', L('stacionárne rameno', 'stationary shoulder')],
      ].forEach(([q, s], i) => button(g, hits, `kind:${q}`, s, 530 + i * 204, 655, 196, 34, p.kind === q, d.locked));
    } else text(g, L('Na stole nie je diel.', 'There is no part on the table.'), X0, 190, { f: 18 });
  } else if (d.tab === 'parts') {
    sect(L('Diely na stoloch', 'Parts on the tables'), X0, HEAD + 30);
    d.tables.forEach((q, k) => {
      const y = 170 + k * 262,
        lock = d.active && d.activeK === k;
      g.fillStyle = k === d.k ? '#eaf2fb' : '#f4f5f6';
      g.fillRect(X0, y, W - X0 - 24, 244);
      g.strokeStyle = C.line;
      g.strokeRect(X0, y, W - X0 - 24, 244);
      dot(g, X0 + 24, y + 28, q.report ? (q.report.ok ? C.green : C.red) : lock ? C.yellow : '#9aa2a8');
      text(
        g,
        `${L('Stôl', 'Table')} ${k + 1}: ${q.part ? partName(q.part) : L('bez dielu', 'no part')}`,
        X0 + 46,
        y + 28,
        { f: 19, b: true },
      );
      if (q.part) {
        const R = PARTS[q.part];
        text(
          g,
          `${L('hrúbka spoja', 'joint thickness')} ${R.t} mm · ${R.seams.length}× ${L('zvar', 'seam')} · ${Math.round(R.seams.reduce((a, b) => a + b.len, 0))} mm · EN AW-6082`,
          X0 + 46,
          y + 62,
          { f: 16, c: C.mut },
        );
        text(
          g,
          q.found === null
            ? L('poloha spoja ešte nezmeraná', 'seam position not measured yet')
            : `${L('laser našiel spoj posunutý o', 'laser found the seam shifted by')} ${num(q.found, 2)} mm`,
          X0 + 46,
          y + 90,
          { f: 16, c: C.mut },
        );
      }
      PART_IDS.forEach((id, i) =>
        button(g, hits, `load:${k}:${id}`, partName(id), X0 + 20 + i * 254, y + 122, 244, 44, q.part === id, lock),
      );
      button(
        g,
        hits,
        `clamp:${k}`,
        q.clamped ? L('Uvoľniť diel', 'Unclamp part') : L('Upnúť diel', 'Clamp part'),
        X0 + 20,
        y + 182,
        244,
        44,
        q.clamped,
        lock,
      );
      button(
        g,
        hits,
        `door:${k}`,
        q.doorOn ? L('Otvoriť dvere', 'Open door') : L('Zatvoriť dvere', 'Close door'),
        X0 + 274,
        y + 182,
        244,
        44,
        q.doorOn,
        lock,
      );
      button(
        g,
        hits,
        `start:${k}`,
        L('Zvárať tento stôl', 'Weld this table'),
        X0 + 528,
        y + 182,
        244,
        44,
        false,
        d.active,
      );
    });
  } else if (d.tab === 'msg') {
    text(g, `${d.msgs.length} ${L('hlásení', 'messages')}`, X0, HEAD + 30, { f: 19 });
    [
      [L('Typ', 'Type'), X0],
      ['ID', X0 + 60],
      [L('Čas', 'Time'), X0 + 120],
      [L('Text hlásenia', 'Message text'), X0 + 240],
    ].forEach(([s, x]) => text(g, s, x, 170, { f: 16, b: true, c: C.orange }));
    d.msgs.slice(0, 13).forEach((q, i) => {
      const y = 202 + i * 38;
      g.fillStyle = i === 0 ? C.sel : i % 2 ? '#eceeef' : '#ffffff';
      g.fillRect(X0 - 8, y - 18, W - X0 - 16, 37);
      dot(g, X0 + 14, y, q.kind === 'x' ? C.red : '#2f6fb8');
      text(g, q.kind === 'x' ? '×' : 'i', X0 + 14, y + 1, { f: 15, b: true, c: '#fff', a: 'center' });
      text(g, String(q.id), X0 + 60, y);
      text(g, q.time, X0 + 120, y);
      text(g, q.text, X0 + 240, y, { w: W - X0 - 280 });
    });
  } else {
    sect(L('Nastavenia bunky', 'Cell settings'), X0, HEAD + 30);
    [
      ['seam', L('Laserové hľadanie polohy spoja', 'Laser seam detection'), d.opts.seam],
      ['both', L('Po dokončení pokračovať na druhom stole', 'Continue on the other table when finished'), d.opts.both],
      ['heat', L('Teplotná mapa na zvare', 'Temperature map on the weld'), d.opts.heat],
      ['map', L('Mapa chýb na zvare', 'Defect map on the weld'), d.opts.map],
    ].forEach(([id, s, on], i) => {
      const y = 196 + i * 58;
      text(g, s, X0, y, { f: 18, w: 520 });
      button(g, hits, `opt:${id}`, on ? L('ZAPNUTÉ', 'ON') : L('VYPNUTÉ', 'OFF'), 790, y - 20, 170, 40, on);
    });
    sect(L('Osi robota', 'Robot axes'), X0, 446);
    d.axes.forEach((a, i) => {
      const x = X0 + (i % 3) * 330,
        y = 492 + Math.floor(i / 3) * 50;
      text(g, `A${i + 1}`, x, y, { f: 18, b: true });
      field(g, `${num(a, 1)}°`, x + 46, y, 140, 32, '#ffffff');
    });
    text(g, 'KR 300 R2800-2 MT · KR C5 triplecab · KSS 8.7', X0, 620, { f: 16, c: C.mut });
  }
  return hits;
}
export function drawFswOff(g) {
  g.fillStyle = '#06080a';
  g.fillRect(0, 0, W, H);
}
