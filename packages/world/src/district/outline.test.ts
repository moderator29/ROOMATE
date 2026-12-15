import { describe, expect, it } from 'vitest';
import { grown, outlineOf } from './outline.js';

const plan = { minX: -10, maxX: 10, minZ: -6, maxZ: 6 };

/** Each wall's outward normal, `(-dz, dx)` of its edge, must point away from the middle. */
function outward(ring: readonly (readonly [number, number])[]): boolean {
  return ring.every((a, i) => {
    const b = ring[(i + 1) % ring.length] ?? a;
    const nx = -(b[1] - a[1]);
    const nz = b[0] - a[0];
    const mx = (a[0] + b[0]) / 2;
    const mz = (a[1] + b[1]) / 2;
    return nx * mx + nz * mz > 0;
  });
}

describe('a tower stage plan', () => {
  it('is four corners with square corners, eight with cut ones', () => {
    expect(outlineOf(plan)).toHaveLength(4);
    expect(outlineOf({ ...plan, chamfer: 2 })).toHaveLength(8);
  });

  it('winds so every wall faces out', () => {
    expect(outward(outlineOf(plan))).toBe(true);
    expect(outward(outlineOf({ ...plan, chamfer: 3 }))).toBe(true);
  });

  it('never cuts a corner past the middle of the narrow side', () => {
    const ring = outlineOf({ ...plan, chamfer: 50 });
    for (const [x, z] of ring) {
      expect(Math.abs(x)).toBeLessThanOrEqual(10);
      expect(Math.abs(z)).toBeLessThanOrEqual(6);
    }
    expect(outward(ring)).toBe(true);
  });

  it('grows and shrinks on every side', () => {
    const big = grown(plan, 1);
    expect(big.maxX - big.minX).toBe(22);
    const small = grown(plan, -1);
    expect(small.maxZ - small.minZ).toBe(10);
  });
});
