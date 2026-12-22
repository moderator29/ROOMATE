import { describe, expect, it } from 'vitest';
import { COAST_ARRIVAL, COAST_BEACH, COAST_LAYOUT } from '@roomate/content';
import { isWalkable, moveWithCollision } from '@roomate/sim';
import { BAR_FURNITURE } from '../beach/BeachBar.tsx';
import { beachDetails } from '../beach/beachDetails.ts';
import { beachLayout } from '../beach/beachLayout.ts';
import { coastGroundY, coastObstacles } from './coastGround.ts';

const L = COAST_LAYOUT;
const RADIUS = 0.3;

/** Walks in a straight line in small steps and says where he ended up. */
function walk(
  from: { x: number; z: number },
  to: { x: number; z: number },
): { x: number; z: number } {
  const o = coastObstacles();
  let at = from;
  for (let i = 0; i < 2000; i += 1) {
    const dx = to.x - at.x;
    const dz = to.z - at.z;
    const d = Math.hypot(dx, dz);
    if (d < 0.05) break;
    const step = Math.min(0.1, d);
    at = moveWithCollision(at, (dx / d) * step, (dz / d) * step, RADIUS, o);
  }
  return at;
}

describe('walking at Gull Point', () => {
  it('lands the passengers on the halt, standing on its deck', () => {
    expect(coastGroundY(COAST_ARRIVAL.x, COAST_ARRIVAL.z)).toBeCloseTo(L.platform.height, 5);
  });

  it('keeps the arrival point clear of everything', () => {
    const o = coastObstacles();
    const moved = moveWithCollision(COAST_ARRIVAL, 0, 0, RADIUS, o);
    expect(moved).toEqual({ x: COAST_ARRIVAL.x, z: COAST_ARRIVAL.z });
  });

  it('does not let him step off the seawall except at the steps', () => {
    const blocked = walk({ x: -50, z: -16 }, { x: -50, z: -20 });
    expect(blocked.z).toBeGreaterThan(L.seawall.edgeZ - 0.1);
    const x = COAST_BEACH.stepsX[0];
    const down = walk({ x, z: -16 }, { x, z: -24 });
    expect(down.z).toBeLessThan(-23.9);
  });

  it('takes the steps as a slope, from the promenade to the sand', () => {
    const x = COAST_BEACH.stepsX[1];
    const top = coastGroundY(x, L.seawall.edgeZ + 0.1);
    const mid = coastGroundY(x, L.seawall.edgeZ - 1);
    const foot = coastGroundY(x, L.seawall.edgeZ - 2.2);
    expect(top).toBeGreaterThan(mid);
    expect(mid).toBeGreaterThan(foot);
    expect(top - foot).toBeGreaterThan(0.7);
  });

  it('crosses the line only at the level crossing', () => {
    expect(walk({ x: -20, z: -6 }, { x: -20, z: 3 }).z).toBeLessThan(-2.5);
    const c = L.crossing.centreX;
    expect(walk({ x: c, z: -6 }, { x: c, z: 3 }).z).toBeGreaterThan(2.9);
  });

  it('gets from the halt to the water by the ramp, the crossing and the steps', () => {
    let at = walk(COAST_ARRIVAL, { x: 18, z: 4 });
    at = walk(at, { x: L.crossing.centreX, z: 4 });
    at = walk(at, { x: L.crossing.centreX, z: -15.5 });
    const x = COAST_BEACH.stepsX[2];
    at = walk(at, { x, z: -15.5 });
    at = walk(at, { x, z: -40 });
    expect(at.z).toBeLessThan(-39.9);
    expect(coastGroundY(at.x, at.z)).toBeLessThan(0);
  });

  it('stands him inside nothing that is drawn on the beach or round the bar', () => {
    const layout = beachLayout();
    const details = beachDetails(layout);
    const drawn = [
      ...BAR_FURNITURE,
      ...details.deckChairs.map((at) => ({ ...at, what: 'deck chair' })),
      ...details.surfboards.map((at) => ({ ...at, what: 'surfboard' })),
      ...layout.loungers.map((at) => ({ ...at, what: 'lounger' })),
      ...layout.umbrellas.map((at) => ({ ...at, what: 'umbrella' })),
      { ...details.iceCream, what: 'ice-cream cart' },
    ];
    const o = coastObstacles();
    const soft = drawn.filter(({ x, z }) => isWalkable(x, z, RADIUS, o)).map(({ what }) => what);
    expect(soft).toEqual([]);
  });

  it('still lets him walk up to the bar and between its tables', () => {
    const { bar } = COAST_BEACH;
    const front = bar.z - bar.depth / 2;
    const at = walk({ x: bar.x - 3.6, z: front - 8 }, { x: bar.x - 3.6, z: front - 1.6 });
    expect(at.z).toBeGreaterThan(front - 1.7);
  });
});
