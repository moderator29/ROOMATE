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

import { outOfBlocks } from '@roomate/sim';
import type {
  CrowdBlock,
  CrowdBuilding,
  CrowdGround,
  CrowdKeeper,
  CrowdStation,
  CrowdWay,
} from '@roomate/sim';
import {
  CROWD,
  KEEPERS,
  MARKET_STALL_BUILT,
  PARKED_CAR_KEEP_OUT,
  PAVEMENT_ROOM,
  SQUARE_SURFACE_Y,
  kneesOver,
  TAILWAY_DISTRICTS,
  TAILWAY_STOPS,
  interiorAt,
  squareObjects,
  stopKindForVenue,
  venueAt,
  type KeeperId,
  type StopKind,
  type VenueDef,
} from '@roomate/content';
import { perimeter } from './generate.js';
import { BENCH, facingRadians } from './kit.js';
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
  /*
   * The box is the **counter**, not the serving spot.
   *
   * It used to be centred on the spot, with a half-depth of
   * `COUNTER_CLEARANCE`: so somebody a pace behind the spot was pushed out
   * to exactly the edge of a box that did not cover the counter, which is
   * to say pushed *into* the stall. The counter is where the renderer puts
   * it (`apps/client/src/world/MarketStalls.tsx`), a setback and half a
   * depth along the way the customer faces.
   */
  const back = MARKET_STALL_BUILT.setbackM + MARKET_STALL_BUILT.width / 2;
  return {
    boxes: market.stalls.map((stall) => {
      const localX = stall.stand.x + Math.sin(stall.stand.facing) * back;
      const localZ = stall.stand.z + Math.cos(stall.stand.facing) * back;
      return {
        x: hall.x + localX * cos + localZ * sin,
        z: hall.z - localX * sin + localZ * cos,
      };
    }),
    sin,
    cos,
  };
}

/** The room a body needs beside a counter or a stall. */
const STREET_COUNTER_CLEAR_M = 0.25;

/** Half the stall's length along the frontage, plus a body's width. */
const STALL_HALF_LENGTH = MARKET_STALL_BUILT.width / 2 + STREET_COUNTER_CLEAR_M;
/** Half the counter's own depth, plus the room a body needs to clear it. */
const STALL_HALF_DEPTH = MARKET_STALL_BUILT.depth / 2 + STREET_COUNTER_CLEAR_M;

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
  return ways.map((ring) => ({
    id: ring.id,
    points: ring.points.map((point) => {
      let { x, z } = point;
      for (const box of boxes) {
        const dx = x - box.x;
        const dz = z - box.z;
        const along = dx * cos - dz * sin;
        const through = dx * sin + dz * cos;
        if (Math.abs(along) > STALL_HALF_LENGTH || Math.abs(through) > STALL_HALF_DEPTH) continue;
        const side = through >= 0 ? 1 : -1;
        const want = side * STALL_HALF_DEPTH;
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
 * `at` is where they stand and `toward` who they look at. The venue table
 * already names every keeper and gives them a look, so a regular is data we
 * have had all along and never put on the pavement.
 */
function keeperAt(place: string | null, at: Spot, toward: Spot): { keeper?: CrowdKeeper } {
  if (place === null) return {};
  const venue = venueAt(place);
  if (venue === undefined) return {};
  return {
    keeper: {
      id: venue.keeper.id,
      name: venue.keeper.name,
      fur: venue.keeper.look.fur,
      outfit: venue.keeper.look.outfit,
      x: at.x,
      z: at.z,
      /* Facing back out at whoever is being served. */
      facing: Math.atan2(toward.x - at.x, toward.z - at.z),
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
 * (`docs/screens/street/day-market-stalls-844x390.jpg`).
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

/** From the wall to a building's entrance point. */
const ENTRANCE_OUT_M = 1.1;
/** How far along the wall from the middle of a door its keeper stands, metres. */
const BESIDE_DOOR_M = 1.3;

/**
 * A shop that serves the pavement, and never from the middle of it: the clear
 * lane (`PAVEMENT_ROOM`) goes by outside whoever is being served. Two ways.
 *
 * A `hatch` is the shop's own doorway with the counter across it, a hand's
 * breadth proud of the front: the keeper is inside, the customer at the wall.
 * A `cart` is for a front with no opening to stand in: it is pushed flat
 * against the wall, the keeper at one end of it and the customer at the other.
 *
 * `out` is metres from the entrance point toward the road, `along` to the left
 * of somebody facing the shop. Until 22 December the counter stood in the
 * footway with the customer beyond it, and nobody could pass.
 */
export const STREET_COUNTER = {
  hatch: {
    width: 2.8,
    depth: 0.6,
    counter: { out: -1.32, along: 0 },
    /* A shoulder to one side of each other, so neither hides the other from the street. */
    keeper: { out: -1.87, along: -0.15 },
    stand: { out: PAVEMENT_ROOM.wallM - ENTRANCE_OUT_M, along: 0.55 },
    /** From its middle back: the keeper's, and nobody else's. */
    behind: 0.6,
  },
  cart: {
    /* Short enough that a phone held upright shows both of them. */
    width: 0.9,
    depth: 0.6,
    counter: { out: 0.32 - ENTRANCE_OUT_M, along: 0 },
    keeper: { out: PAVEMENT_ROOM.wallM - ENTRANCE_OUT_M, along: -0.78 },
    stand: { out: PAVEMENT_ROOM.wallM - ENTRANCE_OUT_M, along: 0.78 },
    behind: 0.35,
  },
  /** How far to each side people on the pavement start to walk round it. */
  approach: 0.6,
} as const;

interface Spot {
  readonly x: number;
  readonly z: number;
}

/** A shop's counter where it stands, with whoever is either side of it. */
export interface StreetCounter {
  readonly kind: 'hatch' | 'cart';
  readonly width: number;
  readonly depth: number;
  readonly behind: number;
  /** Radians: the way the counter's own front faces, toward the road. */
  readonly facing: number;
  readonly at: Spot;
  readonly keeper: Spot;
  /** Where a customer stands, and the way they face. */
  readonly stand: Spot & { readonly facing: number };
  /** Radians: which way the rest wait, along the wall. */
  readonly line: number;
}

/** The counter of a building that `servesOutside`. */
export function streetCounterOf(
  building: Pick<DistrictLayout['buildings'][number], 'entrance' | 'place'>,
): StreetCounter {
  const kind =
    building.place !== null && venueAt(building.place)?.hatch === true ? 'hatch' : 'cart';
  const plan = STREET_COUNTER[kind];
  const inward = facingRadians(building.entrance.facing);
  const out = { x: -Math.sin(inward), z: -Math.cos(inward) };
  const along = { x: Math.cos(inward), z: -Math.sin(inward) };
  const at = (spot: { readonly out: number; readonly along: number }): Spot => ({
    x: building.entrance.x + out.x * spot.out + along.x * spot.along,
    z: building.entrance.z + out.z * spot.out + along.z * spot.along,
  });
  const line = inward + Math.PI / 2;
  return {
    kind,
    width: plan.width,
    depth: plan.depth,
    behind: plan.behind,
    facing: inward + Math.PI,
    at: at(plan.counter),
    keeper: at(plan.keeper),
    /* Over a hatch he looks into the shop; over a cart, along it at the keeper. */
    stand: { ...at(plan.stand), facing: kind === 'hatch' ? inward : line + Math.PI },
    line,
  };
}

/** Whether this place serves over a counter on the pavement: it trades and has no room of its own. */
export function servesOutside(place: string | null): boolean {
  return place !== null && venueAt(place) !== undefined && interiorAt(place) === null;
}

/**
 * The keeper of a market stall, standing behind their own counter.
 *
 * `keeperAt` above reads a *venue*, and the four stalls share one venue, so
 * it could only ever have put the same raccoon at all four. A stall names
 * its keeper itself; this looks them up and stands them a counter's depth
 * and a body behind the serving spot, facing back out at the queue.
 */
function stallKeeper(
  keeperId: string | undefined,
  standX: number,
  standZ: number,
  facing: number,
): { keeper?: CrowdKeeper } {
  if (keeperId === undefined) return {};
  const keeper = KEEPERS[keeperId as KeeperId] as (typeof KEEPERS)[KeeperId] | undefined;
  if (keeper === undefined) return {};
  /*
   * Behind the counter, measured off the counter the renderer draws:
   * `MarketStalls.tsx` sets the prop back from the serving spot by
   * `setbackM` and it is `depth` deep, so its far face is that far behind
   * the spot. A body wants its own half past that, and no more: the hall's
   * frontage is 2.4 m of pavement, and anything further back is inside the
   * wall.
   */
  const behind = MARKET_STALL_BUILT.setbackM * 2 + MARKET_STALL_BUILT.width;
  return {
    keeper: {
      id: keeper.id,
      name: keeper.name,
      fur: keeper.look.fur,
      outfit: keeper.look.outfit,
      x: standX + Math.sin(facing) * behind,
      z: standZ + Math.cos(facing) * behind,
      /* Facing back out at whoever is being served. */
      facing: facing + Math.PI,
    },
  };
}

/** How far along the frontage from a door somebody looks in its window. */
const WINDOW_ALONG = 2.2;
/** How far back from a building somebody stands to fit it in a photograph. */
const PHOTO_BACK = 1.4;
/** How far from the fountain's rim somebody stands to photograph it. */
const FOUNTAIN_BACK = 2.2;

/**
 * Shop windows, a window's width either side of every door that trades.
 *
 * `browse` is looking without buying: the people who came for a counter
 * already have one (`market`, `errand`), and Lane 17's cap sends the
 * overflow along the frontage. A window is a reason of its own to stop,
 * facing the glass, and it is never the doorway, so a browser does not
 * stand in the way of the queue.
 */
function windowStations(
  layout: DistrictLayout,
  ways: readonly CrowdWay[],
): readonly CrowdStation[] {
  const out: CrowdStation[] = [];
  for (const building of layout.buildings) {
    const kind = kindOfDoor(building);
    if (kind !== 'market' && kind !== 'errand') continue;
    const inward = facingRadians(building.entrance.facing);
    const outward = { x: -Math.sin(inward), z: -Math.cos(inward) };
    const along = { x: Math.cos(inward), z: -Math.sin(inward) };
    const halfFront = building.width / 2 - 0.6;
    if (halfFront < WINDOW_ALONG) continue;
    for (const side of [-1, 1] as const) {
      const x = building.entrance.x + outward.x * 0.9 + along.x * WINDOW_ALONG * side;
      const z = building.entrance.z + outward.z * 0.9 + along.z * WINDOW_ALONG * side;
      out.push({
        id: `window-${building.id}-${side < 0 ? 'left' : 'right'}`,
        kind: 'browse',
        x,
        z,
        facing: inward,
        ...anchor(ways, x, z),
        ...hoursOf(building.place),
      });
    }
  }
  return out;
}

/** The one of `points` nearest a position, if there is one. */
function nearest<T extends { readonly x: number; readonly z: number }>(
  points: readonly T[],
  x: number,
  z: number,
): T | undefined {
  let best: T | undefined;
  let distance = Number.POSITIVE_INFINITY;
  for (const point of points) {
    const d = Math.hypot(point.x - x, point.z - z);
    if (d < distance) {
      distance = d;
      best = point;
    }
  }
  return best;
}

/**
 * The terrace of the square's venue, and the fountain on its axis.
 *
 * `cafe` is a seat with a cup at a table that is really there: the bar
 * stools of the square's terrace (`squareObjects` in `packages/content`),
 * at the height the square is laid. `photo` is the fountain, from a couple
 * of paces off its rim, facing the water.
 */
function squareStations(
  layout: DistrictLayout,
  ways: readonly CrowdWay[],
): readonly CrowdStation[] {
  if (layout.square === null) return [];
  const out: CrowdStation[] = [];
  const objects = squareObjects(layout.square);
  const tables = objects.filter((object) => object.kind === 'cafe-table');
  for (const object of objects) {
    if (object.kind === 'bar-stool') {
      const table = nearest(tables, object.x, object.z);
      out.push({
        id: `cafe-${object.id}`,
        kind: 'cafe',
        x: object.x,
        z: object.z,
        /* Facing the table the stool was set at. */
        facing: table === undefined ? 0 : Math.atan2(table.x - object.x, table.z - object.z),
        seatY: SQUARE_SURFACE_Y + object.height,
        ...anchor(ways, object.x, object.z),
      });
    }
    if (object.kind === 'fountain') {
      const x = object.x + object.width / 2 + FOUNTAIN_BACK;
      out.push({
        id: `photo-${object.id}`,
        kind: 'photo',
        x,
        z: object.z,
        /* Looking west, back at the water. */
        facing: -Math.PI / 2,
        ...anchor(ways, x, object.z),
      });
    }
  }
  return out;
}

/**
 * The front of every hall and tower, from the kerb side of its pavement.
 *
 * A building is worth a photograph when it is the reason the street is
 * known: the market hall, a tower. Whoever takes it stands as far back as
 * the pavement lets them, facing the facade.
 */
function frontageStations(
  layout: DistrictLayout,
  ways: readonly CrowdWay[],
): readonly CrowdStation[] {
  const out: CrowdStation[] = [];
  const back = Math.max(PHOTO_BACK, layout.def.grid.pavement - 0.6);
  for (const building of layout.buildings) {
    if (building.archetype !== 'hall' && building.archetype !== 'tower') continue;
    const inward = facingRadians(building.entrance.facing);
    const x = building.entrance.x - Math.sin(inward) * back;
    const z = building.entrance.z - Math.cos(inward) * back;
    out.push({
      id: `photo-${building.id}`,
      kind: 'photo',
      x,
      z,
      facing: inward,
      ...anchor(ways, x, z),
    });
  }
  return out;
}

/**
 * The district's Tailway stops: bus kerbs, station entrances and piers.
 *
 * `TAILWAY_STOPS` is in city metres; a district is laid out about its own
 * centre, which `TAILWAY_DISTRICTS` names. Somebody waiting faces out from
 * the pavement, the way the bus comes.
 */
function transportStations(
  layout: DistrictLayout,
  ways: readonly CrowdWay[],
): readonly CrowdStation[] {
  const district = TAILWAY_DISTRICTS.find(
    (one) => one.place === layout.def.id || one.id === layout.def.id,
  );
  if (district === undefined) return [];
  const { bounds } = layout;
  const out: CrowdStation[] = [];
  for (const stop of TAILWAY_STOPS) {
    if (stop.district !== district.id || stop.status !== 'open') continue;
    const x = stop.at.x - district.centre.x;
    const z = stop.at.z - district.centre.z;
    if (x < bounds.minX || x > bounds.maxX || z < bounds.minZ || z > bounds.maxZ) continue;
    const near = anchor(ways, x, z);
    const ring = ways[near.way]?.points[near.at];
    const facing = ring === undefined ? 0 : Math.atan2(x - ring.x, z - ring.z);
    out.push({ id: `stop-${stop.id}`, kind: 'transport', x, z, facing, ...near });
  }
  return out;
}

/** The shop counters, as boxes nobody walks through or stops in. The market's stalls are boxes of their own. */
function counterBlocks(layout: DistrictLayout): readonly CrowdBlock[] {
  const shops = layout.buildings.filter(
    ({ place }) => place !== null && servesOutside(place) && venueAt(place)?.kind !== 'market',
  );
  return shops.map((building) => {
    const { at, width, depth, facing, behind } = streetCounterOf(building);
    return {
      ...at,
      halfAlong: width / 2 + STREET_COUNTER_CLEAR_M,
      halfThrough: depth / 2 + STREET_COUNTER_CLEAR_M,
      facing,
      behind,
      approach: STREET_COUNTER.approach,
    };
  });
}

/** The buildings a pavement ring goes round, as this layout has them, with a body's room beside them. */
function builtInside(ring: CrowdWay, layout: DistrictLayout): readonly CrowdBuilding[] {
  const xs = ring.points.map((point) => point.x);
  const zs = ring.points.map((point) => point.z);
  const [x0, x1] = [Math.min(...xs), Math.max(...xs)];
  const [z0, z1] = [Math.min(...zs), Math.max(...zs)];
  const room = CROWD.wallRoomM;
  return layout.buildings
    .filter(({ x, z }) => x > x0 && x < x1 && z > z0 && z < z1)
    .map(({ x, z, width, depth, facing }) => {
      /* Width runs along the front, whichever way that faces. */
      const alongX = facing === 0 || facing === 2;
      const halfX = (alongX ? width : depth) / 2 + room;
      const halfZ = (alongX ? depth : width) / 2 + room;
      return { x0: x - halfX, x1: x + halfX, z0: z - halfZ, z1: z + halfZ };
    });
}

/** Pavement rings, with any point inside a shop counter moved to the road side of it. */
function clearOfCounters(
  ways: readonly CrowdWay[],
  counters: readonly CrowdBlock[],
): readonly CrowdWay[] {
  return ways.map((ring) => ({
    id: ring.id,
    points: ring.points.map((point) => outOfBlocks(counters, point.x, point.z)),
  }));
}

export function crowdGroundFor(layout: DistrictLayout, market?: MarketDef): CrowdGround {
  const counters = counterBlocks(layout);
  const rings = clearOfCounters(blockRings(layout), counters);
  const clear = market === undefined ? rings : clearOfStalls(rings, layout, market);
  const ways = clear.map((ring) => ({ ...ring, built: builtInside(ring, layout) }));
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
          halfThrough: STALL_HALF_DEPTH,
          facing: facingRadians(
            layout.buildings.find((building) => building.venue?.ref === market.id)?.facing ?? 0,
          ),
        }));
  blocks.push(...counters, ...parkedCarBlocks(layout));
  const stations: CrowdStation[] = [];
  /*
   * Buildings whose keeper is out at a counter rather than in the doorway.
   * Without this the market's own keeper stood in the hall's door *and*
   * behind the dry-goods stall: one raccoon, photographed twice.
   */
  const manned = new Set<string>();
  if (market !== undefined && market.stalls.some((stall) => stall.keeperId !== undefined)) {
    const hall = layout.buildings.find((building) => building.venue?.ref === market.id);
    if (hall !== undefined) manned.add(hall.id);
  }

  for (const building of layout.buildings) {
    const kind = kindOfDoor(building);
    if (kind === null) continue;
    /*
     * `entrance.facing` is the way somebody at the door looks: **back at
     * the building**. `kerb.ts` and `apps/client/src/world/venue/stands.ts`
     * both say so and both negate it; this file did not, so a pace "out
     * from the door" was a pace *into the facade*. All 109 door stations
     * in Market Row stood inside a wall, and the keeper — placed a further
     * pace along the same reversed vector — stood out on the pavement
     * instead of in the doorway, which is the two of them swapped.
     */
    const inward = facingRadians(building.entrance.facing);
    const out = { x: -Math.sin(inward), z: -Math.cos(inward) };
    // A pace out from the door, facing back at it: where somebody stands
    // when they are about to go in, or have just come out.
    const outside = servesOutside(building.place) ? streetCounterOf(building) : null;
    const x = outside?.stand.x ?? building.entrance.x + out.x * 1.2;
    const z = outside?.stand.z ?? building.entrance.z + out.z * 1.2;
    const facing = outside?.stand.facing ?? inward;
    stations.push({
      id: `door-${building.id}`,
      kind,
      x,
      z,
      facing,
      /* A counter's queue runs along the front of it, not into the road. */
      ...(outside === null ? {} : { line: outside.line }),
      ...anchor(ways, x, z),
      ...hoursOf(building.place),
      /*
       * Beside the door, so that nobody has to walk round them to go in —
       * unless this is the market hall and its own keeper has gone out to
       * stand at a stall, which is where the trade actually happens.
       */
      ...(manned.has(building.id)
        ? {}
        : keeperAt(
            building.place,
            outside?.keeper ?? {
              x: x + Math.sin(inward) * 1.6 + Math.cos(inward) * BESIDE_DOOR_M,
              z: z + Math.cos(inward) * 1.6 - Math.sin(inward) * BESIDE_DOOR_M,
            },
            outside === null
              ? { x: x + Math.cos(inward) * BESIDE_DOOR_M, z: z - Math.sin(inward) * BESIDE_DOOR_M }
              : { x, z },
          )),
    });
  }

  for (const item of layout.dressing) {
    if (item.kind !== 'bench') continue;
    const over = kneesOver(BENCH.depth);
    stations.push({
      id: `bench-${item.id}`,
      kind: 'green',
      /* His knees over its front edge, or his shins hang through the slab. */
      x: item.x + Math.sin(item.rotationY) * over,
      z: item.z + Math.cos(item.rotationY) * over,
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
        const x = hall.x + stall.stand.x * cos + stall.stand.z * sin;
        const z = hall.z - stall.stand.x * sin + stall.stand.z * cos;
        /*
         * Which way the stall faces: the customer's own facing, turned out
         * of the hall's local metres. Not `atan2` to the hall's centre,
         * which is what this was — that aims diagonally for every stall
         * but the middle one, so three of the four queues set off across
         * the frontage at an angle.
         */
        const toCounter = angle + stall.stand.facing;
        /* They face the keeper along the wall, and the queue stands behind them along it. */
        const facing = toCounter;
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
           * And whoever keeps this counter. Four stalls used to share one
           * keeper, who therefore stood at none of them — so the crowd
           * queued at four empty tables, which is what
           * `day-market-stalls-844x390.png` of 8 December photographs. Each
           * stall names its own now (`MARKET_ROW_MARKET` in
           * `packages/content`), and a keeper is a matrix in the instanced
           * crowd: four more people on the Row, no more draw calls.
           */
          ...stallKeeper(stall.keeperId, x, z, toCounter),
        });
      }
    }
  }

  stations.push(
    ...windowStations(layout, ways),
    ...squareStations(layout, ways),
    ...frontageStations(layout, ways),
    ...transportStations(layout, ways),
  );

  return { ways, stations, blocks };
}
