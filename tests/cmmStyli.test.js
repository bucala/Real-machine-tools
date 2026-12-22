// Snímače stroja PRISMO: výmena v zásobníku, kalibrácia každej guľôčky a vzorový diel meraný viacerými snímačmi.
import { describe, expect, it } from 'vitest';
import { PARTS, PRISMO, cmmChecks, collides, createCmm } from '../src/machines/precision/cmmProcess';
import { HOUSING, housingHit } from '../src/machines/precision/cmmHousing';
import { RACK, STYLI, STYLUS_KEYS, tipKey } from '../src/machines/precision/cmmStyli';

// beh plánu po malých krokoch; mimo dotykov sa snímač ani hlava nesmú ničoho dotknúť
function run(p, watch = true) {
  const hits = [],
    tools = [];
  for (let i = 0; i < 200000 && ['run', 'home'].includes(p.S.phase); i++) {
    const g = p.S.seg[p.S.si],
      near = p.S.seg[p.S.si - 1]?.touch;
    p.advance(0.02);
    if (tools.at(-1) !== p.S.tool) tools.push(p.S.tool);
    const hit = watch && !g.touch && !near && collides(p.S.part, p.S.tip, p.S.tool, p.S.ix);
    if (hit) hits.push(`${p.S.plan} ${p.S.tool}.${p.S.ix} ${hit} ${p.S.tip.map((v) => v.toFixed(1))}`);
  }
  return { hits: hits.slice(0, 5), tools };
}
const ready = (part) => {
  const p = createCmm();
  p.power(true);
  p.setAir(PRISMO.air);
  if (part) p.load(part);
  p.home();
  run(p);
  return p;
};

describe('snímače', () => {
  it('výmena: starý snímač ide do vidlice, nový sa naberie, hlava sa pri tom neposunie', () => {
    const p = ready();
    expect(p.change('T4')).toBe(null);
    const { hits, tools } = run(p);
    expect(hits).toEqual([]);
    expect(tools).toEqual(['T1', null, 'T4']);
    expect(p.S.phase).toBe('idle');
    const [x, y, z] = STYLI.T4.tips[0].off;
    expect(p.S.tip).toEqual([RACK.x('T4') + x, RACK.front + y, RACK.travel + z]);
    p.change(null);
    run(p);
    expect(p.S.tool).toBe(null);
    p.home();
    run(p);
    expect(p.S.tip[2]).toBe(PRISMO.home[2] + PRISMO.stylus.len);
  });
  it('kalibrácia všetkých: 8 guľôčok, každá má vlastný ofset a priemer', () => {
    const p = ready('skrina');
    expect(p.run('sustava')).toBe(null);
    const { hits, tools } = run(p);
    expect(hits).toEqual([]);
    expect(tools.filter(Boolean)).toEqual(STYLUS_KEYS);
    expect(Object.keys(p.S.cals)).toHaveLength(8);
    STYLUS_KEYS.forEach((t) =>
      STYLI[t].tips.forEach(({ d }, ix) => expect(Math.abs(p.S.cals[tipKey(t, ix)].r * 2 - d)).toBeLessThan(0.005)),
    );
    expect(p.S.results).toHaveLength(16);
    expect(p.S.results.every((r) => r.ok)).toBe(true);
  });
});

describe('vzorový diel – ložisková skriňa', () => {
  it('bez kalibrácie všetkých snímačov sa nespustí, potom 15 znakov a diera D3 mimo polohy', () => {
    const p = ready('skrina');
    expect(p.run('skrina')).toBe('cals');
    p.run('kalibracia');
    run(p);
    expect(p.run('skrina')).toBe('cals');
    p.run('sustava');
    run(p, false);
    expect(p.run('skrina')).toBe('align');
    expect(p.run('vyrovnanie')).toBe(null);
    expect(run(p).hits).toEqual([]);
    expect(Math.abs(p.S.align.rot - p.S.part.pose.rot)).toBeLessThan(1e-5);
    expect(p.run('skrina')).toBe(null);
    const { hits, tools } = run(p);
    expect(hits).toEqual([]);
    expect(tools.filter(Boolean)).toEqual(['T1', 'T3', 'T2', 'T4', 'T5']);
    const R = Object.fromEntries(p.S.results.map((r) => [r.id, r])),
      T = p.S.part.bores;
    expect(p.S.results).toHaveLength(15);
    for (const id of ['B', 'C', 'E', 'F', 'G'])
      expect(Math.abs(R[`${id}.d`].act - HOUSING.bores[id].d - T[id].da)).toBeLessThan(0.0015);
    expect(R['D3.p'].act).toBeCloseTo(2 * Math.hypot(...T.D3.o), 2);
    expect(p.S.results.filter((r) => !r.ok).map((r) => r.id)).toEqual(['D3.p']);
    expect(R['E.h'].act).toBeCloseTo(25 - T.E.o[1], 1);
    const m = { cals: p.S.cals, align: p.S.align, reports: p.S.reports, verdict: 'nok' };
    expect(cmmChecks.skrina(m).every((c) => c.ok)).toBe(true);
    // ďalší diel sa zmeria znova so snímačom T1 – výmena je súčasť plánu
    p.load('teleso');
    p.run('vyrovnanie');
    expect(run(p).hits).toEqual([]);
    expect(p.S.tool).toBe('T1');
  });
  it('materiál a dutiny dielu; plán bez bezpečnej výšky skončí nárazom', () => {
    expect(housingHit([90, 65, 70], 4)).toBe(false); // vnútri Ø60
    expect(housingHit([60, 65, 40], 1)).toBe(true); // pod osadením
    expect(housingHit([90, 30, 65], 1.5)).toBe(false); // predná diera
    expect(housingHit([15, 15, 10], 0.75)).toBe(false); // diera v základni
    expect(housingHit([30, 30, 20], 1)).toBe(true);
    const p = ready('skrina');
    p.runCrash();
    run(p, false);
    expect(p.S.alarm).toBe('collision');
    expect(p.S.tip[0]).toBeLessThan(PARTS.skrina.corner[0] + 45);
  });
});
