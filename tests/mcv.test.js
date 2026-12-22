import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { interpret } from '../src/machines/cnc/gcode';
import { createExecutor } from '../src/machines/cnc/sim';
import { createStock } from '../src/machines/cnc/voxel';
import { surfaceZ } from '../src/machines/cnc/measure';
import { defaultTools } from '../src/machines/cnc/tooling';
import { MCV, validateTool } from '../src/machines/precision/profiles';
import { HOUSING_CRASH, LONG_BALL, bladeAngle, hubZ, progImpeller, shroudZ } from '../src/machines/cnc/impeller';
import { ITNC_CONTROL_LAYOUT, ITNC_MONITOR_LAYOUT, itncKeyLayout } from '../src/machines/cnc/itncLayout';
import { CNC_SCREENS, cncHmiHit } from '../src/machines/cnc/cncScreen';
import { createMcvModel } from '../src/machines/precision/mcvModel';
import { MCV_LAYOUT, armPhase } from '../src/machines/precision/mcvLayout';

const tools = () => [...defaultTools(), LONG_BALL()];
const run = (text, half, height, res) => {
  const T = tools(),
    o54 = [0, 0, 50 + height],
    prog = interpret(text, { o54, tools: T, mach: MCV }),
    stock = createStock({ min: [-half[0], -half[1], 50], max: [half[0], half[1], 50 + height], res }),
    ex = createExecutor({ moves: prog.moves, tools: T, o54, stock, fixture: { r: 35, h: 50 }, kc: 800, mach: MCV });
  for (let i = 0; i < 9000 && !ex.S.done && !ex.S.alarm; i++) ex.advance(20, { budget: 3e7 });
  return { prog, stock, ex, o54 };
};

describe('MAS MCV 1000 SPRINT 5AX: program a kolízie', () => {
  it('obežné koleso sa vyrobí súvisle v piatich osiach bez alarmu', { timeout: 60000 }, () => {
    const { prog, stock, ex, o54 } = run(progImpeller(), [45, 45], 45, 2);
    expect(prog.dialect).toBe('heidenhain');
    expect(prog.errors).toEqual([]);
    expect(prog.warns).toEqual([]);
    expect(ex.S.alarm).toBeNull();
    expect(ex.S.done).toBe(true);
    const at = (r, deg) => {
      const a = (deg * Math.PI) / 180;
      return surfaceZ(stock, o54, r * Math.cos(a), r * Math.sin(a));
    };
    for (let b = 0; b < 6; b++)
      for (const r of [18, 24, 30, 36]) {
        expect(Math.abs(at(r, bladeAngle(r) + b * 60) - shroudZ(r))).toBeLessThan(0.4); // vrch lopatky
        expect(Math.abs(at(r, bladeAngle(r) + b * 60 + 30) - hubZ(r))).toBeLessThan(0.3); // dno kanála
      }
  });
  it('vreteno nízko nad obrobkom narazí do domčeka kolísky, po zdvihu prejde', () => {
    const crash = run(HOUSING_CRASH().text, [50, 40], 40, 2);
    expect(crash.ex.S.alarm).toMatchObject({ kind: 'crash', line: 13 });
    expect(crash.ex.S.pose.m[0]).toBeLessThan(MCV.guard[1].x[0]);
    const ok = run(HOUSING_CRASH().text.replace('L Z+5 R0 FMAX', 'L Z+150 R0 FMAX'), [50, 40], 40, 2);
    expect(ok.ex.S.alarm).toBeNull();
    expect(ok.ex.S.done).toBe(true);
  });
  it('nástroj musí vyhovovať zásobníku', () => {
    for (const t of tools()) expect(() => validateTool(MCV.id, t)).not.toThrow();
    expect(() => validateTool(MCV.id, { d: 140, l: 100 })).toThrow();
    expect(() => validateTool(MCV.id, { d: 20, l: 360 })).toThrow();
    expect(() => validateTool('c32', { d: 140, l: 360 })).not.toThrow();
  });
});

describe('MAS MCV 1000: pult iTNC 530', () => {
  it('klávesy sa neprekrývajú a zmestia sa na dosku', () => {
    const keys = itncKeyLayout(),
      round = [...Object.values(ITNC_CONTROL_LAYOUT.buttons), ...Object.values(ITNC_CONTROL_LAYOUT.dials)].map((p) => ({
        ...p,
        w: p.r * 2,
        d: p.r * 2,
      })),
      all = [...keys, ...round];
    all.forEach((a, i) => {
      expect(Math.abs(a.x) + a.w / 2).toBeLessThan(ITNC_CONTROL_LAYOUT.width / 2);
      expect(a.z + a.d / 2).toBeLessThan(ITNC_CONTROL_LAYOUT.depth);
      for (const b of all.slice(i + 1))
        expect(
          Math.abs(a.x - b.x) >= (a.w + b.w) / 2 - 0.001 || Math.abs(a.z - b.z) >= (a.d + b.d) / 2 - 0.001,
          `${a.label} × ${b.label}`,
        ).toBe(true);
    });
    expect(
      keys
        .filter((k) => k.control)
        .map((k) => k.control)
        .sort(),
    ).toEqual(['coolant', 'light', 'reset', 'single']);
  });
  it('klávesy obrazovky ležia mimo displeja', () => {
    const s = ITNC_MONITOR_LAYOUT.screen;
    for (const k of ITNC_MONITOR_LAYOUT.keys)
      expect(Math.abs(k.x - s.x) >= (k.width + s.width) / 2 || Math.abs(k.y - s.y) >= (k.height + s.height) / 2).toBe(
        true,
      );
  });
  it('pravé softvérové klávesy ovládajú stroj na každej stránke', () => {
    const D = CNC_SCREENS.itnc;
    for (const [tab] of D.tabs)
      for (const k of D.keys)
        expect(cncHmiHit('itnc', { scrTab: tab, speed: 1, fo: 100 }, k.x + k.w / 2, k.y + k.h / 2)).toEqual({
          id: k.id,
        });
  });
});

const setup = () => {
  const root = new THREE.Group(),
    G = {},
    M = Object.fromEntries(
      'cab cab2 dark anth steel steelD inox table red black glass tool coat holder flute'
        .split(' ')
        .map((k) => [k, new THREE.MeshStandardMaterial({ transparent: k === 'glass' })]),
    ),
    PY = MCV.pivotY,
    m = createMcvModel({ root, G, M, tex: () => ({ tx: new THREE.Texture(), redraw() {} }), MC: MCV, PY });
  // rovnaké priradenie osí ako v cnc/cncScene.js
  const pose = ([x, y, z], a = 0) => {
    m.xG.position.x = x / 100;
    m.yG.position.z = -y / 100;
    m.zG.position.y = PY + z / 100;
    m.aG.rotation.x = (a * Math.PI) / 180;
    m.updateAxes();
    root.updateMatrixWorld(true);
  };
  return { root, G, m, PY, pose };
};
const boxOf = (o) => new THREE.Box3().setFromObject(o);
const at = (o) => o.getWorldPosition(new THREE.Vector3());

describe('MAS MCV 1000: 3D model', () => {
  it('v osiach X a Y ide stôl, vreteno ostáva na mieste a ide len v osi Z', () => {
    const { m, PY, pose } = setup();
    pose([0, 0, 0]);
    expect(at(m.cG).y * 100).toBeCloseTo(1250); // plocha stola podľa katalógu
    pose([300, -200, 100]);
    expect(at(m.sp).toArray()).toEqual([0, expect.closeTo(PY + 1), 0]);
    expect(at(m.cG).x).toBeCloseTo(-3);
    expect(at(m.cG).z).toBeCloseTo(-2);
    const p = m.machinePoint([-3, PY + 1, 2]);
    expect([p.x, p.z]).toEqual([0, 0]);
  });
  it('domčeky kolísky na modeli ležia v oblasti, ktorú stráži simulátor', () => {
    const { root, PY, pose } = setup();
    pose([0, 0, 480]);
    for (const [names, g] of [
      [['A-housing-left', 'A-motor-box'], MCV.guard[0]],
      [['A-housing-right', 'A-service-box'], MCV.guard[1]],
    ])
      for (const n of names) {
        const b = boxOf(root.getObjectByName(n));
        expect(b.min.x * 100).toBeGreaterThan(g.x[0] - 12);
        expect(b.max.x * 100).toBeLessThan(g.x[1] + 12);
        expect(Math.max(b.max.z, -b.min.z) * 100).toBeLessThan(g.y);
        expect((b.max.y - PY) * 100).toBeLessThan(g.top + 8);
      }
  });
  it('kolíska sa pri krajných uhloch zmestí medzi domčeky a nad stôl', () => {
    const { root, m, pose } = setup();
    for (const a of [-110, -60, 0, 60, 110]) {
      pose([0, 0, 480], a);
      const b = boxOf(m.aG);
      expect(b.min.y).toBeGreaterThan(9.1);
      expect(boxOf(root.getObjectByName('cradle-body')).max.x).toBeLessThan(3.3);
    }
  });
  it('stôl v krajných polohách nenarazí do kabíny', () => {
    const { m, pose } = setup();
    for (const x of MCV.X)
      for (const y of MCV.Y) {
        pose([x, y, 480]);
        const b = boxOf(m.aG).union(boxOf(m.tableX.getObjectByName('A-motor-box')));
        b.union(boxOf(m.tableX.getObjectByName('A-service-box')));
        expect(b.min.x).toBeGreaterThan(MCV_LAYOUT.left + 0.1);
        expect(b.max.x).toBeLessThan(MCV_LAYOUT.right - 0.1);
        expect(b.max.z).toBeLessThan(8.6); // dverná lišta
        expect(b.min.z).toBeGreaterThan(-7.35);
      }
  });
  it('ľavé krídlo sa odsunie za biely panel, pravé pole ostane a kabína je po zatvorení bez škár', () => {
    const { m, root } = setup(),
      L = MCV_LAYOUT,
      leaf = root.getObjectByName('door-left-leaf'),
      fixed = root.getObjectByName('door-right-leaf'),
      move = (doorK) => {
        m.updateGeometry({ doorK, panelA: 0, panelYaw: 0 });
        root.updateMatrixWorld(true);
        return [leaf, fixed].map((o) => boxOf(o.getObjectByName('red-leaf')));
      };
    expect(m.doors).toEqual([leaf]);
    const [a, b] = move(0);
    expect(a.min.x).toBeLessThan(L.panelRight); // siaha za biely panel
    expect(a.max.x).toBeGreaterThan(b.min.x + 0.2); // a pred pravé pole
    const corner = boxOf(root.getObjectByName('red-corner')),
      header = boxOf(root.getObjectByName('door-header'));
    expect(corner.max.z).toBeGreaterThan(b.min.z); // roh dosadá na pole aj na bočnú stenu
    expect(corner.min.z).toBeLessThan(8.9);
    expect(header.min.y).toBeLessThan(b.max.y);
    expect(header.max.y).toBeGreaterThan(L.roof - 0.1);
    expect(b.max.y).toBeCloseTo(a.max.y, 5); // pevné pole je rovnako vysoké ako posuvné krídlo
    expect(b.min.y).toBeCloseTo(a.min.y, 5);
    const rail = boxOf(root.getObjectByName('top-rail'));
    expect(rail.max.z).toBeLessThan(b.min.z); // lišta neprečnieva pred dvere
    expect(rail.max.y - a.max.y).toBeLessThan(0.3);
    expect(rail.min.x).toBeGreaterThanOrEqual(L.panelRight - 0.01);
    expect(rail.max.x).toBeLessThan(L.right - 2);
    expect(boxOf(root.getObjectByName('white-front-panel')).max.y).toBeGreaterThan(rail.max.y);
    const [c, d] = move(1);
    expect(d.min.x).toBeCloseTo(b.min.x);
    expect(b.min.x - c.max.x).toBeGreaterThan(7); // voľný otvor
    expect(c.min.x).toBeGreaterThan(L.left + 0.1);
    expect(boxOf(leaf.getObjectByName('door-handle')).min.x).toBeGreaterThan(L.panelRight); // madlo ostane prístupné
    expect(boxOf(leaf.getObjectByName('black-window-frame')).max.z).toBeLessThan(L.front + 0.86); // za plechom panela
    expect(boxOf(leaf.getObjectByName('red-leaf')).min.z).toBeGreaterThan(
      boxOf(fixed.getObjectByName('black-window-frame')).max.z,
    );
  });
  it('rameno chytí nástroj vo vretene aj v čakacom mieste a vymení ich', () => {
    const { m, PY, pose } = setup();
    pose([0, MCV.tcY, MCV.nose[1] - 80]); // miesto výmeny v cnc/sim.js
    const change = { from: 3, to: 8 },
      T = tools();
    m.updateTransfer(change, 0.4, T, 3);
    m.sp.updateWorldMatrix(true, true);
    m.armG.updateWorldMatrix(true, true);
    const grips = m.armG.children.filter((o) => o.name === 'arm-tool').map(at);
    const spindle = grips.find((p) => Math.abs(p.x) < 0.01);
    expect(spindle.y).toBeCloseTo(PY + (MCV.nose[1] - 80) / 100);
    expect(spindle.z).toBeCloseTo(0);
    const other = grips.find((p) => p !== spindle);
    expect(other.distanceTo(at(m.ready))).toBeLessThan(0.01);
    expect(m.toolG.visible).toBe(false);
    m.updateTransfer(change, 0.75, T, 8);
    expect(m.toolG.visible).toBe(true);
    m.updateTransfer(null, 0, T, 8);
    expect(m.ready.visible).toBe(false);
    expect(m.pockets[7].visible).toBe(false);
    expect(armPhase(1).turn).toBe(360);
  });
});
