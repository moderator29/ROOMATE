import { describe, expect, it } from 'vitest';
import { SEASON, clockLabel } from '@roomate/content';
import { groundAt } from '../../kit/useGround.ts';
import {
  MAP_DAY,
  MAP_WINTER_DAY,
  lightAt,
  paletteAt,
  awakeAt,
  isDark,
  roomsLit,
} from './colours.ts';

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

describe('the map and the light of the street', () => {
  it('turns its words with the lamps of the street and the sheet under them, to the minute', () => {
    for (let minute = 0; minute < 1440; minute += 5) {
      const light = lightAt(minute, 'bright');
      expect(isDark(light), clockLabel(minute)).toBe(groundAt(minute) === 'ink');
    }
  });

  it('never writes white on daylight or ink on the dark', () => {
    for (const season of ['winter', 'summer'] as const)
      for (let minute = 0; minute < 1440; minute += 5) {
        const light = lightAt(minute, 'bright', season);
        if (isDark(light)) expect(light.dark, clockLabel(minute)).toBeGreaterThan(0.45);
        else expect(light.dark, clockLabel(minute)).toBeLessThan(0.7);
      }
  });

  it('is a winter evening early, and leaves the day alone', () => {
    expect(lightAt(17 * 60, 'bright', 'winter').lamps).toBe(true);
    expect(lightAt(17 * 60, 'bright', 'summer').lamps).toBe(false);
    for (const hour of [8, 11, 14, 15]) expect(lightAt(hour * 60, 'bright').dark).toBe(0);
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
