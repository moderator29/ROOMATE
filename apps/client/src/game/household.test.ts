import { describe, expect, it } from 'vitest';
import { FLAT_3B, PLAYABLE_CHARACTERS, ROOMMATES } from '@roomate/content';
import { houseCast, startingRoommates } from './household.ts';

describe("the flat's household", () => {
  /*
   * The counter read "10/4" on 9 December: the household had been built
   * from the playable cast, which grew to nine. It is the player plus the
   * flat's own roommates, whatever the creator offers.
   */
  it('is the player and three roommates, four in all, for a raccoon from outside the flat', () => {
    const outsider = PLAYABLE_CHARACTERS.find(
      (character) => !ROOMMATES.some((mate) => mate.id === character.id),
    );
    expect(outsider, 'the creator offers a raccoon who is not a roommate').toBeDefined();
    if (outsider === undefined) return;
    const household = startingRoommates(outsider.id);
    expect(household).toHaveLength(4);
    /* Four flatmates and the player are five, and the flat sleeps four: one roommate makes way. */
    const ids = household.map((mate) => mate.id);
    expect(ids[0]).toBe(outsider.id);
    const away = ROOMMATES.filter((mate) => !ids.includes(mate.id));
    expect(away).toHaveLength(1);
    expect(ids.slice(1)).toEqual(
      ROOMMATES.filter((mate) => mate !== away[0]).map((mate) => mate.id),
    );
    expect(ids.slice(1)).toEqual(houseCast(outsider.id).map((mate) => mate.id));
  });

  it('never counts the player twice when they are one of the roommates', () => {
    const household = startingRoommates('boss');
    expect(household.map((mate) => mate.id)).toEqual([
      'boss',
      'billpayer',
      'freeloader',
      'bosslady',
    ]);
  });

  it('never holds more raccoons than the flat sleeps, however long the cast gets', () => {
    for (const character of PLAYABLE_CHARACTERS) {
      expect(startingRoommates(character.id).length).toBeLessThanOrEqual(FLAT_3B.sleeps);
    }
    expect(PLAYABLE_CHARACTERS.length).toBeGreaterThan(FLAT_3B.sleeps);
  });
});
