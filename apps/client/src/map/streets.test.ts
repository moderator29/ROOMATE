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
    const square = record('mainland/riverside/tower-quay/meridian-square');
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
