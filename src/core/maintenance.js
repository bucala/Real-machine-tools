// Údržba stroja: denné a týždenné úkony podľa druhu stroja. Stav sa ukladá v prehliadači (localStorage);
// zanedbaná údržba zrýchli opotrebenie nástroja (core/process.js) a hlási sa v protokole.
import { L } from './i18n';
import { machineKind } from './machineKinds';

const DAY = 24 * 3600 * 1000;
// days = interval v dňoch: 1 = denne, 7 = týždenne
const ITEMS = {
  lube: {
    kinds: ['turn', 'mill', 'cncmill', 'shape', 'grind', 'drill', 'form'],
    days: 1,
    label: () =>
      L('Premazať vedenia / skontrolovať centrálne mazanie', 'Lubricate the ways / check central lubrication'),
  },
  oil: {
    kinds: ['turn', 'mill', 'drill', 'shape', 'saw'],
    days: 7,
    label: () => L('Hladina oleja v prevodovke (priezor)', 'Gearbox oil level (sight glass)'),
  },
  coolant: {
    kinds: ['turn', 'mill', 'cncmill', 'drill', 'grind', 'saw'],
    days: 1,
    label: () =>
      L(
        'Hladina a koncentrácia chladiva (refraktometer 5 – 8 %)',
        'Coolant level and concentration (refractometer 5 – 8 %)',
      ),
  },
  chips: {
    kinds: ['turn', 'mill', 'cncmill', 'drill', 'shape', 'saw', 'grind'],
    days: 1,
    label: () =>
      L(
        'Odstrániť triesky háčikom a kefou (nie rukou, nie stlačeným vzduchom)',
        'Remove chips with a hook and brush (not by hand, not with compressed air)',
      ),
  },
  guards: {
    kinds: ['turn', 'mill', 'cncmill', 'drill', 'shape', 'grind', 'saw', 'form', 'laser', 'edm', 'cmm'],
    days: 1,
    label: () => L('Kryty, CENTRAL STOP a bezpečnostné spínače', 'Guards, emergency stop and safety switches'),
  },
  belts: {
    kinds: ['turn', 'mill', 'drill', 'grind', 'saw', 'shape'],
    days: 7,
    label: () => L('Napnutie a stav remeňov', 'Belt tension and condition'),
  },
  wheel: {
    kinds: ['grind'],
    days: 1,
    label: () =>
      L('Skúška zvukom a stav kotúča, medzera opierky ≤ 3 mm', 'Wheel ring test and condition, rest gap ≤ 3 mm'),
  },
  blade: { kinds: ['saw'], days: 1, label: () => L('Stav a napnutie pílového listu', 'Blade condition and tension') },
  hydr: {
    kinds: ['form'],
    days: 1,
    label: () => L('Hladina hydraulického oleja a tesnosť hadíc', 'Hydraulic oil level and hose leaks'),
  },
  tools: {
    kinds: ['form'],
    days: 7,
    label: () => L('Opotrebenie nástrojov (nože, razníky, matrice)', 'Tool wear (blades, punches, dies)'),
  },
  gas: {
    kinds: ['weld', 'laser'],
    days: 1,
    label: () =>
      L('Tlak plynu, tesnosť hadíc a stav horáka / dýzy', 'Gas pressure, hose leaks and torch / nozzle condition'),
  },
  cables: {
    kinds: ['weld'],
    days: 1,
    label: () => L('Káble, kliešte a zemniaca svorka bez poškodenia', 'Cables, holder and earth clamp undamaged'),
  },
  liner: {
    kinds: ['weld'],
    days: 7,
    label: () => L('Vyčistiť bovden a kladky podávača', 'Clean the liner and the feed rollers'),
  },
  diel: {
    kinds: ['edm'],
    days: 1,
    label: () => L('Hladina, vodivosť a filtre dielektrika', 'Dielectric level, conductivity and filters'),
  },
  optics: {
    kinds: ['laser'],
    days: 1,
    label: () => L('Ochranné sklo a dýza rezacej hlavy', 'Protective window and nozzle of the cutting head'),
  },
  air: {
    kinds: ['cncmill', 'laser', 'cmm'],
    days: 1,
    label: () => L('Tlak a odvodnenie stlačeného vzduchu', 'Compressed air pressure and drain'),
  },
  clean: {
    kinds: ['cmm'],
    days: 1,
    label: () => L('Očistiť granitovú dosku a vedenia liehom', 'Clean the granite plate and guideways with alcohol'),
  },
  temp: { kinds: ['cmm'], days: 1, label: () => L('Teplota miestnosti 20 ± 1 °C', 'Room temperature 20 ± 1 °C') },
};
export const maintItems = (machine) => {
  const k = machineKind(machine);
  return Object.keys(ITEMS)
    .filter((i) => ITEMS[i].kinds.includes(k))
    .map((id) => ({ id, days: ITEMS[id].days, label: ITEMS[id].label }));
};
const KEY = 'rmt-maint';
const readAll = () => {
  try {
    return JSON.parse(localStorage.getItem(KEY) || '{}') || {};
  } catch {
    return {};
  }
};
export function maintState(machine) {
  return readAll()[machine] || {};
}
export function markDone(machine, id, now = Date.now()) {
  const all = readAll();
  all[machine] = { ...(all[machine] || {}), [id]: now };
  try {
    localStorage.setItem(KEY, JSON.stringify(all));
  } catch {
    /* bez uloženia */
  }
  return all[machine];
}
export const isDue = (item, done, now = Date.now()) => !done || now - done > item.days * DAY;
export function overdue(machine, state = maintState(machine), now = Date.now()) {
  return maintItems(machine).filter((i) => isDue(i, state[i.id], now));
}
