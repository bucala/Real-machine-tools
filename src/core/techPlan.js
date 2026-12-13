// Technologický postup pred obrábaním: poradie operácií, upnutie a rezné podmienky s vyhodnotením.
// Čisté funkcie – testované v tests/workshop.test.js.
import { L } from './i18n';
import { CUTTING, machineKind } from './machineKinds';
import { VC, nFromVc } from './process';

// operácie podľa druhu stroja (id → názov) a pravidlá poradia [a, b] = a musí byť pred b
const OPS = {
  turn: {
    ops: {
      celo: () => L('Čelovanie', 'Facing'),
      hrub: () => L('Hrubovanie pozdĺžne', 'Rough turning'),
      cist: () => L('Sústruženie načisto', 'Finish turning'),
      zraz: () => L('Zrazenie hrán', 'Chamfering'),
      zapich: () => L('Zapichovanie', 'Grooving'),
      zavit: () => L('Rezanie závitu', 'Thread cutting'),
      odpich: () => L('Odpichnutie', 'Parting off'),
      kontrola: () => L('Kontrola rozmerov', 'Dimensional inspection'),
    },
    rules: [
      ['celo', 'hrub'],
      ['hrub', 'cist'],
      ['cist', 'zavit'],
      ['cist', 'zapich'],
      ['cist', 'zraz'],
      ['zavit', 'odpich'],
      ['zapich', 'odpich'],
      ['odpich', 'kontrola'],
    ],
  },
  mill: {
    ops: {
      celo: () => L('Čelné frézovanie plochy', 'Face milling'),
      boky: () => L('Frézovanie bokov na rozmer', 'Milling the sides to size'),
      drazka: () => L('Frézovanie drážky', 'Slot milling'),
      kapsa: () => L('Frézovanie kapsy', 'Pocket milling'),
      stred: () => L('Navŕtanie stredov', 'Spot drilling'),
      vrt: () => L('Vŕtanie', 'Drilling'),
      zraz: () => L('Zrazenie hrán, odihlenie', 'Chamfering, deburring'),
      kontrola: () => L('Kontrola rozmerov', 'Dimensional inspection'),
    },
    rules: [
      ['celo', 'boky'],
      ['celo', 'drazka'],
      ['celo', 'kapsa'],
      ['celo', 'stred'],
      ['stred', 'vrt'],
      ['boky', 'zraz'],
      ['vrt', 'zraz'],
      ['zraz', 'kontrola'],
    ],
  },
  drill: {
    ops: {
      ryska: () => L('Orysovanie a jamkovanie', 'Marking out and centre punching'),
      stred: () => L('Navŕtanie stredovým vrtákom', 'Centre drilling'),
      vrt: () => L('Vŕtanie', 'Drilling'),
      vyst: () => L('Vystruženie', 'Reaming'),
      zahl: () => L('Záhlbenie', 'Countersinking'),
      zavit: () => L('Rezanie závitu závitníkom', 'Tapping'),
      kontrola: () => L('Kontrola', 'Inspection'),
    },
    rules: [
      ['ryska', 'stred'],
      ['stred', 'vrt'],
      ['vrt', 'vyst'],
      ['vrt', 'zahl'],
      ['vrt', 'zavit'],
      ['zavit', 'kontrola'],
    ],
  },
  grind: {
    ops: {
      orovn: () => L('Orovnanie kotúča', 'Wheel dressing'),
      hrub: () => L('Brúsenie nahrubo', 'Rough grinding'),
      cist: () => L('Brúsenie načisto', 'Finish grinding'),
      vyisk: () => L('Vyiskrenie', 'Spark-out'),
      kontrola: () => L('Kontrola', 'Inspection'),
    },
    rules: [
      ['orovn', 'hrub'],
      ['hrub', 'cist'],
      ['cist', 'vyisk'],
      ['vyisk', 'kontrola'],
    ],
  },
  saw: {
    ops: {
      upnut: () => L('Upnutie materiálu do zveráka', 'Clamping the stock in the vice'),
      dlzka: () => L('Nastavenie dĺžky dorazom', 'Setting the length with a stop'),
      rez: () => L('Rezanie', 'Cutting'),
      odihl: () => L('Odihlenie', 'Deburring'),
      kontrola: () => L('Kontrola dĺžky', 'Length inspection'),
    },
    rules: [
      ['upnut', 'rez'],
      ['dlzka', 'rez'],
      ['rez', 'odihl'],
      ['odihl', 'kontrola'],
    ],
  },
  shape: {
    ops: {
      upnut: () => L('Upnutie a vyrovnanie', 'Clamping and alignment'),
      zdvih: () => L('Nastavenie zdvihu a polohy', 'Setting stroke length and position'),
      hrub: () => L('Obrážanie nahrubo', 'Rough shaping'),
      cist: () => L('Obrážanie načisto', 'Finish shaping'),
      kontrola: () => L('Kontrola', 'Inspection'),
    },
    rules: [
      ['upnut', 'zdvih'],
      ['zdvih', 'hrub'],
      ['hrub', 'cist'],
      ['cist', 'kontrola'],
    ],
  },
  form: {
    ops: {
      prirez: () => L('Príprava a kontrola prírezu', 'Preparing and checking the blank'),
      nastroj: () => L('Výber a upnutie nástroja', 'Selecting and mounting the tool'),
      doraz: () => L('Nastavenie dorazu', 'Setting the back gauge / stop'),
      skusob: () => L('Skúšobný kus', 'Trial piece'),
      vyroba: () => L('Výroba série', 'Production run'),
      kontrola: () => L('Kontrola', 'Inspection'),
    },
    rules: [
      ['prirez', 'skusob'],
      ['nastroj', 'skusob'],
      ['doraz', 'skusob'],
      ['skusob', 'vyroba'],
      ['vyroba', 'kontrola'],
    ],
  },
  weld: {
    ops: {
      hrany: () => L('Príprava a čistenie hrán', 'Preparing and cleaning the edges'),
      steh: () => L('Stehovanie', 'Tack welding'),
      koren: () => L('Koreňová vrstva', 'Root pass'),
      vypln: () => L('Výplňová vrstva', 'Fill pass'),
      kryc: () => L('Krycia vrstva', 'Cap pass'),
      kontrola: () => L('Vizuálna kontrola zvaru', 'Visual weld inspection'),
    },
    rules: [
      ['hrany', 'steh'],
      ['steh', 'koren'],
      ['koren', 'vypln'],
      ['vypln', 'kryc'],
      ['kryc', 'kontrola'],
    ],
  },
  edm: {
    ops: {
      elek: () => L('Príprava elektródy / navlečenie drôtu', 'Preparing the electrode / threading the wire'),
      nula: () => L('Upnutie a nulovanie obrobku', 'Clamping and zeroing the part'),
      hrub: () => L('Hrubovanie', 'Roughing'),
      cist: () => L('Dokončovanie', 'Finishing'),
      kontrola: () => L('Kontrola', 'Inspection'),
    },
    rules: [
      ['elek', 'hrub'],
      ['nula', 'hrub'],
      ['hrub', 'cist'],
      ['cist', 'kontrola'],
    ],
  },
  laser: {
    ops: {
      plech: () => L('Kontrola a založenie tabule', 'Checking and loading the sheet'),
      nest: () => L('Rozmiestnenie dielov (nesting)', 'Nesting the parts'),
      tech: () => L('Výber technológie a dýzy', 'Selecting the technology and nozzle'),
      rez: () => L('Rezanie', 'Cutting'),
      vybrat: () => L('Vybratie dielov', 'Unloading the parts'),
      kontrola: () => L('Kontrola', 'Inspection'),
    },
    rules: [
      ['plech', 'rez'],
      ['nest', 'rez'],
      ['tech', 'rez'],
      ['rez', 'vybrat'],
      ['vybrat', 'kontrola'],
    ],
  },
  cmm: {
    ops: {
      kalib: () => L('Kalibrácia snímača', 'Probe calibration'),
      temp: () => L('Temperovanie dielu', 'Temperature soaking'),
      upnut: () => L('Upnutie dielu', 'Fixturing the part'),
      ss: () => L('Súradnicový systém dielu', 'Part alignment'),
      meranie: () => L('Meranie znakov', 'Measuring features'),
      protokol: () => L('Protokol', 'Report'),
    },
    rules: [
      ['kalib', 'meranie'],
      ['temp', 'meranie'],
      ['upnut', 'ss'],
      ['ss', 'meranie'],
      ['meranie', 'protokol'],
    ],
  },
};
OPS.cncmill = OPS.mill;

export const planOps = (machine) => OPS[machineKind(machine)] || OPS.mill;
export const recommendedOrder = (machine) => {
  // topologické zoradenie podľa pravidiel (stabilné vzhľadom na poradie v katalógu)
  const { ops, rules } = planOps(machine);
  const ids = Object.keys(ops),
    out = [],
    left = new Set(ids);
  while (left.size) {
    const next = ids.find((i) => left.has(i) && !rules.some(([a, b]) => b === i && left.has(a)));
    if (!next) break;
    out.push(next);
    left.delete(next);
  }
  return out;
};
// poradie: podiel splnených pravidiel medzi zvolenými operáciami
export function checkOrder(machine, order) {
  const { rules } = planOps(machine);
  const pos = new Map(order.map((o, i) => [o, i]));
  const rel = rules.filter(([a, b]) => pos.has(a) && pos.has(b));
  const bad = rel.filter(([a, b]) => pos.get(a) > pos.get(b));
  return { ok: rel.length - bad.length, total: rel.length, bad };
}

// upínače podľa druhu stroja a tvaru obrobku: round (tyč), prism (hranol), sheet (plech), long (štíhla tyč)
const CLAMPS = {
  turn: {
    skl3: { fit: ['round'], name: () => L('Trojčeľusťové skľučovadlo', 'Three-jaw chuck') },
    skl4: { fit: ['prism', 'round'], name: () => L('Štvorčeľusťové skľučovadlo', 'Four-jaw chuck') },
    kleste: { fit: ['round'], maxD: 25, name: () => L('Klieštiny', 'Collet') },
    hroty: {
      fit: ['long'],
      name: () => L('Medzi hroty s unášačom / skľučovadlo + koník', 'Between centres / chuck and tailstock'),
    },
  },
  mill: {
    zverak: { fit: ['prism'], name: () => L('Strojný zverák', 'Machine vice') },
    upinky: { fit: ['sheet', 'prism'], name: () => L('Upínky na stôl', 'Strap clamps on the table') },
    delic: { fit: ['round'], name: () => L('Deliaci prístroj', 'Dividing head') },
    prizma: { fit: ['round', 'long'], name: () => L('Prizmy s upínkami', 'V-blocks with clamps') },
  },
  drill: {
    zverak: { fit: ['prism', 'sheet'], name: () => L('Strojný zverák', 'Machine vice') },
    prizma: { fit: ['round', 'long'], name: () => L('Prizma', 'V-block') },
    upinky: { fit: ['sheet'], name: () => L('Upínky a podložky', 'Clamps and packers') },
  },
  grind: {
    magnet: { fit: ['prism', 'sheet'], name: () => L('Magnetická upínacia doska', 'Magnetic chuck') },
    hroty: { fit: ['round', 'long'], name: () => L('Medzi hroty', 'Between centres') },
  },
};
CLAMPS.cncmill = CLAMPS.mill;
CLAMPS.shape = CLAMPS.mill;
CLAMPS.saw = { zverak: { fit: ['round', 'prism', 'long'], name: () => L('Zverák píly', 'Saw vice') } };
export const clampsFor = (machine) => CLAMPS[machineKind(machine)] || null;
export const SHAPES = () => ({
  round: L('kruhová tyč', 'round bar'),
  prism: L('hranol', 'block'),
  sheet: L('plech / doska', 'sheet / plate'),
  long: L('dlhá štíhla tyč (L/D > 4)', 'long slender bar (L/D > 4)'),
});
export function clampFits(machine, clamp, shape, D = 0) {
  const c = clampsFor(machine)?.[clamp];
  if (!c) return false;
  if (c.maxD && D > c.maxD) return false;
  return c.fit.includes(shape);
}

// rezné podmienky: otáčky musia zodpovedať vc pre materiál a nástroj (±15 % od rozsahu)
export function checkSpeed({ mat = 'steel', tool = 'hss', D, n }) {
  const [lo, hi] = (VC[mat] || VC.steel)[tool] || VC.steel.hss;
  if (!(D > 0) || !(n > 0)) return { ok: false, lo: 0, hi: 0 };
  const nLo = nFromVc(lo, D),
    nHi = nFromVc(hi, D);
  return { ok: n >= nLo * 0.85 && n <= nHi * 1.15, lo: nLo, hi: nHi };
}

// celkové hodnotenie plánu v bodoch 0 – 100
// plan = { order: [...], shape, clamp, mat, tool, D, n }
export function scorePlan(machine, plan) {
  const req = recommendedOrder(machine);
  const ord = checkOrder(machine, plan.order || []);
  const missing = req.filter((o) => !(plan.order || []).includes(o)).length;
  const items = [];
  const orderPts = ord.total ? (ord.ok / ord.total) * 50 : (plan.order || []).length ? 50 : 0;
  items.push({ key: 'order', pts: orderPts, max: 50 });
  const cover = Math.max(0, 15 - missing * 3);
  items.push({ key: 'cover', pts: (plan.order || []).length ? cover : 0, max: 15 });
  const cl = clampsFor(machine);
  if (cl) items.push({ key: 'clamp', pts: clampFits(machine, plan.clamp, plan.shape, plan.D) ? 15 : 0, max: 15 });
  if (CUTTING.has(machineKind(machine))) items.push({ key: 'speed', pts: checkSpeed(plan).ok ? 20 : 0, max: 20 });
  const max = items.reduce((s, i) => s + i.max, 0),
    pts = items.reduce((s, i) => s + i.pts, 0);
  return { pct: max ? (pts / max) * 100 : 0, items, bad: ord.bad, missing };
}
