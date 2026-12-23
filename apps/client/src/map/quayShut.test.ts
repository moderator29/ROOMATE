/**
 * The map with Tower Quay not open yet, whatever the place tree says today:
 * mist on it, nothing of its street offered, and nobody stranded there.
 */

import { beforeAll, describe, expect, it, vi } from 'vitest';
import type * as Content from '@roomate/content';

const QUAY = 'mainland/riverside/tower-quay';
const OUTDOORS = [QUAY, `${QUAY}/meridian-square`, `${QUAY}/quay-walk`];
const HOUR = 14 * 60;

vi.mock('@roomate/content', async (original) => {
  const content = await original<typeof Content>();
  return {
    ...content,
    SEED_PLACES: content.SEED_PLACES.map((place) =>
      place.id === 'mainland/riverside/tower-quay' ? { ...place, status: 'listed' } : place,
    ),
  };
});

const load = async () => ({
  ...(await import('./registry.ts')),
  ...(await import('./travelWorld.ts')),
  ...(await import('./streets.ts')),
  ...(await import('./ways.ts')),
  ...(await import('./closed.ts')),
  ...(await import('./format.ts')),
  ...(await import('./draw/city.ts')),
  ...(await import('./ui/PlaceCard.tsx')),
  discover: (await import('@roomate/sim')).discover,
  ...(await import('../hud/go/goPlaces.ts')),
});

describe('Tower Quay before it opens', () => {
  let map: Awaited<ReturnType<typeof load>>;
  beforeAll(async () => {
    map = await load();
  }, 60_000);

  it('is on the plan, under mist, and says what is true', () => {
    expect(map.recordOf(QUAY)?.stage).toBe('planned');
    const { districts, solids, roads, areas } = map.cityDrawing();
    expect(districts.find((district) => district.place === QUAY)?.state).toBe('planned');
    for (const drawn of [...roads, ...areas].filter((d) => d.district === 'tower-quay'))
      expect(drawn.state, drawn.id).not.toBe('open');
    /* Only a building with an open room in it stands there already. */
    for (const solid of solids.filter((d) => d.district === 'tower-quay')) {
      const room = solid.place === null ? null : map.recordOf(solid.place);
      expect(solid.state === 'open', solid.id).toBe(room?.stage === 'open');
    }
    for (const road of roads.filter((entry) => entry.district === 'tower-quay')) {
      expect(road.drivable, road.id).toBe(false);
      expect(road.name, road.id).toBeNull();
    }
    expect(map.closedWords(QUAY)?.word).toBe('Being built now');
  });

  it('offers no journey to its street, its square or its walk', () => {
    expect(map.DRAWABLE).not.toContain(QUAY);
    for (const place of OUTDOORS) {
      expect(map.reachable(place), place).toBe(false);
      const record = map.recordOf(place);
      if (record === null) continue;
      expect(record.stage, place).not.toBe('open');
      expect(map.waysTo(record, { x: 0, z: 0 }, 1440 + HOUR, HOUR, 500_000), place).toEqual([]);
      expect(map.openingOf(record, HOUR).tone, place).toBe('listed');
    }
    const district = map.recordOf(QUAY);
    if (district === null) throw new Error('the quay is not on the plan');
    for (const inside of map.openInside(district)) expect(OUTDOORS).not.toContain(inside.place);
    const go = map.goPlaces({
      place: 'mainland/riverside/market-row',
      point: { x: 0, z: 0 },
      minute: 1440 + HOUR,
      minuteOfDay: HOUR,
      balanceMinor: 500_000,
    });
    for (const place of go) expect(OUTDOORS).not.toContain(place.id);
  });

  it('finds none of it as somewhere to go', () => {
    for (const search of ['quay', 'meridian', 'square', 'walk']) {
      const found = map.discover(
        map.REGISTRY,
        { from: { x: 0, z: 0 }, city: null, search, includeUnavailable: false },
        map.STREETS,
        map.WALK_KPH,
      );
      for (const { record } of found) expect(OUTDOORS, search).not.toContain(record.place);
    }
  });

  it('strands nobody: a room there that is already built still has the way home', () => {
    const home = map.REGISTRY.records.find((record) => record.id.endsWith('/flat-3b'));
    if (home === undefined) throw new Error('no home');
    const rooms = map.REGISTRY.records.filter(
      (record) => record.district === QUAY && record.stage === 'open',
    );
    for (const room of [...rooms, ...map.REGISTRY.records.filter((r) => r.id === QUAY)]) {
      const free = map
        .waysTo(home, room.door ?? room.point, 1440 + HOUR, HOUR, 0)
        .filter((way) => way.available);
      expect(free[0]?.fareMinor, room.id).toBe(0);
    }
    for (const room of rooms) expect(map.targetFor(room.place)?.place, room.id).not.toBe(QUAY);
  });
});
