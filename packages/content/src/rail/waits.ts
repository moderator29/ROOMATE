/**
 * Where people wait for the bus: one post per Loop kerb on Market Row, for
 * Lane 17's city life (Cloud B) to stand its people at.
 *
 * Each post is on the pavement a metre back from the kerb edge, facing the
 * road the coach comes along, with room for a few people. Derived from the
 * kerbs and the district grid, never a second copy of either. The other
 * Tailway bus stops join this list as Lane 2 places them in the world.
 */

import { MARKET_ROW } from '../city/market-row.js';
import { LOOP_ROUTE } from '../transit/routes.js';

export interface TailwayStopWait {
  /** The stop, as in `TAILWAY_STOPS` and `LOOP_ROUTE`. */
  readonly stopId: string;
  /** Where the queue starts, in district (Market Row: city) metres. */
  readonly x: number;
  readonly z: number;
  /** Radians, 0 faces +z: towards the road. */
  readonly facing: number;
  /** How many people wait here at most, standing a pace apart along the kerb. */
  readonly capacity: number;
}

/** How far back from the stop pole a person waits, and how many fit. */
export const STOP_WAIT_TUNING = { backFromKerb: 1, capacity: 4, spacing: 0.9 } as const;

/** The centre lines of the district's east-west streets. */
function streetCentresZ(): number[] {
  const { blocksZ, blockDepth, streetWidth } = MARKET_ROW.grid;
  const minZ = -(blocksZ * blockDepth + (blocksZ + 1) * streetWidth) / 2;
  return Array.from(
    { length: blocksZ + 1 },
    (_, j) => minZ + streetWidth / 2 + j * (blockDepth + streetWidth),
  );
}

export const TAILWAY_STOP_WAITS: readonly TailwayStopWait[] = LOOP_ROUTE.stops.map((kerb) => {
  const centres = streetCentresZ();
  const road = centres.reduce(
    (best, z) => (Math.abs(z - kerb.z) < Math.abs(best - kerb.z) ? z : best),
    centres[0] ?? 0,
  );
  const towards = road > kerb.z ? 1 : -1;
  return {
    stopId: kerb.id,
    x: kerb.x,
    z: kerb.z - towards * STOP_WAIT_TUNING.backFromKerb,
    facing: towards > 0 ? 0 : Math.PI,
    capacity: STOP_WAIT_TUNING.capacity,
  };
});
