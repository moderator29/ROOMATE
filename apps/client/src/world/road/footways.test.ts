/**
 * The pavement belongs to whoever walks on it: no building on Market Row
 * stands on one, or in the road. The market hall did until 22 December (its
 * east wall 12 cm past the kerb), and nobody could walk down that side.
 */

import { describe, expect, it } from 'vitest';
import { MARKET_ROW_LAYOUT } from '../marketRowLayout.ts';
import { marketRowRoads } from '../marketRowSolid.ts';

/** The least a raccoon needs to walk past a wall, metres, whatever the road's own pavement is. */
const LEAST_M = 1.5;

type Box = (typeof MARKET_ROW_LAYOUT)['obstacles']['boxes'][number];

/** Metres from a wall to the nearest kerb it runs beside: negative when it stands in the road. */
function toKerb(box: Box): number {
  let nearest = Infinity;
  for (const road of marketRowRoads().segments)
    for (const [i, b] of road.centre.entries()) {
      const a = road.centre[i - 1];
      if (a === undefined) continue;
      const alongX = Math.abs(b.x - a.x) > Math.abs(b.z - a.z);
      const beside = alongX
        ? box.maxX > Math.min(a.x, b.x) && box.minX < Math.max(a.x, b.x)
        : box.maxZ > Math.min(a.z, b.z) && box.minZ < Math.max(a.z, b.z);
      if (!beside) continue;
      const gap = alongX
        ? Math.max(box.minZ - a.z, a.z - box.maxZ)
        : Math.max(box.minX - a.x, a.x - box.maxX);
      nearest = Math.min(nearest, gap - road.halfWidth);
    }
  return nearest;
}

describe('the pavements of Market Row', () => {
  /* One box a building, in the buildings' order: what is drawn and what is bumped into are one record. */
  const { buildings, obstacles } = MARKET_ROW_LAYOUT;

  it('have a wall to measure for every building', () => {
    expect(obstacles.boxes.length).toBe(buildings.length);
    buildings.forEach((b, i) => {
      const box = obstacles.boxes[i];
      expect(((box?.minX ?? NaN) + (box?.maxX ?? NaN)) / 2, b.id).toBeCloseTo(b.x, 6);
      expect(((box?.minZ ?? NaN) + (box?.maxZ ?? NaN)) / 2, b.id).toBeCloseTo(b.z, 6);
    });
  });

  it('are as wide past every building as the row makes them', () => {
    const pavement = Math.max(
      LEAST_M,
      ...marketRowRoads().segments.map((road) => road.cls.pavement),
    );
    const short = buildings.flatMap((b, i) => {
      const box = obstacles.boxes[i];
      const metres = box === undefined ? NaN : Math.round(toKerb(box) * 100) / 100;
      return metres >= pavement ? [] : [{ id: b.id, metres }];
    });
    expect(short).toEqual([]);
  });
});
