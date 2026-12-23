/** Market Row and everybody out on it, for the tests that ask where they stand. */

import { MARKET_ROW, MARKET_ROW_MARKET } from '@roomate/content';
import {
  createClock,
  createCrowd,
  signalSeconds,
  stepCrowd,
  tickClock,
  type CrowdCastSpot,
  type CrowdPerson,
} from '@roomate/sim';
import { crowdGroundFor } from '@roomate/world';
import { MARKET_ROW_LAYOUT } from '../marketRowLayout.ts';
import { marketRowFrontage } from '../marketRowSolid.ts';
import { districtRoads } from '../road/districtRoads.ts';
import { pedCrossings } from '../road/pedCrossings.ts';
import { createClearLane } from './clearLane.ts';
import { createCounterQueue } from './counterQueue.ts';
import { createPassers } from './passers.ts';
import { createSnowCrew } from './snowCrew.ts';
import { pavementNow, streetWallPlaces } from './streetWallPlaces.ts';

const crossings = pedCrossings(districtRoads(MARKET_ROW_LAYOUT));
const ground = {
  ...crowdGroundFor(MARKET_ROW_LAYOUT, MARKET_ROW_MARKET),
  crossings: crossings.filter(({ nodeId }) => nodeId === null),
};
const putOut = marketRowFrontage().blocks;
export const stations = ground.stations;
export const pavement = pavementNow(MARKET_ROW_LAYOUT, ground, putOut);
export const places = streetWallPlaces(MARKET_ROW_LAYOUT, ground, crossings, putOut);

/** Everybody the street draws round `viewer`, `seconds` after `hour`. */
export function streetAt(
  hour: number,
  viewer: { readonly x: number; readonly z: number },
  seconds = 30,
  /** A player standing there, whom the crowd gives room. */
  cast: readonly CrowdCastSpot[] = [],
): CrowdPerson[] {
  const seed = MARKET_ROW.seed;
  const crew = createSnowCrew(seed, ground);
  const queue = createCounterQueue(
    seed,
    ground,
    new Map(
      MARKET_ROW_LAYOUT.buildings.flatMap((b): [string, string][] =>
        b.place === null ? [] : [[`door-${b.id}`, b.place]],
      ),
    ),
  );
  const passers = createPassers(seed, ground, crossings);
  const lane = createClearLane(places);
  let clock = createClock(3, hour);
  let state = createCrowd(seed, ground, clock);
  const all: CrowdPerson[] = [];
  const near: CrowdPerson[] = [];
  const dt = 1 / 15;
  for (let t = 0; t < seconds; t += dt) {
    const previousClock = clock;
    clock = tickClock(clock, dt);
    const { state: next, snapshot } = stepCrowd(state, {
      clock,
      previousClock,
      viewer,
      dtSeconds: dt,
      cast,
    });
    state = next;
    passers.step({
      dt,
      hour,
      viewer,
      vehicles: [],
      cast,
      weather: snapshot.weather,
      snow: true,
      signalClock: signalSeconds(clock.day, clock.minuteOfDay),
    });
    all.length = 0;
    all.push(...snapshot.people, ...passers.people);
    crew.near(viewer, near);
    all.push(...near);
    queue.near({ viewer, hour, density: snapshot.weather.density }, near);
    all.push(...near);
    lane.step(all, dt);
  }
  return all;
}
