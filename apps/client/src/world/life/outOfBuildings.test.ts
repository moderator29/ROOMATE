import { describe, expect, it } from 'vitest';
import { MARKET_ROW, MARKET_ROW_MARKET } from '@roomate/content';
import {
  createClock,
  createCrowd,
  stepCrowd,
  tickClock,
  type CrowdGround,
  type CrowdPerson,
} from '@roomate/sim';
import {
  crowdGroundFor,
  generateDistrict,
  type BuildingRecord,
  type DistrictLayout,
} from '@roomate/world';
import { districtRoads } from '../road/districtRoads.ts';
import { pedCrossings } from '../road/pedCrossings.ts';
import { createPassers } from './passers.ts';

const DT = 1 / 15;
const SECONDS_AN_HOUR = 8;
/** A body this far into a wall counts: less is a shoulder against it. */
const INTO_M = 0.1;

const holds = ({ x, z, width, depth, facing }: BuildingRecord, person: CrowdPerson): boolean => {
  const alongX = facing === 0 || facing === 2;
  return (
    Math.abs(person.x - x) < (alongX ? width : depth) / 2 - INTO_M &&
    Math.abs(person.z - z) < (alongX ? depth : width) / 2 - INTO_M
  );
};

/** Everybody found inside a building over a day, watched from another door each hour. */
function insideOverADay(layout: DistrictLayout): {
  readonly found: string[];
  readonly seen: number;
} {
  const crossings = pedCrossings(districtRoads(layout));
  const ground: CrowdGround = {
    ...crowdGroundFor(layout, MARKET_ROW_MARKET),
    crossings: crossings.filter((crossing) => crossing.nodeId === null),
  };
  const doors = ground.stations.filter((station) => station.id.startsWith('door-'));
  const found = new Set<string>();
  let seen = 0;
  for (let hour = 0; hour < 24; hour += 1) {
    const viewer = doors[(hour * 7) % doors.length] ?? { x: 0, z: 0 };
    let clock = createClock(1, hour);
    let state = createCrowd(layout.def.seed, ground, clock);
    const passers = createPassers(layout.def.seed, ground, crossings);
    for (let at = 0; at < SECONDS_AN_HOUR; at += DT) {
      const previousClock = clock;
      clock = tickClock(clock, DT);
      const stepped = stepCrowd(state, { clock, previousClock, viewer, dtSeconds: DT });
      state = stepped.state;
      passers.step({
        dt: DT,
        hour,
        viewer,
        vehicles: [],
        cast: [],
        weather: { density: 1, pace: 1 },
        snow: false,
        signalClock: at,
      });
      for (const person of [...stepped.snapshot.people, ...passers.people]) {
        /* A keeper stands in the doorway, which is theirs. */
        if (person.id.startsWith('keeper-')) continue;
        seen += 1;
        const building = layout.buildings.find((one) => holds(one, person));
        if (building !== undefined) found.add(`${String(hour)}:00 ${person.id} in ${building.id}`);
      }
    }
  }
  return { found: [...found], seen };
}

/**
 * Each street by its own plan, so a street that is laid out again is held to
 * it too. A new district with a crowd belongs in this list.
 */
const STREETS: readonly (readonly [string, DistrictLayout])[] = [
  ['Market Row', generateDistrict(MARKET_ROW)],
  ['the same streets with other plots', generateDistrict({ ...MARKET_ROW, seed: 'other-plots' })],
];

describe('nobody outdoors is inside a building', () => {
  it.each(STREETS)(
    'over a day on %s',
    (_, layout) => {
      const { found, seen } = insideOverADay(layout);
      expect(seen).toBeGreaterThan(100_000);
      expect(found).toEqual([]);
    },
    120_000,
  );
});
