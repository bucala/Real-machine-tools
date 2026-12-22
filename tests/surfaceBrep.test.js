import { beforeAll, describe, expect, it } from 'vitest';
import { exportStockStep } from '../src/core/step';
import { buildSurfaceBrep } from '../src/core/surfaceBrep';
import { interpret } from '../src/machines/cnc/gcode';
import { SAMPLES } from '../src/machines/cnc/programs';
import { createExecutor } from '../src/machines/cnc/sim';
import { defaultTools } from '../src/machines/cnc/tooling';
import { createStock } from '../src/machines/cnc/voxel';

// presný STEP obrobku z CNC centra: plochy s menovitými rozmermi, uzavreté teleso a skutočné závity
const O54 = [0, 0, 90],
  tools = defaultTools();
function run(text) {
  const prog = interpret(text, { o54: O54, tools }),
    stock = createStock({ min: [-50, -40, 50], max: [50, 40, 90], res: 0.7 }),
    ex = createExecutor({ moves: prog.moves, tools, o54: O54, stock });
  for (let i = 0; i < 1e6 && !ex.S.done && !ex.S.alarm; i++) ex.advance(5, { budget: 1e12 });
  return { prog, stock, ex };
}
const program = (...lines) => ['%', 'O1', 'G90 G94 G17 G21 G40 G49 G80', 'G54', ...lines, 'M30', '%'].join('\n');
const DRILL = ['T5 M6', 'S4500 M3', 'G0 X0. Y0.', 'G43 H5 Z30.', 'G0 Z5.', 'G98 G81 X0. Y0. Z-22. R2. F350', 'G80'];
const TAP = (feed = 900, z = -14) => [
  'G0 Z30.',
  'M5',
  'T11 M6',
  'S600 M3',
  'G0 X0. Y0.',
  'G43 H11 Z30.',
  'G0 Z10.',
  `G98 G84 X0. Y0. Z${z}. R4. F${feed}`,
  'G80',
];
// každá hrana patrí práve dvom plochám v opačnom smere
const openEdges = (m) => {
  const use = m.edges.map(() => [0, 0]);
  for (const f of m.faces) for (const l of f.loops) for (const q of l) use[q.e][q.same ? 0 : 1]++;
  return use.filter(([a, b]) => (a || b) && (a !== 1 || b !== 1)).length;
};

describe('obrobok z CNC centra v STEP', () => {
  let part;
  beforeAll(() => {
    part = run(SAMPLES().find((s) => s.id === 'p3').text);
  }, 30000);

  it('ukážka dobehne bez kolízie a vyreže štyri závity M10 do dier Ø8,5 so skosením Ø11', () => {
    expect(part.prog.errors).toEqual([]);
    expect(part.ex.S.alarm).toBeNull();
    expect(part.stock.threads).toHaveLength(4);
    for (const t of part.stock.threads) expect(t).toMatchObject({ d: 10, p: 1.5, rb: 4.25, ch: 5.5 });
    expect(part.stock.threads[0].o).toEqual([-35, -25, 89]);
  });
  it('plochy majú presné polomery a teleso je uzavreté', () => {
    const m = buildSurfaceBrep(part.stock.untapped().surface()),
      r = m.faces
        .filter((f) => f.type === 'cylinder')
        .map((f) => f.r)
        .sort((a, b) => a - b);
    // 4 diery Ø8,5, 4 rohy kapsy R5, 4 rohy obvodu R10
    [4.25, 4.25, 4.25, 4.25, 5, 5, 5, 5, 10, 10, 10, 10].forEach((v, i) => expect(r[i]).toBeCloseTo(v, 2));
    expect(r).toHaveLength(12);
    expect(openEdges(m)).toBe(0);
  });
  it('STEP: jedno teleso s počiatkom v nulovom bode a so skrutkovicou v každej diere', async () => {
    const text = await exportStockStep(part.stock, O54).text();
    expect(text.match(/MANIFOLD_SOLID_BREP/g)).toHaveLength(1);
    expect(text.match(/CYLINDRICAL_SURFACE/g)).toHaveLength(12);
    expect(text.match(/ADVANCED_FACE/g).length).toBeGreaterThan(4 * 1500);
    const z = [...text.matchAll(/CARTESIAN_POINT\('',\([^,]+,[^,]+,([^)]+)\)\)/g)].map((q) => Number(q[1]));
    expect(Math.max(...z)).toBeCloseTo(-1, 2);
    expect(Math.min(...z)).toBeCloseTo(-40, 2);
  });
});

describe('rezanie závitu', () => {
  it('bez predvŕtanej diery sa závitník zastaví na materiáli', () => {
    const { ex, stock } = run(program(...TAP().slice(2)));
    expect(ex.S.alarm.text).toMatch(/Ø8.5/);
    expect(stock.threads).toHaveLength(0);
  });
  it('plytká diera: závitník narazí na dno', () => {
    expect(run(program(...DRILL, ...TAP(900, -21))).ex.S.alarm).not.toBeNull();
  });
  it('posuv musí zodpovedať stúpaniu (F = S · P)', () => {
    expect(run(program(...DRILL, ...TAP(600))).prog.errors.length).toBeGreaterThan(0);
    const ok = run(program(...DRILL, ...TAP()));
    expect(ok.prog.errors).toEqual([]);
    expect(ok.ex.S.alarm).toBeNull();
    expect(ok.stock.threads[0]).toMatchObject({ ch: 0, rb: 4.25, depth: 14 });
  });
});
