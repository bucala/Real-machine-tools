import { describe, expect, it } from 'vitest';
import { machineKind } from '../src/core/machineKinds';
import { FAULTS, faultsFor, pickFault, runTest, scoreDiagnosis, testsFor } from '../src/core/faults';
import { checkOrder, checkSpeed, clampFits, recommendedOrder, scorePlan } from '../src/core/techPlan';
import {
  caliperScale,
  judge,
  micrometerScale,
  reading,
  readingCorrect,
  suggestInstrument,
  suitable,
} from '../src/core/gauges';
import { isDue, maintItems } from '../src/core/maintenance';
import {
  applyCustom,
  buildResult,
  customChecks,
  fromB64Url,
  reqText,
  summarize,
  toB64Url,
  toCSV,
  validateTask,
  verifyResult,
  newTask,
} from '../src/core/taskFile';
import { drillTime, lineSummary, turnTime } from '../src/core/prodLine';

describe('druhy strojov', () => {
  it('priradenie id ku druhu', () => {
    expect(machineKind('sustruh')).toBe('turn');
    expect(machineKind('hermle')).toBe('cncmill');
    expect(machineKind('agie')).toBe('edm');
    expect(machineKind('bystronic')).toBe('form');
  });
});

describe('poruchy a diagnostika', () => {
  it('každá porucha má aspoň jeden odlišný výsledok dostupného úkonu', () => {
    for (const m of ['sustruh', 'freza', 'bruska', 'lis', 'zvaranie', 'oscarmax', 'amada', 'prismo', 'pila']) {
      const tests = testsFor(m);
      for (const f of faultsFor(m))
        expect(
          tests.some((t) => runTest(f, t).abnormal),
          `${m}/${f}`,
        ).toBe(true);
    }
  });
  it('normálny stav a hodnotenie diagnózy', () => {
    expect(runTest('bearing', 'backlash').abnormal).toBe(false);
    expect(runTest('bearing', 'temp').abnormal).toBe(true);
    expect(scoreDiagnosis({ fault: 'bearing', guess: 'bearing', remedy: 'bearing', tests: ['temp', 'vib'] }).pts).toBe(
      100,
    );
    expect(scoreDiagnosis({ fault: 'bearing', guess: 'belt', remedy: 'bearing', tests: ['temp'] }).pts).toBe(20);
    const s = scoreDiagnosis({
      fault: 'belt',
      guess: 'belt',
      remedy: 'belt',
      tests: ['temp', 'vib', 'rpm', 'listen', 'current'],
    });
    expect(s.pts).toBe(90);
    expect(s.minutes).toBe(26);
    expect(faultsFor('sustruh')).toContain(pickFault('sustruh', 0.5));
    expect(Object.keys(FAULTS).length).toBeGreaterThan(10);
  });
});

describe('technologický postup', () => {
  it('odporúčané poradie spĺňa všetky pravidlá', () => {
    for (const m of [
      'sustruh',
      'freza',
      'vrtacka',
      'bruska',
      'pila',
      'lis',
      'zvaranie',
      'agie',
      'amada',
      'prismo',
      'hov',
    ]) {
      const o = recommendedOrder(m);
      const c = checkOrder(m, o);
      expect(c.bad, m).toHaveLength(0);
      expect(
        scorePlan(m, { order: o, shape: 'round', clamp: 'skl3', mat: 'steel', tool: 'hss', D: 40, n: 200 }).items.find(
          (i) => i.key === 'order',
        ).pts,
      ).toBe(50);
    }
  });
  it('chybné poradie, nevhodné upnutie a otáčky', () => {
    expect(checkOrder('sustruh', ['cist', 'hrub']).bad).toHaveLength(1);
    expect(clampFits('sustruh', 'skl3', 'round')).toBe(true);
    expect(clampFits('sustruh', 'skl3', 'prism')).toBe(false);
    expect(clampFits('sustruh', 'kleste', 'round', 40)).toBe(false);
    expect(checkSpeed({ mat: 'steel', tool: 'hss', D: 40, n: 200 }).ok).toBe(true);
    expect(checkSpeed({ mat: 'steel', tool: 'hss', D: 40, n: 1200 }).ok).toBe(false);
    const p = scorePlan('sustruh', {
      order: recommendedOrder('sustruh'),
      shape: 'round',
      clamp: 'skl3',
      mat: 'steel',
      tool: 'hss',
      D: 40,
      n: 200,
    });
    expect(p.pct).toBe(100);
  });
});

describe('meradlá', () => {
  it('voľba meradla podľa tolerancie a stupnice', () => {
    expect(suggestInstrument(0.6)).toBe('caliper');
    expect(suggestInstrument(0.1)).toBe('micrometer');
    expect(suggestInstrument(0.016)).toBe('limit');
    expect(suitable('caliper', 0.05)).toBe(false);
    expect(caliperScale(23.46)).toMatchObject({ mm: 23, vern: 23 });
    expect(micrometerScale(12.78)).toMatchObject({ mm: 12, half: true, drum: 28 });
    expect(micrometerScale(12.28)).toMatchObject({ mm: 12, half: false, drum: 28 });
  });
  it('odčítanie s rozlíšením a porovnanie s výkresom', () => {
    const r = reading(40.013, 'micrometer');
    expect(Math.round(r * 100) / 100).toBe(r);
    expect(readingCorrect(r, 40.013, 'micrometer')).toBe(true);
    expect(readingCorrect(r + 0.02, 40.013, 'micrometer')).toBe(false);
    expect(judge(39.99, { lo: 39.984, hi: 40 }, 'limit').ok).toBe(true);
    expect(judge(40.2, { lo: 39.7, hi: 40.3 }, 'caliper').ok).toBe(true);
  });
});

describe('údržba', () => {
  it('úkony podľa druhu a splatnosť', () => {
    expect(maintItems('sustruh').map((i) => i.id)).toContain('chips');
    expect(maintItems('zvaranie').map((i) => i.id)).toContain('gas');
    const it1 = maintItems('sustruh').find((i) => i.id === 'lube');
    expect(isDue(it1, null)).toBe(true);
    expect(isDue(it1, 1000, 1000 + 3600e3)).toBe(false);
    expect(isDue(it1, 1000, 1000 + 25 * 3600e3)).toBe(true);
  });
});

describe('súbory úloh a výsledkov', () => {
  const base = [
    {
      id: 'a',
      title: () => 'Čelo',
      desc: () => 'popis',
      checks: (m) => [
        { label: 'Dĺžka 100 ±0,3 mm', actual: `${m.L} mm`, ok: Math.abs(m.L - 100) <= 0.3 },
        { label: 'Čelo rovné', actual: '✓', ok: true },
      ],
    },
  ];
  it('vlastné tolerancie a vypnutie požiadavky', () => {
    expect(reqText(99.9, 100.1, 100)).toBe('100,0 ±0,1');
    expect(reqText(39.984, 40)).toBe('(39,984 – 40,000)');
    const c = customChecks(base[0].checks({ L: 100.2 }), [
      { i: 0, lo: 99.9, hi: 100.1, nom: 100 },
      { i: 1, use: false },
    ]);
    expect(c).toHaveLength(1);
    expect(c[0].label).toBe('Dĺžka 100,0 ±0,1 mm');
    expect(c[0].ok).toBe(false);
    const t = { ...newTask('sustruh', 'a'), title: 'Moja', reqs: [{ i: 0, lo: 99, hi: 101, nom: 100 }] };
    expect(validateTask(t)).toHaveLength(0);
    expect(validateTask({ ...t, reqs: [{ i: 0, lo: 2, hi: 1 }] })).toHaveLength(1);
    const task = applyCustom(base, t);
    expect(task.title()).toBe('Moja');
    expect(task.checks({ L: 100.8 })[0].ok).toBe(true);
    expect(fromB64Url(toB64Url(t))).toEqual(t);
    expect(fromB64Url('%%%')).toBe(null);
  });
  it('výsledok s kontrolným súčtom a prehľad CSV', () => {
    const r = buildResult({
      machine: 'sustruh',
      task: 'a',
      title: 'Čelo',
      user: 'Ana',
      pct: 75,
      grade: 2,
      checks: [{ label: 'x', actual: '1', ok: true }],
    });
    expect(verifyResult(r)).toBe(true);
    expect(verifyResult({ ...r, pct: 100 })).toBe(false);
    const rows = summarize([r, { ...r, user: 'Bo', pct: 100 }]);
    expect(rows.map((x) => x.valid)).toEqual([true, false]);
    const csv = toCSV(rows);
    expect(csv.split('\n')[1]).toContain('Ana');
    expect(csv).toContain('NESEDÍ');
  });
});

describe('výrobná linka', () => {
  it('časy operácií a úzke miesto', () => {
    expect(turnTime({ L: 100, D: 50, allowance: 2, ap: 1, f: 0.2, vc: 157.08 })).toBeCloseTo(1, 2);
    expect(drillTime({ depth: 20, D: 10, f: 0.1, vc: 31.416, holes: 2 })).toBeCloseTo(0.46, 2);
    const s = lineSummary(
      [
        { name: 'píla', setup: 5, cycle: 1, rate: 30 },
        { name: 'sústruh', setup: 30, cycle: 4, rate: 45 },
        { name: 'fréza', setup: 20, cycle: 2, rate: 45 },
      ],
      { batch: 10, material: 2 },
    );
    expect(s.bottle).toBe(1);
    expect(s.takt).toBe(4);
    expect(s.perHour).toBe(15);
    expect(s.leadBatch).toBe(15 + 70 + 40);
    expect(s.leadFlow).toBe(55 + 7 + 36);
    expect(s.costPc).toBeCloseTo((15 * 30) / 60 / 10 + (70 * 45) / 60 / 10 + (40 * 45) / 60 / 10 + 2, 6);
  });
});
