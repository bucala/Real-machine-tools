import { describe, expect, it } from 'vitest';
import { area, chain, gcode, offset, parseDXF, parsePoints, pathLength, toolpath } from '../src/core/cam';
import { interpret } from '../src/machines/cnc/gcode';
import { MODELS } from '../src/machines/cnc/kin';
import { defaultTools } from '../src/machines/cnc/tooling';

const dxf = (ents) => ['0', 'SECTION', '2', 'ENTITIES', ...ents.flat(), '0', 'ENDSEC', '0', 'EOF'].join('\n');
const line = (x1, y1, x2, y2) => ['0', 'LINE', '8', '0', '10', x1, '20', y1, '11', x2, '21', y2];

describe('jednoduchý CAM', () => {
  it('DXF: čiary sa spoja do uzavretej kontúry aj pri opačnom smere entít', () => {
    const ents = parseDXF(dxf([line(0, 0, 40, 0), line(40, 30, 40, 0), line(40, 30, 0, 30), line(0, 0, 0, 30)]));
    expect(ents).toHaveLength(4);
    const c = chain(ents);
    expect(c).toHaveLength(1);
    expect(c[0].closed).toBe(true);
    expect(Math.abs(area(c[0].pts))).toBeCloseTo(1200, 6);
  });
  it('DXF: kružnica a lomená čiara s vydutím', () => {
    const t = dxf([
      ['0', 'CIRCLE', '10', '0', '20', '0', '40', '10'],
      ['0', 'LWPOLYLINE', '90', '2', '70', '1', '10', '0', '20', '0', '42', '1', '10', '20', '20', '0', '42', '1'],
    ]);
    const c = chain(parseDXF(t));
    expect(c).toHaveLength(2);
    expect(Math.abs(area(c[0].pts))).toBeCloseTo(Math.PI * 100, 0);
    expect(Math.abs(area(c[1].pts))).toBeCloseTo(Math.PI * 100, 0);
  });
  it('ofset: vonkajšia kontúra sa zväčší o polomer so zaoblenými rohmi, vnútorná zmenší', () => {
    const sq = [
      [0, 0],
      [40, 0],
      [40, 30],
      [0, 30],
    ];
    const out = toolpath({ pts: sq, closed: true }, { side: 'out', toolD: 10 });
    // plocha 50 × 40 bez rohov + štyri štvrťkruhy r = 5
    expect(Math.abs(area(out.pts))).toBeCloseTo(1200 + 2 * 5 * 70 + Math.PI * 25, 0);
    expect(area(out.pts)).toBeLessThan(0); // smer hodinových ručičiek (súsledné frézovanie)
    const inn = toolpath({ pts: sq, closed: true }, { side: 'in', toolD: 10 });
    expect(Math.abs(area(inn.pts))).toBeCloseTo(30 * 20, 3);
    expect(inn.warn).toHaveLength(0);
    const tiny = toolpath({ pts: sq, closed: true }, { side: 'in', toolD: 40 });
    expect(tiny.warn.length).toBe(1);
    expect(offset(sq, 1).pts).toHaveLength(4); // doľava od proti smeru hodín = dovnútra (priesečníky)
    expect(offset(sq, -1).pts.length).toBeGreaterThan(4); // von: oblúky na rohoch
  });
  it('G-kód prejde interpretom CNC jadra a má vrstvy do hĺbky', () => {
    const pts = parsePoints('0 0\n40;0\n40,30\n0 30');
    const { text, warn } = gcode([{ pts, closed: true }], {
      side: 'out',
      toolD: 10,
      depth: 6,
      step: 2,
      feed: 1200,
      plunge: 300,
      rpm: 8000,
      safe: 30,
      tool: 2,
    });
    expect(warn).toHaveLength(0);
    expect(text).toContain('G1 Z-2. F300');
    expect(text).toContain('G1 Z-6. F300');
    expect(text.trim().endsWith('%')).toBe(true);
    expect(pathLength(pts, true)).toBe(140);
    const pr = interpret(text, { o54: [0, 0, 90], tools: defaultTools(), mach: MODELS.c32 });
    expect(pr.errors).toEqual([]);
    expect(pr.moves.length).toBeGreaterThan(20);
  });
});
