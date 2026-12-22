import { describe, expect, it } from 'vitest';
import { AIRPORT, HOME_UNIT, MARKET_BUILDING, coins } from '@roomate/content';
import { REGISTRY, STREETS, playerPoint, recordOf } from './registry.ts';
import { roadLine, streetsAt } from './streets.ts';
import { waysTo } from './ways.ts';

const NOON = 14 * 60;
const HOME = playerPoint(HOME_UNIT, null);
const OPEN = REGISTRY.records.filter((record) => record.stage === 'open');
const ways = (from: { x: number; z: number }, record: (typeof OPEN)[number]) =>
  waysTo(record, from, 1440 + NOON, NOON, coins(500));

function record(id: string) {
  const found = recordOf(id);
  if (found === null) throw new Error(`no record ${id}`);
  return found;
}

describe('walks', () => {
  it('are offered between open places only where one street joins both', () => {
    let offered = 0;
    for (const start of OPEN) {
      const from = start.door ?? start.point;
      const streets = streetsAt(from);
      for (const end of OPEN) {
        const walk = ways(from, end).find((way) => way.kind === 'walk');
        if (walk === undefined) continue;
        offered += 1;
        const trip = `${start.id} to ${end.id}`;
        expect(start.district, trip).toBe(end.district);
        /* Every corner of the way is on a street: only the doorsteps stand off one. */
        for (const corner of walk.route.slice(1, -1)) {
          const off = Math.min(
            ...streets.lines.map(({ from: a, to: b }) => {
              const span = (b.x - a.x) ** 2 + (b.z - a.z) ** 2;
              const t = ((corner.x - a.x) * (b.x - a.x) + (corner.z - a.z) * (b.z - a.z)) / span;
              const k = Math.max(0, Math.min(1, t));
              return Math.hypot(a.x + (b.x - a.x) * k - corner.x, a.z + (b.z - a.z) * k - corner.z);
            }),
          );
          expect(off, trip).toBeLessThan(0.05);
        }
      }
    }
    expect(offered).toBeGreaterThan(100);
  }, 60_000);

  it('are not offered to the airport, which has a ride instead', () => {
    const kinds = ways(HOME, record(AIRPORT)).map((way) => way.kind);
    expect(kinds).not.toContain('walk');
    expect(kinds.length).toBeGreaterThan(0);
  });

  it('leave a way that can be taken to every open place from home', () => {
    for (const end of OPEN)
      expect(
        ways(HOME, end).some((way) => way.available),
        end.id,
      ).toBe(true);
  });

  it('still run along Market Row and along the quay', () => {
    expect(ways(HOME, record(MARKET_BUILDING)).some((way) => way.kind === 'walk')).toBe(true);
    /* The quay has a street to walk from the day it opens. */
    const square = recordOf('mainland/riverside/tower-quay/meridian-square');
    if (square?.stage !== 'open') return;
    const lettings = record('mainland/riverside/tower-quay/keyhole-lettings');
    expect(streetsAt(square.point)).not.toBe(STREETS);
    expect(ways(square.point, lettings).some((way) => way.kind === 'walk')).toBe(true);
  });
});

describe('a taxi on the map', () => {
  it('is drawn along the roads, not across the roofs', () => {
    for (const end of OPEN) {
      if (end.district === record(MARKET_BUILDING).district) continue;
      const door = end.door ?? end.point;
      const line = roadLine(HOME, door);
      const longest = line.slice(1).reduce((most, at, k) => {
        const before = line[k] ?? at;
        return Math.max(most, Math.hypot(at.x - before.x, at.z - before.z));
      }, 0);
      const straight = Math.hypot(door.x - HOME.x, door.z - HOME.z);
      expect(longest, end.id).toBeLessThan(straight * 0.6);
    }
  });
});

describe('every open place and every other', () => {
  const at = (record: (typeof OPEN)[number]) => record.door ?? record.point;
  const pairs = OPEN.flatMap((from) =>
    OPEN.filter((to) => to !== from).map((to) => ({ from, to, trip: `${from.id} to ${to.id}` })),
  );
  const offered = (trip: (typeof pairs)[number], minute: number) =>
    waysTo(trip.to, at(trip.from), 1440 + minute, minute, coins(5000)).filter((w) => w.available);

  it.each([
    ['morning', 8 * 60],
    ['late evening', 23 * 60],
  ])(
    'have a way between them, both ways round, in the %s',
    (_, minute) => {
      for (const pair of pairs) expect(offered(pair, minute).length, pair.trip).toBeGreaterThan(0);
    },
    120_000,
  );

  it('are still joined at three in the morning where they are neighbours', () => {
    /* No taxi runs from one till five: between districts there is only the walk home. */
    for (const pair of pairs.filter(({ from, to }) => from.district === to.district))
      expect(offered(pair, 3 * 60).length, pair.trip).toBeGreaterThan(0);
  }, 120_000);

  it('are next door only inside one district, for nothing, and with no line to follow', () => {
    let doors = 0;
    for (const pair of pairs) {
      const next = offered(pair, 14 * 60).find((way) => way.kind === 'nextdoor');
      if (next === undefined) continue;
      doors += 1;
      expect(pair.from.district, pair.trip).toBe(pair.to.district);
      expect(next.fareMinor, pair.trip).toBe(0);
      expect(next.route, pair.trip).toEqual([]);
    }
    expect(doors).toBeGreaterThan(8);
  }, 120_000);
});
