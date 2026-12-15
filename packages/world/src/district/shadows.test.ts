import { describe, expect, it } from 'vitest';
import { convexHull, towerShadows } from './shadows.js';
import type { TowerBox } from './towers.js';

const box: TowerBox = {
  minX: 0,
  maxX: 10,
  minZ: 0,
  maxZ: 10,
  base: 0,
  top: 100,
  kind: 'facade',
  facade: 'curtain',
  tint: '#ffffff',
  shift: 0,
  storey: 3.5,
  floorFrom: 0,
};

describe('tower shadows', () => {
  it('hulls a square with a point inside it to the square', () => {
    const hull = convexHull([
      [0, 0],
      [4, 0],
      [4, 4],
      [0, 4],
      [2, 2],
    ]);
    expect(hull).toHaveLength(4);
  });

  it('casts away from the sun, as long as height over the sun’s slope', () => {
    /* Sun due +x at 45 degrees: a 100 m tower throws 100 m toward -x. */
    const [shadow] = towerShadows([box], [1, 1, 0], 1000);
    expect(shadow).toBeDefined();
    const xs = (shadow ?? []).map((p) => p[0]);
    expect(Math.min(...xs)).toBeCloseTo(-100);
    expect(Math.max(...xs)).toBeCloseTo(10);
  });

  it('holds a low sun’s shadow to the reach', () => {
    const [shadow] = towerShadows([box], [1, 0.01, 0], 300);
    const xs = (shadow ?? []).map((p) => p[0]);
    expect(Math.min(...xs)).toBeCloseTo(-300);
  });

  it('casts nothing at night or from glow and gardens', () => {
    expect(towerShadows([box], [1, -0.2, 0], 300)).toEqual([]);
    expect(towerShadows([{ ...box, kind: 'glow' }], [1, 1, 0], 300)).toEqual([]);
  });
});
