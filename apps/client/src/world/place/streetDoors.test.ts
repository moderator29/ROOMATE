/** Every place he can be inside has a door to the open air, and none is a free ride. */

import { describe, expect, it } from 'vitest';
import {
  AIRPORT,
  HOME_UNIT,
  INTERIORS,
  LARKHILL_CLOSE,
  PORTALS,
  STREET_DOORS,
} from '@roomate/content';
import { useGameStore } from '../../game/store.ts';
import { walkFrom, walkLine } from '../../hud/go/onFoot.ts';
import { goPlaces } from '../../hud/go/goPlaces.ts';
import { mapMinute } from '../../map/format.ts';
import { playerPoint } from '../../map/registry.ts';

/** Under the sky already, though it is built like a room. */
const OPEN_AIR: readonly string[] = [LARKHILL_CLOSE];

/** Whose front door is still to be hung, and what lies behind them. This list may only shrink. */
const NO_DOOR_YET: readonly string[] = [
  /* Tern House's lobby, and with it the twelfth floor and 12A. */
  'f12/12a',
  'block-a/tern-house',
  'tern-house/f12',
  'fern-close/number-9',
  /* The plaza, and Forkyard over it. */
  'plaza-block/glasswharf-plaza',
  'plaza-block/forkyard',
  'motor-row/keyturn-motors',
  'motor-row/short-lease-glasswharf',
  'tower-quay/keyhole-lettings',
];

/** Whether he can get from a place to the open air by its doors, stairs and lifts. */
function getsOut(start: string): boolean {
  const seen = new Set<string>();
  const next = [start];
  for (let at = next.pop(); at !== undefined; at = next.pop()) {
    if (seen.has(at)) continue;
    seen.add(at);
    if (OPEN_AIR.includes(at) || INTERIORS[at] === undefined) return true;
    for (const { from, to } of [...PORTALS, ...STREET_DOORS])
      if (from === at && to !== null) next.push(to);
  }
  return false;
}

describe('a way out on his own feet', () => {
  it('has a door to the open air in every place but the ones still to be done', () => {
    const shut = Object.keys(INTERIORS).filter((place) => !getsOut(place));
    expect(shut.map((place) => place.split('/').slice(-2).join('/'))).toEqual(NO_DOOR_YET);
  });

  it('says why at every door that stays shut', () => {
    for (const { id, to, shutLine } of STREET_DOORS)
      expect(to !== null || (shutLine ?? '') !== '', id).toBe(true);
  });

  it.each(STREET_DOORS.filter(({ to }) => to !== null).map(({ id, from }) => [id, from]))(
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
