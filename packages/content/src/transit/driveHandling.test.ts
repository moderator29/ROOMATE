/**
 * Every vehicle that can be driven says how it drives.
 *
 * The server checks a driver's pose against the car's own top speed, and
 * the drive reads the pull, the brake and the turn from here. A kind with
 * no row, or a row that cannot be driven, is caught before it is on a
 * street.
 */

import { describe, expect, it } from 'vitest';
import { DRIVING, VEHICLE_KINDS } from './vehicles.js';
import { VEHICLE_HANDLING, handlingOf } from './driveHandling.js';

describe('how each vehicle drives', () => {
  it('has a row for every kind in the catalogue, and no row for anything else', () => {
    const kinds = VEHICLE_KINDS.map((kind) => kind.id).sort();
    expect(Object.keys(VEHICLE_HANDLING).sort()).toEqual(kinds);
  });

  it('gives every kind a top speed, a pull, a brake and a turn it can be driven with', () => {
    for (const kind of VEHICLE_KINDS) {
      const row = handlingOf(kind.id);
      expect(kind.topSpeedKph, kind.id).toBeGreaterThan(0);
      expect(row.accelMps2, kind.id).toBeGreaterThan(1);
      expect(row.brakeMps2, kind.id).toBeGreaterThan(row.accelMps2);
      expect(row.turnPerSteer, kind.id).toBeGreaterThan(0.2);
      expect(row.turnPerSteer, kind.id).toBeLessThan(1);
    }
  });

  it('reaches top speed in a few seconds, never in an instant and never in a minute', () => {
    for (const kind of VEHICLE_KINDS) {
      const seconds = kind.topSpeedKph / 3.6 / handlingOf(kind.id).accelMps2;
      expect(seconds, kind.id).toBeGreaterThan(1.5);
      expect(seconds, kind.id).toBeLessThan(8);
    }
  });

  it('keeps the hatchback as the reference the drive was tuned at', () => {
    const row = handlingOf('hatchback');
    expect(row.accelMps2).toBe(DRIVING.accelMps2);
    expect(row.brakeMps2).toBe(DRIVING.brakeMps2);
    expect(row.turnPerSteer).toBe(DRIVING.turnPerSteer);
  });

  it('makes heavy things slower to pull and wider to turn than light ones', () => {
    expect(handlingOf('city-bus').accelMps2).toBeLessThan(handlingOf('hatchback').accelMps2);
    expect(handlingOf('van').turnPerSteer).toBeLessThan(handlingOf('compact').turnPerSteer);
    expect(handlingOf('bicycle').turnPerSteer).toBeGreaterThan(handlingOf('sedan').turnPerSteer);
  });
});
