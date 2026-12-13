// Virtuálne meradlá: posuvné meradlo, mikrometer, hĺbkomer, odchýlkomer, kalibre a uhlomer. Výpočet stupníc,
// odčítanej hodnoty s rozlíšením meradla a porovnanie s toleranciou výkresu. Testované v tests/workshop.test.js.
import { L } from './i18n';

export const INSTRUMENTS = {
  caliper: {
    res: 0.02,
    unc: 0.03,
    range: [0, 150],
    unit: 'mm',
    name: () => L('Posuvné meradlo 0,02 mm', 'Vernier caliper 0.02 mm'),
  },
  micrometer: {
    res: 0.01,
    unc: 0.004,
    range: [0, 300],
    unit: 'mm',
    name: () => L('Strmeňový mikrometer 0,01 mm', 'Outside micrometer 0.01 mm'),
  },
  depth: {
    res: 0.02,
    unc: 0.03,
    range: [0, 200],
    unit: 'mm',
    name: () => L('Hĺbkomer 0,02 mm', 'Depth gauge 0.02 mm'),
  },
  ruler: {
    res: 0.5,
    unc: 0.3,
    range: [0, 1000],
    unit: 'mm',
    name: () => L('Oceľové meradlo 0,5 mm', 'Steel rule 0.5 mm'),
  },
  indicator: {
    res: 0.01,
    unc: 0.005,
    range: [-1, 1],
    unit: 'mm',
    name: () => L('Číselníkový odchýlkomer 0,01 mm', 'Dial indicator 0.01 mm'),
  },
  limit: {
    res: 0,
    unc: 0,
    range: [0, 300],
    unit: 'mm',
    name: () => L('Medzný kaliber DOBRÁ / ZLÁ', 'Limit gauge GO / NO-GO'),
  },
  protractor: {
    res: 5 / 60,
    unc: 0.1,
    range: [0, 360],
    unit: '°',
    name: () => L('Univerzálny uhlomer 5′', 'Bevel protractor 5′'),
  },
};

// meradlo podľa šírky tolerančného poľa: rozlíšenie má byť najviac desatina tolerancie (zlaté pravidlo metrológie)
export function suggestInstrument(tolWidth, unit = 'mm') {
  if (unit === '°') return 'protractor';
  if (!(tolWidth > 0)) return 'caliper';
  if (tolWidth < 0.05) return 'limit';
  if (tolWidth < 0.2) return 'micrometer';
  if (tolWidth < 5) return 'caliper';
  return 'ruler';
}
export const suitable = (inst, tolWidth) => {
  const I = INSTRUMENTS[inst];
  if (!I) return false;
  if (inst === 'limit') return true;
  return I.res <= tolWidth / 5 + 1e-9;
};
const round = (v, r) => (r > 0 ? Math.round(v / r) * r : v);
// odčítaná hodnota: zaokrúhlená na rozlíšenie, s malou systematickou chybou meradla (deterministická z hodnoty)
export function reading(value, inst) {
  const I = INSTRUMENTS[inst] || INSTRUMENTS.caliper;
  const jitter = Math.sin(value * 91.7) * 0.5 * I.unc * 0.4;
  return Number(round(value + jitter, I.res).toFixed(4));
}
// stupnica posuvného meradla: hlavná stupnica v mm a nónius 50 dielikov (0,02 mm), čiara nónia, ktorá lícuje
export function caliperScale(v) {
  const r = round(v, 0.02);
  const mm = Math.floor(r + 1e-9);
  const vern = Math.round((r - mm) / 0.02);
  return { mm, vern, value: mm + vern * 0.02 };
}
// mikrometer: stupnica na puzdre po 0,5 mm a bubienok 50 dielikov (0,01 mm)
export function micrometerScale(v) {
  const r = round(v, 0.01);
  const half = Math.floor((r + 1e-9) * 2) / 2;
  const drum = Math.round((r - half) / 0.01);
  return { mm: Math.floor(half), half: half - Math.floor(half) >= 0.5, drum, value: half + drum * 0.01 };
}
// porovnanie s výkresom: req = { lo, hi }; kaliber hodnotí len DOBRÁ/ZLÁ
export function judge(value, req, inst) {
  if (!req) return null;
  if (inst === 'limit')
    return {
      go: value >= req.lo - 1e-9,
      nogo: value <= req.hi + 1e-9,
      ok: value >= req.lo - 1e-9 && value <= req.hi + 1e-9,
    };
  const r = reading(value, inst);
  return { reading: r, ok: r >= req.lo - 1e-9 && r <= req.hi + 1e-9 };
}
// kontrola, či používateľ správne odčítal hodnotu (tolerancia = rozlíšenie meradla)
export function readingCorrect(entered, value, inst) {
  const I = INSTRUMENTS[inst] || INSTRUMENTS.caliper;
  return Math.abs(entered - reading(value, inst)) <= Math.max(I.res, 1e-6) * 0.51 + 1e-9;
}
