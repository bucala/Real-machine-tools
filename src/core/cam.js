// Jednoduchý CAM: kontúra z DXF (LINE, ARC, CIRCLE, LWPOLYLINE, POLYLINE) alebo zo zoznamu bodov →
// dráha stredu nástroja s ofsetom o polomer (vonkajšia / vnútorná / po čiare) → ISO G-kód pre 3-osé frézovanie
// po vrstvách. Interpret CNC jadra korekciu G41/G42 ignoruje, preto sa ofset počíta tu („v počítači“).
// Testované v tests/cam.test.js.
import { L } from './i18n';

const TOL = 0.01; // spájanie koncových bodov (mm)
const CHORD = 0.01; // dovolená odchýlka tetivy pri rozložení oblúka (mm)

// ---------- DXF ----------
function pairs(text) {
  const ln = String(text).split(/\r?\n/);
  const out = [];
  for (let i = 0; i + 1 < ln.length; i += 2) out.push([parseInt(ln[i].trim(), 10), ln[i + 1].trim()]);
  return out;
}
export function parseDXF(text) {
  const p = pairs(text);
  const ents = [];
  let i = p.findIndex(([c, v], k) => c === 2 && v === 'ENTITIES' && p[k - 1] && p[k - 1][1] === 'SECTION');
  if (i < 0) i = 0;
  let poly = null;
  for (; i < p.length; i++) {
    const [c, v] = p[i];
    if (c !== 0) continue;
    if (v === 'ENDSEC' && !poly) break;
    // načíta skupinové kódy entity až po ďalší kód 0
    const g = [];
    for (let k = i + 1; k < p.length && p[k][0] !== 0; k++) g.push(p[k]);
    const get = (code, def = 0) => {
      const e = g.find((x) => x[0] === code);
      return e ? parseFloat(e[1]) : def;
    };
    if (v === 'LINE') ents.push({ type: 'L', a: [get(10), get(20)], b: [get(11), get(21)] });
    else if (v === 'ARC')
      ents.push({
        type: 'A',
        c: [get(10), get(20)],
        r: get(40),
        a0: (get(50) * Math.PI) / 180,
        a1: (get(51) * Math.PI) / 180,
      });
    else if (v === 'CIRCLE') ents.push({ type: 'C', c: [get(10), get(20)], r: get(40) });
    else if (v === 'LWPOLYLINE') {
      const pts = [];
      let cur = null;
      g.forEach(([cc, vv]) => {
        if (cc === 10) {
          cur = { x: parseFloat(vv), y: 0, bulge: 0 };
          pts.push(cur);
        } else if (cc === 20 && cur) cur.y = parseFloat(vv);
        else if (cc === 42 && cur) cur.bulge = parseFloat(vv);
      });
      ents.push({ type: 'P', pts, closed: (get(70) & 1) === 1 });
    } else if (v === 'POLYLINE') poly = { type: 'P', pts: [], closed: (get(70) & 1) === 1 };
    else if (v === 'VERTEX' && poly) poly.pts.push({ x: get(10), y: get(20), bulge: get(42) });
    else if (v === 'SEQEND' && poly) {
      ents.push(poly);
      poly = null;
    }
  }
  return ents;
}
// zoznam bodov „x y“ / „x;y“ / „x,y“ po riadkoch → uzavretý mnohouholník
export function parsePoints(text) {
  const pts = [];
  String(text)
    .split(/\r?\n/)
    .forEach((l) => {
      const m = l.trim().match(/^(-?\d+(?:\.\d+)?)\s*[\s;,]\s*(-?\d+(?:\.\d+)?)$/);
      if (m) pts.push([parseFloat(m[1]), parseFloat(m[2])]);
    });
  return pts;
}

// ---------- rozloženie na body a spájanie do kontúr ----------
const arcPts = (c, r, a0, a1, ccw = true) => {
  let sw = a1 - a0;
  if (ccw) while (sw <= 1e-9) sw += 2 * Math.PI;
  else while (sw >= -1e-9) sw -= 2 * Math.PI;
  const step = 2 * Math.acos(Math.max(-1, 1 - CHORD / Math.max(r, CHORD)));
  const n = Math.max(2, Math.ceil(Math.abs(sw) / Math.max(step, 0.02)));
  const out = [];
  for (let k = 0; k <= n; k++) {
    const a = a0 + (sw * k) / n;
    out.push([c[0] + r * Math.cos(a), c[1] + r * Math.sin(a)]);
  }
  return out;
};
// oblúk medzi dvoma vrcholmi lomenej čiary s vydutím (bulge = tg(uhol/4))
const bulgePts = (p, q, b) => {
  const th = 4 * Math.atan(b),
    dx = q[0] - p[0],
    dy = q[1] - p[1],
    ch = Math.hypot(dx, dy);
  const r = ch / (2 * Math.sin(Math.abs(th) / 2));
  const mid = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2],
    h = Math.sqrt(Math.max(0, r * r - (ch * ch) / 4));
  const s = (b > 0 ? 1 : -1) * (Math.abs(th) > Math.PI ? -1 : 1);
  const c = [mid[0] - (s * h * dy) / ch, mid[1] + (s * h * dx) / ch];
  return arcPts(c, r, Math.atan2(p[1] - c[1], p[0] - c[0]), Math.atan2(q[1] - c[1], q[0] - c[0]), b > 0);
};
const segPts = (e) => {
  if (e.type === 'L') return [e.a, e.b];
  if (e.type === 'A') return arcPts(e.c, e.r, e.a0, e.a1, true);
  if (e.type === 'C') return arcPts(e.c, e.r, 0, 2 * Math.PI, true);
  const out = [];
  const n = e.pts.length;
  for (let k = 0; k < (e.closed ? n : n - 1); k++) {
    const p = [e.pts[k].x, e.pts[k].y],
      q = [e.pts[(k + 1) % n].x, e.pts[(k + 1) % n].y];
    const part = Math.abs(e.pts[k].bulge) > 1e-9 ? bulgePts(p, q, e.pts[k].bulge) : [p, q];
    if (out.length) part.shift();
    out.push(...part);
  }
  return out;
};
const near = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]) <= TOL;
// spojí entity do súvislých kontúr; vráti [{ pts, closed }]
export function chain(ents) {
  const segs = ents.map(segPts).filter((s) => s.length > 1);
  const out = [];
  while (segs.length) {
    let path = segs.shift();
    let grown = true;
    while (grown && !near(path[0], path[path.length - 1])) {
      grown = false;
      for (let k = 0; k < segs.length; k++) {
        const s = segs[k];
        const end = path[path.length - 1];
        if (near(end, s[0])) path = path.concat(s.slice(1));
        else if (near(end, s[s.length - 1])) path = path.concat(s.slice(0, -1).reverse());
        else if (near(path[0], s[s.length - 1])) path = s.slice(0, -1).concat(path);
        else if (near(path[0], s[0])) path = s.slice(1).reverse().concat(path);
        else continue;
        segs.splice(k, 1);
        grown = true;
        break;
      }
    }
    const closed = path.length > 2 && near(path[0], path[path.length - 1]);
    if (closed) path = path.slice(0, -1);
    out.push({ pts: dedupe(path), closed });
  }
  return out;
}
const dedupe = (pts) => pts.filter((p, i) => i === 0 || !near(p, pts[i - 1]));
export const area = (pts) => {
  let a = 0;
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i],
      q = pts[(i + 1) % pts.length];
    a += p[0] * q[1] - q[0] * p[1];
  }
  return a / 2;
};

// ---------- ofset uzavretej kontúry o d doľava od smeru jazdy ----------
// na vonkajšom rohu sa vloží oblúk okolo vrcholu, na vnútornom sa použije priesečník posunutých hrán
export function offset(pts, d) {
  const n = pts.length,
    out = [];
  const dir = (a, b) => {
    const dx = b[0] - a[0],
      dy = b[1] - a[1],
      l = Math.hypot(dx, dy) || 1;
    return [dx / l, dy / l];
  };
  const nl = (u) => [-u[1], u[0]];
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n],
      p = pts[i],
      p1 = pts[(i + 1) % n];
    const u1 = dir(p0, p),
      u2 = dir(p, p1);
    const n1 = nl(u1),
      n2 = nl(u2);
    const cr = u1[0] * u2[1] - u1[1] * u2[0];
    if (Math.abs(cr) < 1e-9) out.push([p[0] + n2[0] * d, p[1] + n2[1] * d]);
    else if (cr * d < 0) {
      // vonkajší roh: oblúk polomeru |d| okolo vrcholu
      const a0 = Math.atan2(n1[1] * Math.sign(d), n1[0] * Math.sign(d)),
        a1 = Math.atan2(n2[1] * Math.sign(d), n2[0] * Math.sign(d));
      out.push(...arcPts(p, Math.abs(d), a0, a1, cr > 0));
    } else {
      // vnútorný roh: priesečník dvoch posunutých priamok
      const a = [p[0] + n1[0] * d, p[1] + n1[1] * d],
        b = [p[0] + n2[0] * d, p[1] + n2[1] * d];
      const den = u1[0] * u2[1] - u1[1] * u2[0];
      const t = ((b[0] - a[0]) * u2[1] - (b[1] - a[1]) * u2[0]) / den;
      out.push([a[0] + u1[0] * t, a[1] + u1[1] * t]);
    }
  }
  const res = dedupe(out);
  // prekrížená dráha alebo otočený smer = prvok menší ako polomer nástroja
  const reversed = res.length < 3 || Math.sign(area(res)) !== Math.sign(area(pts)) || selfIntersects(res);
  return { pts: res, reversed };
}

function selfIntersects(pts) {
  const n = pts.length;
  const hit = (a, b, c, d) => {
    const o = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
    const d1 = o(c, d, a),
      d2 = o(c, d, b),
      d3 = o(a, b, c),
      d4 = o(a, b, d);
    return d1 * d2 < -1e-12 && d3 * d4 < -1e-12;
  };
  for (let i = 0; i < n; i++)
    for (let j = i + 2; j < n; j++) {
      if (i === 0 && j === n - 1) continue;
      if (hit(pts[i], pts[(i + 1) % n], pts[j], pts[(j + 1) % n])) return true;
    }
  return false;
}

// ---------- G-kód ----------
const f3 = (v) => {
  const s = (Math.round(v * 1000) / 1000).toFixed(3).replace(/\.?0+$/, '');
  return s === '-0' ? '0' : s.includes('.') ? s : `${s}.`;
};
// op = { side: 'out'|'in'|'on' (pri gcode aj 'auto' – strana je v kontúre: c.side), toolD, depth, step, feed, plunge, rpm, safe, tool }
export function toolpath(contour, op) {
  const r = op.toolD / 2;
  let pts = contour.pts.slice();
  const warn = [];
  if (!contour.closed || op.side === 'on') return { pts, closed: contour.closed, warn };
  // vonkajšia kontúra v smere hodinových ručičiek, vnútorná proti nim – nástroj ide vľavo (súsledné frézovanie, M3)
  const ccw = area(pts) > 0;
  if ((op.side === 'out' && ccw) || (op.side === 'in' && !ccw)) pts = pts.reverse();
  const o = offset(pts, r);
  if (o.reversed || (op.side === 'in' && Math.abs(area(o.pts)) < 1e-6))
    warn.push(
      L(
        'Kontúra má prvok menší ako polomer nástroja – zvoľ menšiu frézu.',
        'The contour has a feature smaller than the tool radius – choose a smaller cutter.',
      ),
    );
  return { pts: o.pts, closed: true, warn };
}
export function gcode(contours, op) {
  const lines = [
    '%',
    `O${op.prog || 2000} (CAM ${op.side === 'auto' ? 'OBRYS A OTVORY' : op.side === 'in' ? 'VNUTORNA KONTURA' : op.side === 'on' ? 'PO CIARE' : 'VONKAJSIA KONTURA'})`,
    `(T${op.tool || 2} D=${f3(op.toolD)} CR=0. - flat end mill)`,
    'N10 G90 G94 G17 G21 G40 G49 G80',
    'N20 G54',
    `T${op.tool || 2} M6`,
    `S${Math.round(op.rpm)} M3`,
  ];
  const warn = [];
  const depth = Math.abs(op.depth),
    step = Math.max(0.1, Math.abs(op.step || depth));
  const zs = [];
  for (let z = step; z < depth - 1e-9; z += step) zs.push(-z);
  zs.push(-depth);
  contours.forEach((c, ci) => {
    const tp = toolpath(c, c.side ? { ...op, side: c.side } : op); // kontúra môže mať vlastnú stranu
    warn.push(...tp.warn);
    if (tp.pts.length < 2) return;
    const s = tp.pts[0];
    lines.push(`(KONTURA ${ci + 1})`, `G0 X${f3(s[0])} Y${f3(s[1])}`);
    if (ci === 0) lines.push(`G43 H${op.tool || 2} Z${f3(op.safe)} M8`);
    else lines.push(`G0 Z${f3(op.safe)}`);
    lines.push('G0 Z1.');
    zs.forEach((z) => {
      lines.push(`G1 Z${f3(z)} F${Math.round(op.plunge)}`);
      const seq = tp.closed ? [...tp.pts.slice(1), tp.pts[0]] : tp.pts.slice(1);
      seq.forEach((p, k) =>
        lines.push(`${k === 0 ? 'G1 ' : ''}X${f3(p[0])} Y${f3(p[1])}${k === 0 ? ` F${Math.round(op.feed)}` : ''}`),
      );
      if (!tp.closed) lines.push(`G0 Z1.`, `G0 X${f3(s[0])} Y${f3(s[1])}`);
    });
    lines.push(`G0 Z${f3(op.safe)}`);
  });
  lines.push('M5 M9', 'G53 G0 Z0.', 'G49', 'M30', '%');
  return { text: lines.join('\n'), warn: [...new Set(warn)] };
}
// odhad času obrábania (min): dĺžka dráhy × počet vrstiev / posuv
export function pathLength(pts, closed) {
  let s = 0;
  for (let i = 1; i < pts.length; i++) s += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  if (closed && pts.length > 1) s += Math.hypot(pts[0][0] - pts[pts.length - 1][0], pts[0][1] - pts[pts.length - 1][1]);
  return s;
}
