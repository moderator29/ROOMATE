/**
 * The clear lane along Market Row's pavements: two raccoons side by side,
 * from end to end, with everything put out and everybody out, at every hour.
 */

import { describe, expect, it } from 'vitest';
import { MARKET_ROW, MARKET_ROW_MARKET, PAVEMENT_ROOM, RACCOON_WIDTH_M } from '@roomate/content';
import {
  createClock,
  createCrowd,
  signalSeconds,
  stepCrowd,
  tickClock,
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
import { clearWidth } from './pavementLane.ts';
import { createSnowCrew } from './snowCrew.ts';
import { pavementNow, streetWallPlaces } from './streetWallPlaces.ts';

const crossings = pedCrossings(districtRoads(MARKET_ROW_LAYOUT));
const ground = {
  ...crowdGroundFor(MARKET_ROW_LAYOUT, MARKET_ROW_MARKET),
  crossings: crossings.filter(({ nodeId }) => nodeId === null),
};
const putOut = marketRowFrontage().blocks;
const { slices, things, blocks } = pavementNow(MARKET_ROW_LAYOUT, ground, putOut);
const places = streetWallPlaces(MARKET_ROW_LAYOUT, ground, crossings, putOut);

/**
 * What this check really accepts, metres: 1.42. The lane is 1.48, and the
 * pavement is measured in 5 cm steps, which can read one step and a hair
 * short at each side. Anything under 1.42 fails.
 */
const ACCEPTED_M = PAVEMENT_ROOM.laneM - 0.06;

/** Every metre too narrow with these people out, worst first. */
function narrow(people: readonly CrowdPerson[]): string[] {
  return slices
    .map((slice) => ({ slice, wide: clearWidth(slice, people, things, blocks) }))
    .filter(({ wide }) => wide < ACCEPTED_M)
    .sort((a, b) => a.wide - b.wide)
    .map(({ slice, wide }) => {
      const by = people
        .filter((p) => p.speed === 0 && Math.hypot(p.x - slice.x, p.z - slice.z) < slice.deep)
        .map((p) => `${p.id} ${p.activity} ${p.reason} (${p.x.toFixed(1)}, ${p.z.toFixed(1)})`);
      return `${wide.toFixed(2)} at ${slice.x.toFixed(1)}, ${slice.z.toFixed(1)} by ${by.join(', ')}`;
    });
}

/** Everybody the street draws round `viewer`, half a minute after `hour`. */
function streetAt(hour: number, viewer: { readonly x: number; readonly z: number }): CrowdPerson[] {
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
  for (let t = 0; t < 30; t += dt) {
    const previousClock = clock;
    clock = tickClock(clock, dt);
    const { state: next, snapshot } = stepCrowd(state, {
      clock,
      previousClock,
      viewer,
      dtSeconds: dt,
    });
    state = next;
    passers.step({
      dt,
      hour,
      viewer,
      vehicles: [],
      cast: [],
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

describe('the clear lane', () => {
  it('accepts 1.42 m and nothing under it', () => {
    expect(ACCEPTED_M).toBeCloseTo(1.42);
  });

  it('has somewhere to stand on every front', () => {
    expect(slices.length).toBeGreaterThan(1000);
    expect(places.length).toBeGreaterThan(slices.length / 4);
  });

  it('leaves at least 1.42 m, a 1.48 m lane less the measuring step, with nobody out', () => {
    expect(narrow([])).toEqual([]);
  });

  it.each([3, 8, 11, 13, 18, 22])(
    'leaves at least 1.42 m, a 1.48 m lane less the measuring step, with everybody out at %i:00',
    (hour) => {
      const shut = [
        { x: -45, z: 18 },
        { x: 41, z: 18 },
        { x: 8, z: -18 },
        { x: -93, z: 0 },
      ].flatMap((viewer) => narrow(streetAt(hour, viewer)));
      expect(shut, shut[0]).toEqual([]);
    },
    60_000,
  );

  it('is narrower by whoever stands in it, and not by whoever walks', () => {
    const [slice] = slices.filter((s) => clearWidth(s, [], things, blocks) > 2.2);
    if (slice === undefined) throw new Error('no open pavement');
    const before = clearWidth(slice, [], things, blocks);
    const at = {
      x: slice.x + slice.in.x * (slice.deep - RACCOON_WIDTH_M / 2),
      z: slice.z + slice.in.z * (slice.deep - RACCOON_WIDTH_M / 2),
    };
    const body = (speed: number): CrowdPerson => ({ ...at, speed }) as unknown as CrowdPerson;
    expect(clearWidth(slice, [body(0)], things, blocks)).toBeLessThan(before - 0.5);
    expect(clearWidth(slice, [body(1.2)], things, blocks)).toBe(before);
  });
});
