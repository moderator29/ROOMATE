import { describe, expect, it } from 'vitest';
import { SEASON } from '@roomate/content';
import { MAP_DAY, MAP_WINTER_DAY, lightAt, paletteAt, awakeAt, roomsLit } from './colours.ts';

describe('the map and the season', () => {
  it('is in the season the street outside is in, without being told', () => {
    const light = lightAt(14 * 60, 'bright');
    expect(light.season).toBe(SEASON);
    expect(paletteAt(light).snowy).toBe(SEASON === 'winter');
  });

  it('is under snow in winter and green in summer', () => {
    const winter = paletteAt(lightAt(14 * 60, 'bright', 'winter'));
    const summer = paletteAt(lightAt(14 * 60, 'bright', 'summer'));
    expect(winter.tokens.land).toBe(MAP_WINTER_DAY.land);
    expect(summer.tokens.land).toBe(MAP_DAY.land);
    expect(summer.snowy).toBe(false);
  });
});

describe('who is up', () => {
  const lit = (hour: number): number => roomsLit(lightAt(hour * 60, 'bright', 'winter'));

  it('puts the windows out late and brings them back before the light', () => {
    expect(lit(21)).toBeGreaterThan(lit(23.9));
    expect(lit(23.9)).toBeGreaterThan(lit(1.5));
    expect(lit(1.5)).toBeGreaterThan(lit(3));
    expect(lit(3)).toBeLessThan(0.06);
    expect(lit(5.6)).toBeGreaterThan(lit(4) * 2);
  });

  it('goes by the clock on the wall, not by the sun', () => {
    expect(awakeAt(3)).toBeLessThan(awakeAt(7.5));
    expect(awakeAt(20)).toBe(1);
  });
});
