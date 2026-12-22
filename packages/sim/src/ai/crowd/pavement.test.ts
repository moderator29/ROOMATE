import { describe, expect, it } from 'vitest';
import type { CrowdWay } from './ground.js';
import { headingBack, partWayBack, shortOfWalls, wayBack } from './pavement.js';

/** A block 20 by 10 m, a point of its pavement every 2 m, and two buildings with a yard between them. */
const block: CrowdWay = {
  id: 'block',
  points: [
    ...Array.from({ length: 11 }, (_, i) => ({ x: i * 2, z: 0 })),
    ...Array.from({ length: 4 }, (_, i) => ({ x: 20, z: (i + 1) * 2 })),
    ...Array.from({ length: 11 }, (_, i) => ({ x: 20 - i * 2, z: 10 })),
    ...Array.from({ length: 4 }, (_, i) => ({ x: 0, z: 8 - i * 2 })),
  ],
  built: [
    { x0: 1.5, x1: 9, z0: 1.5, z1: 8.5 },
    { x0: 13, x1: 18.5, z0: 1.5, z1: 8.5 },
  ],
};
const ways = [block];
const within = ({ x, z }: { readonly x: number; readonly z: number }): boolean =>
  (block.built ?? []).some(
    (box) => x > box.x0 + 1e-6 && x < box.x1 - 1e-6 && z > box.z0 + 1e-6 && z < box.z1 - 1e-6,
  );

describe('the way back to a walk', () => {
  it('is straight where no building is in the way, between two of them as well', () => {
    expect(wayBack(ways, { x: 3, z: 0 }, { x: 15, z: 0.4 })).toHaveLength(2);
    expect(wayBack(ways, { x: 11, z: 0 }, { x: 11, z: 10 })).toHaveLength(2);
    expect(wayBack([{ ...block, built: [] }], { x: 5, z: 0 }, { x: 5, z: 10 })).toHaveLength(2);
  });

  it('goes round a building, never through it, and gets there', () => {
    const to = { x: 5, z: 10 };
    let at = { x: 4.5, z: 0 };
    for (let i = 0; i < 400; i += 1) {
      const next = headingBack(ways, at, to);
      const far = Math.hypot(next.x - at.x, next.z - at.z);
      const step = far > 0 ? Math.min(far, 0.1) / far : 0;
      at = { x: at.x + (next.x - at.x) * step, z: at.z + (next.z - at.z) * step };
      expect(within(at), `${String(at.x)}, ${String(at.z)}`).toBe(false);
    }
    expect(at.x).toBeCloseTo(to.x);
    expect(at.z).toBeCloseTo(to.z);
  });

  it('covers the whole of it by its end', () => {
    const from = { x: 4, z: 0 };
    const to = { x: 5, z: 10 };
    expect(partWayBack(ways, from, to, 0)).toEqual(from);
    const end = partWayBack(ways, from, to, 1);
    expect(end.x).toBeCloseTo(to.x);
    expect(end.z).toBeCloseTo(to.z);
  });
});

describe('a push', () => {
  it('stops at the wall', () => {
    const at = shortOfWalls(ways, { x: 6, z: 0 }, { x: 6, z: 2.5 });
    expect(at.x).toBeCloseTo(6);
    expect(at.z).toBeCloseTo(1.5);
  });

  it('is left alone on the pavement, and for a keeper whose place is in the doorway', () => {
    const outside = { x: 6, z: 0.5 };
    expect(shortOfWalls(ways, { x: 6, z: 0 }, outside)).toBe(outside);
    const doorway = { x: 6, z: 2 };
    expect(shortOfWalls(ways, { x: 6, z: 1.8 }, doorway)).toBe(doorway);
  });
});
