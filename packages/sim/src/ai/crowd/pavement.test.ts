import { describe, expect, it } from 'vitest';
import type { CrowdWay } from './ground.js';
import { headingBack, outOfBuildings, partWayBack, roundBlocks, wayBack } from './pavement.js';

/** A block 20 by 10 m with a point of its pavement every 2 m or so. */
const block: CrowdWay = {
  id: 'block',
  points: [
    ...Array.from({ length: 11 }, (_, i) => ({ x: i * 2, z: 0 })),
    ...Array.from({ length: 4 }, (_, i) => ({ x: 20, z: (i + 1) * 2 })),
    ...Array.from({ length: 11 }, (_, i) => ({ x: 20 - i * 2, z: 10 })),
    ...Array.from({ length: 4 }, (_, i) => ({ x: 0, z: 8 - i * 2 })),
  ],
};
const ways = [block];

describe('the way back to a walk', () => {
  it('is straight along the pavement, and across a corner that clears the buildings', () => {
    expect(wayBack(ways, { x: 3, z: 0 }, { x: 15, z: 0.4 })).toHaveLength(2);
    expect(wayBack(ways, { x: 1, z: 0 }, { x: 0, z: 1 })).toHaveLength(2);
  });

  it('goes round a block and never through it, and gets there', () => {
    const to = { x: 5, z: 10 };
    let at = { x: 4.5, z: 0 };
    for (let i = 0; i < 400; i += 1) {
      const next = headingBack(ways, at, to);
      const d = Math.hypot(next.x - at.x, next.z - at.z);
      const step = Math.min(d, 0.1);
      if (d > 0)
        at = { x: at.x + ((next.x - at.x) / d) * step, z: at.z + ((next.z - at.z) / d) * step };
      const within = at.x > 1.5 && at.x < 18.5 && at.z > 1.5 && at.z < 8.5;
      expect(within, `${String(at.x)}, ${String(at.z)}`).toBe(false);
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

describe('somebody easing back to their place', () => {
  it('is drawn along the front of a building, not inside it', () => {
    expect(outOfBuildings(ways, { x: 6, z: 0 }, { x: 6, z: 2.5 })).toEqual({ x: 6, z: 1.5 });
  });

  it('is left alone on the pavement, and where they are meant to be inside', () => {
    const onPavement = { x: 6, z: 0.5 };
    expect(outOfBuildings(ways, { x: 6, z: 0 }, onPavement)).toBe(onPavement);
    const indoors = { x: 6, z: 5 };
    expect(outOfBuildings(ways, { x: 6, z: 4 }, indoors)).toBe(indoors);
  });
});

describe('a whole walk', () => {
  it('has the leg through a block taken round it, and keeps its ends', () => {
    const path = roundBlocks(ways, [
      { x: 4, z: 0 },
      { x: 5, z: 10 },
    ]);
    expect(path.length).toBeGreaterThan(2);
    expect(path[0]).toEqual({ x: 4, z: 0 });
    expect(path.at(-1)).toEqual({ x: 5, z: 10 });
  });
});
