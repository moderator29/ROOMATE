/**
 * The showcase homes can be reached in the running game: each is on the Go
 * sheet as a home, and travelling there puts the player inside it, at its
 * front door. Lane 26; the homes are `packages/content/src/homes/`.
 */

import { describe, expect, it } from 'vitest';
import { HOME_UNIT, SHOWCASE_HOMES, coins } from '@roomate/content';
import { goPlaces } from '../../hud/go/goPlaces.ts';
import { playerPoint } from '../../map/registry.ts';
import { reachable, targetFor } from '../../map/travelWorld.ts';

describe('the showcase homes are places a player can go', () => {
  for (const { entry: place } of SHOWCASE_HOMES) {
    it(`${place} is reachable and entered, not left at a doorstep`, () => {
      expect(reachable(place)).toBe(true);
      const target = targetFor(place);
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
