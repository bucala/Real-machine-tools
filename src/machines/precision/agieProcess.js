// =====================================================================
// Drôtová elektroerózia Agie Charmilles CUT F 600 – výučbový model procesu (čistý, bez three.js).
// Program je zjednodušený ISO kód: G92 nulový bod v štartovacom otvore, G41/G42 kompenzácia drôtu
// (polomer drôtu + výbojová medzera + prídavok na ďalšie rezy), G1/G2/G3 kontúra, G51/G52 A kužeľ,
// E1 hlavný rez, E2–E4 dokončovacie rezy, M20 navlečenie, M60 odstrihnutie drôtu, M80/M81 nádrž.
// Úber: rezný výkon Q (mm²/min) / výška obrobku = posuv (mm/min). Hodnoty sú orientačné, nie údaje GF.
// =====================================================================
import { clamp } from '../../core/util';
const r3 = (v) => Math.round(v * 1000) / 1000;

export const CUTF = {
  X: [0, 600],
  Y: [0, 400],
  Z: [0, 350],
  UV: 50, // ± mm
  taper: 30, // ± stupňov
  rapid: 3000, // mm/min (osi 0 – 3 m/min)
  zero: [300, 200], // stred štartovacieho otvoru na stole (súradnice stroja)
  tank: 380, // max. hladina dielektrika nad stolom (mm)
  fill: 4, // mm/s
  drain: 8, // mm/s
  guide: 20, // mm medzi spodnou plochou obrobku a dolným vodičom (pre U/V)
  threadT: 22, // s – iWire navlečenie
  cutT: 4, // s – odstrihnutie drôtu
  air: [6.5, 8], // bar
  spoolKg: 8,
};
export const BLANK = {
  W: 100,
  D: 80,
  H: 40,
  hole: 5, // Ø štartovacieho otvoru v strede
  sk: 'Nástrojová oceľ 1.2379, 60 HRC – doska 100 × 80 × 40 mm, štartovací otvor Ø5',
  en: 'Tool steel 1.2379, 60 HRC – plate 100 × 80 × 40 mm, Ø5 start hole',
};
export const WIRES = [0.1, 0.2, 0.25, 0.3];
const Q_MAIN = { 0.1: 35, 0.2: 180, 0.25: 250, 0.3: 300 }; // mm²/min hlavný rez (mosadz)
const Q_TRIM = [0, 0, 620, 900, 1250]; // mm²/min dokončovacie rezy E2–E4
const GAP = [0, 0.035, 0.018, 0.01, 0.007]; // výbojová medzera na stranu (drôt 0,25)
const GAP_W = { 0.1: 0.6, 0.2: 0.9, 0.25: 1, 0.3: 1.1 };
const REM = [0, 0, 0.03, 0.008, 0.003]; // čo odoberie rez Ei navyše oproti predchádzajúcemu
const RA = [0, 2.0, 0.75, 0.4, 0.22]; // µm (drôt 0,25)
const RA_W = { 0.1: 0.65, 0.2: 0.9, 0.25: 1, 0.3: 1.12 };
const STRAIGHT = [0, 0.01, 0.004, 0.002, 0.0015]; // súdkovitosť steny (mm)
const CORNER = [0, 0.02, 0.01, 0.006, 0.004]; // chyba vnútorného rohu bez DCC (mm)
const WIRE_SPEED = [0, 10, 6, 6, 6]; // m/min odvíjania
const LOT_GAP = 0.004; // nová dávka drôtu: skutočná medzera väčšia o 4 µm (opraví sa korekciou)

export const techGap = (e, wire) => GAP[e] * (GAP_W[wire] || 1);
// technologický offset Ei pri sekvencii n rezov: polomer + medzera + prídavok pre nasledujúce rezy
export const techOffset = (e, n, wire) => {
  let allow = 0;
  for (let j = e + 1; j <= n; j++) allow += REM[j];
  return r3(wire / 2 + techGap(e, wire) + allow);
};
export const cutRate = (e, wire) => (e === 1 ? Q_MAIN[wire] || 250 : Q_TRIM[e]);
const raOf = (e, wire) => RA[e] * (RA_W[wire] || 1);

// ---------- výkresy (rozmery otvoru strižnice) ----------
export const DRAWING = {
  strih: { w: 40, h: 24, tol: 0.02, ra: 3.2 },
  presnost: { w: 40, h: 24, tol: 0.005, ra: 0.45, corner: 0.005 },
  kuzel: { w: 40, h: 24, tol: 0.01, ra: 1.0, taper: [1.5, 0.05] },
};

// ---------- programy ----------
const contour = () => [
  'G41 G1 X0 Y-12. (NABEH)',
  'G1 X16.',
  'G3 X20. Y-8. I0 J4.',
  'G1 Y8.',
  'G3 X16. Y12. I-4. J0',
  'G1 X-16.',
  'G3 X-20. Y8. I0 J-4.',
  'G1 Y-8.',
  'G3 X-16. Y-12. I4. J0',
  'G1 X0',
  'G40 G1 X0 Y0 (VYBEH)',
];
const head = (o, name) => [
  '%',
  `O${o} (${name})`,
  'G90 G92 X0 Y0 (STRED OTVORU)',
  'G0 Z40.1 (TRYSKA 0,1 NAD OBROBKOM)',
];
const slug = () => ['M60 (ODSTRIHNUT DROT)', 'M81 (VYPUSTIT NADRZ)', 'M0 (VYBER ODPAD)', 'M80', 'M20'];
const progStrih = () =>
  [
    ...head(6001, 'STRIZNICA 40X24 - 1 REZ'),
    'M80 (NAPUSTIT NADRZ)',
    'M20 (NAVLIECT DROT)',
    'E1 (HLAVNY REZ)',
    ...contour(),
    'M60',
    'M81',
    'M30',
  ].join('\n');
const progPresnost = () =>
  [
    ...head(6002, 'STRIZNICA 40X24 - 3 REZY'),
    'M80 (NAPUSTIT NADRZ)',
    'M20 (NAVLIECT DROT)',
    'E1 (HLAVNY REZ)',
    ...contour(),
    ...slug(),
    'E2 (1. DOKONCOVACI REZ)',
    ...contour(),
    'E3 (2. DOKONCOVACI REZ)',
    ...contour(),
    'M60',
    'M81',
    'M30',
  ].join('\n');
const progKuzel = () =>
  [
    ...head(6003, 'STRIZNICA 40X24 - KUZEL 1,5 ST.'),
    'G51 A1.5 (KUZEL VLAVO - UVOLNENIE)',
    'M80 (NAPUSTIT NADRZ)',
    'M20 (NAVLIECT DROT)',
    'E1 (HLAVNY REZ)',
    ...contour(),
    ...slug(),
    'E2 (DOKONCOVACI REZ)',
    ...contour(),
    'G50',
    'M60',
    'M81',
    'M30',
  ].join('\n');
// ukážka kolízie: tryska nastavená pre dosku hrubú 25 mm, upnutá je doska 40 mm
const progCrash = () =>
  [
    '%',
    'O6009 (UKAZKA KOLIZIE - ZLA HRUBKA DOSKY)',
    'G90 G92 X0 Y0 (STRED OTVORU)',
    'G0 Z25.1 (TRYSKA PRE DOSKU 25 MM, UPNUTA JE 40 MM)',
    'M80 (NAPUSTIT NADRZ)',
    'M20 (NAVLIECT DROT)',
    'E1 (HLAVNY REZ)',
    ...contour(),
    'M60',
    'M81',
    'M30',
  ].join('\n');
export const PROGRAMS = () => [
  { id: 'strih', o: 'O6001', sk: '1 rez', en: '1 cut', text: progStrih },
  { id: 'presnost', o: 'O6002', sk: '3 rezy', en: '3 cuts', text: progPresnost },
  { id: 'kuzel', o: 'O6003', sk: 'Kužeľ 1,5°', en: 'Taper 1.5°', text: progKuzel },
  { id: 'kolizia', o: 'O6009', sk: 'Ukážka kolízie', en: 'Collision example', text: progCrash },
];

// ---------- parser ----------
const G_OK = new Set([0, 1, 2, 3, 40, 41, 42, 50, 51, 52, 90, 91, 92]);
const M_OK = new Set([0, 1, 2, 20, 30, 60, 80, 81]);
export function parseProgram(text) {
  const blocks = [],
    errors = [];
  const err = (line, sk, en) => errors.push({ line, sk, en });
  String(text || '')
    .split('\n')
    .forEach((raw, line) => {
      const s = raw
        .replace(/\(.*?\)/g, ' ')
        .replace(/;.*/, '')
        .toUpperCase()
        .trim();
      if (!s || s.startsWith('%') || /^O\d+/.test(s)) return;
      const rest = s.replace(/([A-Z])\s*([-+]?(?:\d+\.?\d*|\.\d+))/g, '').trim();
      if (rest) return err(line, `Neznámy text „${rest}“`, `Unknown text "${rest}"`);
      const w = { G: [], M: [] };
      for (const [, k, v] of s.matchAll(/([A-Z])\s*([-+]?(?:\d+\.?\d*|\.\d+))/g)) {
        const n = parseFloat(v);
        if (k === 'G' || k === 'M') w[k].push(Math.round(n));
        else if ('XYZIJAEFN'.includes(k)) w[k] = n;
        else return err(line, `Adresa ${k} nie je podporovaná`, `Address ${k} is not supported`);
      }
      const bad = w.G.find((g) => !G_OK.has(g)) ?? w.M.find((m) => !M_OK.has(m));
      if (bad != null) return err(line, `Nepodporovaný kód ${bad}`, `Unsupported code ${bad}`);
      if (w.E != null && ![1, 2, 3, 4].includes(w.E)) return err(line, 'Technológia E1 – E4', 'Technology E1 – E4');
      if (w.A != null && !(Math.abs(w.A) <= CUTF.taper))
        return err(line, 'Uhol kužeľa najviac 30°', 'Taper angle at most 30°');
      if (w.Z != null && (w.X != null || w.Y != null))
        return err(line, 'Os Z sa programuje v samostatnom bloku', 'Program the Z axis in its own block');
      if (w.G.some((g) => g === 2 || g === 3) && w.I == null && w.J == null)
        return err(line, 'Oblúk potrebuje I a J', 'An arc needs I and J');
      blocks.push({ line, raw, w });
    });
  return { blocks, errors };
}

// ---------- geometria ----------
const norm = (x, y) => {
  const l = Math.hypot(x, y) || 1;
  return [x / l, y / l];
};
const leftN = (t) => [-t[1], t[0]];
function polyArea(p) {
  let a = 0;
  for (let i = 0; i < p.length; i++) {
    const [x1, y1] = p[i],
      [x2, y2] = p[(i + 1) % p.length];
    a += x1 * y2 - x2 * y1;
  }
  return a / 2;
}
function pointIn(p, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i],
      [xj, yj] = poly[j];
    if (yi > p[1] !== yj > p[1] && p[0] < ((xj - xi) * (p[1] - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}
// rozloží blok na body (menovitá dráha) a dotyčnice
function segment(kind, p0, p1, w) {
  if (kind === 2 || kind === 3) {
    const cx = p0[0] + (w.I || 0),
      cy = p0[1] + (w.J || 0);
    const r0 = Math.hypot(p0[0] - cx, p0[1] - cy),
      r1 = Math.hypot(p1[0] - cx, p1[1] - cy);
    if (Math.abs(r0 - r1) > 0.02) return { err: true };
    const a0 = Math.atan2(p0[1] - cy, p0[0] - cx);
    let sw = Math.atan2(p1[1] - cy, p1[0] - cx) - a0;
    if (kind === 3) {
      while (sw <= 1e-9) sw += Math.PI * 2;
    } else while (sw >= -1e-9) sw -= Math.PI * 2;
    const n = Math.max(4, Math.ceil(Math.abs(sw) / (Math.PI / 24)), Math.ceil((Math.abs(sw) * r0) / 0.6));
    const pts = [],
      tan = [];
    for (let i = 0; i <= n; i++) {
      const a = a0 + (sw * i) / n;
      pts.push([cx + r0 * Math.cos(a), cy + r0 * Math.sin(a)]);
      tan.push(kind === 3 ? [-Math.sin(a), Math.cos(a)] : [Math.sin(a), -Math.cos(a)]);
    }
    return { pts, tan };
  }
  const t = norm(p1[0] - p0[0], p1[1] - p0[1]);
  return { pts: [p0, p1], tan: [t, t] };
}

// program → operácie (kompenzácia sa dopočíta až pri vykonaní, aby platili aktuálne korekcie)
function compileProgram(blocks) {
  const ops = [],
    errors = [];
  let abs = true,
    mode = 0,
    comp = 0,
    taper = { a: 0, side: 0 },
    pos = [0, 0],
    maxE = 1;
  let lastTan = [1, 0];
  for (const b of blocks) {
    const w = b.w;
    for (const g of w.G) {
      if (g === 90) abs = true;
      else if (g === 91) abs = false;
      else if (g <= 3) mode = g;
    }
    if (w.E != null) {
      maxE = Math.max(maxE, w.E);
      ops.push({ t: 'tech', e: w.E, line: b.line });
    }
    if (w.G.includes(50)) taper = { a: 0, side: 0 };
    if (w.G.includes(51) || w.G.includes(52)) taper = { a: w.A ?? 0, side: w.G.includes(51) ? 1 : -1 };
    else if (w.A != null) taper = { ...taper, a: w.A };
    if (w.G.includes(92)) {
      pos = [w.X ?? pos[0], w.Y ?? pos[1]];
      ops.push({ t: 'g92', x: pos[0], y: pos[1], line: b.line });
      continue;
    }
    if (w.Z != null) ops.push({ t: 'z', z: w.Z, line: b.line });
    let lead = null;
    const compNew = w.G.includes(41) ? 1 : w.G.includes(42) ? -1 : w.G.includes(40) ? 0 : comp;
    if (w.X != null || w.Y != null) {
      const p1 = abs ? [w.X ?? pos[0], w.Y ?? pos[1]] : [pos[0] + (w.X || 0), pos[1] + (w.Y || 0)];
      if (compNew && !comp) lead = 'in';
      else if (!compNew && comp) lead = 'out';
      const seg = segment(mode, pos, p1, w);
      if (seg.err) {
        errors.push({
          line: b.line,
          sk: 'Oblúk: začiatok a koniec nemajú rovnaký polomer',
          en: 'Arc: start and end radius differ',
        });
        continue;
      }
      const side = lead === 'out' ? comp : compNew;
      const op = { t: 'move', kind: mode, nom: seg.pts, tan: seg.tan, side, lead, taper: { ...taper }, line: b.line };
      if (lead === 'out') op.prevTan = lastTan;
      ops.push(op);
      lastTan = seg.tan.at(-1);
      pos = p1;
      comp = compNew;
    } else if (compNew !== comp) {
      comp = compNew; // zmena kompenzácie bez pohybu – uplatní sa na ďalšom bloku
    }
    for (const m of w.M) ops.push({ t: 'm', m, line: b.line });
  }
  // nábeh: koncová normála podľa nasledujúceho pohybu
  ops.forEach((o, i) => {
    if (o.t === 'move' && o.lead === 'in') {
      const nx = ops.slice(i + 1).find((q) => q.t === 'move');
      o.nextTan = nx ? nx.tan[0] : o.tan.at(-1);
    }
  });
  return { ops, errors, maxE };
}

// ---------- deterministický šum ----------
const rng = (seed) => {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return ((s >>> 0) % 100000) / 100000;
  };
};

// =====================================================================
// stroj
// =====================================================================
export function createCutF({ seed = 11 } = {}) {
  const noise = rng(seed);
  const S = {
    power: false,
    phase: 'idle', // idle | run | hold | stop | done
    alarm: null,
    doorAlarm: false,
    door: false,
    level: 0,
    tank: null, // { target }
    wireOp: null, // { kind: 'thread'|'cut', t }
    wire: false,
    wireD: 0.25,
    spool: CUTF.spoolKg,
    air: 6.8,
    cond: 7,
    temp: 20.1,
    dcc: true,
    corr: [0, 0, 0, 0, 0], // korekcia offsetu E1–E4 (mm na stranu)
    lot: LOT_GAP,
    pos: { x: CUTF.zero[0], y: CUTF.zero[1], z: 120, u: 0, v: 0 },
    wo: [...CUTF.zero],
    jog: null,
    E: 1,
    gen: false, // generátor (iskrenie)
    cutting: false,
    speed: 0, // mm/min
    nozzle: 80, // mm medzera trysky nad obrobkom
    prog: null,
    ops: [],
    ip: 0,
    run: null, // vykonávaná operácia pohybu
    pass: null,
    time: 0,
    cutTime: 0,
    breaks: 0,
    breakAt: null,
    part: null,
  };
  const newPart = () => {
    S.part = {
      ...BLANK,
      rev: (S.part?.rev || 0) + 1,
      kerf: [], // stopa drôtu (pracovné súradnice)
      passes: [],
      contour: null,
      kind: null,
      edge: null,
      last: null,
      slugFree: false,
      slugOut: false,
      drw: S.prog?.id || 'strih',
      seed: Math.floor(noise() * 1e6),
    };
    S.wo = [...CUTF.zero];
    S.pos.x = CUTF.zero[0];
    S.pos.y = CUTF.zero[1];
    S.pos.u = S.pos.v = 0;
  };
  newPart();
  const alarm = (code) => {
    S.alarm = code;
    if (S.phase === 'run') S.phase = 'hold';
    S.gen = S.cutting = false;
    S.speed = 0;
    if (S.tank && code !== 'door') S.tank = null;
    return code;
  };
  // pracovné súradnice ⇄ stroj
  const toW = () => [S.pos.x - S.wo[0], S.pos.y - S.wo[1]];
  const H = () => S.part?.H || BLANK.H;
  const isFree = (p) => {
    const P = S.part;
    if (!P) return true;
    const mx = p[0] + S.wo[0] - CUTF.zero[0],
      my = p[1] + S.wo[1] - CUTF.zero[1]; // vzhľadom na stred dosky
    if (Math.abs(mx) > P.W / 2 || Math.abs(my) > P.D / 2) return true;
    if (Math.hypot(mx, my) < P.hole / 2 - 0.05) return true;
    if (P.slugOut && P.contour && pointIn([mx, my], P.contour)) return true;
    return false;
  };
  // tryska (Ø ~8 mm) je nad doskou – štartovací otvor ju nezachráni
  const overPlate = () => {
    const P = S.part;
    return !!P && Math.abs(S.pos.x - CUTF.zero[0]) < P.W / 2 + 4 && Math.abs(S.pos.y - CUTF.zero[1]) < P.D / 2 + 4;
  };
  const offsetOf = (e) => {
    const n = S.maxE || 1;
    return techOffset(e, n, S.wireD) + (S.corr[e] || 0);
  };
  const levelOk = () => S.level >= H() + 10;

  // ---------- program ----------
  const load = (prog) => {
    const { blocks, errors } = parseProgram(prog.text);
    const c = compileProgram(blocks);
    S.prog = { id: prog.id, text: prog.text, blocks, errors: [...errors, ...c.errors] };
    S.ops = c.ops;
    S.maxE = c.maxE;
    S.ip = 0;
    S.run = null;
    S.pass = null;
    return S.prog.errors;
  };
  const progress = () => (S.ops.length ? clamp(S.ip / S.ops.length, 0, 1) : 0);
  const curLine = () => {
    const o = S.ops[Math.min(S.ip, S.ops.length - 1)];
    return o ? o.line : -1;
  };

  // spustenie pohybu: dopočet dráhy drôtu (kompenzácia, kužeľ U/V)
  const startMove = (o) => {
    const D = o.side ? offsetOf(S.E) : 0;
    const gd = S.pos.z + CUTF.guide; // vzdialenosť vodičov
    const s = o.side || 0;
    const pts = o.nom.map((p, i) => {
      const N = o.nom.length - 1;
      let off = 0,
        nrm = leftN(o.tan[i]),
        k = 1;
      if (o.lead === 'in') {
        k = N ? i / N : 1;
        off = D * k;
        if (i === N) nrm = leftN(o.nextTan);
      } else if (o.lead === 'out') {
        k = N ? 1 - i / N : 0;
        off = D * k;
        if (i === 0) nrm = leftN(o.prevTan);
      } else off = o.side ? D : 0;
      const tu = o.taper.a && s ? Math.tan((o.taper.a * Math.PI) / 180) * gd * o.taper.side * k : 0;
      return [p[0] + nrm[0] * off * s, p[1] + nrm[1] * off * s, nrm[0] * tu, nrm[1] * tu];
    });
    // pripojenie z aktuálnej polohy drôtu
    const cur = toW();
    if (Math.hypot(pts[0][0] - cur[0], pts[0][1] - cur[1]) > 1e-4) pts.unshift([cur[0], cur[1], S.pos.u, S.pos.v]);
    S.run = { o, pts, i: 0, f: 0, D };
    // kontroly limitov
    for (const q of pts) {
      const mx = q[0] + S.wo[0],
        my = q[1] + S.wo[1];
      if (mx < CUTF.X[0] || mx > CUTF.X[1] || my < CUTF.Y[0] || my > CUTF.Y[1]) return alarm('limit');
      if (Math.hypot(q[2], q[3]) > CUTF.UV + 1e-6) return alarm('uv');
    }
    if (o.kind) {
      if (!S.wire) return alarm('nowire');
      if (!levelOk()) return alarm('level');
    }
    // dráhy pri zapnutej kompenzácii = prechod (rez)
    if (o.kind && o.lead === 'in') {
      const P = S.part;
      if (P.slugFree && !P.slugOut) return alarm('slug');
      S.pass = {
        e: S.E,
        D,
        side: o.side,
        g: techGap(S.E, S.wireD) + S.lot + (noise() - 0.5) * 0.0008,
        taper: { ...o.taper },
        nom: [],
        nozzle: S.nozzle,
        prevEdge: P.edge,
        cut: 0,
      };
    }
    if (o.kind && S.pass && !o.lead) for (const p of o.nom) S.pass.nom.push(p);
    return null;
  };
  // koniec prechodu (výbeh G40)
  const closePass = () => {
    const ps = S.pass,
      P = S.part;
    S.pass = null;
    if (!ps || ps.nom.length < 3) return;
    const closed = Math.hypot(ps.nom[0][0] - ps.nom.at(-1)[0], ps.nom[0][1] - ps.nom.at(-1)[1]) < 0.02;
    const r = S.wireD / 2;
    const e = ps.D - r - ps.g;
    const rec = { e: ps.e, D: r3(ps.D), edge: e, closed, taper: ps.taper, side: ps.side, nozzle: ps.nozzle };
    P.passes.push(rec);
    if (!closed) return;
    // vzťah k obrobku (hrany sú v súradniciach dosky)
    const nom = ps.nom.slice(0, -1).map(([x, y]) => [x + S.wo[0] - CUTF.zero[0], y + S.wo[1] - CUTF.zero[1]]);
    if (!P.contour) {
      P.contour = nom;
      P.kind = polyArea(nom) > 0 === ps.side > 0 ? 'die' : 'punch';
    }
    P.slugFree = true;
    if (P.edge == null || e < P.edge - 0.0005) {
      P.edge = e;
      P.last = rec;
      rec.removed = true;
    }
    P.rev++;
  };

  // rýchlosť na úseku dráhy (mm/min) a riziko pretrhnutia drôtu (na mm)
  const segSpeed = (o, a, b) => {
    if (!o.kind) return { v: CUTF.rapid, mat: false };
    const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    if (isFree(mid)) return { v: 120, mat: false };
    const gap = Math.max(0, S.nozzle);
    const flush = gap <= 0.3 ? 1 : 1 / (1 + (gap - 0.3) * 0.25);
    const tap = 1 - Math.min(0.5, Math.abs(o.taper.a || 0) / 60);
    const v = (cutRate(S.E, S.wireD) / H()) * flush * tap;
    let risk = gap > 1 ? (gap - 1) * 0.006 : 0;
    if (S.cond > 25) risk += 0.004;
    if (S.pass && S.pass.prevEdge != null && S.pass.prevEdge - (S.pass.D - S.wireD / 2 - S.pass.g) > 0.06 && S.E > 1)
      risk += 0.01;
    return { v, mat: true, risk };
  };

  const finish = () => {
    S.phase = 'done';
    S.gen = S.cutting = false;
    S.speed = 0;
    S.ip = 0;
    S.run = null;
  };

  // vykonanie M-kódu; vracia true, ak sa má čakať
  const doM = (m) => {
    if (m === 0 || m === 1) {
      S.phase = 'stop';
      return true;
    }
    if (m === 30 || m === 2) {
      finish();
      return true;
    }
    if (m === 80) {
      if (S.door) return !!alarm('door');
      S.tank = { target: Math.min(CUTF.tank, H() + 40) };
      return false;
    }
    if (m === 81) {
      S.tank = { target: 0 };
      return false;
    }
    if (m === 20) {
      if (S.wire) return false;
      if (!isFree(toW()) && !S.breakAt) return !!alarm('thread');
      if (S.air < CUTF.air[0]) return !!alarm('air');
      S.wireOp = { kind: 'thread', t: CUTF.threadT };
      return false;
    }
    if (m === 60) {
      if (S.wire) S.wireOp = { kind: 'cut', t: CUTF.cutT };
      return false;
    }
    return false;
  };

  // obsluha nádrže a drôtu – beží aj mimo programu
  const service = (dt) => {
    if (S.tank) {
      const d = S.tank.target - S.level,
        rate = (d > 0 ? CUTF.fill : CUTF.drain) * dt;
      if (Math.abs(d) <= rate) {
        S.level = S.tank.target;
        S.tank = null;
      } else S.level += Math.sign(d) * rate;
    }
    if (S.wireOp) {
      S.wireOp.t -= dt;
      if (S.wireOp.t <= 0) {
        S.wire = S.wireOp.kind === 'thread';
        if (S.wire) S.breakAt = null;
        S.wireOp = null;
      }
    }
    if (S.jog && !S.wire) {
      const step = (CUTF.rapid / 60) * dt,
        dx = S.jog[0] - S.pos.x,
        dy = S.jog[1] - S.pos.y,
        d = Math.hypot(dx, dy);
      if (d <= step) {
        S.pos.x = S.jog[0];
        S.pos.y = S.jog[1];
        S.jog = null;
      } else {
        S.pos.x += (dx / d) * step;
        S.pos.y += (dy / d) * step;
      }
    }
    // deionizácia drží vodivosť okolo 6 – 12 µS/cm
    S.cond = clamp(S.cond + (S.cutting ? 0.02 : 0) * dt - (S.cond > 10 ? 0.015 * dt : 0), 3, 60);
  };

  const step = (dt) => {
    // čaká sa na nádrž, drôt alebo os Z
    if (S.tank || S.wireOp) return 0;
    if (S.zMove != null) {
      const st = (CUTF.rapid / 60) * dt,
        d = S.zMove - S.pos.z;
      if (Math.abs(d) <= st) {
        S.pos.z = S.zMove;
        S.zMove = null;
        if (S.zHit) {
          S.zHit = false;
          alarm('zcrash');
          return 0;
        }
        return dt - Math.abs(d) / (CUTF.rapid / 60);
      }
      S.pos.z += Math.sign(d) * st;
      return 0;
    }
    if (S.run) {
      const R = S.run,
        o = R.o;
      const a = R.pts[R.i],
        b = R.pts[R.i + 1];
      if (!b) {
        if (o.lead === 'out') closePass();
        S.run = null;
        S.ip++;
        return dt;
      }
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const sp = segSpeed(o, a, b);
      // drôt v rýchloposuve cez materiál
      if (!o.kind && S.wire && len > 0.5 && !isFree([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2])) {
        alarm('rapid');
        return 0;
      }
      if (S.door) {
        S.doorAlarm = true;
        alarm('door');
        return 0;
      }
      S.gen = !!o.kind && S.wire;
      S.cutting = sp.mat && S.gen;
      S.speed = sp.v;
      const v = sp.v / 60; // mm/s
      if (R.f === 0 && sp.risk && noise() < sp.risk * len) {
        S.breaks++;
        S.wire = false;
        S.breakAt = toW();
        alarm('wirebreak');
        return 0;
      }
      const rem = len * (1 - R.f),
        need = len > 0 ? rem / v : 0;
      const use = Math.min(dt, need);
      R.f = len > 0 ? R.f + (use * v) / len : 1;
      const f = Math.min(1, R.f);
      const p = [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
      S.pos.x = p[0] + S.wo[0];
      S.pos.y = p[1] + S.wo[1];
      S.pos.u = a[2] + (b[2] - a[2]) * f;
      S.pos.v = a[3] + (b[3] - a[3]) * f;
      if (S.gen) {
        S.cutTime += use;
        S.spool = Math.max(0, S.spool - ((WIRE_SPEED[S.E] * use) / 60) * (Math.PI * (S.wireD / 2000) ** 2 * 8500));
        if (S.pass) S.pass.cut += use * v;
        const K = S.part.kerf,
          last = K.at(-1);
        if (sp.mat && (!last || Math.hypot(last[0] - p[0], last[1] - p[1]) > 0.4))
          K.push([p[0] + S.wo[0] - CUTF.zero[0], p[1] + S.wo[1] - CUTF.zero[1]]);
      }
      if (R.f >= 1 - 1e-9) {
        R.i++;
        R.f = 0;
      }
      return dt - use;
    }
    const o = S.ops[S.ip];
    if (!o) {
      finish();
      return 0;
    }
    if (o.t === 'tech') {
      S.E = o.e;
      S.ip++;
      return dt;
    }
    if (o.t === 'g92') {
      S.wo = [S.pos.x - o.x, S.pos.y - o.y];
      S.ip++;
      return dt;
    }
    if (o.t === 'z') {
      if (o.z < CUTF.Z[0] || o.z > CUTF.Z[1]) {
        alarm('limit');
        return 0;
      }
      if (o.z < H() + 0.05 && overPlate()) {
        // tryska sa zastaví až na hornej ploche dosky
        S.zMove = H();
        S.zHit = true;
        S.ip++;
        return dt;
      }
      S.zMove = o.z;
      S.ip++;
      return dt;
    }
    if (o.t === 'm') {
      S.ip++;
      const wait = doM(o.m);
      return wait ? 0 : dt;
    }
    if (o.t === 'move') {
      if (startMove(o)) return 0;
      return dt;
    }
    S.ip++;
    return dt;
  };

  const advance = (dt0) => {
    if (!S.power) return;
    service(dt0);
    if (S.phase !== 'run') {
      S.gen = S.cutting = false;
      S.speed = 0;
      return;
    }
    S.time += dt0;
    let dt = dt0,
      guard = 0;
    while (dt > 1e-9 && S.phase === 'run' && guard++ < 20000) {
      dt = step(dt);
      S.nozzle = S.pos.z - H();
      if (S.tank || S.wireOp) break; // čaká sa na nádrž alebo drôt (dopočíta sa v ďalšom snímku)
    }
  };

  const run = () => {
    if (!S.power) return 'power';
    if (S.alarm) return 'alarm';
    if (S.prog?.errors.length) return 'syntax';
    if (S.door) return 'door';
    if (S.phase === 'idle' || S.phase === 'done') {
      S.ip = 0;
      S.run = null;
      S.pass = null;
      S.part.drw = S.prog?.id || S.part.drw;
    }
    if (!S.ops.length) return 'syntax';
    S.phase = 'run';
    return null;
  };
  const hold = () => {
    if (S.phase === 'run') {
      S.phase = 'hold';
      S.gen = S.cutting = false;
      S.speed = 0;
    }
  };
  const reset = () => {
    S.alarm = null;
    S.doorAlarm = false;
    if (S.phase !== 'idle') {
      S.phase = 'idle';
      S.ip = 0;
      S.run = null;
      S.pass = null;
      S.zMove = null;
      S.zHit = false;
    }
    S.gen = S.cutting = false;
    S.speed = 0;
  };
  const setDoor = (open) => {
    if (open && S.level > 2) return 'level';
    S.door = open;
    if (open && (S.phase === 'run' || S.tank)) {
      S.doorAlarm = true;
      S.tank = null;
      alarm('door');
    }
    return null;
  };
  const tank = (fill) => {
    if (!S.power) return 'power';
    if (fill && S.door) return 'door';
    S.tank = { target: fill ? Math.min(CUTF.tank, H() + 40) : 0 };
    return null;
  };
  const thread = () => {
    if (!S.power) return 'power';
    if (S.wire || S.wireOp) return 'busy';
    if (S.phase === 'run') return 'run';
    if (S.alarm === 'wirebreak') S.alarm = null;
    else if (!isFree(toW()) && !S.breakAt) return 'thread';
    if (S.air < CUTF.air[0]) return 'air';
    S.wireOp = { kind: 'thread', t: CUTF.threadT };
    return null;
  };
  const cutWire = () => {
    if (!S.power) return 'power';
    if (S.phase === 'run') return 'run';
    if (!S.wire) return 'nowire';
    S.wireOp = { kind: 'cut', t: CUTF.cutT };
    return null;
  };
  const center = () => {
    if (S.phase === 'run') return 'run';
    if (S.wire) return 'wire';
    S.jog = [...CUTF.zero];
    S.breakAt = null;
    return null;
  };
  const removeSlug = () => {
    const P = S.part;
    if (S.phase === 'run') return 'run';
    if (!S.door) return 'door';
    if (S.wire) return 'wire';
    if (!P.slugFree || P.slugOut) return 'none';
    P.slugOut = true;
    P.rev++;
    return null;
  };
  const replacePart = () => {
    if (S.phase === 'run') return 'run';
    if (!S.door) return 'door';
    if (S.wire) return 'wire';
    newPart();
    S.part.drw = S.prog?.id || 'strih';
    if (S.phase !== 'idle') reset();
    return null;
  };
  const setWire = (d) => {
    if (S.wire || S.phase === 'run') return 'wire';
    if (!WIRES.includes(d)) return 'bad';
    S.wireD = d;
    return null;
  };

  return {
    S,
    load,
    run,
    hold,
    reset,
    advance,
    setDoor,
    tank,
    thread,
    cutWire,
    center,
    removeSlug,
    newPart: replacePart,
    // nový polotovar bez kontrol (začiatok úlohy)
    freshPart: () => {
      if (S.phase === 'run') return;
      newPart();
      S.part.drw = S.prog?.id || 'strih';
      S.wire = false;
      S.wireOp = null;
      S.breakAt = null;
      reset();
    },
    setWire,
    alarm,
    progress,
    curLine,
    offsetOf,
    isFree,
    toW,
  };
}

// ---------- meranie (zjednodušený merací stroj) ----------
export function measurePart(S) {
  const P = S.part;
  if (!P || !P.contour || P.edge == null) return null;
  const d = DRAWING[P.drw] || DRAWING.strih;
  const noise = rng(P.seed + P.rev * 7919);
  const n = (a) => (noise() - 0.5) * 2 * a;
  const xs = P.contour.map((p) => p[0]),
    ys = P.contour.map((p) => p[1]);
  const wN = Math.max(...xs) - Math.min(...xs),
    hN = Math.max(...ys) - Math.min(...ys);
  const sgn = P.kind === 'die' ? -1 : 1;
  const last = P.last;
  const e = last.e;
  const flushPen = Math.max(0, (last.nozzle || 0) - 0.3) * 0.01;
  const w = wN + 2 * sgn * P.edge + n(0.0006),
    h = hN + 2 * sgn * P.edge + n(0.0006);
  // kužeľ: uvoľnenie = horný vodič na strane odpadu (spodok ide do dielu)
  const t = last.taper || { a: 0, side: 0 };
  const relief = t.a ? (t.side === last.side ? t.a : -t.a) : 0;
  const relAct = relief + n(0.008);
  const grow = 2 * P.H * Math.tan((relAct * Math.PI) / 180) * (P.kind === 'die' ? 1 : -1);
  const ra = raOf(e, S.wireD) * (1 + flushPen * 20) * (1 + n(0.05));
  const straight = STRAIGHT[e] * (e === 1 ? P.H / 40 : 1) + flushPen;
  const corner = CORNER[e] * (S.dcc ? 0.25 : 1);
  const feat = (id, sk, en, nom, act, tol) => {
    const dev = act - nom;
    return { id, sk, en, nom, act, dev, tol, ok: Math.abs(dev) <= tol + 1e-9 };
  };
  const feats = [
    feat('w', `Šírka ${d.w}`, `Width ${d.w}`, d.w, w, d.tol),
    feat('h', `Výška ${d.h}`, `Height ${d.h}`, d.h, h, d.tol),
  ];
  if (relief || d.taper) {
    feats.push(feat('wb', 'Šírka dole', 'Width at bottom', w, w + grow, 99));
    feats.push(
      feat(
        'taper',
        'Uhol uvoľnenia (°)',
        'Relief angle (°)',
        d.taper ? d.taper[0] : 0,
        relAct,
        d.taper ? d.taper[1] : 99,
      ),
    );
  }
  return {
    kind: P.kind,
    feats,
    ra,
    raOk: ra <= d.ra,
    straight,
    corner,
    cornerOk: corner <= (d.corner ?? 1),
    cuts: P.passes.filter((p) => p.closed).length,
    lastE: e,
    relief: relAct,
    slugOut: P.slugOut,
    drw: P.drw,
  };
}

// ---------- kontroly úloh ----------
const f3 = (v) => (v == null || !Number.isFinite(v) ? '–' : v.toFixed(3));
export const agieChecks = {
  strih: (m) => {
    const p = m.part,
      by = (id) => p?.feats.find((f) => f.id === id);
    return [
      { key: 'run', ok: !!m.done && !m.alarm, actual: m.alarm || (m.done ? 'M30' : '–') },
      { key: 'door', ok: !!m.done && !m.doorAlarm, actual: m.doorAlarm ? 'alarm' : 'OK' },
      { key: 'w', ok: !!by('w')?.ok, actual: f3(by('w')?.act) },
      { key: 'h', ok: !!by('h')?.ok, actual: f3(by('h')?.act) },
      { key: 'slug', ok: !!p?.slugOut, actual: p?.slugOut ? 'OK' : '–' },
    ];
  },
  presnost: (m) => {
    const p = m.part,
      by = (id) => p?.feats.find((f) => f.id === id);
    return [
      { key: 'run', ok: !!m.done && !m.alarm, actual: m.alarm || (m.done ? 'M30' : '–') },
      { key: 'cuts', ok: !!p && p.cuts >= 3 && p.lastE >= 3, actual: p ? `${p.cuts} / E${p.lastE}` : '–' },
      { key: 'w', ok: !!m.done && !!by('w')?.ok, actual: f3(by('w')?.act) },
      { key: 'h', ok: !!m.done && !!by('h')?.ok, actual: f3(by('h')?.act) },
      { key: 'ra', ok: !!p?.raOk, actual: p ? p.ra.toFixed(2) : '–' },
      { key: 'corner', ok: !!p?.cornerOk, actual: p ? p.corner.toFixed(4) : '–' },
    ];
  },
  kuzel: (m) => {
    const p = m.part,
      by = (id) => p?.feats.find((f) => f.id === id);
    return [
      { key: 'run', ok: !!m.done && !m.alarm, actual: m.alarm || (m.done ? 'M30' : '–') },
      { key: 'taper', ok: !!by('taper')?.ok, actual: by('taper') ? `${by('taper').act.toFixed(2)}°` : '–' },
      { key: 'w', ok: !!by('w')?.ok && !!by('h')?.ok, actual: `${f3(by('w')?.act)} × ${f3(by('h')?.act)}` },
      { key: 'ra', ok: !!p?.raOk, actual: p ? p.ra.toFixed(2) : '–' },
    ];
  },
};
