import { describe, expect, it } from 'vitest';
import {
  PRISMO,
  ballRadius,
  cmmChecks,
  createCmm,
  evaluate,
  fitCircle,
  fitPlane,
  fitSphere,
  gearNominal,
  makePart,
  pcNeed,
} from '../src/machines/precision/cmmProcess';

const runUntilDone = (p, max = 4000) => {
  for (let i = 0; i < max && (p.S.phase === 'run' || p.S.phase === 'home'); i++) p.advance(0.05, 4);
  return p.S.phase;
};
const ready = () => {
  const p = createCmm();
  p.power(true);
  p.setAir(PRISMO.air);
  p.home();
  runUntilDone(p);
  return p;
};

describe('fity CALYPSO (najmenšie štvorce)', () => {
  it('kružnica: stred, priemer a kruhovitosť', () => {
    const pts = Array.from({ length: 12 }, (_, i) => {
      const a = (i / 12) * 2 * Math.PI,
        r = 15 + 0.002 * Math.cos(2 * a);
      return [100 + r * Math.cos(a), 50 + r * Math.sin(a)];
    });
    const c = fitCircle(pts);
    expect(c.cx).toBeCloseTo(100, 6);
    expect(c.cy).toBeCloseTo(50, 6);
    expect(c.d).toBeCloseTo(30, 5);
    expect(c.form).toBeCloseTo(0.004, 4);
  });
  it('rovina a guľa', () => {
    const pl = fitPlane([
      [0, 0, 10],
      [100, 0, 10.01],
      [0, 100, 10],
      [100, 100, 10.01],
      [50, 50, 10.005],
    ]);
    expect(pl.form).toBeLessThan(1e-6);
    const R = 15,
      pts = [
        [0, 0, R],
        [R, 0, 0],
        [-R, 0, 0],
        [0, R, 0],
        [0, -R, 0],
        [R * 0.6, R * 0.8, 0],
      ].map(([x, y, z]) => [x + 5, y - 3, z + 100]);
    const s = fitSphere(pts);
    expect(s.c[0]).toBeCloseTo(5, 6);
    expect(s.c[2]).toBeCloseTo(100, 6);
    expect(s.r).toBeCloseTo(15, 6);
  });
  it('polomer stredu guľôčky v medzere ozubenia leží medzi pätou a hlavou zuba', () => {
    const r = ballRadius(24, 2.5, 20, 3);
    expect(r).toBeGreaterThan((2.5 * 24) / 2 - 2.5 * 1.25);
    expect(r).toBeLessThan((2.5 * 24) / 2 + 2.5);
    expect(gearNominal().mdk).toBeCloseTo(2 * r + 3, 9);
  });
});

describe('ZEISS PRISMO – postup merania', () => {
  it('bez napájania, vzduchu a referencovania sa nemeria', () => {
    const p = createCmm();
    expect(p.run('kalibracia')).toBe('power');
    p.power(true);
    expect(p.home()).toBe('air');
    p.setAir(PRISMO.air);
    expect(p.run('kalibracia')).toBe('home');
  });
  it('kalibrácia snímača na referenčnej guli zistí ofset a efektívny polomer guľôčky', () => {
    const p = ready();
    expect(p.S.homed).toBe(true);
    expect(p.run('kalibracia')).toBe(null);
    expect(runUntilDone(p)).toBe('done');
    p.S.cal.off.forEach((v, i) => expect(Math.abs(v - p.stylusTrue.off[i])).toBeLessThan(0.002));
    expect(Math.abs(p.S.cal.r - p.stylusTrue.r)).toBeLessThan(0.001);
    expect(p.S.results.map((r) => r.id)).toEqual(['S.d', 'S.f']);
    expect(p.S.results.every((r) => r.ok)).toBe(true);
    expect(cmmChecks.kalibracia({ homed: true, cal: p.S.cal, reports: p.S.reports }).every((c) => c.ok)).toBe(true);
  });
  it('skúšobné teleso: bez kalibrácie a vyrovnania sa plán nespustí, potom 6 znakov a B2 mimo tolerancie', () => {
    const p = ready();
    p.load('teleso');
    expect(p.run('teleso')).toBe('cal');
    p.run('kalibracia');
    runUntilDone(p);
    expect(p.run('teleso')).toBe('align');
    expect(p.run('vyrovnanie')).toBe(null);
    runUntilDone(p);
    expect(p.S.align).toBeTruthy();
    // zmeraná báza zodpovedá skutočnej polohe v upínači (± 2 µm)
    const part = p.S.part;
    expect(Math.abs(p.S.align.rot - part.pose.rot)).toBeLessThan(1e-4);
    expect(p.run('teleso')).toBe(null);
    expect(runUntilDone(p)).toBe('done');
    const R = Object.fromEntries(p.S.results.map((r) => [r.id, r]));
    expect(Object.keys(R)).toHaveLength(6);
    expect(R['B1.d'].act).toBeCloseTo(30 + part.holes[0].da, 3);
    expect(R['B1.d'].ok).toBe(true);
    expect(R['B2.d'].act).toBeCloseTo(20.062, 3);
    expect(R['B2.d'].ok).toBe(false);
    expect(R.L12.act).toBeCloseTo(100, 1);
    expect(R['A.flat'].act).toBeGreaterThan(0);
    const m = { cal: p.S.cal, align: p.S.align, reports: p.S.reports, verdict: 'nok' };
    expect(cmmChecks.teleso(m).every((c) => c.ok)).toBe(true);
    expect(cmmChecks.teleso({ ...m, verdict: 'ok' }).find((c) => c.key === 'nok').ok).toBe(false);
  });
  it('teplota: bez kompenzácie je hliníková diera pri 26 °C väčšia o α · ΔT · D', () => {
    const F = { A: { form: 0.005 }, B1: { d: 30, cx: 0, cy: 0 }, B2: { d: 20, cx: 100, cy: 0 } };
    const warm = evaluate('teleso', F, { temp: 26, comp: false }).find((r) => r.id === 'B1.d');
    const comp = evaluate('teleso', F, { temp: 26, comp: true }).find((r) => r.id === 'B1.d');
    expect(warm.act - 30).toBeCloseTo(23.4e-6 * 6 * 30, 7);
    expect(comp.act).toBeCloseTo(30, 9);
  });
  it('ozubené koleso: hádzanie Fr z guľôčok v 24 medzerách a rozmer cez guľôčky', () => {
    const p = ready();
    p.run('kalibracia');
    runUntilDone(p);
    p.load('koleso');
    expect(p.run('koleso')).toBe(null);
    expect(runUntilDone(p, 20000)).toBe('done');
    const R = Object.fromEntries(p.S.results.map((r) => [r.id, r]));
    const part = makePart('koleso', 1),
      e = Math.hypot(...part.ecc);
    // hádzanie ≈ 2 × excentricita + rozptyl rozstupu
    expect(R.Fr.act).toBeGreaterThan(2 * e - 0.004);
    expect(R.Fr.act).toBeLessThan(2 * e + 0.02);
    expect(R.MdK.act).toBeCloseTo(gearNominal().mdk + 2 * part.thick, 2);
    expect(p.S.pts.Z).toHaveLength(24);
  });
  it('ručný posuv: kolízia snímača zastaví osi a vyhlási alarm', () => {
    const p = ready();
    const z0 = p.S.tip[2];
    p.jog([0, 0, -100], 0.5, (nx) => nx[2] < z0 - 60);
    expect(p.S.tip[2]).toBeCloseTo(z0 - 50, 6);
    p.jog([0, 0, -100], 0.5, (nx) => nx[2] < z0 - 60);
    expect(p.S.alarm).toBe('collision');
    expect(p.S.tip[2]).toBeCloseTo(z0 - 50, 6);
  });
});

describe('počítač pred meraním', () => {
  it('najprv počítač, potom ZEISS INSPECT', () => {
    expect(pcNeed({ pc: 'off', pcApp: false })).toBe('pc');
    expect(pcNeed({ pc: 'boot', pcApp: true })).toBe('pc');
    expect(pcNeed({ pc: 'on', pcApp: false })).toBe('app');
    expect(pcNeed({ pc: 'on', pcApp: true })).toBe(null);
  });
});

describe('meranie dielu bez prípravných plánov', () => {
  it.each(['skrina', 'teleso', 'koleso'])('%s: dotýka sa dielu, nie referenčnej gule, a vytvorí protokol', (kind) => {
    const p = ready();
    p.restoreCals();
    p.load(kind, 1);
    expect(p.measure(kind)).toBe(null);
    const kinds = new Set();
    for (let i = 0; i < 20000 && p.S.phase === 'run'; i++) {
      p.S.feat.forEach((f) => kinds.add(f.kind));
      p.advance(0.05, 4);
    }
    expect([...kinds]).toEqual([kind]);
    expect(p.S.plan).toBe(kind);
    expect(p.S.phase).toBe('done');
    expect(p.S.reports.map((r) => r.plan)).toEqual([kind]);
    // každý vzorový kus okrem kolesa má jeden známy nevyhovujúci znak
    expect(p.S.results.filter((r) => !r.ok)).toHaveLength(kind === 'koleso' ? 0 : 1);
  });
  it('prerušené vyrovnanie po Resete nepokračuje meraním a úloha kalibrácie chce novú kalibráciu', () => {
    const p = ready();
    p.restoreCals();
    p.load('teleso', 1);
    p.measure('teleso');
    p.hold();
    p.reset();
    expect(p.S.next).toBe(null);
    expect(cmmChecks.kalibracia({ homed: true, cal: p.S.cal, reports: [] }).every((c) => c.ok)).toBe(false);
  });
});
