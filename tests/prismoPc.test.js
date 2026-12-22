import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CAUGHT, CRASH_AFTER, GAME_KEY, gameLocked, playerMoved, resetGameLock } from '../src/ui/pc/gameLock';
import { GH, GW, MAP, castRay, createGame, solid } from '../src/ui/pc/game';
import { loadProtocols, makeProtocol, protocolHtml, samples, storeProtocols, verdictOk } from '../src/ui/pc/protocols';

const memory = () => {
  const m = new Map();
  return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), clear: () => m.clear() };
};
beforeEach(() => {
  vi.stubGlobal('localStorage', memory());
  resetGameLock();
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('hra na počítači', () => {
  it('spadne 2 s po prvom pohybe, upozorní aplikáciu a zostane zamknutá', () => {
    vi.useFakeTimers();
    const sent = [];
    vi.stubGlobal('dispatchEvent', (e) => sent.push(e.type));
    const crash = vi.fn();
    expect(gameLocked()).toBe(false);
    expect(playerMoved(crash)).toBe(true);
    vi.advanceTimersByTime(CRASH_AFTER - 1);
    expect(playerMoved(crash)).toBe(false); // ďalší pohyb časovač neposunie
    expect(crash).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(crash).toHaveBeenCalledTimes(1);
    expect(sent).toEqual([CAUGHT]);
    expect(localStorage.getItem(GAME_KEY)).toBe('crashed');
    resetGameLock(); // nové načítanie stránky
    expect(gameLocked()).toBe(true);
    localStorage.clear(); // vymazané údaje prehliadača
    expect(gameLocked()).toBe(false);
  });
  it('bez úložiska ostane zamknutá aspoň do zatvorenia stránky', () => {
    vi.useFakeTimers();
    vi.stubGlobal('localStorage', undefined);
    vi.stubGlobal('dispatchEvent', () => {});
    playerMoved();
    vi.advanceTimersByTime(CRASH_AFTER);
    expect(gameLocked()).toBe(true);
  });
  it('státie ani streľba nie sú pohyb; pohyb sa hlási raz a steny nepustia', () => {
    const G = createGame();
    expect(G.step(0.05)).toBe(false);
    G.press('fire', true);
    expect(G.step(0.05)).toBe(false);
    expect(G.S.ammo).toBe(49);
    G.press('up', true);
    expect(G.step(0.05)).toBe(true);
    expect(G.step(0.05)).toBe(false);
    for (let i = 0; i < 400; i++) G.step(0.05);
    expect(solid(G.S.x, G.S.y)).toBe(false);
  });
  it('mapa je uzavretá, lúč nájde stenu a obraz je celý nakreslený', () => {
    expect(new Set(MAP.map((r) => r.length)).size).toBe(1);
    expect(castRay(2.5, 7.5, -1, 0).d).toBeCloseTo(1.5, 6);
    const out = new Uint8ClampedArray(GW * GH * 4);
    createGame().render(out);
    for (let y = 0; y < 168; y++) expect(out[(y * GW + 7) * 4 + 3]).toBe(255);
  });
});

describe('protokoly na počítači', () => {
  it('vzory: teleso vyhovuje, koleso nie', () => {
    const [a, b] = samples();
    expect(verdictOk(a)).toBe(true);
    expect(verdictOk(b)).toBe(false);
    expect(b.results.filter((r) => !r.ok).map((r) => r.id)).toEqual(['Fr']);
  });
  it('protokol z merania sa uloží, načíta a text z formulára sa v HTML ošetrí', () => {
    const report = { plan: 'teleso', temp: 20, comp: true, results: samples()[0].results };
    const p = makeProtocol(
      report,
      { part: 'Diel', number: 'V-1', order: '2026/0160', by: '<b>x</b>', note: '' },
      new Date(2026, 11, 22, 8, 5),
    );
    expect(p.file).toBe('2026-12-22_teleso_2026-0160.pdf');
    storeProtocols([p]);
    expect(loadProtocols()).toEqual([p]);
    expect(protocolHtml(p)).toContain('&lt;b&gt;x&lt;/b&gt;');
    localStorage.setItem('rmt-pc-protocols', '{zlé');
    expect(loadProtocols()).toEqual([]);
  });
});
