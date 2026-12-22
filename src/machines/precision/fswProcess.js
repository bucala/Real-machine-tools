// Trecie zváranie s premiešaním (FSW) v bunke KUKA cell4_FSW: diely, dráhy zvarov, dva stoly, teplota, sila a chyby.
// Rozsahy sú podľa podkladov KUKA (sila do 10 kN, hliník do 8 mm, teplota 80 – 90 % teploty tavenia); vzťahy medzi
// parametrami a zvarom sú zjednodušené a nastavené na výučbové hodnoty, nie je to schválený postup zvárania.
// Súradnice stola v mm: x pozdĺž dverí, y k robotu, z = výška ramena nástroja nad hornou plochou dielu.
import { clamp } from '../../core/util';
import { HOME_Q, dirWorld, fk, ik, toLocal, toWorld, unit } from './fswRobot';

export const FSW = {
  Fmax: 10, // kN
  Tm: 585, // začiatok tavenia EN AW-6082, °C (zaokrúhlené)
  tMax: 8,
  lin: 250, // mm/s, priamy presun
  slow: 60, // mm/s, posledné centimetre
  plunge: 1, // mm/s
  axis: 1.25, // rad/s, presun po osiach
  safe: 80, // mm nad dielom
  overlap: 12, // návrat pred miesto prerušenia
  offMax: 0.6, // najväčšia odchýlka hrotu od spoja, mm
  RmBase: 310, // MPa, 6082-T6
};
const DS = 2.5; // vzdialenosť vzoriek zvaru, mm
export const SHOULDER = { 2.7: 10, 3.7: 12, 4.7: 15 }; // priemer ramena podľa dĺžky hrotu, mm

// nastaviteľné parametre: [min, max, krok, desatinné miesta]
export const PARAMS = {
  n: [500, 3000, 50, 0], // otáčky, min⁻¹
  v: [100, 1500, 50, 0], // rýchlosť zvárania, mm/min
  F: [1, 10, 0.1, 1], // prítlačná sila, kN
  tilt: [0, 3, 0.5, 1], // náklon nástroja dozadu, °
  dwell: [0, 5, 0.5, 1], // výdrž na ohrev, s
};

// ---------- dráhy ----------
const line = (a, b) => {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]),
    t = [(b[0] - a[0]) / L, (b[1] - a[1]) / L];
  return { L, at: (s) => [a[0] + t[0] * s, a[1] + t[1] * s, t[0], t[1]] };
};
const arc = (c, r, a0, a1) => {
  const L = Math.abs(a1 - a0) * r,
    d = Math.sign(a1 - a0);
  return {
    L,
    at: (s) => {
      const a = a0 + (d * s) / r;
      return [c[0] + r * Math.cos(a), c[1] + r * Math.sin(a), -d * Math.sin(a), d * Math.cos(a)];
    },
  };
};
const path = (...segs) => {
  const len = segs.reduce((q, s) => q + s.L, 0);
  return {
    len,
    at(s) {
      let u = clamp(s, 0, len);
      for (const g of segs) {
        if (u <= g.L || g === segs[segs.length - 1]) return g.at(Math.min(u, g.L));
        u -= g.L;
      }
      return null;
    },
  };
};
// uzavretý zvar po obvode veka, prekrytie začiatku a výbeh do masívnej steny telesa
const coverSeam = (() => {
  const W = 150,
    H = 100,
    r = 30,
    q = Math.PI / 2;
  return path(
    line([0, -H], [W - r, -H]),
    arc([W - r, -H + r], r, -q, 0),
    line([W, -H + r], [W, H - r]),
    arc([W - r, H - r], r, 0, q),
    line([W - r, H], [-W + r, H]),
    arc([-W + r, H - r], r, q, 2 * q),
    line([-W, H - r], [-W, -H + r]),
    arc([-W + r, -H + r], r, 2 * q, 3 * q),
    line([-W + r, -H], [25, -H]),
    line([25, -H], [45, -119]),
  );
})();

// diely: t = hrúbka spoja, h = výška dielu, size = pôdorys, F0 = potrebná sila pri správnej teplote,
// clamps = upínky [stred x, stred y, šírka x, šírka y, výška nad dielom], rec = odporúčaný program
export const PARTS = {
  chladic: {
    t: 3,
    h: 40,
    size: [380, 280],
    F0: 3,
    seams: [coverSeam],
    clamps: [
      [-172, 0, 22, 60, 22],
      [172, 0, 22, 60, 22],
      [-95, 128, 60, 20, 22],
      [95, 128, 60, 20, 22],
      [-95, -128, 60, 20, 22],
      [125, -128, 60, 20, 22],
    ],
    rec: { n: 1500, v: 700, F: 3, tilt: 2, dwell: 2, pin: 2.7, kind: 'rot' },
  },
  vana: {
    t: 4,
    h: 24,
    size: [1000, 640],
    F0: 4.5,
    seams: [160, 0, -160].map((y) => path(line([-470, y], [470, y]))),
    clamps: [-360, -120, 120, 360].flatMap((x) => [240, 80, -80, -240].map((y) => [x, y, 70, 44, 24])),
    rec: { n: 1400, v: 600, F: 4.5, tilt: 2, dwell: 2, pin: 3.7, kind: 'rot' },
  },
  plechy: {
    t: 5,
    h: 5,
    size: [320, 240],
    F0: 6,
    seams: [path(line([-145, 0], [145, 0]))],
    clamps: [-105, 0, 105].flatMap((x) => [80, -80].map((y) => [x, y, 50, 60, 26])),
    rec: { n: 1200, v: 400, F: 6, tilt: 2, dwell: 2.5, pin: 4.7, kind: 'rot' },
  },
};
export const PART_IDS = Object.keys(PARTS);
export const programs = () => Object.fromEntries(PART_IDS.map((k) => [k, { ...PARTS[k].rec }]));
export const seamLength = (id) => PARTS[id].seams.reduce((q, s) => q + s.len, 0);
// čas zvárania dielu v sekundách (vnáranie, výdrž, posuv)
export const weldTime = (id, p) =>
  seamLength(id) / (p.v / 60) + PARTS[id].seams.length * (p.dwell + (p.pin + 2.15) / FSW.plunge);

// zvar pri daných parametroch; err = priečna odchýlka hrotu od spoja v mm
export function weld(id, p, err = 0) {
  const P = PARTS[id],
    sh = SHOULDER[p.pin],
    stat = p.kind === 'stat';
  const F0 = P.F0 * (sh / SHOULDER[P.rec.pin]) ** 1.1;
  // teplota: pseudotepelný index n²/v (v palcoch za minútu), sila má malý vplyv
  const hi = (p.n * p.n) / ((p.v / 25.4) * 1e4),
    ratio = 0.72 * hi ** 0.06 * (stat ? 0.98 : 1) * (p.F / F0) ** 0.05;
  // teplejší materiál je mäkší, preto treba menšiu silu; bez náklonu rameno nedotláča materiál za hrot
  const need = F0 * (0.82 / ratio) ** 2.5,
    q = (p.F / need) * (stat ? 1 : 1 - 0.12 * Math.max(0, 1 - p.tilt)),
    d = 0.15 * q ** 1.6,
    root = P.t - p.pin - d;
  const bad = [];
  if (ratio < 0.785 || q < 0.8) bad.push('tunnel');
  if (ratio > 0.9 || q > (stat ? 1.5 : 1.3)) bad.push('flash');
  if (root > 0.35) bad.push('root');
  if (root < 0.03) bad.push('deep');
  if (Math.abs(err) > FSW.offMax) bad.push('off');
  const M = 0.26 * p.F * sh * (0.82 / ratio) ** 2 * (stat ? 0.7 : 1), // Nm
    power = (2 * Math.PI * p.n * M) / 60; // W
  return {
    ratio,
    T: ratio * FSW.Tm,
    need,
    q,
    d,
    root,
    bad,
    w: sh * clamp(0.72 + 0.28 * q, 0.6, 1.12),
    M,
    power,
    heat: power / (p.v / 60), // J/mm
    feed: p.v / p.n, // mm na otáčku
    snap: p.v / p.n > 1.3,
  };
}
// teplota pod nástrojom po výdrži; pri studenom materiáli sa hrot pri rozbehu zlomí
export const startRatio = (w, dwell) => w.ratio * (1 - Math.exp(-(dwell + 0.35) / 0.9));
const COLD = 0.6;
export const strength = (w, holes = 0) => {
  let e = 0.78 - 1.1 * Math.abs(w.ratio - 0.82);
  for (const [k, f] of [
    ['tunnel', 0.6],
    ['root', 0.7],
    ['off', 0.75],
    ['deep', 0.95],
    ['flash', 0.93],
  ])
    if (w.bad.includes(k)) e *= f;
  return clamp(holes ? Math.min(e, 0.3) : e, 0, 1);
};

// výška prekážky pod nástrojom v danom mieste stola (0 = horná plocha dielu)
export function surfaceAt(id, x, y, r = 8) {
  const P = PARTS[id];
  if (!P) return -60;
  let h = Math.abs(x) < P.size[0] / 2 + r && Math.abs(y) < P.size[1] / 2 + r ? 0 : -P.h;
  for (const [cx, cy, w, l, z] of P.clamps)
    if (Math.abs(x - cx) < w / 2 + r && Math.abs(y - cy) < l / 2 + r) h = Math.max(h, z);
  return h;
}

const OFFS = [0.9, -1.1, 0.8, -0.9]; // odchýlka polohy kusa v prípravku, mm
export function createFsw() {
  const mkTable = (part) => ({
    part,
    clamped: false,
    door: false, // rolovacie dvere zatvorené
    off: 0,
    found: null, // odchýlka nameraná laserom
    seam: 0,
    s: 0,
    samples: [],
    holes: [],
    log: [],
    time: 0,
    report: null,
    rev: 0,
  });
  const S = {
    power: false,
    media: false, // stlačený vzduch a chladenie vretena
    drives: false,
    homed: false,
    phase: 'idle', // idle | home | run | hold | done
    sub: '', // move | scan | plunge | dwell | weld | retract
    alarm: null,
    k: 0, // stôl, na ktorom robot pracuje
    q: [...HOME_Q],
    w: [0, 0, 0],
    a: [0, 1, 0],
    spin: false,
    laser: false,
    T: 20, // teplota pod nástrojom
    F: 0,
    wait: 0,
    tables: [mkTable('chladic'), mkTable('vana')],
    msgs: [],
    hits: 0,
    broken: false,
    demo: false,
  };
  let prog = programs(),
    seam = true, // laserové vyhľadanie spoja
    queue = [],
    loads = 0,
    after = null;
  const setFk = () => {
    const f = fk(S.q);
    S.w = f.p;
    S.a = f.a;
  };
  setFk();
  const T = (k = S.k) => S.tables[k],
    P = (k = S.k) => PARTS[T(k).part],
    par = (k = S.k) => prog[T(k).part];
  const busy = () => S.phase === 'run' || S.phase === 'home';
  const note = (key, kind = 'i', data = null) => {
    S.msgs.unshift({ id: (S.msgs[0]?.id || 0) + 1, key, kind, data });
    if (S.msgs.length > 40) S.msgs.pop();
  };
  const wipe = (t) => {
    Object.assign(t, { found: null, seam: 0, s: 0, samples: [], holes: [], log: [], time: 0, report: null });
    t.rev++;
  };
  // ---------- pohyb ----------
  const axisLocal = (tx, ty, tilt) => {
    const g = (tilt * Math.PI) / 180;
    return [-tx * Math.sin(g), -ty * Math.sin(g), Math.cos(g)];
  };
  const err = () => T().off - (T().found ?? 0);
  // bod dráhy na stole: programová poloha posunutá o nameranú odchýlku (posun prípravku je v smere y)
  const spot = (s, z, i = T().seam) => {
    const [x, y, tx, ty] = P().seams[i].at(s),
      dy = T().found ?? 0;
    return { w: toWorld(S.k, [x, y + dy, z]), a: dirWorld(S.k, axisLocal(tx, ty, par().tilt)) };
  };
  const ptp = (o) => ({ q: ik(o.w, o.a) });
  const lin = (o, v = FSW.lin) => ({ ...o, v });
  const lift = () => {
    // zvislo hore, ak je nástroj nízko nad niektorým stolom
    const z = toLocal(S.k, S.w)[2];
    return z < FSW.safe && Math.abs(S.w[0]) > 3 ? [lin({ w: [S.w[0], 11 + FSW.safe / 100, S.w[2]], a: S.a })] : [];
  };
  const step = (dt) => {
    let left = dt;
    while (queue.length && left > 1e-9) {
      const m = queue[0];
      if (m.q) {
        if (!m.from) {
          m.from = [...S.q];
          m.T = Math.max(0.3, (1.5 * Math.max(...m.q.map((v, i) => Math.abs(v - S.q[i])))) / FSW.axis);
          m.t = 0;
        }
        const use = Math.min(left, m.T - m.t);
        m.t += use;
        left -= use;
        const k = clamp(m.t / m.T, 0, 1),
          e = k * k * (3 - 2 * k);
        S.q = m.q.map((v, i) => m.from[i] + (v - m.from[i]) * e);
        setFk();
        if (k >= 1 - 1e-9) queue.shift();
      } else {
        const L = Math.hypot(...m.w.map((v, i) => v - S.w[i])) * 100,
          go = Math.min(L, m.v * left, 4),
          k = L < 1e-6 ? 1 : go / L;
        const w = S.w.map((v, i) => v + (m.w[i] - v) * k),
          a = unit(S.a.map((v, i) => v + (m.a[i] - v) * k));
        if (m.w[1] < S.w[1] - 1e-6 && hit(w)) {
          crashed();
          return false;
        }
        const q = ik(w, a);
        if (q) Object.assign(S, { w, a, q });
        left -= go / m.v;
        if (k >= 1 || !q) queue.shift();
      }
    }
    return !queue.length;
  };
  const hit = (w) => {
    const [x, y, z] = toLocal(S.k, w),
      p = par();
    return z - p.pin < surfaceAt(T().part, x, y, SHOULDER[p.pin] / 2 + 2) - 0.01;
  };
  const crashed = () => {
    S.hits++;
    queue = [];
    S.spin = S.laser = false;
    S.phase = 'hold';
    S.alarm = 'collision';
    S.drives = false;
    note('collision', 'x');
  };
  const inside = () => toLocal(S.k, S.w)[2] < par().pin && ['plunge', 'dwell', 'weld'].includes(S.sub);
  // vytiahnutie nástroja z rozpracovaného zvaru zanechá dieru po hrote
  const hole = (final = false) => {
    const t = T(),
      [x, y] = toLocal(S.k, S.w);
    t.holes.push({ x, y, r: par().pin * 0.72, final });
    if (!final && t.samples.length) t.samples[t.samples.length - 1].bad = ['hole'];
  };
  const fail = (why) => {
    if (S.phase === 'run' && inside()) hole();
    queue = [];
    S.spin = S.laser = false;
    S.F = 0;
    if (busy()) S.phase = S.phase === 'home' ? 'idle' : 'hold';
    S.alarm = why;
    S.drives = false;
    note(why, 'x');
  };

  // ---------- priebeh zvaru ----------
  const need = (k = S.k) =>
    !S.power
      ? 'power'
      : !S.media
        ? 'media'
        : !T(k).part
          ? 'part'
          : !T(k).clamped
            ? 'clamp'
            : !T(k).door
              ? 'door'
              : !S.drives
                ? 'drives'
                : !S.homed
                  ? 'home'
                  : null;
  // nad začiatok zvaru; laser prejde naprieč spojom na začiatku a v polovici
  const goSeam = () => {
    const t = T(),
      s0 = Math.max(0, t.s - (t.s ? FSW.overlap : 0));
    t.s = s0;
    S.sub = 'move';
    queue = [...lift()];
    const above = spot(s0, FSW.safe);
    queue.push(S.homed && Math.abs(S.w[0]) < 3 ? ptp(above) : lin(above));
    after = () => {
      if (seam && t.found === null) {
        S.sub = 'scan';
        S.laser = true;
        queue = [0, 0.5].flatMap((f) => {
          const [x, y] = P().seams[t.seam].at(P().seams[t.seam].len * f),
            a = dirWorld(S.k, [0, 0, 1]);
          return [-14, 14, 0].map((dy) => lin({ w: toWorld(S.k, [x, y + dy, 60]), a }, dy === -14 ? FSW.lin : 45));
        });
        after = () => {
          S.laser = false;
          t.found = t.off - 0.08 * Math.sign(t.off);
          note('found', 'i', t.found);
          goSeam();
        };
        return;
      }
      down();
    };
  };
  const down = () => {
    const t = T();
    S.sub = 'move';
    S.spin = true;
    queue = [lin(spot(t.s, 30)), lin(spot(t.s, par().pin + 2), FSW.slow)];
    after = () => {
      S.sub = 'plunge';
      S.wait = 0;
      S.T = 20;
    };
  };
  const up = (then) => {
    S.sub = 'retract';
    S.F = 0;
    const [x, y] = toLocal(S.k, S.w);
    queue = [
      lin({ w: toWorld(S.k, [x, y, 20]), a: S.a }, FSW.slow),
      lin({ w: toWorld(S.k, [x, y, FSW.safe]), a: S.a }),
    ];
    after = then;
  };
  const finish = () => {
    const t = T(),
      p = par(),
      w = weld(t.part, p, err()),
      n = t.samples.length || 1,
      cnt = {};
    for (const o of t.samples) for (const b of o.bad) cnt[b] = (cnt[b] || 0) + 1;
    const holes = t.holes.filter((h) => !h.final).length;
    if (holes) cnt.hole = holes;
    const defects = Object.entries(cnt)
      .map(([k, v]) => [k, v / n])
      .sort((a, b) => b[1] - a[1]);
    const range = (k) => [Math.min(...t.samples.map((o) => o[k])), Math.max(...t.samples.map((o) => o[k]))];
    t.report = {
      part: t.part,
      table: S.k,
      seams: P().seams.length,
      len: seamLength(t.part),
      time: t.time,
      T: range('T'),
      F: range('F'),
      d: range('d'),
      err: err(),
      eff: Math.min(...t.samples.map((o) => o.eff), strength(w, holes)),
      // tesnosť závisí od súvislého prevarenia
      tight: !['tunnel', 'root', 'off', 'hole'].some((k) => cnt[k]),
      defects,
      ok: !defects.length,
      params: { ...p },
    };
    note(t.report.ok ? 'ok' : 'nok', t.report.ok ? 'i' : 'x', { part: t.part, table: S.k });
    S.spin = false;
    S.sub = 'retract';
    queue = [{ q: [...HOME_Q] }];
    after = () => {
      S.phase = 'done';
      S.sub = '';
    };
  };
  // záznam pre monitorovanie procesu (PCD): vzorka každých 0,2 s zvárania
  const trace = (t, p, w) => {
    const last = t.log[t.log.length - 1];
    if (last && last.i === t.seam && last.sec === S.sub && t.time - last.t < 0.2) return;
    const live = S.sub === 'weld';
    t.log.push({
      i: t.seam,
      sec: S.sub,
      t: t.time,
      n: p.n,
      v: live ? p.v : 0,
      F: S.F,
      T: S.T,
      M: (w.M * S.F) / p.F,
    });
    if (t.log.length > 1500) t.log.shift();
  };
  const process = (sim) => {
    const t = T(),
      p = par(),
      path = P().seams[t.seam];
    let left = sim;
    while (left > 1e-9 && S.phase === 'run') {
      const w = weld(t.part, p, err());
      trace(t, p, w);
      if (S.sub === 'plunge') {
        // hrot sa vnára, kým rameno nedosadne; sila rastie na nastavenú hodnotu
        const total = p.pin + w.d + 2,
          use = Math.min(left, (total - S.wait) / FSW.plunge);
        S.wait += use * FSW.plunge;
        left -= use;
        t.time += use;
        place(t.s, p.pin + 2 - S.wait);
        const k = clamp((S.wait - 2) / (p.pin + w.d), 0, 1);
        S.F = p.F * k * k;
        S.T = 20 + (w.T * 0.55 - 20) * k;
        if (S.wait >= total - 1e-9) {
          S.sub = 'dwell';
          S.wait = 0;
        }
      } else if (S.sub === 'dwell') {
        const use = Math.min(left, Math.max(0, p.dwell - S.wait));
        S.wait += use;
        left -= use;
        t.time += use;
        S.F = p.F;
        S.T = Math.max(S.T, startRatio(w, S.wait) * FSW.Tm);
        if (S.wait >= p.dwell - 1e-9) {
          if (startRatio(w, p.dwell) < COLD || w.snap) {
            S.broken = true;
            fail('pin');
            return;
          }
          S.sub = 'weld';
        }
      } else if (S.sub === 'weld') {
        const vs = p.v / 60,
          next = Math.min(path.len, (Math.floor(t.s / DS + 1e-6) + 1) * DS),
          use = Math.min(left, (next - t.s) / vs);
        if (w.snap) {
          S.broken = true;
          fail('pin');
          return;
        }
        t.s = Math.min(path.len, t.s + use * vs);
        t.time += use;
        left -= use;
        S.T += (w.T - S.T) * Math.min(1, use * 1.4);
        place(t.s, -w.d);
        if (t.s >= next - 1e-6) {
          const [x, y, tx, ty] = path.at(t.s),
            i = t.samples.length;
          S.F = p.F * (1 + 0.012 * Math.sin(i * 1.7) + 0.008 * Math.sin(i * 0.53));
          t.samples.push({
            i: t.seam,
            s: t.s,
            x,
            y: y + (t.found ?? 0),
            tx,
            ty,
            w: w.w,
            d: w.d * (S.F / p.F),
            T: S.T,
            F: S.F,
            M: w.M * (S.F / p.F),
            n: p.n,
            v: p.v,
            eff: strength(w),
            bad: w.bad,
          });
        }
        if (t.s >= path.len - 1e-6) {
          hole(true);
          t.seam++;
          t.s = 0;
          up(t.seam < P().seams.length ? goSeam : finish);
          return;
        }
      } else return;
    }
  };
  const place = (s, z) => {
    const o = spot(s, z),
      a = unit(S.a.map((v, i) => v + (o.a[i] - v) * 0.35)),
      q = ik(o.w, a);
    if (q) Object.assign(S, { w: o.w, a, q });
  };

  return {
    S,
    get prog() {
      return prog;
    },
    par,
    busy,
    need,
    setProg(o) {
      prog = Object.fromEntries(
        PART_IDS.map((id) => {
          const p = { ...prog[id], ...o[id] };
          for (const [k, [a, b]] of Object.entries(PARAMS)) p[k] = clamp(p[k], a, b);
          return [id, p];
        }),
      );
    },
    setSeam: (on) => (seam = on),
    setPower(on) {
      S.power = on;
      if (on) return;
      if (busy()) fail('power');
      S.drives = S.homed = false;
    },
    setMedia(on) {
      S.media = on;
      if (!on && busy() && S.spin) fail('media');
    },
    // dvere stola, na ktorom robot pracuje, sú zamknuté
    locked: (k) => S.phase === 'run' && S.k === k,
    setDoor(k, on) {
      if (!on && this.locked(k)) return false;
      T(k).door = on;
      return true;
    },
    clamp(k, on = !T(k).clamped) {
      if (this.locked(k)) return 'locked';
      if (!S.media) return 'media';
      T(k).clamped = on;
      return null;
    },
    load(k, part) {
      if (this.locked(k)) return false;
      const t = T(k);
      t.part = PARTS[part] ? part : null;
      t.clamped = false;
      t.off = OFFS[loads++ % OFFS.length];
      wipe(t);
      if (S.phase === 'done' || S.phase === 'hold') S.phase = 'idle';
      return true;
    },
    setDrives(on = !S.drives) {
      if (!on) {
        if (busy()) return 'busy';
        S.drives = false;
        return null;
      }
      if (!S.power) return 'power';
      if (S.alarm) return S.alarm;
      S.drives = true;
      return null;
    },
    home() {
      if (S.alarm) return S.alarm;
      if (!S.power) return 'power';
      if (!S.drives) return 'drives';
      if (busy()) return null;
      S.phase = 'home';
      S.spin = false;
      queue = [...lift(), { q: [...HOME_Q] }];
      after = () => {
        S.phase = 'idle';
        S.homed = true;
      };
      return null;
    },
    start(k = S.k) {
      if (S.phase === 'run') return null;
      if (S.alarm) return S.alarm;
      const n = need(k);
      if (n) return n;
      if (S.broken) return 'broken';
      if (k !== S.k && Math.abs(S.w[0]) > 3) return 'home';
      const t = T(k);
      S.k = k;
      if (t.report) return 'finished';
      S.phase = 'run';
      S.demo = false;
      if (t.seam >= P().seams.length) finish();
      else goSeam();
      return null;
    },
    // riadené zastavenie: nástroj sa vytiahne; v rozpracovanom zvare ostane diera
    hold() {
      if (S.phase === 'home') {
        queue = [];
        S.phase = 'idle';
        return;
      }
      if (S.phase !== 'run' || S.sub === 'retract') return;
      if (inside()) hole();
      S.laser = false;
      up(() => {
        S.spin = false;
        S.phase = 'hold';
      });
    },
    estop: () => fail('estop'),
    reset() {
      S.alarm = null;
      queue = [];
      if (S.demo) {
        S.demo = false;
        S.phase = 'idle';
      }
    },
    // nový hrot po zlomení
    changeTool() {
      if (busy()) return false;
      S.broken = false;
      return true;
    },
    // chybný program: robot ide podľa prípravku iného dielu a zíde na upínku
    crash() {
      S.k = 0;
      S.demo = true;
      S.phase = 'run';
      S.sub = 'move';
      const [x, y] = P().clamps[4],
        a = dirWorld(0, [0, 0, 1]);
      queue = [ptp({ w: toWorld(0, [x, y, 120]), a }), lin({ w: toWorld(0, [x, y, 0]), a }, 180)];
      after = () => {};
    },
    // ručný posuv v súradniciach stola k; d = [x, y, z] v mm
    jog(k, d) {
      if (busy() || !S.drives || S.alarm) return null;
      const l = toLocal(k, S.w).map((v, i) => v + d[i]);
      if (Math.abs(l[0]) > 620 || Math.abs(l[1]) > 440 || l[2] > 700) return 'range';
      const w = toWorld(k, l),
        q = ik(w, S.a);
      if (!q) return 'range';
      S.k = k;
      if (d[2] <= 0 && hit(w)) {
        crashed();
        return 'collision';
      }
      Object.assign(S, { w, q });
      return null;
    },
    // ručné navedenie nad stôl
    above(k) {
      if (busy() || need(k)) return need(k);
      S.k = k;
      S.phase = 'home';
      queue = [...lift(), { q: [...HOME_Q] }, ptp({ w: toWorld(k, [0, 0, 150]), a: dirWorld(k, [0, 0, 1]) })];
      after = () => (S.phase = 'idle');
      return null;
    },
    // dt = skutočný čas, ts = zrýchlenie zvárania
    advance(dt, ts = 1) {
      if (!S.spin || S.phase !== 'run') S.T = 20 + (S.T - 20) * Math.exp(-dt * 1.2);
      if (!busy()) return;
      if (['plunge', 'dwell', 'weld'].includes(S.sub) && S.phase === 'run') return process(dt * ts);
      if (step(dt) && after) {
        const f = after;
        after = null;
        f();
      }
    },
    local: (k = S.k) => toLocal(k, S.w),
    now: (k = S.k) => (T(k).part ? weld(T(k).part, par(k), S.k === k && T(k).found !== null ? err() : 0) : null),
    progress(k = S.k) {
      const t = T(k);
      if (!t.part) return 0;
      if (t.report) return 1;
      const done = PARTS[t.part].seams.slice(0, t.seam).reduce((q, s) => q + s.len, 0);
      return clamp((done + t.s) / seamLength(t.part), 0, 1);
    },
    remaining(k = S.k) {
      return T(k).part ? weldTime(T(k).part, par(k)) * (1 - this.progress(k)) : 0;
    },
  };
}

// ---------- kontroly úloh ----------
const has = (r, k) => (r?.defects || []).some(([d]) => d === k);
const pct = (v) => `${Math.round(v * 100)} %`;
export const fswChecks = (id, m) => {
  const r = (m.reports || []).find((q) => q?.part === id) || null,
    c = (key, f, actual) => ({ key, ok: !!r && f(r), actual: r ? actual(r) : '–' });
  const done = c(
      'done',
      () => true,
      (q) => `${q.seams}×`,
    ),
    clean = c(
      'clean',
      (q) => q.ok,
      (q) => String(q.defects.length),
    ),
    heat = c(
      'heat',
      (q) => q.T[1] >= 0.8 * FSW.Tm && q.T[1] <= 0.9 * FSW.Tm,
      (q) => `${Math.round(q.T[1])} °C`,
    );
  if (id === 'chladic')
    return [
      done,
      heat,
      c(
        'off',
        (q) => !has(q, 'off'),
        (q) => `${Math.abs(q.err).toFixed(2)} mm`,
      ),
      c(
        'tight',
        (q) => q.tight,
        (q) => (q.tight ? '✓' : '✗'),
      ),
      clean,
    ];
  if (id === 'plechy')
    return [
      done,
      heat,
      c(
        'eff',
        (q) => q.eff >= 0.7,
        (q) => pct(q.eff),
      ),
      c(
        'root',
        (q) => !has(q, 'root'),
        (q) => pct(q.eff),
      ),
      clean,
    ];
  return [
    done,
    c(
      'time',
      (q) => q.time <= 240,
      (q) => `${Math.round(q.time)} s`,
    ),
    heat,
    clean,
  ];
};
