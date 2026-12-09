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

import type { CrowdBlock, CrowdGround, CrowdKeeper, CrowdStation, CrowdWay } from '@roomate/sim';
import {
  PARKED_CAR_KEEP_OUT,
  stopKindForVenue,
  venueAt,
  type StopKind,
  type VenueDef,
} from '@roomate/content';
import { perimeter } from './generate.js';
import { BENCH, facingRadians } from './kit.js';
import type { DistrictLayout } from './types.js';
import type { MarketDef } from '../market.js';

/** How far apart the points of a pavement ring sit, in metres. */
const RING_STEP = 7;

/**
 * How far in front of a trading counter somebody waiting actually stands.
 *
 * Measured off the stall the renderer actually draws rather than guessed:
 * `apps/client/src/world/MarketStalls.tsx` puts a 3 by 1.5 metre box
 * **centred on the serving spot**, so the counter's near face is 0.75 m
 * out from it. A figure is about 0.3 m deep and wants its own half plus a
 * little, which is why a metre was not enough and the second crop still
 * found a head lying on the countertop.
 */
const COUNTER_CLEARANCE = 1.35;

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

/**
 * The stalls, as boxes on the pavement, in the district's own metres.
 *
 * `apps/client/src/world/MarketStalls.tsx` draws each one 3 m along the
 * hall's frontage by 1.5 m through it, centred on the serving spot. The
 * crowd's pavement rings know nothing about them, which is why eleven of
 * ninety-seven people were standing inside a counter at one in the
 * afternoon: not queuing in it, *walking through it*.
 */
function stallBoxes(
  layout: DistrictLayout,
  market: MarketDef,
): { boxes: readonly { x: number; z: number }[]; sin: number; cos: number } {
  const hall = layout.buildings.find((building) => building.venue?.ref === market.id);
  if (hall === undefined) return { boxes: [], sin: 0, cos: 1 };
  const angle = facingRadians(hall.facing);
  const sin = Math.sin(angle);
  const cos = Math.cos(angle);
  return {
    boxes: market.stalls.map((stall) => ({
      x: hall.x + stall.stand.x * cos + stall.stand.z * sin,
      z: hall.z - stall.stand.x * sin + stall.stand.z * cos,
    })),
    sin,
    cos,
  };
}

/** Half the stall's length along the frontage, plus a body's width. */
const STALL_HALF_LENGTH = 1.6;

/**
 * Pavement rings, with any point that falls inside a stall pushed out of it.
 *
 * Pushed rather than dropped: a ring with a hole in it is a route that
 * stops, and the crowd walks these points in order.
 */
function clearOfStalls(
  ways: readonly CrowdWay[],
  layout: DistrictLayout,
  market: MarketDef,
): readonly CrowdWay[] {
  const { boxes, sin, cos } = stallBoxes(layout, market);
  if (boxes.length === 0) return ways;
  return ways.map((ring) => ({
    id: ring.id,
    points: ring.points.map((point) => {
      let { x, z } = point;
      for (const box of boxes) {
        const dx = x - box.x;
        const dz = z - box.z;
        const along = dx * cos - dz * sin;
        const through = dx * sin + dz * cos;
        if (Math.abs(along) > STALL_HALF_LENGTH || Math.abs(through) > COUNTER_CLEARANCE) continue;
        const side = through >= 0 ? 1 : -1;
        const want = side * COUNTER_CLEARANCE;
        x += (want - through) * sin;
        z += (want - through) * cos;
      }
      return { x, z };
    }),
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
/**
 * The hours a station trades, if it trades.
 *
 * Every venue has carried `hours` since the retail layer was written and
 * the crowd never read them, so a queue formed at a shut counter. A door
 * with no venue behind it keeps none, because a door has no hours.
 */
function hoursOf(place: string | null): Pick<CrowdStation, 'opens' | 'closes'> {
  if (place === null) return {};
  const venue: VenueDef | undefined = venueAt(place);
  if (venue === undefined) return {};
  return { opens: venue.hours.opens, closes: venue.hours.closes };
}

/**
 * The keeper of a counter, standing behind it.
 *
 * `behind` is how far past the standing point the counter's own far side
 * is: a pace for a doorway, the counter's depth and a body for a stall.
 * The venue table already names every keeper and gives them a look, so a
 * regular is data we have had all along and never put on the pavement.
 */
function keeperAt(
  place: string | null,
  x: number,
  z: number,
  facing: number,
  behind: number,
): { keeper?: CrowdKeeper } {
  if (place === null) return {};
  const venue = venueAt(place);
  if (venue === undefined) return {};
  return {
    keeper: {
      id: venue.keeper.id,
      name: venue.keeper.name,
      fur: venue.keeper.look.fur,
      outfit: venue.keeper.look.outfit,
      x: x + Math.sin(facing) * behind,
      z: z + Math.cos(facing) * behind,
      /* Facing back out at whoever is being served. */
      facing: facing + Math.PI,
    },
  };
}

/**
 * The parked cars, as boxes nobody may stand in.
 *
 * The crowd's pavement rings never touch the gutter, so an ordinary walk
 * along a frontage was never the problem; a **crossing** is. `routeBetween`
 * leaves one ring and joins the next at the point where the two pavements
 * come nearest, which takes a walker straight through the row of parked
 * cars on both kerbs — and `outOfBlocks` is the last word on where anybody
 * is drawn, so without this a person who stopped in the gutter was drawn
 * inside a saloon. That is the frame of 8 December
 * (`docs/screens/street/day-market-stalls-844x390.png`).
 *
 * The push is out of the **flank**, not out of the ends: the block's
 * `through` axis is turned a quarter from the car's nose, so somebody
 * inside one steps to the kerb or to the road rather than being shoved a
 * car's length up the street. `PARKED_CAR_KEEP_OUT` in `packages/content`
 * holds the size and says why it is the largest parked body rather than
 * the one actually standing there.
 *
 * Costs the renderer nothing: a block is four numbers the simulation reads.
 */
function parkedCarBlocks(layout: DistrictLayout): readonly CrowdBlock[] {
  const out: CrowdBlock[] = [];
  for (const item of layout.dressing) {
    if (item.kind !== 'car') continue;
    out.push({
      x: item.x,
      z: item.z,
      halfAlong: PARKED_CAR_KEEP_OUT.halfLength,
      halfThrough: PARKED_CAR_KEEP_OUT.halfWidth,
      facing: item.rotationY + Math.PI / 2,
    });
  }
  return out;
}

export function crowdGroundFor(layout: DistrictLayout, market?: MarketDef): CrowdGround {
  const ways =
    market === undefined ? blockRings(layout) : clearOfStalls(blockRings(layout), layout, market);
  /*
   * The stalls, handed to the crowd as plain boxes to keep out of. The
   * rings are moved aside above so a route does not aim through a counter;
   * these stop somebody who stopped to talk from ending up inside one
   * anyway.
   */
  const blocks: CrowdBlock[] =
    market === undefined
      ? []
      : stallBoxes(layout, market).boxes.map((box) => ({
          x: box.x,
          z: box.z,
          halfAlong: STALL_HALF_LENGTH,
          halfThrough: COUNTER_CLEARANCE,
          facing: facingRadians(
            layout.buildings.find((building) => building.venue?.ref === market.id)?.facing ?? 0,
          ),
        }));
  blocks.push(...parkedCarBlocks(layout));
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
      ...hoursOf(building.place),
      /* In the doorway, which is a pace back the way the shopper came. */
      ...keeperAt(building.place, x, z, facing + Math.PI, 1.6),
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
      /* The seat itself, so somebody sitting here sits on it. */
      seatY: BENCH.seatY,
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
          /* A stall keeps the hall's own hours: it is the hall's counter. */
          ...hoursOf(hall.place),
          /*
           * No keeper here. The market's four stalls share one venue and
           * therefore one keeper, and four identical keepers at four
           * counters is a copied man, not a regular. The hall's own door
           * carries them.
           */
        });
      }
    }
  }

  return { ways, stations, blocks };
}
