import { describe, expect, it } from 'vitest';
import { CROWD, MARKET_ROW, MARKET_ROW_MARKET } from '@roomate/content';
import {
  createClock,
  createCrowd,
  stepCrowd,
  tickClock,
  type CrowdCastSpot,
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
import { andTownsfolk } from './givenRoom.ts';
import { createPassers } from './passers.ts';

const DT = 1 / 15;
/** A body this far into a wall counts: less is a shoulder against it. */
const INTO_M = 0.1;

const holds = ({ x, z, width, depth, facing }: BuildingRecord, person: CrowdPerson): boolean => {
  const alongX = facing === 0 || facing === 2;
  return (
    Math.abs(person.x - x) < (alongX ? width : depth) / 2 - INTO_M &&
    Math.abs(person.z - z) < (alongX ? depth : width) / 2 - INTO_M
  );
};

interface Watch {
  readonly hours: readonly number[];
  readonly seconds: number;
  /** The door watched from at each hour: every hour another, unless one is named. */
  readonly door?: string;
}

const A_DAY: Watch = { hours: Array.from({ length: 24 }, (_, hour) => hour), seconds: 8 };

/** Everybody found inside a building, with the player standing at the door watched from. */
function insideOver(
  layout: DistrictLayout,
  { hours, seconds, door }: Watch,
): {
  readonly found: string[];
  readonly seen: number;
} {
  const crossings = pedCrossings(districtRoads(layout));
  const ground: CrowdGround = {
    ...crowdGroundFor(layout, MARKET_ROW_MARKET),
    crossings: crossings.filter((crossing) => crossing.nodeId === null),
  };
  const doors = ground.stations.filter(({ id }) =>
    door === undefined ? id.startsWith('door-') : id === door,
  );
  expect(doors.length).toBeGreaterThan(0);
  const found = new Set<string>();
  let seen = 0;
  for (const hour of hours) {
    const viewer = doors[(hour * 7) % doors.length] ?? { x: 0, z: 0 };
    let clock = createClock(1, hour);
    let state = createCrowd(layout.def.seed, ground, clock);
    const passers = createPassers(layout.def.seed, ground, crossings);
    for (let at = 0; at < seconds; at += DT) {
      const previousClock = clock;
      clock = tickClock(clock, DT);
      const cast: CrowdCastSpot[] = [
        { x: viewer.x, z: viewer.z, room: CROWD.spacing.playerClearMetres },
      ];
      const stepped = stepCrowd(state, { clock, previousClock, viewer, dtSeconds: DT, cast });
      state = stepped.state;
      passers.step({
        dt: DT,
        hour,
        viewer,
        vehicles: [],
        cast: andTownsfolk(cast, stepped.snapshot.people, viewer),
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
      const { found, seen } = insideOver(layout, A_DAY);
      expect(seen).toBeGreaterThan(100_000);
      expect(found).toEqual([]);
    },
    120_000,
  );

  /* Where people fill the pavement from the shop to the kerb. */
  it('at the crowded corner by Second Thread, a minute at noon and at the evening rush', () => {
    const watch = { hours: [12, 17], seconds: 60, door: 'door-second-thread' };
    const { found, seen } = insideOver(generateDistrict(MARKET_ROW), watch);
    expect(seen).toBeGreaterThan(50_000);
    expect(found).toEqual([]);
  }, 60_000);
});
