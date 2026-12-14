import { describe, expect, it } from 'vitest';
import { TAILWAY_LINES } from '@roomate/content';
import { busesInTraffic } from './buses.js';
import { tailwayVehiclesOn } from './network/vehicles.js';

const NOON = 12 * 60;

describe('the buses in traffic', () => {
  it('are exactly the timetable’s buses, and nothing else', () => {
    const buses = busesInTraffic(NOON);
    const expected = TAILWAY_LINES.filter((line) => line.mode === 'bus').reduce(
      (sum, line) => sum + tailwayVehiclesOn(line, NOON).length,
      0,
    );
    expect(buses.length).toBe(expected);
    expect(buses.length).toBeGreaterThan(0);
    for (const bus of buses) expect(bus.kindId).toBe('city-bus');
  });

  it('wear their line’s colour and stand with the doors open at a stop', () => {
    for (const bus of busesInTraffic(NOON)) {
      const line = TAILWAY_LINES.find((l) => l.id === bus.lineId);
      expect(bus.colour).toBe(line?.colour);
      expect(bus.doorsOpen).toBe(bus.atStop !== null);
    }
  });

  it('give each running trip its own key', () => {
    const keys = busesInTraffic(NOON).map((bus) => bus.key);
    expect(new Set(keys).size).toBe(keys.length);
  });

  it('move with the clock', () => {
    const now = busesInTraffic(NOON);
    const later = busesInTraffic(NOON + 1);
    const moved = now.some((bus) => {
      const after = later.find((b) => b.key === bus.key);
      return after !== undefined && Math.hypot(after.x - bus.x, after.z - bus.z) > 1;
    });
    expect(moved).toBe(true);
  });
});
