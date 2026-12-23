import { describe, expect, it } from 'vitest';
import { FLAT_3B, GLASSHOUSE, GLASSHOUSE_PLACE, HOME_UNIT } from '@roomate/content';
import { lampsOn } from './lampsOn.ts';

describe('the lamps in a friend’s home', () => {
  it('are on in the evening and in the night, and off by day', () => {
    for (const hour of [20, 22.5, 0.7, 2.5]) {
      expect(
        lampsOn(GLASSHOUSE_PLACE, GLASSHOUSE, hour).homeLight,
        `at ${String(hour)}`,
      ).toBeDefined();
    }
    expect(lampsOn(GLASSHOUSE_PLACE, GLASSHOUSE, 12).homeLight).toBeUndefined();
  });

  it('go with a room lit for the hour on the clock, so the window is dark in the evening', () => {
    expect(lampsOn(GLASSHOUSE_PLACE, GLASSHOUSE, 20).hours).toBe(20);
    expect(lampsOn(GLASSHOUSE_PLACE, GLASSHOUSE, 12).hours).toBe(12);
  });

  it('are one look for as long as they are on, so the room is not lit anew each minute', () => {
    const at = (hour: number): unknown => lampsOn(GLASSHOUSE_PLACE, GLASSHOUSE, hour).homeLight;
    expect(at(21)).toBe(at(22));
  });

  it('leave the player’s own flat to its own light', () => {
    expect(lampsOn(HOME_UNIT, FLAT_3B, 22)).toEqual({});
  });
});
