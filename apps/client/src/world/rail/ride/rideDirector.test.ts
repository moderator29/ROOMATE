import { describe, expect, it } from 'vitest';
import { TRAIN_RIDE, TRAIN_RIDE_SHOTS } from '@roomate/content';
import { trainRideAt, trainRideSeconds } from '@roomate/sim';
import { rideShot } from './rideDirector.ts';

const CRUISE = TRAIN_RIDE.cruiseSeconds;

describe('the ride director', () => {
  it('frames him from inside the car whenever the train is moving with him aboard', () => {
    for (let t = 0; t < trainRideSeconds(CRUISE); t += 0.1) {
      const frame = trainRideAt(t, CRUISE);
      if (frame.speedMps > 0 && frame.trainOffsetM === 0) {
        expect(TRAIN_RIDE_SHOTS[rideShot(frame, t, CRUISE)].inside, `${String(t)}s`).toBe(true);
      }
    }
  });

  it('starts on the platform and ends on the platform', () => {
    expect(TRAIN_RIDE_SHOTS[rideShot(trainRideAt(0, CRUISE), 0, CRUISE)].inside).toBe(false);
    const end = trainRideSeconds(CRUISE);
    expect(TRAIN_RIDE_SHOTS[rideShot(trainRideAt(end, CRUISE), end, CRUISE)].inside).toBe(false);
  });

  it('keeps every inside lens within the car body', () => {
    for (const shot of Object.values(TRAIN_RIDE_SHOTS)) {
      if (!shot.inside) continue;
      expect(Math.abs(shot.eye[2] - TRAIN_RIDE.places.aisle[1])).toBeLessThan(1.2);
      expect(shot.eye[1]).toBeGreaterThan(0.6);
      expect(shot.eye[1]).toBeLessThan(2.1);
    }
  });
});
