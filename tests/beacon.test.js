import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { beaconLights, beaconState, createBeacon } from '../src/core/beacon';

const lamp = () => new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshStandardMaterial());

describe('signálny maják', () => {
  it('stav stroja: vypnutie má prednosť pred alarmom, alarm pred chodom', () => {
    expect(beaconState({ power: false, alarm: true, run: true })).toBe('off');
    expect(beaconState({ alarm: true, run: true })).toBe('alarm');
    expect(beaconState({ run: true, done: true })).toBe('run');
    expect(beaconState({ wait: true })).toBe('wait');
    expect(beaconState({ done: true })).toBe('done');
    expect(beaconState({})).toBe('ready');
  });
  it('chod svieti trvale, alarm a čakanie blikajú vždy len jednou farbou', () => {
    const seen = (state) => {
      const s = { red: new Set(), yellow: new Set(), green: new Set() };
      for (let t = 0; t < 5; t += 0.05) for (const [c, on] of Object.entries(beaconLights(state, t))) s[c].add(on);
      return Object.fromEntries(Object.entries(s).map(([c, v]) => [c, v.size > 1 ? 'blink' : [...v][0]]));
    };
    expect(seen('off')).toEqual({ red: false, yellow: false, green: false });
    expect(seen('run')).toEqual({ red: false, yellow: false, green: true });
    expect(seen('ready')).toEqual({ red: false, yellow: true, green: false });
    expect(seen('alarm')).toEqual({ red: 'blink', yellow: false, green: false });
    expect(seen('wait')).toEqual({ red: false, yellow: 'blink', green: false });
    expect(seen('done')).toEqual({ red: false, yellow: false, green: 'blink' });
  });
  it('segmenty majú vlastný materiál, takže sa nerozsvietia tlačidlá rovnakej farby', () => {
    const red = lamp(),
      shared = red.material,
      b = createBeacon({ red, green: lamp() });
    expect(red.material).not.toBe(shared);
    for (let i = 0; i < 4; i++) b.set('alarm', 0.05);
    expect(red.material.emissiveIntensity).toBeGreaterThan(0.5);
    expect(shared.emissiveIntensity).toBe(1);
    expect(shared.emissive.getHex()).toBe(0);
  });
});
