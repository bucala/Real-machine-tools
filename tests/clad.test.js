import { describe, expect, it } from 'vitest';
import {
  CLAD,
  PARTS,
  bead,
  cladChecks,
  collides,
  createClad,
  defaults,
  feClass,
  layerTime,
  tableRpm,
  wireTemp,
} from '../src/machines/precision/cladProcess';

const ready = (part = 'ventil', params = {}) => {
  const m = createClad(params);
  m.setPower(true);
  m.setGas(true);
  m.setCool(true);
  m.load(part);
  m.home();
  for (let i = 0; i < 400 && m.S.phase === 'home'; i++) m.advance(0.05);
  m.setGate(true);
  m.preheat(true);
  for (let i = 0; i < 1000 && m.S.heating; i++) m.advance(0.05);
  return m;
};
const run = (m, ts = 600, until = () => m.S.phase === 'done') => {
  for (let i = 0; i < 60000 && !until() && !m.S.alarm; i++) m.advance(0.05, ts);
  return m;
};

describe('húsenica návaru', () => {
  it('východiskové parametre dávajú vrstvu okolo 3 mm s nízkym zriedením', () => {
    const b = bead(defaults());
    expect(b.h).toBeGreaterThan(2.8);
    expect(b.h).toBeLessThan(3.3);
    expect(b.hmin).toBeGreaterThan(2.5);
    expect(b.dil).toBeGreaterThan(0.04);
    expect(b.dil).toBeLessThan(0.1);
    expect(b.rate).toBeGreaterThan(2);
    expect(b.rate).toBeLessThan(3);
    expect(b.bad).toHaveLength(0);
    expect(wireTemp(defaults())).toBe(400);
    expect(feClass(b.fe)).toBe('FE 10');
  });
  it('objem návaru sedí s podaným drôtom', () => {
    const p = { ...defaults(), wf: 3, v: 250, step: 4 };
    expect(bead(p).h * p.step * p.v).toBeCloseTo((Math.PI * CLAD.wireD ** 2 * 3000) / 4, 6);
  });
  it('viac prúdu zvyšuje zriedenie, druhá vrstva ho rozhodne zníži', () => {
    const d = defaults();
    expect(bead({ ...d, I: 300 }).dil).toBeGreaterThan(bead(d).dil * 1.4);
    expect(bead(d, 250).dil).toBeGreaterThan(bead(d).dil);
    expect(bead(d, 150, bead(d).fe).fe).toBeLessThan(2);
  });
  it('chybné nastavenia dajú zodpovedajúce chyby', () => {
    const d = defaults();
    expect(bead({ ...d, I: 150 }).bad).toContain('lof');
    expect(bead({ ...d, ih: 0 }).bad).toContain('lof');
    expect(bead({ ...d, gas: 5 }).bad).toContain('por');
    expect(bead({ ...d, gas: 24 }).bad).toContain('por');
    expect(bead(d, 20).bad).toContain('crack');
    expect(bead({ ...d, ih: 160 }).bad).toContain('wire');
    expect(bead({ ...d, step: 9 }).bad).toContain('wave');
  });
});

describe('kolízie', () => {
  it('horák voľne prejde osou otvoru, vedľa narazí', () => {
    expect(collides('ventil', CLAD.reach, 340, 'bore')).toBeNull();
    expect(collides('ventil', 72, 340, 'bore')).toBeNull();
    expect(collides('ventil', 80, 340, 'bore')).toBe('part');
    expect(collides('ventil', 160, 500, 'bore')).toBe('part');
    expect(collides('ventil', 160, 600, 'bore')).toBeNull();
    expect(collides('priruba', 100, 143, 'face')).toBeNull();
    expect(collides('priruba', 100, 130, 'face')).toBe('part');
    expect(collides(null, 0, -1, 'face')).toBe('table');
  });
  it('programová dráha je pri všetkých dieloch bez kolízie', () => {
    for (const part of Object.keys(PARTS)) {
      const m = ready(part, { layers: 3 });
      m.start();
      run(m, 3000);
      expect(m.S.alarm, part).toBeNull();
      expect(m.S.phase, part).toBe('done');
      expect(m.S.report.layers).toBe(3);
    }
  });
  it('ukážka kolízie skončí nárazom do príruby a Reset horák uvoľní', () => {
    const m = ready('ventil');
    m.crash();
    for (let i = 0; i < 2000 && !m.S.alarm; i++) m.advance(0.05);
    expect(m.S.alarm).toBe('collision');
    m.reset();
    expect(m.S.alarm).toBeNull();
    expect(collides('ventil', m.S.q.x, m.S.q.z, 'bore')).toBeNull();
  });
});

describe('priebeh navárania', () => {
  it('bez prípravy sa oblúk nezapáli a stroj povie, čo chýba', () => {
    const m = createClad();
    m.load('ventil');
    const order = [
      ['power', () => m.setPower(true)],
      ['gas', () => m.setGas(true)],
      ['cool', () => m.setCool(true)],
      [
        'home',
        () => {
          m.home();
          for (let i = 0; i < 400; i++) m.advance(0.05);
        },
      ],
      ['gate', () => m.setGate(true)],
    ];
    for (const [k, fix] of order) {
      expect(m.start()).toBe(k);
      expect(m.S.phase).not.toBe('run');
      fix();
    }
    expect(m.start()).toBeNull();
    expect(m.S.phase).toBe('run');
  });
  it('ventil: jedna vrstva prejde kontrolou a čas súhlasí s výpočtom', () => {
    const m = ready('ventil');
    m.start();
    run(m);
    const r = m.S.report;
    expect(r.ok).toBe(true);
    expect(r.time).toBeCloseTo(layerTime(PARTS.ventil.op, m.p), -1);
    expect(cladChecks.ventil({ report: r, T: m.S.T }).every((c) => c.ok)).toBe(true);
    // počet otáčok = výška zóny / krok
    const turns = m.S.samples.at(-1).a / (2 * Math.PI);
    expect(turns).toBeCloseTo(160 / 5, 1);
  });
  it('dve vrstvy dosiahnu FE 5 a hrúbku aspoň 5 mm', () => {
    const m = ready('ventil', { layers: 2 });
    m.start();
    run(m);
    expect(m.S.report.cls).toBe('FE 5');
    expect(cladChecks.dve({ report: m.S.report, T: m.S.T }).every((c) => c.ok)).toBe(true);
  });
  it('príruba: stôl s rastúcim polomerom spomaľuje a medzivrstvová teplota sa dodrží', () => {
    const o = PARTS.priruba.op,
      p = defaults();
    expect(tableRpm(o, p, 100)).toBeLessThan(tableRpm(o, p, 0) / 2);
    const m = ready('priruba', { layers: 2 });
    m.start();
    run(m, 300, () => m.S.layer === 1 && m.S.sub === 'weld');
    expect(m.S.T).toBeLessThanOrEqual(m.p.inter + 0.5);
    run(m, 600);
    expect(cladChecks.priruba({ report: m.S.report, T: m.S.T }).every((c) => c.ok)).toBe(true);
  });
  it('otvorený záves zhasne oblúk, po Resete naváranie pokračuje', () => {
    const m = ready('ventil');
    m.start();
    run(m, 60, () => m.S.samples.length > 200);
    m.setGate(false);
    expect(m.S.arc).toBe(false);
    expect(m.S.alarm).toBe('gate');
    const n = m.S.samples.length;
    m.reset();
    expect(m.start()).toBe('gate');
    m.setGate(true);
    expect(m.start()).toBeNull();
    run(m);
    expect(m.S.samples.length).toBeGreaterThan(n);
    expect(m.S.report.defects.map(([k]) => k)).toContain('crater');
  });
  it('riadené zastavenie nezanechá kráter a pokračuje od rovnakého miesta', () => {
    const m = ready('ventil');
    m.start();
    run(m, 60, () => m.S.samples.length > 200);
    const s = m.S.s;
    m.hold();
    expect(m.S.phase).toBe('hold');
    m.start();
    expect(m.S.s).toBe(s);
    run(m);
    expect(m.S.report.defects).toHaveLength(0);
  });
  it('bez predohrevu hrozia trhliny', () => {
    const m = ready('ventil', { pre: 20 });
    m.start();
    run(m);
    expect(m.S.report.ok).toBe(false);
    expect(m.S.report.defects.map(([k]) => k)).toContain('crack');
  });
});
