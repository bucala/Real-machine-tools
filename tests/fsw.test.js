import { describe, it, expect } from 'vitest';
import {
  FSW,
  PARAMS,
  PARTS,
  PART_IDS,
  createFsw,
  fswChecks,
  programs,
  surfaceAt,
  weld,
  weldTime,
} from '../src/machines/precision/fswProcess';
import { HOME_Q, ROBOT, dirWorld, fk, ik, kukaAngles, toLocal, toWorld } from '../src/machines/precision/fswRobot';

const near = (a, b, d = 6) => a.forEach((v, i) => expect(v).toBeCloseTo(b[i], d));
const ready = (k = 0, part = 'chladic', prog) => {
  const c = createFsw();
  if (prog) c.setProg({ [part]: prog });
  c.setPower(true);
  c.setMedia(true);
  c.load(k, part);
  c.clamp(k, true);
  c.setDoor(k, true);
  c.setDrives(true);
  c.home();
  for (let i = 0; i < 200; i++) c.advance(0.05);
  return c;
};
const until = (c, f, n = 40000, ts = 20) => {
  for (let i = 0; i < n && !f(c.S); i++) c.advance(0.02, ts);
  return c.S;
};
const finish = (k, part, prog) => {
  const c = ready(k, part, prog);
  expect(c.start(k)).toBeNull();
  until(c, (s) => s.phase !== 'run');
  return c;
};

describe('kinematika robota', () => {
  it('inverzná a priama úloha si zodpovedajú aj pri naklonenom nástroji', () => {
    for (const k of [0, 1])
      for (const l of [
        [0, 0, 80],
        [470, 160, 0],
        [-470, -160, -0.2],
      ]) {
        const w = toWorld(k, l),
          a = dirWorld(k, [-0.035, 0.02, Math.sqrt(1 - 0.035 ** 2 - 0.02 ** 2)]),
          f = fk(ik(w, a));
        near(f.p, w);
        near(f.a, a);
        near(toLocal(k, w), l);
      }
  });
  it('celá dráha každého dielu je v dosahu na oboch stoloch', () => {
    for (const k of [0, 1])
      for (const id of PART_IDS)
        for (const seam of PARTS[id].seams)
          for (let s = 0; s <= seam.len; s += 20)
            for (const z of [FSW.safe, 0]) {
              const [x, y] = seam.at(s);
              expect(ik(toWorld(k, [x, y, z]), dirWorld(k, [0, 0, 1])), `${id} ${k} ${s}`).not.toBeNull();
            }
  });
  it('maximálny dosah zápästia je 2 800 mm a mimo neho riešenie nie je', () => {
    expect((ROBOT.off + ROBOT.L2 + ROBOT.L3) * 100).toBe(2800);
    expect(ik([0, 1, 29], [0, 1, 0])).toBeNull();
  });
  it('uhly osí v základnej polohe zodpovedajú zvyklostiam riadenia', () => {
    const a = kukaAngles(HOME_Q);
    expect(a[0]).toBeCloseTo(0);
    expect(a[1]).toBeLessThan(-90);
    expect(a[2]).toBeGreaterThan(90);
  });
});

describe('zvar', () => {
  it('odporúčaný program drží 80 – 90 % teploty tavenia, silu do 10 kN a nemá chyby', () => {
    const p = programs();
    for (const id of PART_IDS) {
      const w = weld(id, p[id]);
      expect(w.bad, id).toEqual([]);
      expect(w.ratio).toBeGreaterThan(0.8);
      expect(w.ratio).toBeLessThan(0.9);
      expect(w.need).toBeLessThan(FSW.Fmax);
      expect(PARTS[id].t).toBeLessThanOrEqual(FSW.tMax);
    }
  });
  it('rýchly studený zvar má tunel, pomalý horúci výronky', () => {
    const p = programs().chladic;
    expect(weld('chladic', { ...p, n: 900, v: 1000 }).bad).toContain('tunnel');
    expect(weld('chladic', { ...p, n: 3000, v: 150 }).bad).toContain('flash');
    expect(weld('chladic', { ...p, F: 2 }).bad).toContain('tunnel');
    expect(weld('chladic', { ...p, F: 5 }).bad).toContain('flash');
  });
  it('dĺžka hrotu musí sedieť na hrúbku spoja', () => {
    const p = programs();
    expect(weld('plechy', { ...p.plechy, pin: 2.7 }).bad).toContain('root');
    expect(weld('chladic', { ...p.chladic, pin: 3.7, F: 4 }).bad).toContain('deep');
  });
  it('viac otáčok zohrieva, rýchlejší posuv ochladzuje a zmenší tepelný príkon', () => {
    const p = programs().vana,
      a = weld('vana', p);
    expect(weld('vana', { ...p, n: p.n + 300 }).T).toBeGreaterThan(a.T);
    const b = weld('vana', { ...p, v: p.v + 200 });
    expect(b.T).toBeLessThan(a.T);
    expect(b.heat).toBeLessThan(a.heat);
  });
  it('dráha zvaru sa nedotkne upínok', () => {
    for (const id of PART_IDS)
      for (const seam of PARTS[id].seams)
        for (let s = 0; s <= seam.len; s += 5) {
          const [x, y] = seam.at(s);
          expect(surfaceAt(id, x, y, 9), `${id} ${s}`).toBe(0);
        }
  });
});

describe('bunka', () => {
  it('bez prípravy sa zváranie nespustí a pýta kroky v správnom poradí', () => {
    const c = createFsw(),
      seen = [];
    const next = {
      power: () => c.setPower(true),
      media: () => c.setMedia(true),
      clamp: () => c.clamp(0, true),
      door: () => c.setDoor(0, true),
      drives: () => c.setDrives(true),
      home: () => {
        c.home();
        for (let i = 0; i < 200; i++) c.advance(0.05);
      },
    };
    for (let n = c.start(0); n; n = c.start(0)) {
      seen.push(n);
      next[n]();
    }
    expect(seen).toEqual(['power', 'media', 'clamp', 'door', 'drives', 'home']);
  });
  it('zvarí chladič bez chýb, tesný a vráti sa domov', () => {
    const c = finish(0, 'chladic'),
      r = c.S.tables[0].report;
    expect(c.S.phase).toBe('done');
    expect(r.ok).toBe(true);
    expect(r.tight).toBe(true);
    expect(r.eff).toBeGreaterThan(0.7);
    expect(r.time).toBeCloseTo(weldTime('chladic', programs().chladic), 0);
    near(c.S.q, HOME_Q, 4);
    expect(c.S.tables[0].holes).toHaveLength(1); // koncová diera vo výbehu
    expect(fswChecks('chladic', { reports: [r, null] }).every((q) => q.ok)).toBe(true);
  });
  it('vaňa má tri zvary a na druhom stole sa dá zvárať, kým je prvý otvorený', () => {
    const c = finish(1, 'vana');
    expect(c.S.tables[0].door).toBe(false);
    expect(c.S.tables[1].report.ok).toBe(true);
    expect(new Set(c.S.tables[1].samples.map((o) => o.i)).size).toBe(3);
  });
  it('dvere pracovného stola sú počas zvárania zamknuté, druhé sa dajú otvoriť', () => {
    const c = ready(0);
    c.setDoor(1, true);
    c.start(0);
    until(c, (s) => s.sub === 'weld');
    expect(c.setDoor(0, false)).toBe(false);
    expect(c.setDoor(1, false)).toBe(true);
    expect(c.load(1, 'plechy')).toBe(true);
    expect(c.load(0, 'plechy')).toBe(false);
    expect(c.S.phase).toBe('run');
  });
  it('bez laserového vyhľadania ide hrot vedľa spoja', () => {
    const c = ready(0);
    c.setSeam(false);
    c.start(0);
    until(c, (s) => s.phase !== 'run');
    const r = c.S.tables[0].report;
    expect(r.defects[0][0]).toBe('off');
    expect(r.tight).toBe(false);
  });
  it('krátka výdrž zlomí hrot; po výmene a Resete sa dá pokračovať', () => {
    const c = finish(0, 'chladic', { dwell: 0 });
    expect(c.S.alarm).toBe('pin');
    c.reset();
    c.setProg({ chladic: { dwell: 2 } });
    c.setDrives(true);
    expect(c.start(0)).toBe('broken');
    c.changeTool();
    expect(c.start(0)).toBeNull();
    until(c, (s) => s.phase !== 'run');
    expect(c.S.phase).toBe('done');
    expect(c.S.tables[0].report.defects.some(([k]) => k === 'hole')).toBe(true);
  });
  it('zastavenie v strede zvaru vytiahne nástroj a ostane po ňom diera', () => {
    const c = ready(0);
    c.start(0);
    until(c, () => c.S.tables[0].samples.length > 60);
    c.hold();
    until(c, (s) => s.phase !== 'run');
    expect(c.S.phase).toBe('hold');
    expect(c.local()[2]).toBeCloseTo(FSW.safe, 1);
    const s = c.S.tables[0].s;
    expect(c.start(0)).toBeNull();
    expect(c.S.tables[0].s).toBeCloseTo(s - FSW.overlap, 3);
    until(c, (q) => q.phase !== 'run');
    expect(c.S.tables[0].report.tight).toBe(false);
  });
  it('núdzový STOP zastaví robota hneď a vypne pohony', () => {
    const c = ready(0);
    c.start(0);
    until(c, (s) => s.sub === 'weld');
    c.estop();
    const w = [...c.S.w];
    for (let i = 0; i < 50; i++) c.advance(0.02, 20);
    near(c.S.w, w);
    expect(c.S.drives).toBe(false);
    expect(c.setDrives(true)).toBe('estop');
  });
  it('ukážka kolízie skončí na upínke, nie v nej, a po Resete sa robot vráti domov', () => {
    const c = ready(0);
    c.crash();
    until(c, (s) => !!s.alarm);
    expect(c.S.alarm).toBe('collision');
    const z = c.local(0)[2] - programs().chladic.pin;
    expect(z).toBeGreaterThanOrEqual(PARTS.chladic.clamps[4][4] - 0.1);
    expect(z).toBeLessThan(PARTS.chladic.clamps[4][4] + 6);
    c.reset();
    c.setDrives(true);
    c.home();
    for (let i = 0; i < 300; i++) c.advance(0.05);
    near(c.S.q, HOME_Q, 4);
  });
  it('ručný posuv narazí na diel a mimo rozsahu sa nepohne', () => {
    const c = ready(0);
    c.above(0);
    for (let i = 0; i < 300; i++) c.advance(0.05);
    expect(c.local(0)[2]).toBeCloseTo(150, 1);
    let r = null;
    for (let i = 0; i < 400 && !r; i++) r = c.jog(0, [0, 0, -1]);
    expect(r).toBe('collision');
    expect(c.local(0)[2]).toBeGreaterThan(0);
  });
  it('odporúčané hodnoty ležia v rozsahu posuvníkov', () => {
    for (const p of Object.values(programs()))
      for (const [k, [a, b, st]] of Object.entries(PARAMS)) {
        expect(p[k]).toBeGreaterThanOrEqual(a);
        expect(p[k]).toBeLessThanOrEqual(b);
        expect(Math.abs(((p[k] - a) / st) % 1)).toBeLessThan(1e-6);
      }
  });
});
