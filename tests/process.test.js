import { describe, expect, it } from 'vitest';
import {
  VB_MAX,
  chatter,
  chatterRipple,
  chipColor,
  chipForm,
  chipLook,
  roughness,
  toolLife,
  vbFromUse,
  wearEffects,
  wearStep,
} from '../src/core/process';

describe('fyzika rezu', () => {
  it('Taylor: vyššia rezná rýchlosť skracuje trvanlivosť, spekaný karbid vydrží viac', () => {
    expect(toolLife(30, 'steel', 'hss')).toBeGreaterThan(20);
    expect(toolLife(40, 'steel', 'hss')).toBeLessThan(toolLife(30, 'steel', 'hss') / 5);
    expect(toolLife(180, 'steel', 'sk')).toBeGreaterThan(10);
    expect(toolLife(180, 'steel', 'sk')).toBeLessThan(20);
  });
  it('opotrebenie: zábeh, lineárna oblasť a koniec trvanlivosti pri VB 0,3 mm', () => {
    expect(vbFromUse(0)).toBe(0);
    expect(vbFromUse(1)).toBeCloseTo(VB_MAX, 3);
    expect(vbFromUse(0.1)).toBeGreaterThan(0.1 * VB_MAX);
    let s = { used: 0 };
    s = wearStep(s, 1, { vc: 30, mat: 'steel', tool: 'hss', coolant: true });
    const dry = wearStep({ used: 0 }, 1, { vc: 30, mat: 'steel', tool: 'hss', coolant: false });
    expect(dry.used).toBeCloseTo(s.used * 1.4, 6);
    expect(wearStep({ used: 0 }, 1000, { vc: 30, mat: 'steel', tool: 'hss' }).broken).toBe(true);
  });
  it('dôsledky opotrebenia: väčší rozmer, horšia drsnosť a vyššie zaťaženie', () => {
    const e = wearEffects(0.3);
    expect(e.dR).toBeCloseTo(0.0315, 3);
    expect(e.raK).toBeCloseTo(2.5, 5);
    expect(e.level).toBe('worn');
    expect(wearEffects(0.35).level).toBe('critical');
    expect(roughness({ f: 0.2, rEps: 0.8 })).toBeCloseTo(1.5625, 3);
    expect(roughness({ f: 0.2, rEps: 0.8, chatter: 1 })).toBeCloseTo(1.5625 * 3.5, 3);
  });
  it('chvenie rastie so štíhlosťou a hĺbkou rezu, podopretie ho znižuje', () => {
    const a = chatter({ ap: 1, slender: 2, rpm: 350 }),
      b = chatter({ ap: 1, slender: 10, rpm: 350 }),
      c = chatter({ ap: 1, slender: 10, rpm: 350, supported: true });
    expect(b.risk).toBeGreaterThan(a.risk);
    expect(c.risk).toBeLessThan(b.risk);
    expect(b.level).toBeGreaterThan(0);
    expect(chatterRipple(0, 3)).toBe(0);
    expect(Math.abs(chatterRipple(1, 0.4))).toBeGreaterThan(0);
  });
  it('trieska: farba podľa teploty, tvar podľa posuvu a materiálu', () => {
    expect(chipColor('steel', 150)).toBe(0xbfc4c8);
    expect(chipColor('steel', 350)).toBe(0x3b5fa8);
    expect(chipForm({ mat: 'steel', f: 0.05, ap: 0.5 })).toBe('ribbon');
    expect(chipForm({ mat: 'steel', f: 0.3, ap: 1 })).toBe('segment');
    expect(chipForm({ mat: 'cast', f: 0.05, ap: 0.5 })).toBe('needle');
    const hot = chipLook({ mat: 'steel', vc: 200, f: 0.2 }),
      cool = chipLook({ mat: 'steel', vc: 200, f: 0.2, coolant: true });
    expect(hot.temp).toBeGreaterThan(cool.temp);
    expect(hot.scale).toHaveLength(3);
  });
});
