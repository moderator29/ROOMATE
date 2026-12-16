import { describe, expect, it } from 'vitest';
import type { FloorBlock, PlaceFlowSpots } from '@roomate/content';
import { floorPlan, wayBetween, wayLength, type FloorPoint } from './route.js';

const spot = (x: number, z: number) => ({ x, z, facing: 0 });

function place(blocked: readonly FloorBlock[]): PlaceFlowSpots {
  return {
    placeId: 'route-test',
    brandId: 'test',
    door: spot(0, 0),
    stockroom: spot(0, 10),
    tills: [],
    shelves: [],
    blocked,
  };
}

/** Whether a way's runs keep out of a footprint, checked every 2 cm. */
function keepsOut(way: readonly FloorPoint[], b: FloorBlock): boolean {
  for (let i = 1; i < way.length; i += 1) {
    const p = way[i - 1];
    const q = way[i];
    if (p === undefined || q === undefined) continue;
    const steps = Math.ceil(Math.hypot(q.x - p.x, q.z - p.z) / 0.02);
    for (let k = 0; k <= steps; k += 1) {
      const x = p.x + ((q.x - p.x) * k) / steps;
      const z = p.z + ((q.z - p.z) * k) / steps;
      if (Math.abs(x - b.x) < b.halfX && Math.abs(z - b.z) < b.halfZ) return false;
    }
  }
  return true;
}

describe('ways across a floor', () => {
  const counter: FloorBlock = { x: 0, z: 5, halfX: 2, halfZ: 0.4 };
  const plan = floorPlan(place([counter]));

  it('goes straight when nothing stands between', () => {
    const way = wayBetween(plan, { x: 3, z: 0 }, { x: 3, z: 10 });
    expect(way).toHaveLength(2);
  });

  it('goes round a counter in the way, in a few straight runs, not much longer than it must', () => {
    const a = { x: 0, z: 0 };
    const b = { x: 0, z: 10 };
    const way = wayBetween(plan, a, b);
    expect(way.length).toBeGreaterThan(2);
    expect(way.length).toBeLessThanOrEqual(5);
    expect(way[0]).toEqual(a);
    expect(way[way.length - 1]).toEqual(b);
    expect(keepsOut(way, counter)).toBe(true);
    /* Round the end of a 4 m counter and back: about 2 x hypot(2.2, 5). */
    expect(wayLength(way)).toBeLessThan(2 * Math.hypot(2.4, 5) + 0.5);
  });

  it('walks up to a spot standing against a fixture, and away from it', () => {
    const atCounter = { x: 0.5, z: 4.5 };
    const there = wayBetween(plan, { x: 0, z: 0 }, atCounter);
    expect(there).toHaveLength(2);
    const back = wayBetween(plan, atCounter, { x: 0, z: 10 });
    expect(back[back.length - 1]).toEqual({ x: 0, z: 10 });
  });

  it('threads a gap between two fixtures', () => {
    const left: FloorBlock = { x: -2, z: 5, halfX: 1.6, halfZ: 0.3 };
    const right: FloorBlock = { x: 2, z: 5, halfX: 1.6, halfZ: 0.3 };
    const gapped = floorPlan(place([left, right]));
    const way = wayBetween(gapped, { x: -2, z: 0 }, { x: 2, z: 10 });
    expect(keepsOut(way, left)).toBe(true);
    expect(keepsOut(way, right)).toBe(true);
    /* Through the 0.8 m gap, not round the outside. */
    expect(wayLength(way)).toBeLessThan(12);
  });

  it('is the same way every time it is asked', () => {
    const fresh = floorPlan(place([counter]));
    expect(wayBetween(fresh, { x: 0, z: 0 }, { x: 0, z: 10 })).toEqual(
      wayBetween(plan, { x: 0, z: 0 }, { x: 0, z: 10 }),
    );
  });
});
