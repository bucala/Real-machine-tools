import { describe, expect, it } from 'vitest';
import {
  CUTF,
  PROGRAMS,
  agieChecks,
  createCutF,
  measurePart,
  parseProgram,
  techOffset,
} from '../src/machines/precision/agieProcess';

const prog = (id) => PROGRAMS().find((p) => p.id === id);
const machine = (id = 'strih', text) => {
  const m = createCutF();
  m.S.power = true;
  m.load({ id, text: text ?? prog(id).text() });
  return m;
};
// obsluha: pri M0 vypustená nádrž → otvoriť dvere, vybrať odpad, zatvoriť, štart
const runToEnd = (m, { dt = 1, max = 20000, slug = true } = {}) => {
  expect(m.run()).toBe(null);
  for (let i = 0; i < max; i++) {
    m.advance(dt);
    if (m.S.phase === 'stop' && slug) {
      for (let k = 0; k < 200 && m.S.level > 0; k++) m.advance(1);
      expect(m.setDoor(true)).toBe(null);
      expect(m.removeSlug()).toBe(null);
      m.setDoor(false);
      expect(m.run()).toBe(null);
    }
    if (m.S.phase !== 'run' && m.S.phase !== 'stop') break;
  }
  return m.S.phase;
};
const meas = (m) => ({
  done: m.S.phase === 'done',
  alarm: m.S.alarm,
  doorAlarm: m.S.doorAlarm,
  part: measurePart(m.S),
});

describe('Agie Charmilles CUT F 600 – program', () => {
  it('programy sa načítajú bez chýb', () => {
    for (const p of PROGRAMS()) expect(parseProgram(p.text()).errors).toEqual([]);
  });
  it('hlási neznáme kódy a neplatný oblúk', () => {
    expect(parseProgram('G1 X10 Q5').errors.length).toBe(1);
    expect(parseProgram('M99').errors.length).toBe(1);
    const m = machine('strih', 'G92 X0 Y0\nG2 X10 Y0 I3 J0\nM30');
    expect(m.S.prog.errors.length).toBe(1);
  });
  it('technologický offset: polomer + medzera + prídavok', () => {
    expect(techOffset(1, 1, 0.25)).toBeCloseTo(0.16, 3);
    expect(techOffset(1, 3, 0.25)).toBeCloseTo(0.198, 3);
    expect(techOffset(3, 3, 0.25)).toBeCloseTo(0.135, 3);
  });
});

describe('Agie Charmilles CUT F 600 – rezanie', () => {
  it('1 rez: strižnica 40 × 24 v tolerancii ±0,02', () => {
    const m = machine('strih');
    expect(runToEnd(m)).toBe('done');
    m.setDoor(true);
    expect(m.removeSlug()).toBe(null);
    const r = meas(m);
    expect(r.part.kind).toBe('die');
    const w = r.part.feats.find((f) => f.id === 'w');
    expect(Math.abs(w.dev)).toBeLessThan(0.02);
    expect(agieChecks.strih(r).every((c) => c.ok)).toBe(true);
    expect(m.S.time / 60).toBeGreaterThan(15); // ~25 min hlavného rezu
  });
  it('3 rezy: bez korekcie mimo ±0,005, s korekciou E3 v tolerancii a Ra ≤ 0,45', () => {
    const a = machine('presnost');
    expect(runToEnd(a)).toBe('done');
    const ra = meas(a);
    expect(ra.part.cuts).toBe(3);
    expect(ra.part.ra).toBeLessThan(0.45);
    expect(ra.part.feats.find((f) => f.id === 'w').ok).toBe(false);
    const b = machine('presnost');
    b.S.corr[3] = CUTF && 0.004;
    expect(runToEnd(b)).toBe('done');
    const rb = meas(b);
    expect(agieChecks.presnost(rb).every((c) => c.ok)).toBe(true);
  });
  it('kužeľ 1,5° – uvoľnenie smerom dole', () => {
    const m = machine('kuzel');
    expect(runToEnd(m)).toBe('done');
    const r = meas(m);
    const t = r.part.feats.find((f) => f.id === 'taper');
    expect(t.act).toBeCloseTo(1.5, 1);
    const wb = r.part.feats.find((f) => f.id === 'wb');
    expect(wb.act).toBeGreaterThan(r.part.feats.find((f) => f.id === 'w').act + 1.5);
    expect(agieChecks.kuzel(r).every((c) => c.ok)).toBe(true);
  });
});

describe('Agie Charmilles CUT F 600 – alarmy', () => {
  it('dokončovací rez s odpadom v otvore', () => {
    const m = machine('presnost');
    expect(runToEnd(m, { slug: false })).toBe('stop');
    m.run();
    for (let i = 0; i < 2000 && m.S.phase === 'run'; i++) m.advance(1);
    expect(m.S.alarm).toBe('slug');
  });
  it('rez bez navlečeného drôtu a bez dielektrika', () => {
    const t = prog('strih').text();
    const m = machine('strih', t.replace('M20 (NAVLIECT DROT)\n', ''));
    runToEnd(m);
    expect(m.S.alarm).toBe('nowire');
    const n = machine('strih', t.replace('M80 (NAPUSTIT NADRZ)\n', ''));
    runToEnd(n);
    expect(n.S.alarm).toBe('level');
  });
  it('dvere sa neotvoria pri plnej nádrži; vysoká tryska trhá drôt', () => {
    const m = machine('strih');
    m.run();
    for (let i = 0; i < 60; i++) m.advance(1);
    expect(m.S.level).toBeGreaterThan(50);
    expect(m.setDoor(true)).toBe('level');
    const h = machine('strih', prog('strih').text().replace('G0 Z40.1', 'G0 Z60.'));
    runToEnd(h);
    expect(h.S.alarm).toBe('wirebreak');
    expect(h.thread()).toBe(null);
    for (let i = 0; i < 30; i++) h.advance(1);
    expect(h.S.wire).toBe(true);
  });
  it('tryska do obrobku a drôt rýchloposuvom cez materiál', () => {
    const z = machine('strih', prog('strih').text().replace('G0 Z40.1', 'G0 Z39.'));
    runToEnd(z);
    expect(z.S.alarm).toBe('zcrash');
    const r = machine('strih', prog('strih').text().replace('E1 (HLAVNY REZ)', 'G0 X10. Y0\nE1'));
    runToEnd(r);
    expect(r.S.alarm).toBe('rapid');
  });
});
