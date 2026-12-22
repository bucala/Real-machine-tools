import { describe, expect, it } from 'vitest';
import { DOCK, FACE, KP, MON, STRIPS, feedAngle } from '../src/machines/precision/smoothAi';

describe('panel MAZATROL SmoothAi', () => {
  it('prvky klávesnice ležia na čele a neprekrývajú sa', () => {
    const list = Object.entries(KP);
    for (const [k, [x, y, r]] of list) {
      expect(x - r, k).toBeGreaterThan(0);
      expect(x + r, k).toBeLessThan(100);
      expect(y - r, k).toBeGreaterThan(0);
      expect(y + r, k).toBeLessThan(FACE.keypad.h);
    }
    for (let i = 0; i < list.length; i++)
      for (let j = i + 1; j < list.length; j++) {
        const [a, p] = list[i],
          [b, q] = list[j];
        expect(Math.hypot(p[0] - q[0], p[1] - q[1]), `${a} – ${b}`).toBeGreaterThan(p[2] + q[2]);
      }
    for (const [x, y, w, h] of STRIPS)
      for (const [k, [cx, cy, r]] of list) {
        const dx = Math.max(x - cx, 0, cx - x - w),
          dy = Math.max(y - cy, 0, cy - y - h);
        expect(Math.hypot(dx, dy), k).toBeGreaterThan(r);
      }
  });
  it('obrazovky sú v rámoch a ukazovateľ posuvu sleduje stupnicu', () => {
    for (const f of [FACE.monitor, FACE.screen]) {
      const [x, y, w, h] = f.screen;
      expect(x + w).toBeLessThan(100);
      expect(y + h).toBeLessThan(f.h);
    }
    for (const b of DOCK) expect(b.y + b.h).toBeLessThanOrEqual(MON[1]);
    expect(feedAngle(75)).toBeCloseTo(0, 6);
    expect(feedAngle(150)).toBeCloseTo(-feedAngle(0), 6);
  });
});
