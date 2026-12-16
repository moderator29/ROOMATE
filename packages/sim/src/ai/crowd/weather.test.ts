import { describe, expect, it } from 'vitest';
import { SLEET, WEATHERS, isWetWeather } from '@roomate/content';
import { weatherOnDay } from './weather.js';

const SEED = 'market-row-01';
const DAYS = Array.from({ length: 60 }, (_, i) => i + 2);

describe('sleet: rain and snow falling together', () => {
  it('is what a rain day falls as in winter, and only then', () => {
    const summer = DAYS.map((day) => weatherOnDay(SEED, day, 'summer').id);
    const winter = DAYS.map((day) => weatherOnDay(SEED, day, SLEET.season).id);
    expect(summer).toContain('rain');
    expect(winter).not.toContain('rain');
    expect(winter).toContain('sleet');
    // The same days are wet in both seasons: only what falls changes.
    summer.forEach((id, i) => {
      expect(winter[i]).toBe(id === 'rain' ? 'sleet' : id);
    });
  });

  it('is never rolled on its own', () => {
    const sleet = WEATHERS.find((weather) => weather.id === 'sleet');
    expect(sleet?.weight).toBe(0);
    expect(DAYS.map((day) => weatherOnDay(SEED, day, 'summer').id)).not.toContain('sleet');
  });

  it('is wet, like the rain, and keeps fewer people out than a dry day', () => {
    expect(isWetWeather('sleet')).toBe(true);
    expect(isWetWeather('overcast')).toBe(false);
    const sleet = WEATHERS.find((weather) => weather.id === 'sleet');
    const bright = WEATHERS.find((weather) => weather.id === 'bright');
    expect(sleet?.density ?? 1).toBeLessThan(bright?.density ?? 0);
  });
});
