/**
 * What stands on Market Row and can be walked into: the planting, the
 * towers, what the shops put out, and the obstacles all of it makes.
 *
 * Each is worked out the first time it is asked for and kept. The map needs
 * the obstacles only when somebody travels, and it is loaded with the flat:
 * as plain constants these held the flat back while the whole street was
 * planted and built for a player still in the kitchen.
 */

import { DEEP_END_LOT, REGION_CLIMATE, TRAFFIC, squareObjects } from '@roomate/content';
import {
  districtPlanting,
  districtTowers,
  plantObstacles,
  servesOutside,
  skylineRing,
  streetCounterOf,
  streetHeight,
  streetRunOuts,
  towerObstacles,
  type Bounds,
  type CityTower,
} from '@roomate/world';
import { overnightShrubs } from './leisure/overnightFront.ts';
import { planFrontage, type FrontagePlan } from './frontage/plan.ts';
import { MARKET_ROW_LAYOUT } from './marketRowLayout.ts';
import { furnitureDoors } from './road/doors.ts';
import { frontSteps, withSteps } from './road/frontSteps.ts';
import { districtRoads } from './road/districtRoads.ts';
import { pedCrossings } from './road/pedCrossings.ts';
import { streetPieces } from './road/furnish.ts';

/** Works a value out the first time it is read, and keeps it. */
function once<T>(work: () => T): () => T {
  let made: { readonly value: T } | null = null;
  return () => (made ??= { value: work() }).value;
}

/**
 * What a raccoon walking the Row is stopped by.
 *
 * The generator's own boxes are the buildings. The square's furniture is
 * data rather than a building, so its solid pieces are added here: without
 * them a player walks through the fountain, and the one thing worse than a
 * square with nothing in it is a square you can walk through.
 *
 * A footprint is squared off rather than turned. Collision rounds a
 * rotation to a right angle everywhere else in this game, and the widest
 * the error can be on a bench is a few centimetres of elbow room.
 */
const squareBoxes = (): readonly Bounds[] =>
  MARKET_ROW_LAYOUT.square === null
    ? []
    : squareObjects(MARKET_ROW_LAYOUT.square)
        /* Trees block at the trunk, through the planting's own obstacles. */
        .filter((object) => object.solid && object.kind !== 'park-tree')
        .map((object) => {
          const quarter = Math.round(object.rotation / 90) % 2 !== 0;
          const halfX = (quarter ? object.depth : object.width) / 2;
          const halfZ = (quarter ? object.width : object.depth) / 2;
          return {
            minX: object.x - halfX,
            maxX: object.x + halfX,
            minZ: object.z - halfZ,
            maxZ: object.z + halfZ,
          };
        });

/**
 * Market Row's planting (Lane 28): the layout's street trees and planters
 * grown as library species for Riverside's band, plus the courtyards'
 * hedges and beds, and the clipped balls at the hotel's door. Worked out once, like the layout itself.
 */
export const marketRowPlanting = once(() => {
  const planting = districtPlanting(MARKET_ROW_LAYOUT, REGION_CLIMATE['riverside'] ?? 'temperate');
  return { ...planting, plants: [...planting.plants, ...overnightShrubs(MARKET_ROW_LAYOUT)] };
});

/**
 * Downtown's towers, out of the cores of the blocks behind the shops, and
 * the ring of skyscrapers past the district's edge
 * (`docs/design/CITY-LEVEL.md`). Generated once, like the layout.
 */
export const marketRowTowers = once((): readonly CityTower[] => [
  ...districtTowers(MARKET_ROW_LAYOUT),
  ...skylineRing(
    MARKET_ROW_LAYOUT.bounds,
    undefined,
    streetRunOuts(MARKET_ROW_LAYOUT, TRAFFIC.runOutM),
  ),
]);

/** The Row's roads, laid out once: the shops' pavement and the streetlights both start from them. */
export const marketRowRoads = once(() => districtRoads(MARKET_ROW_LAYOUT));

/** How high the Row is at a point: the road, its pavements, the ground behind them, and the steps up to its doors. */
export const marketRowGround = once(() =>
  withSteps(streetHeight(marketRowRoads(), MARKET_ROW_LAYOUT), frontSteps(MARKET_ROW_LAYOUT)),
);

/** A wall this near to where people wait to cross stays bare, metres. */
const WAITERS_ACROSS_M = 4;
/** Nothing is hung over the pavement this near to a counter: the lens stands behind whoever is served, metres. */
const LENS_ROOM_M = 7;

/**
 * What the shops on the film streets put out on their own pavement: café
 * terraces, boards, crates, planters and lockers, and bikes on the road
 * kit's hoops (`frontage/plan.ts`). Worked out once, like the layout.
 */
export const marketRowFrontage = once((): FrontagePlan => {
  const doors = furnitureDoors(MARKET_ROW_LAYOUT);
  const waits = pedCrossings(marketRowRoads()).flatMap(({ a, b }) => [a, b]);
  const served = MARKET_ROW_LAYOUT.buildings
    .filter(({ place }) => servesOutside(place))
    .map((building) => streetCounterOf(building).stand);
  return planFrontage(
    MARKET_ROW_LAYOUT,
    streetPieces(marketRowRoads(), doors).filter((piece) => piece.kind === 'hoops'),
    (x, z) => waits.some((at) => Math.hypot(at.x - x, at.z - z) < WAITERS_ACROSS_M),
    (x, z) => served.some((at) => Math.hypot(at.x - x, at.z - z) < LENS_ROOM_M),
    new Set([DEEP_END_LOT]),
  );
});

/** The district's obstacles, with the square's furniture and the trunks, hedges and planters in them. */
export const marketRowObstacles = once(() => ({
  boxes: [
    ...MARKET_ROW_LAYOUT.obstacles.boxes,
    ...squareBoxes(),
    ...plantObstacles(marketRowPlanting().plants),
    ...towerObstacles(marketRowTowers()),
    ...marketRowFrontage().blocks,
  ],
  arena: MARKET_ROW_LAYOUT.obstacles.arena,
}));

/**
 * The same work a piece at a time, in the order each needs the last, for a
 * phone to do between frames before anybody opens the front door.
 */
export const MARKET_ROW_STEPS: readonly (() => unknown)[] = [
  marketRowPlanting,
  marketRowTowers,
  marketRowRoads,
  marketRowFrontage,
  marketRowObstacles,
];
