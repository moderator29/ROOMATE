/**
 * The queue at a pavement counter: one being served at one end of it and a
 * couple behind them, while the shop is open. The player's own place, in
 * front of the middle, is always left free (`STREET_COUNTER`).
 *
 * They stand and chat; the crowd's own shoppers still come and go through
 * the simulation. This is only so that a shop with fruit out has somebody
 * wanting it.
 */

import { COUNTER_QUEUE, CROWD_DENSITY_BY_HOUR } from '@roomate/content';
import {
  createRng,
  makeCitizens,
  nextRandom,
  seedFromString,
  stationOpenAt,
  type CrowdGround,
  type CrowdPerson,
} from '@roomate/sim';
import { servesOutside } from '@roomate/world';

const Q = COUNTER_QUEUE;
const BUSIEST = Math.max(...CROWD_DENSITY_BY_HOUR);

export interface CounterQueue {
  readonly capacity: number;
  /** Everybody queuing near `viewer` at this hour, written into `out` (cleared first). */
  near(
    input: {
      readonly viewer: { readonly x: number; readonly z: number };
      readonly hour: number;
      readonly density: number;
    },
    out: CrowdPerson[],
  ): void;
}

/** The counters' own stations: a door the crowd shops at whose place serves outside. */
export function createCounterQueue(
  seed: string,
  ground: CrowdGround,
  placeOf: ReadonlyMap<string, string>,
): CounterQueue {
  const counters = ground.stations.filter((station) =>
    servesOutside(placeOf.get(station.id) ?? null),
  );
  const looks = makeCitizens(`${seed}:queue`, ground, Math.max(1, counters.length * Q.most));
  const lines = counters.map((station, c) => {
    const roll = nextRandom(createRng(seedFromString(`${seed}:queue:${station.id}`))).value;
    /* Along the front, to the right of somebody facing the counter. */
    const along = { x: -Math.cos(station.facing), z: Math.sin(station.facing) };
    const people = Array.from({ length: Q.most }, (_, i): CrowdPerson | null => {
      const look = looks[c * Q.most + i]?.look;
      if (look === undefined) return null;
      const out = i === 0 ? 0 : (i % 2 === 0 ? 1 : -1) * Q.staggerM - Q.tuckM;
      const at = i === 0 ? Q.firstM : Q.nextM + (i - 1) * Q.spacingM;
      return {
        id: `queue:${station.id}:${String(i)}`,
        index: 32_000 + c * Q.most + i,
        tier: 'middle',
        x: station.x + along.x * at - Math.sin(station.facing) * out,
        z: station.z + along.z * at - Math.cos(station.facing) * out,
        /* The one being served faces the counter; the rest look along the line at it. */
        facing: i === 0 ? station.facing : Math.atan2(-along.x, -along.z) + (i - 1.5) * 0.5,
        speed: 0,
        activity: i === 0 ? 'standing' : 'talking',
        look,
        workwear: null,
        seatY: null,
        reason: null,
        ...(i === 0
          ? {}
          : {
              talk: {
                id: `queue:${station.id}`,
                members: [1, 2].map((m) => `queue:${station.id}:${String(m)}`),
              },
            }),
      };
    }).filter((person): person is CrowdPerson => person !== null);
    return { station, roll, people };
  });
  return {
    capacity: lines.reduce((sum, line) => sum + line.people.length, 0),
    near({ viewer, hour, density }, out) {
      out.length = 0;
      const share = ((CROWD_DENSITY_BY_HOUR[Math.floor(hour) % 24] ?? 0) / BUSIEST) * density;
      for (const { station, roll, people } of lines) {
        if (!stationOpenAt(station, hour * 60)) continue;
        if (Math.hypot(station.x - viewer.x, station.z - viewer.z) > Q.drawWithinM) continue;
        /* One at least while it trades: a lit shop with nobody at it looks shut. */
        const count = Math.max(1, Math.round(share * Q.most + roll * 0.9));
        /* A pair is what talks: never one half of it. */
        const shown = count === 2 ? 1 : Math.min(count, people.length);
        for (let i = 0; i < shown; i += 1) {
          const person = people[i];
          if (person !== undefined) out.push(person);
        }
      }
    },
  };
}
