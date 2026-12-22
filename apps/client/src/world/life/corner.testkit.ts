/** The Row's street stepped as `CityLife` steps it, without a renderer: for tests of who is where. */

import { CROWD, MARKET_ROW, MARKET_ROW_MARKET, RESIDENT_ROOM } from '@roomate/content';
import {
  createClock,
  createCrowd,
  pilesOf,
  signalSeconds,
  stepCrowd,
  tickClock,
  type CrowdPerson,
} from '@roomate/sim';
import { MARKET_ROW_LAYOUT } from '../marketRowLayout.ts';
import { marketRowFrontage } from '../marketRowSolid.ts';
import { districtRoads } from '../road/districtRoads.ts';
import { pedCrossings } from '../road/pedCrossings.ts';
import { createPassers } from './passers.ts';
import { streetGround } from './streetGround.ts';

const DT = 1 / 10;

export function runCorner(
  hour: number,
  viewer: { readonly x: number; readonly z: number },
  seconds: number,
  see: (people: readonly CrowdPerson[], t: number) => void,
): void {
  const crossings = pedCrossings(districtRoads(MARKET_ROW_LAYOUT));
  const ground = streetGround(MARKET_ROW_LAYOUT, MARKET_ROW_MARKET, crossings, marketRowFrontage());
  let clock = createClock(1, hour);
  let state = createCrowd(MARKET_ROW.seed, ground, clock, CROWD.population);
  const passers = createPassers(MARKET_ROW.seed, ground, crossings);
  for (let t = 0; t < seconds; t += DT) {
    const previousClock = clock;
    clock = tickClock(clock, DT);
    const stepped = stepCrowd(state, { clock, previousClock, viewer, dtSeconds: DT });
    state = stepped.state;
    const residents = stepped.snapshot.people.filter((one) => one.resident !== undefined);
    passers.step({
      dt: DT,
      hour,
      viewer,
      vehicles: [],
      cast: [...residents, ...pilesOf(residents)],
      weather: stepped.snapshot.weather,
      snow: false,
      signalClock: signalSeconds(clock.day, clock.minuteOfDay),
      townsfolk: stepped.snapshot.people.filter((one) => one.resident === undefined),
      quiet: residents.filter((one) => one.resident?.doing !== 'walk'),
      yielded:
        RESIDENT_ROOM.groupsEach *
        residents.filter(
          (one) => Math.hypot(one.x - viewer.x, one.z - viewer.z) < RESIDENT_ROOM.nearM,
        ).length,
    });
    see([...stepped.snapshot.people, ...passers.people], t);
  }
}
