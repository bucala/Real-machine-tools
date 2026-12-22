import { describe, expect, it } from 'vitest';
import { interpret } from '../src/machines/cnc/gcode';
import { MODELS } from '../src/machines/cnc/kin';
import { CRASH_SAMPLE } from '../src/machines/cnc/programs';
import { createExecutor } from '../src/machines/cnc/sim';
import { defaultTools } from '../src/machines/cnc/tooling';
import { createStock } from '../src/machines/cnc/voxel';
import { PROGRAMS as AGIE, createCutF } from '../src/machines/precision/agieProcess';
import { PRISMO, createCmm } from '../src/machines/precision/cmmProcess';
import { createEdmProcess } from '../src/machines/precision/edmProcess';
import { createLaserProcess, recommend } from '../src/machines/precision/laserProcess';

// ukážky kolízií na moderných strojoch musia naozaj skončiť nárazom – a po oprave príčiny prejsť
const cnc = (text) => {
  const o54 = [0, 0, 90],
    tools = defaultTools(),
    prog = interpret(text, { o54, tools, mach: MODELS.c32 }),
    stock = createStock({ min: [-50, -40, 50], max: [50, 40, 90], res: 1 }),
    ex = createExecutor({ moves: prog.moves, tools, o54, stock, mach: MODELS.c32 });
  for (let i = 0; i < 5000 && !ex.S.done && !ex.S.alarm; i++) ex.advance(5, { budget: 1e12 });
  return { prog, S: ex.S };
};

describe('ukážky kolízií', () => {
  it('CNC centrum: chýbajúci zdvih v Z = rýchloposuv do steny; so zdvihom program dobehne', () => {
    const { text } = CRASH_SAMPLE();
    const bad = cnc(text);
    expect(bad.prog.errors).toEqual([]);
    expect(bad.S.alarm.kind).toBe('crash');
    expect(bad.prog.lines[bad.S.alarm.line]).toMatch(/X42/);
    const ok = cnc(text.replace('G0 X42. Y0.', 'G0 Z30.\nG0 X42. Y0.'));
    expect(ok.S.alarm).toBe(null);
    expect(ok.S.done).toBe(true);
  });
  it('drôtová rezačka: horná tryska sa zastaví na doske', () => {
    const m = createCutF();
    m.S.power = true;
    m.newPart();
    m.S.pos.z = 90;
    m.setDoor(false);
    m.load({
      id: 'kolizia',
      text: AGIE()
        .find((p) => p.id === 'kolizia')
        .text(),
    });
    expect(m.run()).toBeFalsy();
    for (let i = 0; i < 3000 && m.S.phase === 'run'; i++) m.advance(0.1);
    expect(m.S.alarm).toBe('zcrash');
    expect(m.S.pos.z).toBeCloseTo(m.S.part.H, 3);
  });
  it('súradnicový merací stroj: snímač sa zastaví na boku telesa, Reset stav zruší', () => {
    const m = createCmm();
    m.power(true);
    m.setAir(PRISMO.air);
    m.home();
    for (let i = 0; i < 2000 && m.S.phase === 'home'; i++) m.advance(0.05);
    m.load('teleso', 1);
    expect(m.runCrash()).toBe(null);
    for (let i = 0; i < 4000 && m.S.phase === 'run'; i++) m.advance(0.05);
    expect(m.S.alarm).toBe('collision');
    expect(m.S.tip[2]).toBeGreaterThan(1.5);
    m.reset();
    expect([m.S.alarm, m.S.phase]).toEqual([null, 'idle']);
  });
  it('hĺbiaca elektroerózia: dlhšia elektróda narazí v prísuve, správna zapáli výboj', () => {
    const run = (lenErr) => {
      const stock = createStock({ min: [-50, -40, 0], max: [50, 40, 30], res: 2 }),
        p = createEdmProcess(stock);
      p.start({
        rows: [{ x: 0, y: 0, depth: 1 }],
        electrode: { shape: 'box', w: 20, d: 15, length: 100 },
        current: 12,
        gap: 0.05,
        oilLevel: 80,
        fixtureHeight: 50,
        lenErr,
      });
      for (let i = 0; i < 40 && p.S.run; i++) p.advance(0.2, { oilLevel: 80 });
      return p.S;
    };
    expect(run(3)).toMatchObject({ crash: true, run: false, depth: -3 });
    expect(run(3).alarm).toMatch(/Kolízia/);
    expect(run(0)).toMatchObject({ crash: false, alarm: null });
  });
  it('laser: hlava narazí do prvého prevráteného dielu', () => {
    const p = createLaserProcess(),
      r = recommend('S235', 3);
    p.load('konzola', 'S235', 3, { ...r, power: 100 });
    p.start(() => null);
    p.demoTip();
    for (let i = 0; i < 20000 && p.S.phase === 'run'; i++) p.advance(0.1);
    expect(p.S.alarm).toBe('headcrash');
    expect(p.S.tipped.op).toBe(4);
    expect(p.S.results.filter(Boolean)).toHaveLength(5);
  });
});
