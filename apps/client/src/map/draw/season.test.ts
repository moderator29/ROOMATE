import { describe, expect, it } from 'vitest';
import { SEASON } from '@roomate/content';
import { MAP_DAY, MAP_WINTER_DAY, lightAt, paletteAt } from './colours.ts';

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
