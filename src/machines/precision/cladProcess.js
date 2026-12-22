// Naváranie (weld overlay) metódou TIG s horúcim drôtom: diely, dráhy, tepelná bilancia, zriedenie Fe a chyby návaru.
// Rozsah stroja podľa podkladov Fronius Compact Cladding Cell; vzťahy medzi parametrami a návarom sú zjednodušené
// a nastavené na výučbové hodnoty, nie sú to parametre schváleného postupu (WPS).
// Súradnice v mm: x = vzdialenosť hrotu volfrámu od osi stola, z = výška hrotu nad upínacou doskou, c = uhol stola (rad).
import { approach, clamp } from '../../core/util';

export const CLAD = {
  maxD: 1000,
  maxMass: 2500,
  minBore: 25,
  lance: 1000, // pracovná dĺžka horáka
  zMax: 1000,
  xMax: 480,
  reach: 35, // od osi trubky horáka po hrot volfrámu (hlava 90°)
  tube: 16, // polomer trubky horáka
  gap: 3, // dĺžka oblúka
  home: { x: 35, z: 820 },
  rapid: 150, // mm/s
  wireD: 1.2,
  preMin: 120, // pod touto teplotou dielu hrozia trhliny za studena (výučbová hranica)
  area: 6, // m²
};
const WIRE_A = (Math.PI * CLAD.wireD ** 2) / 4, // mm²
  RHO = 8.44e-6; // kg/mm³, zliatina 625
const FE_BASE = 97.5,
  FE_WIRE = 0.4;

// nastaviteľné parametre: [min, max, krok, východisková hodnota, desatinné miesta]
export const PARAMS = {
  I: [120, 320, 5, 240, 0], // prúd oblúka, A
  wf: [1, 6, 0.1, 4, 1], // rýchlosť podávania drôtu, m/min
  ih: [0, 160, 5, 100, 0], // prúd horúceho drôtu, A
  v: [150, 600, 10, 300, 0], // rýchlosť navárania, mm/min
  step: [2.5, 9, 0.1, 5, 1], // krok (rozostup húseníc), mm
  gas: [0, 25, 1, 12, 0], // argón, l/min
  pre: [20, 300, 10, 150, 0], // predohrev, °C
  inter: [100, 350, 10, 200, 0], // najvyššia medzivrstvová teplota, °C
  layers: [1, 3, 1, 1, 0],
};
export const defaults = () => Object.fromEntries(Object.entries(PARAMS).map(([k, p]) => [k, p[3]]));

// diely: segs = rotačný profil [z0, z1, vnútorný polomer, vonkajší polomer] pre kontrolu kolízie
export const PARTS = {
  ventil: {
    H: 520,
    mass: 320,
    loss: 12,
    op: { kind: 'bore', r: 75, z0: 330, z1: 490 },
    // obrys rotačného telesa [r, z]
    outline: [
      [75, 0],
      [200, 0],
      [200, 46],
      [128, 50],
      [118, 80],
      [122, 128],
      [152, 160],
      [180, 205],
      [190, 260],
      [180, 315],
      [152, 360],
      [124, 390],
      [116, 430],
      [126, 462],
      [210, 467],
      [210, 512],
      [150, 514],
      [148, 520],
      [75, 520],
    ],
    segs: [
      [0, 50, 75, 200],
      [50, 130, 75, 125],
      [130, 390, 75, 310], // vrátane bočnej príruby
      [390, 465, 75, 125],
      [465, 520, 75, 210],
    ],
  },
  blok: {
    H: 300,
    mass: 770,
    loss: 14,
    op: { kind: 'bore', r: 100, z0: 20, z1: 280 },
    outline: [
      [100, 0],
      [300, 0],
      [300, 300],
      [100, 300],
    ],
    segs: [[0, 300, 100, 300]],
  },
  priruba: {
    H: 140,
    mass: 100,
    loss: 5,
    op: { kind: 'face', r0: 70, r1: 170 },
    outline: [
      [50, 0],
      [160, 0],
      [160, 62],
      [168, 70],
      [230, 70],
      [230, 134],
      [226, 138],
      [182, 138],
      [180, 140],
      [50, 140],
    ],
    segs: [
      [0, 70, 50, 160],
      [70, 140, 50, 230],
    ],
  },
};
export const PART_IDS = Object.keys(PARTS);
const opLen = (o) => (o.kind === 'bore' ? o.z1 - o.z0 : o.r1 - o.r0);
const opRadius = (o, s) => (o.kind === 'bore' ? o.r : o.r0 + s);
export const opArea = (o) =>
  o.kind === 'bore' ? 2 * Math.PI * o.r * (o.z1 - o.z0) : Math.PI * (o.r1 ** 2 - o.r0 ** 2);

export const arcVoltage = (I, gap = CLAD.gap) => 8.2 + 0.011 * I + 0.72 * gap;
// drôt sa ohrieva prechodom prúdu: čím pomalšie sa podáva, tým je teplejší
export const wireTemp = (p) => 20 + 380 * (p.ih / 100) ** 2 * (4 / p.wf);

// húsenica pri daných parametroch a teplote dielu T; feBelow = obsah Fe v podklade (oceľ alebo predošlá vrstva)
export function bead(p, T = 150, feBelow = FE_BASE) {
  const U = arcVoltage(p.I),
    arc = 0.7 * U * p.I, // W do dielu a drôtu
    vs = p.v / 60,
    Q = arc / vs; // J/mm
  const mdot = (WIRE_A * p.wf * 1000 * RHO) / 60, // kg/s
    wT = Math.min(1290, wireTemp(p)),
    melt = mdot * (500 * (1300 - wT) + 290e3); // W na roztavenie drôtu
  const Adep = (WIRE_A * p.wf * 1000) / p.v; // mm²
  const w = 9.5 * (Q / 435) ** 0.4 * (Adep / 15) ** 0.25;
  const free = (arc - melt) / vs;
  const Ab = Math.max(0, 0.0075 * (free - 165) * (1 + (T - 150) / 900)) * (p.step / 5) ** 0.6;
  const dil = Ab / (Ab + Adep),
    ratio = p.step / w,
    h = Adep / p.step;
  const fe = dil * feBelow + (1 - dil) * FE_WIRE;
  const bad = [];
  if (Ab < 0.3 || ratio < 0.28 || wT < 180) bad.push('lof');
  if (p.gas < 8 || p.gas > 20) bad.push('por');
  if (T < CLAD.preMin) bad.push('crack');
  if (wT > 700) bad.push('wire');
  if (ratio > 0.78) bad.push('wave');
  return {
    U,
    Q,
    heat: arc,
    w,
    h,
    hmin: h - 0.1 - 0.95 * h * Math.max(0, ratio - 0.48),
    dil,
    fe,
    rate: mdot * 3600,
    wireT: wT,
    ratio,
    bad,
  };
}
// odhad času jednej vrstvy v sekundách
export const layerTime = (op, p) => opArea(op) / p.step / (p.v / 60);
export const tableRpm = (op, p, s = 0) => p.v / (2 * Math.PI * opRadius(op, s));
// trieda návaru podľa obsahu Fe (API 6A: FE 5, FE 10)
export const feClass = (fe) => (fe <= 5 ? 'FE 5' : fe <= 10 ? 'FE 10' : '');

// zasiahne horák diel alebo dosku stola? tool: 'bore' = hlava 90°, 'face' = priamy horák nadol
export function collides(part, x, z, tool) {
  const lo = tool === 'bore' ? z - 14 : z;
  if (lo < 0) return 'table';
  const P = part && PARTS[part];
  if (!P) return null;
  const hits = (a, b, bottom) =>
    P.segs.some(([z0, z1, ri, ro]) => z1 > bottom && ((b > ri && a < ro) || (a < -ri && b > -ro)));
  if (tool === 'bore') {
    const a = x - CLAD.reach;
    if (hits(a - CLAD.tube, a + CLAD.tube, lo)) return 'part';
    // hlava s hubicou je len v páse ±14 mm okolo hrotu
    return P.segs.some(([z0, z1, ri, ro]) => z1 > z - 14 && z0 < z + 14 && x > ri && a < ro) ? 'part' : null;
  }
  return hits(x - 2, x + 2, z) || hits(x - CLAD.tube, x + CLAD.tube, z + 25) ? 'part' : null;
}

const SEG = 48; // vzoriek húsenice na otáčku
export const SAMPLES = SEG;

export function createClad(initial = {}) {
  const S = {
    power: false,
    gas: false,
    cool: false,
    gate: false, // ochranný záves zatvorený
    phase: 'idle', // idle | home | run | hold | done
    sub: '', // move | weld | cool | retract
    homed: false,
    alarm: null,
    part: null,
    q: { x: CLAD.home.x, z: CLAD.home.z, c: 0 },
    T: 20,
    heating: false,
    arc: false,
    layer: 0, // rozpracovaná vrstva od 0
    s: 0, // priečna poloha vo vrstve, mm
    a: 0, // celkový uhol od začiatku vrstvy, rad
    samples: [],
    rev: 0, // zvýši sa pri každom vymazaní návaru
    layers: [], // súhrn vrstiev
    time: 0,
    wire: 0, // spotreba drôtu, kg
    log: [],
    report: null,
    hits: 0,
    demo: false,
  };
  let p = { ...defaults(), ...initial };
  let queue = [];
  const part = () => PARTS[S.part];
  const tool = () => (part()?.op.kind === 'face' ? 'face' : 'bore');
  const busy = () => S.phase === 'run' || S.phase === 'home';

  // nahromadená hrúbka hotových vrstiev
  const built = () => S.layers.slice(0, S.layer).reduce((n, l) => n + l.h, 0);
  const clear = () => {
    S.samples = [];
    S.layers = [];
    S.layer = 0;
    S.s = S.a = 0;
    S.log = [];
    S.time = S.wire = 0;
    S.report = null;
    S.rev++;
  };
  // poloha hrotu na dráhe
  const target = () => {
    const o = part().op,
      off = CLAD.gap + built() + (S.layers[S.layer]?.h || bead(p, S.T).h);
    return o.kind === 'bore' ? { x: o.r - off, z: o.z0 + S.s } : { x: o.r0 + S.s, z: part().H + off };
  };
  const safeZ = () => Math.max(S.q.z, (part()?.H || 0) + 80);
  // nájazd: hore → nad os (otvor) alebo nad začiatok (čelo) → dole → k stene
  const approachPath = () => {
    const t = target(),
      z = safeZ();
    return part().op.kind === 'bore'
      ? [{ z }, { x: CLAD.reach }, { z: t.z }, { x: t.x }]
      : [{ z }, { x: t.x }, { z: t.z }];
  };
  const retractPath = () =>
    part()?.op.kind === 'bore' ? [{ x: CLAD.reach }, { z: CLAD.home.z }] : [{ z: CLAD.home.z }, { x: CLAD.home.x }];

  const stop = (why) => {
    // zhasnutie bez doznenia prúdu zanechá koncový kráter
    if (S.arc && why && S.samples.length) S.samples[S.samples.length - 1].bad = ['crater'];
    S.arc = false;
    if (busy()) S.phase = S.phase === 'home' ? 'idle' : 'hold';
    if (why) S.alarm = why;
  };
  // čo chýba pred zapálením oblúka
  const need = () =>
    !S.power
      ? 'power'
      : !S.gas
        ? 'gas'
        : !S.cool
          ? 'cool'
          : !S.homed
            ? 'home'
            : !S.part
              ? 'part'
              : !S.gate
                ? 'gate'
                : null;

  const move = (dt) => {
    let left = CLAD.rapid * dt;
    while (queue.length && left > 0) {
      const t = queue[0];
      const k = 'z' in t ? 'z' : 'x',
        d = t[k] - S.q[k],
        go = clamp(d, -left, left),
        n = Math.max(1, Math.ceil(Math.abs(go) / 4));
      for (let i = 0; i < n; i++) {
        S.q[k] += go / n;
        if (collides(S.part, S.q.x, S.q.z, tool())) {
          S.hits++;
          queue = [];
          S.phase = 'hold';
          S.alarm = 'collision';
          return false;
        }
      }
      left -= Math.abs(go);
      if (Math.abs(t[k] - S.q[k]) < 1e-6) queue.shift();
    }
    return !queue.length;
  };
  const summary = () => {
    const by = S.layers.map((l) => l.bad),
      n = S.samples.length || 1,
      defects = {};
    for (const o of S.samples) for (const b of o.bad) defects[b] = (defects[b] || 0) + 1;
    const last = S.layers[S.layers.length - 1];
    S.report = {
      part: S.part,
      layers: S.layers.length,
      done: true,
      h: S.layers.reduce((q, l) => q + l.h, 0),
      hmin: S.layers.reduce((q, l) => q + l.h, 0) - (last.h - last.hmin),
      fe: last.fe,
      cls: feClass(last.fe),
      dil: S.layers[0].dil,
      time: S.time,
      wire: S.wire,
      rate: S.time ? (S.wire / S.time) * 3600 : 0,
      Tmax: Math.max(...S.layers.map((l) => l.Tmax)),
      defects: Object.entries(defects)
        .map(([k, v]) => [k, v / n])
        .sort((x, y) => y[1] - x[1]),
      by,
      params: { ...p },
    };
    S.report.ok = !S.report.defects.length && !!S.report.cls && S.report.hmin >= 2.5;
  };

  const weld = (sim) => {
    const o = part().op,
      Ls = opLen(o),
      vs = p.v / 60;
    let left = sim;
    while (left > 1e-9) {
      const r = opRadius(o, S.s),
        below = S.layer ? S.layers[S.layer - 1].fe : FE_BASE,
        b = bead(p, S.T, below);
      let l = S.layers[S.layer];
      if (!l) l = S.layers[S.layer] = { n: 0, h: 0, hmin: 99, fe: 0, dil: 0, Tmax: 0, bad: {} };
      const next = (Math.floor(S.a / ((2 * Math.PI) / SEG) + 1e-6) + 1) * ((2 * Math.PI) / SEG),
        dA = next - S.a,
        dtS = (dA * r) / vs,
        use = Math.min(dtS, left),
        k = use / dtS;
      S.a += dA * k;
      S.q.c += dA * k;
      S.s = Math.min(Ls, S.s + (p.step * dA * k) / (2 * Math.PI));
      S.time += use;
      S.wire += (b.rate / 3600) * use;
      S.T += ((b.heat - part().loss * (S.T - 20)) * use) / (part().mass * 500);
      left -= use;
      if (k > 0.999) {
        S.samples.push({ L: S.layer, s: S.s, a: S.a, c: S.q.c, h: b.h, w: b.w, base: built(), bad: b.bad });
        l.n++;
        l.h += (b.h - l.h) / l.n;
        l.fe += (b.fe - l.fe) / l.n;
        l.dil += (b.dil - l.dil) / l.n;
        l.hmin = Math.min(l.hmin, b.hmin);
        l.Tmax = Math.max(l.Tmax, S.T);
        for (const q of b.bad) l.bad[q] = (l.bad[q] || 0) + 1;
        if (S.samples.length % (SEG / 4) === 0)
          S.log.push({ t: S.time, I: p.I, U: b.U, wf: p.wf, T: S.T, fe: b.fe, h: b.h });
        if (S.log.length > 240) S.log.shift();
      }
      if (S.s >= Ls - 1e-6) {
        S.arc = false;
        S.layer++;
        S.s = S.a = 0;
        if (S.layer >= p.layers) {
          summary();
          S.sub = 'retract';
          queue = retractPath();
        } else {
          S.sub = 'cool';
          queue = part().op.kind === 'bore' ? [{ x: CLAD.reach }] : [{ z: part().H + 60 }];
        }
        return;
      }
    }
    const t = target();
    S.q.x = t.x;
    S.q.z = t.z;
  };

  return {
    S,
    get p() {
      return p;
    },
    setParams(n) {
      const o = { ...p };
      for (const [k, [a, b]] of Object.entries(PARAMS)) if (k in n) o[k] = clamp(n[k], a, b);
      p = o;
    },
    setGate(on) {
      S.gate = on;
      if (!on && S.phase === 'run' && S.sub === 'weld') stop('gate');
    },
    setGas(on) {
      S.gas = on;
      if (!on && S.arc) stop('gas');
    },
    setCool(on) {
      S.cool = on;
      if (!on && S.arc) stop('cool');
    },
    setPower(on) {
      S.power = on;
      if (!on) {
        S.arc = S.heating = S.homed = false;
        if (S.phase === 'home') S.phase = 'idle';
        if (S.phase === 'run') stop('power');
      }
    },
    load(id) {
      S.part = id && PARTS[id] ? id : null;
      S.T = 20;
      S.heating = false;
      S.phase = 'idle';
      queue = [];
      clear();
    },
    busy,
    need,
    tool,
    home() {
      if (!S.power) return (S.alarm = 'power');
      if (busy() || S.alarm === 'collision') return S.alarm;
      S.phase = 'home';
      S.sub = 'move';
      queue = [{ z: CLAD.home.z }, { x: CLAD.home.x }];
      return null;
    },
    preheat(on = !S.heating) {
      if (on && !S.power) return (S.alarm = 'power');
      S.heating = on && !!S.part;
      return null;
    },
    start() {
      if (S.phase === 'run') return null;
      const n = S.alarm || need();
      if (n) return n;
      if (S.phase !== 'hold' || !S.samples.length) {
        clear();
        S.layer = 0;
      }
      S.heating = false;
      S.phase = 'run';
      S.demo = false;
      if (S.layer >= p.layers) {
        S.sub = 'retract';
        queue = retractPath();
      } else {
        // po zastavení medzi vrstvami sa najprv dodrží medzivrstvová teplota
        S.sub = S.layer && !S.s ? 'cool' : 'move';
        queue = S.sub === 'move' ? approachPath() : [];
      }
      return null;
    },
    // riadené zastavenie: prúd doznie, kráter sa zaplní
    hold() {
      stop(null);
      queue = [];
    },
    estop: () => {
      queue = [];
      if (busy()) stop('estop');
      else S.alarm = 'estop';
      S.heating = false;
    },
    reset() {
      S.alarm = null;
      queue = [];
      if (S.demo || !S.samples.length || S.report) S.phase = 'idle';
      S.demo = false;
      // po kolízii sa horák vytiahne zvislo hore
      if (collides(S.part, S.q.x, S.q.z, tool())) S.q.z = (part()?.H || 0) + 40;
    },
    // chybný program: horák nejde nad os otvoru, ale zíde dole na prírubu
    crash() {
      clear();
      S.demo = true;
      S.alarm = null;
      S.phase = 'run';
      S.sub = 'move';
      queue = [{ z: safeZ() }, { x: 160 }, { z: part().op.z0 || 20 }];
    },
    jog(v, dt) {
      if (busy() || !S.power) return;
      S.q.c += v[2] * dt;
      const x = clamp(S.q.x + v[0] * dt, -CLAD.xMax, CLAD.xMax),
        z = clamp(S.q.z + v[1] * dt, 0, CLAD.zMax);
      if (x === S.q.x && z === S.q.z) return;
      // smerom von z kolízie sa ísť dá
      if (collides(S.part, x, z, tool()) && z <= S.q.z) {
        S.alarm = 'collision';
        S.hits++;
        return;
      }
      S.q.x = x;
      S.q.z = z;
      if (S.alarm === 'collision') return;
    },
    // dt = skutočný čas, ts = zrýchlenie procesu
    advance(dt, ts = 1) {
      if (S.part) {
        if (S.heating) {
          S.T = approach(S.T, p.pre, 14 * dt);
          if (S.T >= p.pre) S.heating = false;
        } else if (!S.arc && !(S.phase === 'run' && S.sub === 'cool') && S.T > p.pre)
          S.T = Math.max(p.pre, S.T - (part().loss * (S.T - 20) * dt * ts) / (part().mass * 500));
      }
      if (S.phase === 'home') {
        if (move(dt)) {
          S.phase = 'idle';
          S.homed = true;
        }
        return;
      }
      if (S.phase !== 'run') return;
      if (S.sub === 'weld') return weld(dt * ts);
      if (!move(dt)) return;
      if (S.sub === 'move') {
        if (S.demo) return;
        S.sub = 'weld';
        S.arc = true;
      } else if (S.sub === 'cool') {
        // medzivrstvová teplota: diel chladne, kým neklesne pod hranicu
        if (S.T > p.inter) {
          const w = dt * Math.max(ts, 60);
          S.T -= (part().loss * (S.T - 20) * w) / (part().mass * 500);
          S.time += w;
          return;
        }
        S.sub = 'move';
        queue = approachPath();
      } else if (S.sub === 'retract') S.phase = 'done';
    },
    target: () => (S.part ? target() : null),
    now: () => bead(p, S.T, S.layer ? (S.layers[S.layer - 1]?.fe ?? FE_BASE) : FE_BASE),
    progress() {
      if (!S.part) return 0;
      if (S.phase === 'done') return 1;
      return clamp((S.layer + S.s / opLen(part().op)) / p.layers, 0, 1);
    },
    remaining() {
      return S.part ? layerTime(part().op, p) * p.layers * (1 - this.progress()) : 0;
    },
    rpm: () => (S.part ? tableRpm(part().op, p, S.s) : 0),
  };
}

// ---------- kontroly úloh ----------
const has = (r, k) => (r?.defects || []).some(([d]) => d === k);
const common = (m, part) => {
  const r = m.report?.part === part ? m.report : null;
  return {
    r,
    done: { key: 'done', ok: !!r, actual: r ? `${r.layers}×` : '–' },
    clean: { key: 'clean', ok: !!r && !r.defects.length, actual: r ? String(r.defects.length) : '–' },
    pre: { key: 'pre', ok: !!r && !has(r, 'crack'), actual: `${Math.round(m.T)} °C` },
  };
};
export const cladChecks = {
  ventil(m) {
    const { r, done, clean, pre } = common(m, 'ventil');
    return [
      done,
      pre,
      { key: 'h25', ok: !!r && r.hmin >= 2.5, actual: r ? `${r.hmin.toFixed(2)} mm` : '–' },
      { key: 'fe10', ok: !!r && r.fe <= 10, actual: r ? `${r.fe.toFixed(1)} %` : '–' },
      clean,
    ];
  },
  dve(m) {
    const { r, done, clean, pre } = common(m, 'ventil');
    return [
      { ...done, key: 'two', ok: !!r && r.layers >= 2 },
      pre,
      { key: 'h50', ok: !!r && r.hmin >= 5, actual: r ? `${r.hmin.toFixed(2)} mm` : '–' },
      { key: 'fe5', ok: !!r && r.fe <= 5, actual: r ? `${r.fe.toFixed(1)} %` : '–' },
      clean,
    ];
  },
  priruba(m) {
    const { r, done, clean, pre } = common(m, 'priruba');
    return [
      { ...done, key: 'two', ok: !!r && r.layers >= 2 },
      pre,
      { key: 'fe5', ok: !!r && r.fe <= 5, actual: r ? `${r.fe.toFixed(1)} %` : '–' },
      { key: 'inter', ok: !!r && r.params.inter <= 200, actual: r ? `${r.params.inter} °C` : '–' },
      clean,
    ];
  },
};
