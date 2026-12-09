/**
 * The street's gain curve. No audio is played: these are the numbers the
 * bed is ridden by, and the only claims worth asserting are that they
 * follow the crowd, never cut, and never reach silence.
 */

import { describe, expect, it } from 'vitest';
import { CROWD_DENSITY_BY_HOUR, getWeather } from '@roomate/content';
import { crowdShareAt, marketGain, rainGain, streetGain, STREET_QUIET } from './cityTone.ts';

describe('the street, hour by hour', () => {
  it('reads the same curve the crowd is drawn from', () => {
    for (const [hour, share] of CROWD_DENSITY_BY_HOUR.entries()) {
      expect(crowdShareAt(hour)).toBeCloseTo(share, 6);
    }
  });

  it('crosses the turn of the hour without a step', () => {
    const before = crowdShareAt(6.98);
    const after = crowdShareAt(7.02);
    // The curve climbs hardest at seven. Even there, a tenth of an hour
    // moves the gain by a hundredth: nothing a player can hear happening.
    expect(Math.abs(after - before)).toBeLessThan(0.02);
  });

  it('wraps midnight from both sides', () => {
    expect(crowdShareAt(24)).toBeCloseTo(crowdShareAt(0), 6);
    expect(crowdShareAt(-1)).toBeCloseTo(crowdShareAt(23), 6);
  });

  it('is loudest around the middle of the day and quietest before dawn', () => {
    const bright = getWeather('bright').density;
    expect(streetGain(13, bright)).toBeGreaterThan(streetGain(21, bright));
    expect(streetGain(21, bright)).toBeGreaterThan(streetGain(3, bright));
  });

  it('never goes silent and never clips', () => {
    for (const weather of ['bright', 'overcast', 'rain'] as const) {
      const density = getWeather(weather).density;
      for (let hour = 0; hour < 24; hour += 0.25) {
        const gain = streetGain(hour, density);
        expect(gain).toBeGreaterThanOrEqual(STREET_QUIET);
        expect(gain).toBeLessThanOrEqual(1);
      }
    }
  });

  it('is quieter in the rain than in the sun at the same hour', () => {
    expect(streetGain(13, getWeather('rain').density)).toBeLessThan(
      streetGain(13, getWeather('bright').density),
    );
  });
});

describe('the rain bed', () => {
  it('is silent when the sky is dry', () => {
    for (let hour = 0; hour < 24; hour += 0.25) {
      expect(rainGain(hour, 'bright')).toBe(0);
    }
  });

  it('is loudest in the rain and faint under cloud', () => {
    expect(rainGain(13, 'rain')).toBeGreaterThan(rainGain(13, 'overcast'));
    expect(rainGain(13, 'overcast')).toBeGreaterThan(0);
  });

  it('never clips', () => {
    for (const weather of ['bright', 'overcast', 'rain'] as const) {
      for (let hour = 0; hour < 24; hour += 0.25) {
        const gain = rainGain(hour, weather);
        expect(gain).toBeGreaterThanOrEqual(0);
        expect(gain).toBeLessThanOrEqual(1);
      }
    }
  });

  it('eases off through the small hours and wraps midnight', () => {
    expect(rainGain(3, 'rain')).toBeLessThan(rainGain(13, 'rain'));
    expect(rainGain(24, 'rain')).toBeCloseTo(rainGain(0, 'rain'), 6);
    expect(rainGain(-1, 'rain')).toBeCloseTo(rainGain(23, 'rain'), 6);
  });
});

describe('the stalls', () => {
  it('are at their loudest when the row is full', () => {
    expect(marketGain(12, 1)).toBeGreaterThan(0.7);
  });

  it('are gone in the small hours, when the street is not', () => {
    expect(marketGain(3, 1)).toBeLessThan(0.02);
    expect(streetGain(3, 1)).toBeGreaterThan(STREET_QUIET);
  });

  it('thin out in the rain, harder than the traffic does', () => {
    const dry = marketGain(13, 1);
    const wet = marketGain(13, 0.44);
    expect(wet).toBeLessThan(dry * 0.3);
  });

  it('never leaves the 0 to 1 range, at any hour or weather', () => {
    for (let hour = 0; hour < 24; hour += 0.5) {
      for (const density of [0, 0.44, 1]) {
        const gain = marketGain(hour, density);
        expect(gain).toBeGreaterThanOrEqual(0);
        expect(gain).toBeLessThanOrEqual(1);
      }
    }
  });
});
