/**
 * The zebras as people use them: both kerbs on a footway, across the
 * whole carriageway, and every crossing at a signalled junction governed
 * by that junction's walking figure.
 */

import { describe, expect, it } from 'vitest';
import { MARKET_ROW_MARKET, PASSER_CROSSING } from '@roomate/content';
import { crowdGroundFor } from '@roomate/world';
import { MARKET_ROW_LAYOUT } from '../marketRow.ts';
import { districtRoadNetwork } from './districtNetwork.ts';
import { layoutRoads } from './layout.ts';
import { KERB_WAIT_M, pedCrossings } from './pedCrossings.ts';

const roads = layoutRoads(districtRoadNetwork(MARKET_ROW_LAYOUT));
const crossings = pedCrossings(roads);
const ground = crowdGroundFor(MARKET_ROW_LAYOUT, MARKET_ROW_MARKET);

function nearestWay(p: { readonly x: number; readonly z: number }): number {
  let best = Infinity;
  for (const way of ground.ways) {
    const pts = way.points;
    for (let i = 0; i < pts.length; i += 1) {
      const a = pts[i];
      const b = pts[(i + 1) % pts.length];
      if (a === undefined || b === undefined) continue;
      const dx = b.x - a.x;
      const dz = b.z - a.z;
      const len2 = dx * dx + dz * dz;
      const k =
        len2 > 0 ? Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.z - a.z) * dz) / len2)) : 0;
      best = Math.min(best, Math.hypot(a.x + dx * k - p.x, a.z + dz * k - p.z));
    }
  }
  return best;
}

describe('pedestrian crossings off the road kit', () => {
  it('has four governed crossings at every signalled junction, and plain zebras between', () => {
    const signalled = roads.network.nodes.filter((n) => n.control === 'signals');
    for (const node of signalled) {
      expect(
        crossings.filter((c) => c.nodeId === node.id),
        node.id,
      ).toHaveLength(4);
    }
    expect(crossings.filter((c) => c.nodeId === null).length).toBeGreaterThan(4);
  });

  it('runs kerb to kerb across the carriageway, a pace back on each footway', () => {
    for (const crossing of crossings) {
      const span = Math.hypot(crossing.a.x - crossing.b.x, crossing.a.z - crossing.b.z);
      expect(span).toBeGreaterThan(2 * KERB_WAIT_M + 10);
    }
  });

  it('puts the kerbs of the district crossings on the pavement people walk', () => {
    const inside = crossings.filter(
      (c) =>
        Math.abs(c.a.x) < 130 &&
        Math.abs(c.a.z) < 85 &&
        Math.abs(c.b.x) < 130 &&
        Math.abs(c.b.z) < 85,
    );
    expect(inside.length).toBeGreaterThan(20);
    for (const crossing of inside) {
      expect(nearestWay(crossing.a), crossing.id).toBeLessThan(PASSER_CROSSING.reachM);
      expect(nearestWay(crossing.b), crossing.id).toBeLessThan(PASSER_CROSSING.reachM);
    }
  });
});
