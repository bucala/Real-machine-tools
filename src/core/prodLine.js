// Výrobná linka: postup dielu cez viac strojov s časmi a nákladmi. Odhady strojných časov z rezných podmienok,
// dávka, úzke miesto, priebežná doba a cena za kus. Testované v tests/workshop.test.js.

// strojný čas sústruženia (min): počet prechodov × dĺžka / (posuv × otáčky)
export function turnTime({ L = 100, D = 50, allowance = 2, ap = 1, f = 0.2, vc = 150 }) {
  const n = (1000 * vc) / (Math.PI * D);
  const passes = Math.max(1, Math.ceil(allowance / Math.max(0.05, ap)));
  return (passes * L) / (f * n);
}
// frézovanie (min): dĺžka dráhy / posuv vf = fz · z · n
export function millTime({ L = 100, D = 16, z = 4, fz = 0.05, vc = 120, passes = 1 }) {
  const n = (1000 * vc) / (Math.PI * D);
  return (passes * (L + D)) / (fz * z * n);
}
// vŕtanie (min): (hĺbka + nábeh 0,3·D) / (f · n) × počet dier
export function drillTime({ depth = 20, D = 10, f = 0.15, vc = 25, holes = 1 }) {
  const n = (1000 * vc) / (Math.PI * D);
  return (holes * (depth + 0.3 * D)) / (f * n);
}
// rezanie pílou (min): plocha rezu / výkon rezania (cm²/min)
export function sawTime({ D = 50, rate = 40 }) {
  return (Math.PI * (D / 2) ** 2) / 100 / rate;
}

// ops = [{ name, machine, setup (min), cycle (min/ks), rate (€/h), handling (min/ks) }]
export function lineSummary(ops, { batch = 10, material = 0 } = {}) {
  const rows = ops.map((o) => {
    const unit = (o.cycle || 0) + (o.handling || 0);
    const total = (o.setup || 0) + batch * unit;
    const cost = (total * (o.rate || 0)) / 60;
    return { ...o, unit, total, cost, costPc: cost / batch };
  });
  const bottle = rows.reduce((b, r, i) => (!rows[b] || r.unit > rows[b].unit ? i : b), -1);
  const unitMax = bottle >= 0 ? rows[bottle].unit : 0;
  // priebežná doba: dávka prechádza celá (bez prekrývania) / po kusoch (prekrývanie, takt podľa úzkeho miesta)
  const leadBatch = rows.reduce((s, r) => s + r.total, 0);
  const setups = rows.reduce((s, r) => s + (r.setup || 0), 0);
  const leadFlow = setups + rows.reduce((s, r) => s + r.unit, 0) + Math.max(0, batch - 1) * unitMax;
  const costPc = rows.reduce((s, r) => s + r.costPc, 0) + material;
  return {
    rows,
    bottle,
    takt: unitMax,
    perHour: unitMax > 0 ? 60 / unitMax : 0,
    leadBatch,
    leadFlow,
    costPc,
    costBatch: costPc * batch,
    util: rows.map((r) => (unitMax > 0 ? r.unit / unitMax : 0)),
  };
}
