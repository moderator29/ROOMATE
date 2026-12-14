import { describe, expect, it } from 'vitest';
import { WIND, windAt } from './crowd.js';

describe('the wind', () => {
  it('blows harder in rain than on a bright day', () => {
    expect(windAt('rain', 12).speedMps).toBeGreaterThan(windAt('bright', 12).speedMps);
  });

  it('stays within its swing of the prevailing bearing all day', () => {
    for (let hour = 0; hour < 24; hour += 1) {
      const { bearingDeg } = windAt('overcast', hour);
      expect(Math.abs(bearingDeg - WIND.prevailingBearingDeg)).toBeLessThanOrEqual(WIND.swingDeg);
    }
  });
});
