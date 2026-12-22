// Rezanie závitu závitníkom (G84, CYCL DEF 206 / 207): zmeranie predvŕtanej diery a skosenia v obrobku pred
// závitníkom a záznam závitu, z ktorého core/thread.js zostaví skutočnú skrutkovicu. Bez three.js.
import { nutMinor, tapDrill } from '../../core/thread';
import { tapLead } from './tooling';

const DIRS = Array.from({ length: 8 }, (_, i) => [
  Math.cos((i * Math.PI) / 4 + 0.2),
  Math.sin((i * Math.PI) / 4 + 0.2),
]);
const snap = (v) =>
  Math.abs(v - Math.round(v * 20) / 20) < 0.035 ? Math.round(v * 20) / 20 : Math.round(v * 100) / 100;
const median = (a) => a.sort((p, q) => p - q)[a.length >> 1];

// zmeria dieru na osi p0 − v·s; vráti { problem } alebo { thread }
export function probeBore(stock, p0, v, length, t) {
  const R = t.d / 2,
    far = R + 2.5,
    lead = tapLead(t);
  const x = Math.abs(v[0]) < 0.8 ? [1, 0, 0] : [0, 1, 0],
    k = x[0] * v[0] + x[1] * v[1] + x[2] * v[2],
    l = Math.hypot(...x.map((q, i) => q - k * v[i])),
    e1 = x.map((q, i) => (q - k * v[i]) / l),
    e2 = [v[1] * e1[2] - v[2] * e1[1], v[2] * e1[0] - v[0] * e1[2], v[0] * e1[1] - v[1] * e1[0]];
  const sdf = (s, r, [c, q]) => stock.sdfAt(p0.map((o, i) => o - v[i] * s + r * (c * e1[i] + q * e2[i])));
  // polomer diery v hĺbke s: stred zo smerov, v ktorých je materiál (0 = plný materiál, null = nič)
  const radius = (s) => {
    if (sdf(s, 0, DIRS[0]) > 0) return 0;
    const list = [];
    for (const d of DIRS)
      for (let r = 0.25; r <= far; r += 0.25)
        if (sdf(s, r, d) > 0) {
          let a = r - 0.25,
            b = r;
          for (let i = 0; i < 14; i++) {
            const m = (a + b) / 2;
            if (sdf(s, m, d) > 0) b = m;
            else a = m;
          }
          list.push(b);
          break;
        }
    return list.length > 4 ? median(list) : null;
  };
  const solid = (s) => DIRS.filter((d) => sdf(s, far, d) > 0).length > 4;
  const edge = (a, b, want) => {
    for (let i = 0; i < 16; i++) {
      const m = (a + b) / 2;
      if (solid(m) === want) b = m;
      else a = m;
    }
    return Math.round(b * 100) / 100;
  };
  const max = length + 80;
  // povrch okolo diery: stred z ôsmich smerov, aby ho neposunula blízka stena ani prechodový rádius
  const first = DIRS.map((d) => {
    let s = 0;
    while (s < length && sdf(s, R + 1.5, d) <= 0) s += 0.25;
    if (s >= length) return Infinity;
    let a = s - 0.25,
      b = s;
    for (let i = 0; i < 14 && s > 0; i++) {
      const m = (a + b) / 2;
      if (sdf(m, R + 1.5, d) > 0) b = m;
      else a = m;
    }
    return b;
  }).sort((p, q) => p - q);
  const s0 = Math.round(first[4] * 100) / 100;
  if (!(s0 < length)) return { thread: null }; // závitník sa materiálu nedotkne
  const depth = length - s0,
    samples = [];
  for (let s = 0.15; s <= depth + 0.01; s += 0.25) samples.push([s, radius(s0 + s)]);
  const body = samples.filter(([s, r]) => r > 0 && s > Math.min(R * 0.6, depth / 2)).map(([, r]) => r);
  if (!body.length) return { problem: 'solid' };
  const rb = snap(median(body));
  if (rb < (nutMinor(t.d, t.p) / 2) * 0.97) return { problem: 'small', rb };
  // špička závitníka musí mať v diere miesto
  if (samples.some(([s, r]) => s > depth - 0.5 && r !== null && r < lead.rt - 0.1)) return { problem: 'bottom' };
  if (rb > R - 0.15 * t.p) return { thread: null, wide: true };
  const cone = samples.filter(([s, r]) => r > rb + 0.25 && s < 0.6 * R).map(([s, r]) => r + s);
  let end = 0;
  for (let s = s0 + 0.5; s < max; s += 0.5)
    if (!solid(s)) {
      end = edge(s - 0.5, s, false) - s0;
      break;
    }
  return {
    thread: {
      o: p0.map((q, i) => q - v[i] * s0),
      v: [...v],
      d: t.d,
      p: t.p,
      rb,
      ch: cone.length ? snap(median(cone)) : 0,
      depth,
      ...lead,
      through: end,
    },
  };
}

export const tapProblem = (tx, { problem, rb }, t) =>
  problem === 'solid'
    ? tx(
        `Závitník M${t.d} narazil do plného materiálu – najprv vyvŕtaj dieru Ø${tapDrill(t.d, t.p)}`,
        `Tap M${t.d} hit solid material – drill Ø${tapDrill(t.d, t.p)} first`,
      )
    : problem === 'small'
      ? tx(
          `Závitník M${t.d} sa zlomil: diera Ø${(2 * rb).toFixed(1)} je malá, treba Ø${tapDrill(t.d, t.p)}`,
          `Tap M${t.d} broke: the Ø${(2 * rb).toFixed(1)} hole is too small, Ø${tapDrill(t.d, t.p)} is needed`,
        )
      : tx(
          `Závitník M${t.d} narazil na dno diery – vŕtaj hlbšie alebo rež závit plytšie`,
          `Tap M${t.d} hit the bottom of the hole – drill deeper or tap less deep`,
        );
