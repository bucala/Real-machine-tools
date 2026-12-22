import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { DRESS, dressMachine } from '../src/machines/precision/cladding';

// Detaily krytov: každá plocha sa osadí na svoju skupinu a jej poloha platí v sústave stroja.
const scene = (id) => {
  const root = new THREE.Group(),
    G = {};
  root.position.set(3, 0, -2);
  for (const [, , part] of DRESS[id].faces) {
    if (G[part]) continue;
    G[part] = new THREE.Group();
    G[part].position.set(1.5, 0.5, -4);
    root.add(G[part]);
  }
  return { root, G };
};

describe('detaily krytov moderných strojov', () => {
  it.each(Object.keys(DRESS))('%s: osadí všetky plochy na svoje miesto', (id) => {
    const { root, G } = scene(id);
    expect(dressMachine(id, root, G)).toBe(DRESS[id].faces.length);
    root.updateMatrixWorld(true);
    const inv = root.matrixWorld.clone().invert();
    const seen = {};
    for (const [side, at, part] of DRESS[id].faces) {
      const k = `${part}:${side}`;
      const g = G[part].children.filter((c) => c.name === `kryt-detail-${side}`)[(seen[k] = (seen[k] ?? -1) + 1)];
      const box = new THREE.Box3().setFromObject(g).applyMatrix4(inv);
      const axis = { F: 'z', B: 'z', L: 'x', R: 'x', T: 'y' }[side];
      // prvky začínajú na ploche a vyčnievajú najviac 90 mm von
      const [near, far] =
        side === 'B' || side === 'L' ? [-box.max[axis], -box.min[axis]] : [box.min[axis], box.max[axis]];
      const d = side === 'B' || side === 'L' ? -at : at;
      expect(near).toBeGreaterThanOrEqual(d - 1e-6);
      expect(far).toBeLessThan(d + 0.9);
    }
  });
  it('neznámy stroj nechá bez zmeny', () => {
    const root = new THREE.Group();
    expect(dressMachine('ine', root, {})).toBe(0);
    expect(root.children).toHaveLength(0);
  });
});
