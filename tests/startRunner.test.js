import { describe, expect, it } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { createStartRunner } from '../src/core/startRunner';

// napodobnenina panela: kroky zapnutia s dobou nábehu, štart a stop
function panel({ steps = [], starts = 1, once = false, estop = false, refuse = 0, danger = false, ...rest } = {}) {
  const log = [],
    m = { t: 0, estop, refuse, run: Array(starts).fill(false), steps: steps.map((s) => ({ at: null, ...s })) };
  const isOn = (s) => s.at != null && m.t >= s.at + (s.ms || 0);
  const read = () => ({
    steps: m.steps.map((s) => ({
      label: s.name,
      on: isOn(s),
      busy: !!s.shows && s.at != null && !isOn(s),
      disabled: !!s.disabled,
      press: () => {
        log.push(s.name);
        if (!s.dead) s.at = s.at == null ? m.t : null; // prepínač
      },
    })),
    starts: m.run.map((on, i) => ({
      on,
      once,
      press: () => {
        log.push(`start${i}`);
        if (m.refuse-- <= 0) m.run[i] = true;
      },
    })),
    stop: {
      press: () => {
        log.push('stop');
        m.run.fill(false);
      },
    },
    estop: m.estop ? { press: () => (log.push('estop'), (m.estop = false)) } : null,
    reset: () => (log.push('reset'), (m.refuse = 0)),
    danger,
    ...rest,
  });
  const r = createStartRunner(read);
  const run = (ms) => {
    for (const end = m.t + ms; m.t < end; m.t += 200) r.tick(m.t);
  };
  return { r, m, log, run };
}

describe('štart stroja jedným tlačidlom (AR)', () => {
  it('prejde kroky zapnutia v poradí, každý stlačí raz a počká naň', () => {
    const p = panel({
      steps: [{ name: 'vypínač' }, { name: 'zotrvačník', ms: 20000, shows: true }, { name: 'kryt', ms: 3000 }],
    });
    p.r.start();
    p.run(10000);
    expect(p.log).toEqual(['vypínač', 'zotrvačník']);
    expect(p.r.step).toBe('zotrvačník');
    p.run(20000);
    expect(p.log).toEqual(['vypínač', 'zotrvačník', 'kryt', 'start0']);
    expect(p.r.busy).toBe(false);
    expect(p.r.fail).toBe(null);
  });
  it('zapnutý stroj len spustí, bežiaci nechá bežať', () => {
    const p = panel();
    p.r.start();
    p.run(3000);
    p.r.start();
    p.run(3000);
    expect(p.log).toEqual(['start0']);
  });
  it('stop preruší aj rozbehnuté zapínanie', () => {
    const p = panel({ steps: [{ name: 'os', ms: 5000, shows: true }] });
    p.r.start();
    p.run(1000);
    p.r.stop();
    p.run(10000);
    expect(p.log).toEqual(['os', 'stop']);
  });
  it('uvoľní núdzový STOP a potvrdí ho resetom', () => {
    const p = panel({ estop: true });
    p.r.start();
    p.run(5000);
    expect(p.log).toEqual(['estop', 'reset', 'start0']);
  });
  it('odmietnutý štart opakuje, chybu raz potvrdí a nakoniec to vzdá', () => {
    const door = panel({ refuse: 2 });
    door.r.start();
    door.run(6000);
    expect(door.log).toEqual(['start0', 'start0', 'start0']);
    const alarm = panel({ refuse: 99, danger: true });
    alarm.r.start();
    alarm.run(9000);
    expect(alarm.log).toEqual(['start0', 'start0', 'start0', 'reset', 'start0']);
    const never = panel({ refuse: 99 });
    never.r.start();
    never.run(20000);
    expect(never.r.fail).toBe('start');
  });
  it('krok, ktorý sa nedokončí, neprepína tam a späť', () => {
    const p = panel({ steps: [{ name: 'dvere', dead: true }] });
    p.r.start();
    p.run(30000);
    expect(p.log).toEqual(['dvere']);
    expect(p.r.fail).toBe('step');
    const locked = panel({ steps: [{ name: 'dvere', disabled: true }] });
    locked.r.start();
    locked.run(30000);
    expect(locked.log).toEqual([]);
    expect(locked.r.fail).toBe('step');
  });
  it('kotúč aj obrobok spustí jedno tlačidlo, smer chodu zvolené', () => {
    const p = panel({ starts: 2 });
    p.r.start();
    p.run(5000);
    expect(p.log).toEqual(['start0', 'start1']);
    const d = panel({ starts: 2 });
    d.r.start(1);
    d.run(5000);
    expect(d.log).toEqual(['start1']);
  });
  it('pedál stlačí raz, pred ďalším kusom ho pripraví', () => {
    let made = 0;
    const p = panel({ once: true, renew: () => !!++made });
    p.r.start();
    p.run(5000);
    expect(p.log).toEqual(['start0']);
    expect(made).toBe(1);
  });
  it('počas čakajúcej kontroly BOZP sa nespustí', () => {
    const p = panel({ blocked: true });
    p.r.start();
    p.run(3000);
    expect(p.log).toEqual([]);
    expect(p.r.fail).toBe('blocked');
  });
});

it('každý stroj má pre AR štart: lištu chodu alebo vlastné ovládanie', () => {
  const dir = new URL('../src/machines/', import.meta.url).pathname,
    src = (f) => readFileSync(dir + f, 'utf8');
  const cnc = src('cnc/CncCore.jsx');
  expect(cnc).toContain('<CycleRun');
  const sims = readdirSync(dir).filter((f) => f.endsWith('.jsx') && /<SceneView|CncSimulator|CncCore/.test(src(f)));
  expect(sims.length).toBeGreaterThan(30);
  for (const f of sims) {
    const own = src(f) + (f === 'weld.jsx' ? src('weldScene.js') : '');
    expect(/<RunDock>|<CycleRun|CncCore|\.ar = \{/.test(own), f).toBe(true);
  }
});
