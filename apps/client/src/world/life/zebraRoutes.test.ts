/**
 * The townsfolk cross on the zebras: a walk from one block of Market Row
 * to another is pavement and zebra all the way, never the diagonal through
 * a junction or a dash between the parked cars.
 */

import { describe, expect, it } from 'vitest';
import { MARKET_ROW_MARKET } from '@roomate/content';
import { routeBetween, type CrowdGround, type Point } from '@roomate/sim';
import { crowdGroundFor } from '@roomate/world';
import { MARKET_ROW_LAYOUT } from '../marketRow.ts';
import { districtRoadNetwork } from '../road/districtNetwork.ts';
import { layoutRoads } from '../road/layout.ts';
import { pedCrossings } from '../road/pedCrossings.ts';

const zebras = pedCrossings(layoutRoads(districtRoadNetwork(MARKET_ROW_LAYOUT))).filter(
  (c) => c.nodeId === null,
);
const ground: CrowdGround = {
  ...crowdGroundFor(MARKET_ROW_LAYOUT, MARKET_ROW_MARKET),
  crossings: zebras,
};

function toSegment(p: Point, a: Point, b: Point): number {
  const dx = b.x - a.x;
  const dz = b.z - a.z;
  const len2 = dx * dx + dz * dz;
  const k = len2 > 0 ? Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.z - a.z) * dz) / len2)) : 0;
  return Math.hypot(a.x + dx * k - p.x, a.z + dz * k - p.z);
}

function offPavement(p: Point): number {
  let best = Infinity;
  for (const way of ground.ways) {
    for (let i = 0; i < way.points.length; i += 1) {
      const a = way.points[i];
      const b = way.points[(i + 1) % way.points.length];
      if (a !== undefined && b !== undefined) best = Math.min(best, toSegment(p, a, b));
    }
  }
  for (const zebra of zebras) best = Math.min(best, toSegment(p, zebra.a, zebra.b));
  return best;
}

/**
 * What this protects is where people walk, not how fast it is worked out, so
 * the limit is only there to end a run that hangs: about 2 s alone, and a
 * busy machine has taken over 5.
 */
const HANGS_MS = 60_000;

describe('townsfolk routes over the zebras', { timeout: HANGS_MS }, () => {
  const stations = ground.stations.filter((_, i) => i % 13 === 0);

  it('crosses between blocks only where the zebras are', () => {
    let crossed = 0;
    /* Every point is looked at; the assertion is made once, of all that fail. */
    const astray: string[] = [];
    for (const from of stations) {
      for (const to of stations) {
        if (from.way === to.way) continue;
        const path = routeBetween(ground, from, to);
        /* The doorsteps at either end stand off the pavement's middle line. */
        for (let i = 2; i < path.length - 1; i += 1) {
          const a = path[i - 1];
          const b = path[i];
          if (a === undefined || b === undefined) continue;
          const steps = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 1);
          for (let k = 0; k <= steps; k += 1) {
            const p = { x: a.x + ((b.x - a.x) * k) / steps, z: a.z + ((b.z - a.z) * k) / steps };
            const off = offPavement(p);
            if (!(off < 3.6))
              astray.push(
                `${from.id} to ${to.id}: ${off.toFixed(2)} m off at ${p.x.toFixed(1)}, ${p.z.toFixed(1)}`,
              );
          }
        }
        crossed += 1;
      }
    }
    expect(astray).toEqual([]);
    expect(crossed).toBeGreaterThan(50);
  });
});
