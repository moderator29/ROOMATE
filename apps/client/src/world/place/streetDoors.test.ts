/** Every place he can be inside has a door to the open air, and none is a free ride. */

import { describe, expect, it } from 'vitest';
import {
  AIRPORT,
  HOME_UNIT,
  INTERIORS,
  PORTALS,
  STREET_DOORS,
  leadsToTheWalk,
} from '@roomate/content';
import { useGameStore } from '../../game/store.ts';
import { walkFrom, walkLine } from '../../hud/go/onFoot.ts';
import { goPlaces } from '../../hud/go/goPlaces.ts';
import { mapMinute } from '../../map/format.ts';
import { playerPoint } from '../../map/registry.ts';

/** Whether he can get from a place to the open air by its doors, stairs and lifts. */
function getsOut(start: string): boolean {
  const seen = new Set<string>();
  const next = [start];
  for (let at = next.pop(); at !== undefined; at = next.pop()) {
    if (seen.has(at)) continue;
    seen.add(at);
    if (INTERIORS[at] === undefined) return true;
    for (const { from, to } of [...PORTALS, ...STREET_DOORS])
      if (from === at && to !== null) next.push(to);
  }
  return false;
}

describe('a way out on his own feet', () => {
  it('has a door that leads to the street from every place he can be inside', () => {
    expect(Object.keys(INTERIORS).filter((place) => !getsOut(place))).toEqual([]);
  });

  it('says why at every door that stays shut', () => {
    for (const { id, to, shutLine } of STREET_DOORS)
      expect(to !== null || (shutLine ?? '') !== '', id).toBe(true);
  });

  it.each(STREET_DOORS.filter(leadsToTheWalk).map(({ id, from }) => [id, from]))(
    '%s is the long walk Go offers from there, to the minute, and free',
    (_, place) => {
      const { clock } = useGameStore.getState();
      const minuteOfDay = mapMinute(clock);
      const go = goPlaces({
        place,
        point: playerPoint(place, null),
        minute: clock.day * 1440 + minuteOfDay,
        minuteOfDay,
        balanceMinor: 0,
      }).find(({ id }) => id === HOME_UNIT);
      const walk = walkFrom(place);
      expect(walk?.way.kind).toBe('longwalk');
      expect(walk?.way.fareMinor).toBe(0);
      expect(walk?.way.minutes).toBe(go?.way.minutes);
    },
  );

  it('says it in the words Go has for it', () => {
    const walk = walkFrom(AIRPORT);
    expect(walk === null ? '' : walkLine(walk)).toMatch(/^The long walk home, \d+ min, free$/);
  });
});
