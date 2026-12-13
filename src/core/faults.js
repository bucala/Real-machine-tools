// Režim porúch a diagnostiky: zadávateľ zvolí skrytú poruchu, používateľ z príznakov a meraní určí príčinu
// a nápravu. Každé meranie stojí čas. Čisté funkcie – testované v tests/workshop.test.js.
import { L } from './i18n';
import { SPINDLE, machineKind } from './machineKinds';

const ALL = ['turn', 'mill', 'cncmill', 'drill', 'shape', 'grind', 'saw', 'form', 'weld', 'edm', 'laser', 'cmm'];
const MOTOR = ['turn', 'mill', 'cncmill', 'drill', 'shape', 'grind', 'saw', 'form', 'laser'];

// diagnostické úkony: čas v minútach, druhy strojov a normálny výsledok
export const TESTS = {
  listen: {
    kinds: [...SPINDLE, 'form', 'laser', 'edm'],
    min: 2,
    label: () => L('Počúvať chod stroja naprázdno', 'Listen to the machine running idle'),
    normal: () => L('rovnomerný chod bez rušivých zvukov', 'smooth running, no unusual noise'),
  },
  temp: {
    kinds: [...SPINDLE],
    min: 10,
    label: () => L('Teplota ložísk vretena po 10 min chodu', 'Spindle bearing temperature after 10 min'),
    normal: () => '38 °C',
  },
  vib: {
    kinds: [...SPINDLE],
    min: 5,
    label: () => L('Vibrácie vretena (rýchlosť RMS)', 'Spindle vibration (velocity RMS)'),
    normal: () => '1,2 mm/s',
  },
  rpm: {
    kinds: [...SPINDLE],
    min: 4,
    label: () => L('Otáčky stroboskopom naprázdno a pri zábere', 'Speed by stroboscope idle and under load'),
    normal: () => L('zhodné s nastavenými (−2 % pri zábere)', 'matches the setting (−2 % under load)'),
  },
  current: {
    kinds: MOTOR,
    min: 5,
    label: () => L('Prúd motora kliešťovým ampérmetrom', 'Motor current with a clamp meter'),
    normal: () => L('súmerný vo všetkých fázach, 4,1 A', 'balanced in all phases, 4.1 A'),
  },
  phases: {
    kinds: ALL,
    min: 6,
    label: () =>
      L('Napätie fáz na svorkovnici (len oprávnená osoba)', 'Phase voltage at the terminals (qualified person only)'),
    normal: () => 'L1–L2 400 V · L2–L3 400 V · L3–L1 400 V',
  },
  breakers: {
    kinds: ALL,
    min: 3,
    label: () => L('Ističe a poistky v rozvádzači', 'Circuit breakers and fuses in the cabinet'),
    normal: () => L('všetky zapnuté, poistky celé', 'all on, fuses intact'),
  },
  backlash: {
    kinds: ['turn', 'mill', 'cncmill', 'shape'],
    min: 8,
    label: () =>
      L('Vôľa osi číselníkovým odchýlkomerom pri reverzácii', 'Axis backlash with a dial indicator on reversal'),
    normal: () => '0,02 mm',
  },
  runout: {
    kinds: ['turn', 'grind', 'drill', 'mill'],
    min: 6,
    label: () => L('Hádzanie upínača / vretena odchýlkomerom', 'Chuck / spindle runout with a dial indicator'),
    normal: () => '0,01 mm',
  },
  lube: {
    kinds: ['turn', 'mill', 'cncmill', 'shape', 'grind', 'form'],
    min: 3,
    label: () => L('Tlak a hladina centrálneho mazania', 'Central lubrication pressure and level'),
    normal: () => L('2,5 bar, hladina v norme', '2.5 bar, level OK'),
  },
  coolant: {
    kinds: ['turn', 'mill', 'cncmill', 'drill', 'grind', 'saw'],
    min: 3,
    label: () => L('Hladina a prietok chladiva, sitko čerpadla', 'Coolant level and flow, pump strainer'),
    normal: () => L('hladina v norme, prúd 6 l/min', 'level OK, flow 6 l/min'),
  },
  interlock: {
    kinds: ['cncmill', 'edm', 'laser', 'form', 'cmm', 'turn', 'grind'],
    min: 5,
    label: () => L('Bezpečnostný okruh a spínače krytov', 'Safety circuit and guard switches'),
    normal: () => L('okruh uzavretý, spínače spínajú', 'circuit closed, switches operate'),
  },
  hydraulic: {
    kinds: ['form'],
    min: 5,
    label: () => L('Tlak hydrauliky a hladina oleja', 'Hydraulic pressure and oil level'),
    normal: () => L('180 bar, hladina v norme', '180 bar, level OK'),
  },
  gas: {
    kinds: ['weld', 'laser'],
    min: 3,
    label: () => L('Prietok ochranného / rezného plynu', 'Shielding / assist gas flow'),
    normal: () => '12 l/min',
  },
  wire: {
    kinds: ['weld', 'edm'],
    min: 4,
    label: () => L('Podávanie drôtu (kladky, bovden, napnutie)', 'Wire feed (rollers, liner, tension)'),
    normal: () => L('rovnomerné, bez preklzu', 'even, no slipping'),
  },
  dielectric: {
    kinds: ['edm'],
    min: 5,
    label: () => L('Vodivosť a čistota dielektrika, filtre', 'Dielectric conductivity and cleanliness, filters'),
    normal: () => L('8 µS/cm, filter čistý', '8 µS/cm, filter clean'),
  },
  air: {
    kinds: ['cncmill', 'laser', 'cmm', 'edm'],
    min: 3,
    label: () => L('Tlak stlačeného vzduchu', 'Compressed air pressure'),
    normal: () => '6,0 bar',
  },
};

export const REMEDIES = {
  bearing: () =>
    L('Vymeniť ložiská vretena a skontrolovať mazanie', 'Replace the spindle bearings and check lubrication'),
  belt: () => L('Napnúť alebo vymeniť klinové remene', 'Tension or replace the V-belts'),
  backlash: () => L('Dostaviť maticu skrutky a klinovú lištu', 'Adjust the leadscrew nut and the gib'),
  lube: () => L('Doplniť mazací olej, vyčistiť filter, odvzdušniť', 'Top up the way oil, clean the filter, bleed'),
  coolant: () => L('Doplniť chladivo a vyčistiť sitko čerpadla', 'Top up the coolant and clean the pump strainer'),
  phase: () =>
    L(
      'Odstaviť stroj, nechať elektrikára vymeniť poistku a nájsť príčinu',
      'Shut down, let an electrician replace the fuse and find the cause',
    ),
  interlock: () => L('Nastaviť alebo vymeniť bezpečnostný spínač krytu', 'Adjust or replace the guard safety switch'),
  runout: () => L('Vyčistiť a prebrúsiť čeľuste / upínač', 'Clean and regrind the jaws / holder'),
  hydraulic: () =>
    L('Doplniť olej, vymeniť filter, skontrolovať čerpadlo', 'Top up oil, replace the filter, check the pump'),
  gas: () => L('Skontrolovať fľašu, redukčný ventil a hadicu', 'Check the bottle, regulator and hose'),
  wire: () => L('Vymeniť bovden, nastaviť prítlak kladiek', 'Replace the liner, set the roller pressure'),
  dielectric: () => L('Vymeniť filter a ionexovú náplň', 'Replace the filter and the resin'),
  air: () => L('Nájsť únik a nastaviť regulátor kompresora', 'Find the leak and set the compressor regulator'),
};

// poruchy: príznak na začiatku, odlišné výsledky úkonov a správna náprava
export const FAULTS = {
  bearing: {
    kinds: [...SPINDLE],
    name: () => L('Poškodené ložisko vretena', 'Damaged spindle bearing'),
    symptom: () =>
      L(
        'Vreteno pri vyšších otáčkach hučí a povrch obrobku má jemné stopy.',
        'The spindle hums at higher speeds and the surface shows fine marks.',
      ),
    abn: {
      listen: () =>
        L('hučanie a periodické škrípanie z vretenníka', 'humming and periodic grinding from the headstock'),
      temp: () => '78 °C',
      vib: () => '7,5 mm/s',
    },
  },
  belt: {
    kinds: ['turn', 'mill', 'drill', 'shape', 'grind', 'saw'],
    name: () => L('Prekĺzajúci klinový remeň', 'Slipping V-belt'),
    symptom: () =>
      L(
        'Pri zábere klesajú otáčky a pri rozbehu je počuť pískanie.',
        'Speed drops in the cut and a squeal is heard on start-up.',
      ),
    abn: {
      listen: () => L('pískanie pri rozbehu', 'squeal on start-up'),
      rpm: () => L('naprázdno zhodné, pri zábere −18 %', 'idle matches, −18 % under load'),
      current: () => L('pri zábere nižší, ako zodpovedá zaťaženiu', 'lower than the load suggests'),
    },
  },
  backlash: {
    kinds: ['turn', 'mill', 'cncmill', 'shape'],
    name: () => L('Vôľa v matici skrutky / klinovej lište', 'Backlash in the leadscrew nut / gib'),
    symptom: () =>
      L('Rozmery kolíšu podľa smeru, z ktorého sa nastavuje.', 'Dimensions vary with the approach direction.'),
    abn: { backlash: () => '0,18 mm', vib: () => '2,4 mm/s' },
  },
  lube: {
    kinds: ['turn', 'mill', 'cncmill', 'shape', 'grind', 'form'],
    name: () => L('Nefunkčné centrálne mazanie', 'Central lubrication failure'),
    symptom: () =>
      L('Kontrolka mazania bliká a vedenia sú na pohľad suché.', 'The lubrication lamp flashes and the ways look dry.'),
    abn: { lube: () => L('0,2 bar, hladina pod minimom', '0.2 bar, level below minimum'), backlash: () => '0,04 mm' },
  },
  coolant: {
    kinds: ['turn', 'mill', 'cncmill', 'drill', 'grind', 'saw'],
    name: () => L('Upchaté sitko / málo chladiva', 'Clogged strainer / low coolant'),
    symptom: () =>
      L(
        'Z dýzy tečie chladivo len slabo, nástroj sa prehrieva.',
        'Only a trickle of coolant from the nozzle, the tool overheats.',
      ),
    abn: {
      coolant: () =>
        L('hladina nízka, prúd 0,5 l/min, sitko zanesené trieskami', 'level low, 0.5 l/min, strainer full of chips'),
    },
  },
  phase: {
    kinds: MOTOR,
    name: () => L('Výpadok fázy (prepálená poistka)', 'Phase loss (blown fuse)'),
    symptom: () =>
      L(
        'Motor bzučí, nerozbehne sa a istič po chvíli vypadne.',
        'The motor hums, does not start and the breaker trips after a while.',
      ),
    abn: {
      listen: () => L('hlboké bzučanie bez rozbehu', 'deep hum, no start'),
      current: () => L('L1 a L2 vysoký, L3 nulový', 'L1 and L2 high, L3 zero'),
      phases: () => 'L1–L2 400 V · L2–L3 0 V · L3–L1 0 V',
      breakers: () => L('poistka F3 prepálená', 'fuse F3 blown'),
    },
  },
  interlock: {
    kinds: ['cncmill', 'edm', 'laser', 'form', 'cmm', 'turn', 'grind'],
    name: () => L('Chybný bezpečnostný spínač krytu', 'Faulty guard safety switch'),
    symptom: () =>
      L(
        'Stroj sa nedá spustiť – hlási otvorený kryt, hoci je zatvorený.',
        'The machine will not start – it reports an open guard although it is closed.',
      ),
    abn: { interlock: () => L('okruh rozpojený na spínači krytu S2', 'circuit open at guard switch S2') },
  },
  runout: {
    kinds: ['turn', 'grind', 'drill', 'mill'],
    name: () => L('Opotrebený alebo znečistený upínač', 'Worn or dirty work holder'),
    symptom: () => L('Obrobok hádže a priemer vychádza oválny.', 'The workpiece runs out and the diameter is oval.'),
    abn: { runout: () => '0,12 mm', vib: () => '2,1 mm/s' },
  },
  hydraulic: {
    kinds: ['form'],
    name: () => L('Nízky tlak hydrauliky', 'Low hydraulic pressure'),
    symptom: () =>
      L(
        'Stroj nedosiahne predpísanú silu, pohyb je pomalý.',
        'The machine does not reach the set force, motion is slow.',
      ),
    abn: {
      hydraulic: () => L('80 bar, hladina pod minimom, olej spenený', '80 bar, level below minimum, foamy oil'),
      listen: () => L('kavitácia čerpadla (hrkotanie)', 'pump cavitation (rattling)'),
    },
  },
  gas: {
    kinds: ['weld', 'laser'],
    name: () => L('Nedostatočný prietok plynu', 'Insufficient gas flow'),
    symptom: () => L('Zvar je pórovitý / rez má okuje a otrep.', 'The weld is porous / the cut has dross.'),
    abn: { gas: () => L('3 l/min, fľaša takmer prázdna', '3 l/min, bottle nearly empty') },
  },
  wire: {
    kinds: ['weld', 'edm'],
    name: () => L('Zasekávanie drôtu', 'Wire feed jamming'),
    symptom: () =>
      L('Oblúk / výboj preskakuje a drôt sa trhane posúva.', 'The arc / spark is unstable and the wire feeds jerkily.'),
    abn: { wire: () => L('preklz kladiek, bovden zanesený', 'rollers slip, liner clogged') },
  },
  dielectric: {
    kinds: ['edm'],
    name: () => L('Znečistené dielektrikum', 'Contaminated dielectric'),
    symptom: () =>
      L('Výboje sú nestabilné, časté skraty a pomalý úber.', 'Unstable sparks, frequent short circuits, slow removal.'),
    abn: { dielectric: () => L('45 µS/cm, filter zanesený', '45 µS/cm, filter clogged') },
  },
  air: {
    kinds: ['cncmill', 'laser', 'cmm'],
    name: () => L('Nízky tlak vzduchu', 'Low air pressure'),
    symptom: () =>
      L(
        'Výmena nástroja / vzduchové ložiská hlásia poruchu tlaku.',
        'Tool change / air bearings report a pressure fault.',
      ),
    abn: { air: () => '3,2 bar', listen: () => L('syčanie pri prípojke', 'hissing at the connection') },
  },
};

export const faultsFor = (machine) => {
  const k = machineKind(machine);
  return Object.keys(FAULTS).filter((f) => FAULTS[f].kinds.includes(k));
};
export const testsFor = (machine) => {
  const k = machineKind(machine);
  return Object.keys(TESTS).filter((t) => TESTS[t].kinds.includes(k));
};
// výsledok úkonu pri skrytej poruche
export function runTest(fault, test) {
  const f = FAULTS[fault],
    t = TESTS[test];
  if (!t) return null;
  const a = f && f.abn[test];
  return { text: a ? a() : t.normal(), abnormal: !!a, min: t.min };
}
// náhodná porucha pre samostatný nácvik (deterministická pri zadanom seed)
export function pickFault(machine, seed = Math.random()) {
  const list = faultsFor(machine);
  return list.length ? list[Math.floor(Math.abs(seed) * list.length) % list.length] : null;
}
// hodnotenie: správna príčina 60 b., náprava 20 b., hospodárnosť meraní 20 b. (do 3 úkonov plný počet)
export function scoreDiagnosis({ fault, guess, remedy, tests = [] }) {
  const cause = guess === fault,
    fix = remedy === fault;
  const extra = Math.max(0, tests.length - 3);
  const eff = cause ? Math.max(0, 20 - extra * 5) : 0;
  const minutes = tests.reduce((s, t) => s + (TESTS[t]?.min || 0), 0);
  return { cause, fix, pts: (cause ? 60 : 0) + (fix ? 20 : 0) + eff, minutes };
}
