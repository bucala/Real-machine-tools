import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { baseMats, makeKit } from '../src/core/kit';
import { makeDetail } from '../src/core/detail';
import { buildPrismo, PM } from '../src/machines/precision/prismoModel';
import { SCREEN } from '../src/machines/precision/prismoDesk';
import { buildIntegrex, IM } from '../src/machines/precision/integrexModel';
import { buildAgie, AG } from '../src/machines/precision/agieModel';

// Detailné modely sa musia postaviť aj bez DOM (textúry z canvasu sú vtedy null)
// a zachovať API, ktoré používajú prismo.jsx / integrex.jsx.
const setup = () => {
  const base = baseMats('#d8dadc', '#3a3d40');
  const M = new Proxy(base, {
    get: (o, k) => (k in o ? o[k] : (o[k] = new THREE.MeshStandardMaterial())),
  });
  const kit = makeKit(M),
    det = makeDetail(kit, M),
    root = new THREE.Group(),
    G = {};
  const grp = (k, parent = root) => {
    const g = new THREE.Group();
    g.userData.part = k;
    parent.add(g);
    G[k] = g;
    return g;
  };
  return { kit, det, M, grp, root, G };
};

describe('PRISMO detailed model', () => {
  it('builds with the kinematic chain and named detail parts', () => {
    const ctx = setup(),
      m = buildPrismo(ctx);
    for (const k of ['bridge', 'carriage', 'ram', 'head', 'ball', 'chain']) expect(m[k], k).toBeTruthy();
    for (const n of ['granite-table', 'granite-threaded-inserts', 'reference-sphere', 'ruby-stylus-tip'])
      expect(ctx.root.getObjectByName(n), n).toBeTruthy();
    expect(ctx.root.getObjectByName('x-axis-bellows')).toBeTruthy();
    expect(ctx.root.getObjectByName('energy-chain')).toBeTruthy();
    // stôl leží na výške PM.GT
    const box = new THREE.Box3().setFromObject(ctx.root.getObjectByName('granite-table'));
    expect(box.max.y).toBeCloseTo(PM.GT, 1);
  });
  it('maják stojí na pravom stĺpe portálu, jazdí s ním a neprekáža vozíku', () => {
    const ctx = setup(),
      m = buildPrismo(ctx),
      sig = ctx.root.getObjectByName('beacon');
    m.setTip(700, 0, 300, 'T1', 0); // vozík úplne vpravo
    ctx.root.updateMatrixWorld(true);
    expect(sig.parent).toBe(m.bridge);
    const b = new THREE.Box3().setFromObject(sig);
    expect(b.min.y).toBeCloseTo(PM.BEAM + 2.6, 2);
    expect(b.max.x).toBeLessThan(PM.HX1 - 0.3);
    expect(b.intersectsBox(new THREE.Box3().setFromObject(m.carriage))).toBe(false);
  });
  it('pracovisko má zostavu HP v skutočnej veľkosti a stojí mimo stroja', () => {
    const ctx = setup(),
      m = buildPrismo(ctx);
    ctx.root.updateMatrixWorld(true);
    const size = (n) => new THREE.Box3().setFromObject(ctx.root.getObjectByName(n)).getSize(new THREE.Vector3());
    const pc = size('hp-z2-tower-g1i');
    expect(pc.x).toBeCloseTo(1.75, 1);
    expect(pc.y).toBeCloseTo(3.94, 1);
    expect(pc.z).toBeCloseTo(4.26, 1);
    expect(size('hp-monitor-34').x).toBeCloseTo(8.08, 1);
    expect(size('hp-keyboard').x).toBeCloseTo(4.36, 1);
    expect(ctx.root.getObjectByName('hp-mouse')).toBeTruthy();
    // obraz 21 : 9 na zakrivenej ploche; dvojklik ho hľadá podľa m.display
    expect(m.display).toBe(ctx.root.getObjectByName('hp-monitor-display'));
    const d = size('hp-monitor-display');
    expect(d.x / d.y).toBeCloseTo(SCREEN.px[0] / SCREEN.px[1], 1);
    // pult začína za bokom podstavca
    const tray = new THREE.Box3().setFromObject(ctx.root.getObjectByName('desk-keyboard-tray'));
    expect(tray.min.x).toBeGreaterThan(PM.HX1);
  });
});

describe('INTEGREX detailed model', () => {
  it('builds and keeps the W-axis covers and Y bellows in sync with the axes', () => {
    const ctx = setup(),
      m = buildIntegrex(ctx);
    for (const k of ['sp2Car', 'ySlide', 'bHead', 'toolMount', 'sync']) expect(m[k], k).toBeTruthy();
    const cover = ctx.root.getObjectByName('w-axis-telescopic-cover');
    expect(cover).toBeTruthy();
    expect(ctx.root.getObjectByName('atc-window-panel')).toBeTruthy();
    const yb = ctx.root.getObjectByName('y-axis-bellows');
    expect(yb).toBeTruthy();
    // pohyb W: kryt sa natiahne / zloží bez výnimky
    m.sp2Car.position.x = IM.X0 + 650 / 100;
    m.sync();
    m.sp2Car.position.x = IM.X0 + 3113 / 100;
    m.sync();
    // pohyb Y: mech sa skryje pri nulovej dĺžke a natiahne pri plnej
    m.ySlide.position.z = -0.1;
    m.sync();
    expect(yb.visible).toBe(false);
    m.ySlide.position.z = 2.5;
    m.sync();
    expect(yb.visible).toBe(true);
    expect(yb.scale.z).toBeGreaterThan(2);
  });
});

describe('Agie Charmilles CUT F 600 model', () => {
  it('builds without DOM and lowers the tank door below the table', () => {
    const ctx = setup(),
      m = buildAgie(ctx);
    for (const k of ['setAxes', 'setDoor', 'setLevel', 'display', 'spool', 'con', 'estop', 'mainKnob'])
      expect(m[k], k).toBeTruthy();
    expect(m.lamps).toHaveLength(3);
    expect(ctx.root.getObjectByName('agie-plinth')).toBeTruthy();
    m.setDoor(0);
    expect(m.door.position.y).toBeCloseTo(AG.DOOR[0]);
    m.setDoor(1);
    // vrch dverí po spustení nesmie prekážať nad upínacím rámom
    expect(m.door.position.y + AG.DOOR[1] - AG.DOOR[0]).toBeLessThanOrEqual(AG.TY + 1e-6);
    // spodok dverí zostane nad spodkom sokla (skrytý v sokli, nevytŕča pod ním)
    expect(m.door.position.y).toBeGreaterThan(1.62);
    m.setAxes(300, 200, 40, 0, 0, true);
    expect(m.wireTop.y).toBeGreaterThan(m.wireBot.y);
  });
});
