import { describe, expect, it } from 'vitest';
import { MALL_BRIDGES, MALL_FOOTPRINT, MALL_VOID } from '@roomate/content';
import { floorRects, openingsOn, subtractRect, voidEdges } from './plan.ts';

function area(rects: readonly { x0: number; x1: number; z0: number; z1: number }[]): number {
  return rects.reduce((sum, r) => sum + (r.x1 - r.x0) * (r.z1 - r.z0), 0);
}

describe('mall plan', () => {
  it('subtracts a hole without losing or doubling floor', () => {
    const rest = subtractRect([MALL_FOOTPRINT], MALL_VOID);
    expect(area(rest)).toBeCloseTo(area([MALL_FOOTPRINT]) - area([MALL_VOID]), 6);
  });

  it('opens Level 2 over the void but keeps its bridges', () => {
    const floors = floorRects('l2');
    const bridges = MALL_BRIDGES.filter((bridge) => bridge.level === 'l2');
    const onBridge = (x: number, z: number): boolean =>
      floors.some((r) => x > r.x0 && x < r.x1 && z > r.z0 && z < r.z1);
    for (const bridge of bridges) expect(onBridge((bridge.x0 + bridge.x1) / 2, 0)).toBe(true);
    expect(onBridge(0, 0)).toBe(false);
  });

  it('runs a balustrade along every void edge on the upper floors', () => {
    for (const level of ['l1', 'l2'] as const) {
      const edges = voidEdges(level, true);
      const length = edges.reduce(
        (sum, e) => sum + Math.abs(e.x1 - e.x0) + Math.abs(e.z1 - e.z0),
        0,
      );
      /* At least both long sides of the void, less the bridges. */
      expect(length).toBeGreaterThan(2 * (MALL_VOID.x1 - MALL_VOID.x0 - 8));
      for (const edge of edges) expect(Math.abs(edge.nx) + Math.abs(edge.nz)).toBe(1);
    }
    expect(voidEdges('g', true)).toEqual([]);
  });

  it('leaves the rail open where an escalator lands', () => {
    for (const level of ['l1', 'l2'] as const) {
      const openings = openingsOn(level);
      expect(openings.length).toBeGreaterThan(0);
      for (const edge of voidEdges(level, true)) {
        const mx = (edge.x0 + edge.x1) / 2;
        const mz = (edge.z0 + edge.z1) / 2;
        const short = Math.abs(edge.x1 - edge.x0) + Math.abs(edge.z1 - edge.z0) < 0.3;
        const blocked = openings.some((o) => mx > o.x0 && mx < o.x1 && mz > o.z0 && mz < o.z1);
        expect(blocked && short).toBe(false);
      }
    }
  });
});
