/**
 * Sitting out on a good day (`TERRACE_SITTERS`): the cafe terrace's stools
 * filled with people chatting over a cup, more of them the better the
 * weather, nobody in the rain. Which stools is seeded by the district and
 * stable across weathers (a stool is taken when its own roll is under the
 * day's share), so a brightening sky adds people and never reshuffles them.
 * A stool somebody from the crowd has already sat on is left to them.
 */

import { TERRACE_SITTERS, type WeatherId } from '@roomate/content';
import {
  createRng,
  makeCitizens,
  nextRandom,
  seedFromString,
  type CrowdGround,
  type CrowdPerson,
} from '@roomate/sim';

const T = TERRACE_SITTERS;

export interface Terrace {
  /** Every stool: the crowd's spare instances. */
  readonly capacity: number;
  /** The sitters near `viewer` this hour and weather, written into `out` (cleared first). */
  near(
    input: {
      readonly viewer: { readonly x: number; readonly z: number };
      readonly hour: number;
      readonly weather: WeatherId;
      /** Everybody else in the street, whose stools are theirs. */
      readonly others: readonly CrowdPerson[];
    },
    out: CrowdPerson[],
  ): void;
}

interface Stool {
  readonly roll: number;
  /** The table: stools within `tableM` share one. */
  table: number;
  readonly person: Live;
}

type Live = { -readonly [K in keyof CrowdPerson]: CrowdPerson[K] };

export function createTerrace(seed: string, ground: CrowdGround): Terrace {
  const seats = ground.stations.filter(
    (station) => station.kind === 'cafe' && station.seatY !== undefined,
  );
  const looks = makeCitizens(`${seed}:terrace`, ground, Math.max(1, seats.length));
  const stools: Stool[] = seats.flatMap((seat, i) => {
    const look = looks[i]?.look;
    if (look === undefined) return [];
    const person: Live = {
      id: `terrace:${seat.id}`,
      index: 31_000 + i,
      tier: 'middle',
      x: seat.x,
      z: seat.z,
      facing: seat.facing,
      speed: 0,
      activity: 'sitting',
      look,
      workwear: null,
      seatY: seat.seatY ?? null,
      reason: null,
    };
    const roll = nextRandom(createRng(seedFromString(`${seed}:terrace:${seat.id}`))).value;
    return [{ roll, table: i, person }];
  });
  /* Tables: each stool joins the lowest-numbered table within reach, twice round so a row of three agrees. */
  for (const stool of [...stools, ...stools]) {
    for (const other of stools) {
      const d = Math.hypot(stool.person.x - other.person.x, stool.person.z - other.person.z);
      if (d <= T.tableM && other.table < stool.table) stool.table = other.table;
    }
  }
  const sitting: Stool[] = [];

  return {
    capacity: stools.length,
    near({ viewer, hour, weather, others }, out) {
      out.length = 0;
      sitting.length = 0;
      const share = hour >= T.hours.from && hour <= T.hours.to ? T.shareByWeather[weather] : 0;
      if (share <= 0) return;
      for (const stool of stools) {
        const { person } = stool;
        if (stool.roll >= share) continue;
        if (Math.hypot(person.x - viewer.x, person.z - viewer.z) > T.drawWithinM) continue;
        if (others.some((o) => Math.hypot(o.x - person.x, o.z - person.z) < T.takenM)) continue;
        sitting.push(stool);
      }
      /* Two or more at a table are talking. */
      for (const stool of sitting) {
        const members = sitting
          .filter((other) => other.table === stool.table)
          .map((other) => other.person.id)
          .sort();
        if (members.length > 1) {
          stool.person.talk = { id: `terrace-table:${String(stool.table)}`, members };
        } else {
          delete stool.person.talk;
        }
        out.push(stool.person);
      }
    },
  };
}
