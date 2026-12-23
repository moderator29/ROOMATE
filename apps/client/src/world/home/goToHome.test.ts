/**
 * The showcase homes can be reached in the running game: each is on the Go
 * sheet as a home, and travelling there puts the player inside it, or, where
 * a friend lives, on the step outside with his front door to knock at. Lane 26; the homes are `packages/content/src/homes/`.
 */

import { describe, expect, it } from 'vitest';
import { HOME_UNIT, SHOWCASE_HOMES, coins, hostOf } from '@roomate/content';
import { goPlaces } from '../../hud/go/goPlaces.ts';
import { playerPoint } from '../../map/registry.ts';
import { reachable, targetFor } from '../../map/travelWorld.ts';

describe('the showcase homes are places a player can go', () => {
  for (const { entry: place } of SHOWCASE_HOMES) {
    it(`${place} is reachable, and entered unless somebody lives there`, () => {
      expect(reachable(place)).toBe(true);
      const target = targetFor(place);
      const host = hostOf(place);
      if (host !== null) {
        expect(target?.place).toBe(host.door.place);
        return;
      }
      expect(target?.place).toBe(place);
      expect(target?.inside).toBe(true);
    });

    it(`${place} is offered from Flat 3B as a home`, () => {
      const offered = goPlaces({
        place: HOME_UNIT,
        point: playerPoint(HOME_UNIT, null),
        minute: 1440 + 600,
        minuteOfDay: 600,
        balanceMinor: coins(500),
      }).find((entry) => entry.id === place);
      expect(offered?.kind).toBe('home');
    });
  }
});
