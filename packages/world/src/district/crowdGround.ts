/**
 * A generated district, read as ground for a crowd.
 *
 * The simulation must not know what a shopfront is, and the district must
 * not know what a routine is. This is the one file that knows both: it turns
 * blocks into pavement rings and doors, benches and stalls into places a
 * person has a reason to walk to, and hands over plain data
 * (`CrowdGround`) that `packages/sim` can step without a renderer.
 *
 * Deterministic, because the district is: the same seed gives the same
 * rings, in the same order, with the same station ids.
 */

import type { CrowdGround, CrowdStation, CrowdWay } from '@roomate/sim';
import type { StopKind } from '@roomate/content';
import { perimeter } from './generate.js';
import { facingRadians } from './kit.js';
import type { DistrictLayout } from './types.js';
import type { MarketDef } from '../market.js';

/** How far apart the points of a pavement ring sit, in metres. */
const RING_STEP = 7;

/** The pavement round each block, as a closed ring of points. */
export function blockRings(layout: DistrictLayout): readonly CrowdWay[] {
  return layout.blocks.map((block) => ({
    id: block.id,
    points: perimeter(block, layout.def.grid.pavement * 0.5, RING_STEP).map((point) => ({
      x: point.x,
      z: point.z,
    })),
  }));
}

/** The ring and point nearest a position, over every ring in the district. */
function anchor(ways: readonly CrowdWay[], x: number, z: number): { way: number; at: number } {
  let way = 0;
  let at = 0;
  let best = Number.POSITIVE_INFINITY;
  ways.forEach((ring, wayIndex) => {
    ring.points.forEach((point, pointIndex) => {
      const distance = Math.hypot(point.x - x, point.z - z);
      if (distance < best) {
        best = distance;
        way = wayIndex;
        at = pointIndex;
      }
    });
  });
  return { way, at };
}

/** A workplace is a big building; a shop is a small one you run errands at. */
function kindOfBuilding(archetype: string): StopKind | null {
  if (archetype === 'tower' || archetype === 'yard') return 'work';
  if (archetype === 'tenement') return 'home';
  if (archetype === 'shophouse' || archetype === 'kiosk') return 'errand';
  return null;
}

/**
 * Everywhere a person might stand, and the pavements between them.
 *
 * Stations are doors, benches and stall counters — never a point invented
 * for the crowd's own convenience, so a queue forms at the stall a player
 * can actually buy from and somebody walking home walks to a door that is
 * really there.
 */
export function crowdGroundFor(layout: DistrictLayout, market?: MarketDef): CrowdGround {
  const ways = blockRings(layout);
  const stations: CrowdStation[] = [];

  for (const building of layout.buildings) {
    const kind = kindOfBuilding(building.archetype);
    if (kind === null) continue;
    const facing = facingRadians(building.entrance.facing);
    // A pace out from the door, facing back at it: where somebody stands
    // when they are about to go in, or have just come out.
    const x = building.entrance.x + Math.sin(facing) * 1.2;
    const z = building.entrance.z + Math.cos(facing) * 1.2;
    stations.push({
      id: `door-${building.id}`,
      kind,
      x,
      z,
      facing: facing + Math.PI,
      ...anchor(ways, x, z),
    });
  }

  for (const item of layout.dressing) {
    if (item.kind !== 'bench') continue;
    stations.push({
      id: `bench-${item.id}`,
      kind: 'green',
      x: item.x,
      z: item.z,
      facing: item.rotationY,
      ...anchor(ways, item.x, item.z),
    });
  }

  if (market !== undefined) {
    const hall = layout.buildings.find((building) => building.venue?.ref === market.id);
    if (hall !== undefined) {
      const angle = facingRadians(hall.facing);
      const sin = Math.sin(angle);
      const cos = Math.cos(angle);
      for (const stall of market.stalls) {
        // The stall's own local metres, turned into the district's, exactly
        // as the stalls themselves are drawn.
        const x = hall.x + stall.stand.x * cos + stall.stand.z * sin;
        const z = hall.z - stall.stand.x * sin + stall.stand.z * cos;
        // Standing at the counter means facing the hall, not the street.
        const facing = Math.atan2(hall.x - x, hall.z - z);
        stations.push({
          id: `stall-${stall.id}`,
          kind: 'market',
          x,
          z,
          facing,
          ...anchor(ways, x, z),
        });
      }
    }
  }

  return { ways, stations };
}
