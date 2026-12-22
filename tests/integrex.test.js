import { describe, expect, it } from 'vitest';
import {
  BLANKS,
  INTEGREX,
  PROGRAMS,
  createIntegrex,
  integrexChecks,
  measurePart,
  parseProgram,
} from '../src/machines/precision/integrexProcess';

const prog = (id) => PROGRAMS().find((p) => p.id === id);
const machine = (id = 'hriadel') => {
  const p = prog(id);
  const m = createIntegrex();
  m.S.power = true;
  m.newPart(p.blank);
  m.setDoor(false);
  m.load({ id: p.id, text: p.text() });
  return m;
};
const runToEnd = (m, dt = 0.5, max = 40000) => {
  expect(m.run()).toBe(null);
  for (let i = 0; i < max && m.S.phase === 'run'; i++) m.advance(dt);
  return m.S.phase;
};
const meas = (m) => ({
  done: m.S.phase === 'done',
  alarm: m.S.alarm,
  doorAlarm: !!m.S.doorAlarm,
  part: measurePart(m.S),
  wear2: m.S.tools.find((t) => t.t === 2).wx,
});

describe('INTEGREX – parametre a program', () => {
  it('parametre stroja podľa katalógu e-500H-S 3000U', () => {
    expect(INTEGREX.spindle.max).toBe(3300);
    expect(INTEGREX.mill.max).toBe(10000);
    expect(INTEGREX.atc).toBe(40);
    expect(INTEGREX.Y[1] - INTEGREX.Y[0]).toBe(500);
    expect(INTEGREX.B[1] - INTEGREX.B[0]).toBe(240);
  });
  it('vzorové programy sa načítajú bez chýb a komentáre sú ASCII', () => {
    for (const p of PROGRAMS()) {
      const text = p.text();
      expect(parseProgram(text).errors).toEqual([]);
      expect([...text].every((ch) => ch === '\n' || ch === '\t' || (ch >= ' ' && ch <= '~'))).toBe(true);
      expect(BLANKS[p.blank]).toBeTruthy();
    }
  });
  it('neznámy kód hlási chybu s číslom riadku', () => {
    const r = parseProgram('G0 X100 Z5\nG1 Q? Z-10\n');
    expect(r.errors.length).toBe(1);
    expect(r.errors[0].line).toBe(1);
  });
});

describe('INTEGREX – obrábanie hriadeľa na jedno upnutie', () => {
  it('bez korekcie: program dobehne, ale opotrebovaný T02 dá priemery mimo tolerancie', () => {
    const m = machine();
    expect(runToEnd(m)).toBe('done');
    const r = meas(m);
    expect(r.alarm).toBe(null);
    const p = r.part;
    expect(p.transfer).toBe(true);
    expect(p.holder).toBe(1);
    expect(Math.abs(p.len - 800)).toBeLessThan(0.1);
    expect(p.axial).toBe(8);
    expect(p.pcd).toBeCloseTo(145, 1);
    expect(p.cross.filter((c) => c.through).length).toBe(2);
    expect(p.keyway.width).toBeCloseTo(32, 1);
    expect(Math.abs(p.keyway.under - 109)).toBeLessThan(0.2);
    expect(integrexChecks.program(r).every((c) => c.ok)).toBe(true);
    const k = integrexChecks.korekcia(r);
    expect(k.find((c) => c.key === 'd90').ok).toBe(false);
    expect(k.find((c) => c.key === 'd100').ok).toBe(false);
  });
  it('s korekciou T02 X −0,030 sú čapy v tolerancii', () => {
    const m = machine();
    m.S.tools.find((t) => t.t === 2).wx = -0.03;
    expect(runToEnd(m)).toBe('done');
    const r = meas(m);
    const k = integrexChecks.korekcia(r);
    expect(k.every((c) => c.ok)).toBe(true);
    for (const f of r.part.feats) expect(f.ok).toBe(true);
  });
  it('otvorenie dverí počas chodu zastaví stroj alarmom', () => {
    const m = machine();
    m.run();
    for (let i = 0; i < 200; i++) m.advance(0.5);
    m.setDoor(true);
    expect(m.S.alarm).toBe('door');
    expect(m.S.phase).not.toBe('run');
    expect(integrexChecks.program(meas(m)).find((c) => c.key === 'door').ok).toBe(false);
  });
  it('štart pri otvorených dverách je zablokovaný', () => {
    const m = machine();
    m.setDoor(true);
    expect(m.run()).toBe('door');
    expect(m.S.alarm).toBe('door');
  });
});

describe('INTEGREX – alarmy kolízií a technológie', () => {
  const custom = (text, blank = 'hriadel') => {
    const m = createIntegrex();
    m.S.power = true;
    m.newPart(blank);
    m.setDoor(false);
    m.load({ id: 'x', text });
    m.run();
    for (let i = 0; i < 4000 && m.S.phase === 'run'; i++) m.advance(0.1);
    return m;
  };
  it('rýchloposuv do materiálu', () => {
    const m = custom('M901\nG54\nT01 M6\nG0 X300 Z50\nG0 X100 Z-20\nM30\n');
    expect(m.S.alarm).toBe('rapid');
  });
  it('sústruženie bez otáčok vretena', () => {
    const m = custom('M901\nG54\nT01 M6\nG0 X300 Z20\nG0 X160 Z20\nG95 G1 Z-20 F0.3\nM30\n');
    expect(m.S.alarm).toBe('turnstop');
  });
  it('výmena nástroja pri bežiacom frézovacom vretene', () => {
    const m = custom('M901\nG54\nT05 M6\nM200\nM203 S1000\nT06 M6\nM30\n');
    expect(m.S.alarm).toBe('atcspin');
  });
});

describe('INTEGREX – hlava a držiak proti obrobku', () => {
  it('vzorový hriadeľ sa odvŕta s predĺženým držiakom bez kolízie, s krátkym by hlava narazila', () => {
    const p = prog('hriadel'),
      text = p.text().replace('T07 M6', 'T08 M6'),
      m = createIntegrex();
    m.S.power = true;
    m.newPart(p.blank);
    m.load({ id: 'x', text });
    runToEnd(m);
    expect(m.S.alarm).toBe('headpart');
    expect(m.S.crash.at).toHaveLength(3);
  });
  it('ukážka O3000 skončí nárazom držiaka; po oprave na T07 vyvŕta 8 dier', () => {
    const m = machine('kolizia');
    runToEnd(m);
    expect(m.S.alarm).toBe('headpart');
    expect(m.S.crash.code).toBe('headpart');
    const p = prog('kolizia');
    m.reset();
    expect(m.S.crash).toBe(null);
    m.newPart(p.blank);
    m.load({ id: p.id, text: p.text().replace('T08 M6', 'T07 M6') });
    expect(runToEnd(m)).toBe('done');
    expect(measurePart(m.S).axial).toBe(8);
  });
  it('hlava priveľmi blízko skľučovadla', () => {
    const m = createIntegrex();
    m.S.power = true;
    m.newPart('cap');
    m.load({ id: 'x', text: 'M901\nG54\nT01 M6\nG0 B0.\nG0 B180.\nG0 X600. Z300.\nG0 X200.\nG0 Z100.\nM30\n' });
    m.run();
    for (let i = 0; i < 4000 && m.S.phase === 'run'; i++) m.advance(0.1);
    expect(['headchuck', 'headpart']).toContain(m.S.alarm);
  });
});

describe('INTEGREX – čap', () => {
  it('program O2000 zarovná čelo a obrobí Ø60', () => {
    const m = machine('cap');
    expect(runToEnd(m)).toBe('done');
    const r = meas(m);
    const c = integrexChecks.cap(r);
    expect(c.find((q) => q.key === 'run').ok).toBe(true);
    expect(c.find((q) => q.key === 'face').ok).toBe(true);
    const d60 = r.part.feats.find((f) => f.id === 'd60');
    expect(d60).toBeTruthy();
    expect(Math.abs(d60.act - 60)).toBeLessThan(0.1);
  });
});
