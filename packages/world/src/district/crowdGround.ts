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
import { stopKindForVenue, type StopKind } from '@roomate/content';
import { perimeter } from './generate.js';
import { facingRadians } from './kit.js';
import type { DistrictLayout } from './types.js';
import type { MarketDef } from '../market.js';

/** How far apart the points of a pavement ring sit, in metres. */
const RING_STEP = 7;

/**
 * How far in front of a trading counter somebody waiting actually stands.
 *
 * Half the width of a counter plus a little: enough that the figure is
 * clear of the stall's own box rather than buried in it.
 */
const COUNTER_CLEARANCE = 1;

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
 * What the door of one building is.
 *
 * A building that trades is its venue first and its silhouette second: the
 * grocer is a shophouse, which read as an `errand` nobody queued at, and
 * the market hall is a `hall`, which read as nothing at all and left the
 * busiest door in the district off the ground entirely. The venue table in
 * `packages/content` decides (`VENUE_STOP_KIND`); the archetype is the
 * fallback for the two hundred buildings that sell nothing.
 */
function kindOfDoor(building: DistrictLayout['buildings'][number]): StopKind | null {
  const venue = building.venue;
  if (venue !== null && venue !== undefined) {
    const kind = stopKindForVenue(venue.kind);
    if (kind !== null) return kind;
  }
  return kindOfBuilding(building.archetype);
}

/**
 * Everywhere a person might stand, and the pavements between them.
 *
 * Stations are doors, trading counters, benches and stall counters — never
 * a point invented for the crowd's own convenience, so a queue forms at a
 * counter a player can actually buy from and somebody walking home walks to
 * a door that is really there.
 */
export function crowdGroundFor(layout: DistrictLayout, market?: MarketDef): CrowdGround {
  const ways = blockRings(layout);
  const stations: CrowdStation[] = [];

  for (const building of layout.buildings) {
    const kind = kindOfDoor(building);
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
        const standX = hall.x + stall.stand.x * cos + stall.stand.z * sin;
        const standZ = hall.z - stall.stand.x * sin + stall.stand.z * cos;
        // Standing at the counter means facing the hall, not the street.
        const facing = Math.atan2(hall.x - standX, hall.z - standZ);
        /*
         * A pace further out than the player's own serving spot. The spot
         * in `packages/content` is the point a purchase happens at, which
         * sits on the counter itself — a citizen written straight onto it
         * stands inside the stall, with the counter drawn over them to the
         * waist, which is exactly what the afternoon crop of 8 December
         * showed. The queue belongs in front of the counter.
         */
        const x = standX - Math.sin(facing) * COUNTER_CLEARANCE;
        const z = standZ - Math.cos(facing) * COUNTER_CLEARANCE;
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
