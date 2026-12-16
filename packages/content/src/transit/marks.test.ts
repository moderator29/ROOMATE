import { describe, expect, it } from 'vitest';
import { BADGE_MAKERS, FLEET_LIVERIES, PLATE_COUNT, plateText, vehicleMarks } from './marks.js';

describe('vehicle marks', () => {
  it('spells every plate in one of the two neutral formats, all different', () => {
    const plates = Array.from({ length: PLATE_COUNT }, (_, i) => plateText(i));
    for (const plate of plates)
      expect(plate).toMatch(/^[A-HJ-NPR-Z]{2}( \d{4}|-\d{2} [A-HJ-NPR-Z]{3})$/);
    expect(new Set(plates).size).toBe(PLATE_COUNT);
  });

  it('gives a vehicle the same marks every time from its seed', () => {
    expect(vehicleMarks('sedan', 4821)).toEqual(vehicleMarks('sedan', 4821));
  });

  it('badges a car with a maker who builds that kind, and a taxi (the flag car) with the workhorse maker', () => {
    for (let seed = 0; seed < 50; seed += 1) {
      const sedan = BADGE_MAKERS[vehicleMarks('sedan', seed).maker];
      expect(sedan?.kinds).toContain('sedan');
      expect(BADGE_MAKERS[vehicleMarks('flagcar', seed).maker]?.id).toBe('everyway');
    }
  });

  it('paints every box van and every bus, and never a car', () => {
    for (let seed = 0; seed < 50; seed += 1) {
      expect(vehicleMarks('delivery', seed).livery).not.toBeNull();
      expect(vehicleMarks('city-bus', seed).livery).toBe(FLEET_LIVERIES.length - 1);
      expect(vehicleMarks('sedan', seed).livery).toBeNull();
    }
  });
});
