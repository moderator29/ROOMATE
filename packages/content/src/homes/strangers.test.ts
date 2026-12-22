import { describe, expect, it } from 'vitest';
import { WORKERS } from '../atwork/workers.js';
import { CROWD_CASTING_ANYONE, CROWD_CASTING_BY_ROLE } from '../city/crowd.js';
import { DEEP_END_PEOPLE } from '../nightlife/deepEndHall.js';
import { streetScenePassing } from '../comedy/streetScene.js';
import { isFlatmate } from '../roommates.js';
import { OVERNIGHT_GUESTS, OVERNIGHT_STAFF } from '../leisure/people.js';

/** The two he calls on and goes out with, who are known by their faces. */
const FRIENDS: readonly string[] = ['gymbro', 'nightowl'];

describe('a friend’s face', () => {
  it('is never on a stranger: not in the crowd, the club, the hotel or a uniform', () => {
    const strangers: readonly (readonly [string, string])[] = [
      ...CROWD_CASTING_ANYONE.map(({ model }) => ['passer-by', model] as const),
      ...Object.entries(CROWD_CASTING_BY_ROLE).flatMap(([role, cast]) =>
        cast.map(({ model }) => [role, model] as const),
      ),
      ...DEEP_END_PEOPLE.map(({ id, model }) => [id, model] as const),
      ...OVERNIGHT_GUESTS.map(({ id, model }) => [id, model] as const),
      ...OVERNIGHT_STAFF.map(({ id, model }) => [id, model] as const),
      /* At his own work he is himself; anybody else in his body is a double. */
      ...WORKERS.filter(({ castId }) => castId === undefined || castId === null).map(
        ({ id, model }) => [id, model] as const,
      ),
    ];
    expect(strangers.length).toBeGreaterThan(100);
    expect(strangers.filter(([, model]) => FRIENDS.includes(model))).toEqual([]);
  });

  /* Gym Bro went over on the ice outside Number 14 while he stood beside you (22 December). */
  it('is not on the five who slip about outside Number 14 either, nor is the player’s', () => {
    for (const player of ['boss', 'freeloader', 'techbro', 'student'] as const) {
      const scene = streetScenePassing(player);
      const five = scene.cast.map(({ character }) => character);
      expect(new Set(five).size).toBe(5);
      expect(five).not.toContain(player);
      expect(five.filter((who) => isFlatmate(who) || FRIENDS.includes(who))).toEqual([]);
      expect(Object.values(scene.roles).every((who) => five.includes(who))).toBe(true);
      for (const key of [...Object.keys(scene.marks).map((k) => k.split('#')[1])])
        expect(five).toContain(key);
      for (const key of Object.keys(scene.entrances ?? {})) expect(five).toContain(key);
    }
  });
});
