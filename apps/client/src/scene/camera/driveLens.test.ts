import { afterEach, describe, expect, it } from 'vitest';
import { DRIVER_EYE, HERO_CAR, VEHICLE_KINDS } from '@roomate/content';
import { useProfile } from '../../state/profile.ts';
import type { DrawnVehicle } from '../../world/vehicle/drawn.ts';
import {
  DriveLens,
  atWheel,
  cabinLift,
  driveViewNow,
  driverFov,
  eyeOf,
  hasRoof,
  toggleDriveView,
  type DriveLensAsk,
} from './driveLens.ts';

const CAR: DrawnVehicle = { x: 10, z: -4, facing: 0, kindId: 'hatchback', colour: '#fff' };
const ASK: DriveLensAsk = {
  on: true,
  car: CAR,
  turned: 0,
  tilted: 0,
  steering: false,
  still: false,
  aspect: 390 / 844,
  seconds: 1 / 60,
};
const run = (lens: DriveLens, ask: Partial<DriveLensAsk>, seconds: number): void => {
  for (let t = 0; t < seconds; t += ASK.seconds) lens.step({ ...ASK, ...ask });
};

afterEach(() => {
  atWheel.share = 0;
});

describe("the driver's own eyes", () => {
  it('are on his side of the car, whichever way it faces', () => {
    const lens = new DriveLens();
    run(lens, {}, 2);
    const f = HERO_CAR.fit;
    expect(lens.x).toBeCloseTo(10 + DRIVER_EYE.at[0] * f);
    expect(lens.z).toBeCloseTo(-4 + DRIVER_EYE.at[2] * f);
    run(lens, { car: { ...CAR, facing: Math.PI / 2 } }, 0.1);
    expect(lens.x).toBeCloseTo(10 + DRIVER_EYE.at[2] * f);
    expect(lens.z).toBeCloseTo(-4 - DRIVER_EYE.at[0] * f);
    expect(lens.heading).toBeCloseTo(90);
  });

  it('go in and come out in one move, and at once with reduced motion', () => {
    const lens = new DriveLens();
    let last = 0;
    for (let i = 0; i < 60; i += 1) {
      lens.step(ASK);
      expect(lens.share - last).toBeGreaterThanOrEqual(0);
      expect(lens.share - last).toBeLessThan(0.05);
      last = lens.share;
    }
    expect(last).toBe(1);
    /* He is out of it and the car is parked: the lens still leaves from the seat. */
    const { x } = lens;
    run(lens, { on: false, car: null }, 0.3);
    expect(lens.share).toBeGreaterThan(0);
    expect(lens.x).toBe(x);
    run(lens, { on: false, car: null }, 1);
    expect(lens.share).toBe(0);
    lens.step({ ...ASK, still: true });
    expect(lens.share).toBe(1);
  });

  it('look round by hand, stay while he is parked, and come back to the road as he drives', () => {
    const lens = new DriveLens();
    run(lens, {}, 1);
    run(lens, { steering: true, turned: 60 }, 0.1);
    expect(lens.heading).toBeCloseTo(60);
    run(lens, { turned: 60 }, 3);
    expect(lens.heading).toBeCloseTo(60);
    run(lens, { turned: 60, car: { ...CAR, speedMps: 6 } }, 4);
    expect(Math.abs(lens.heading)).toBeLessThan(1);
    run(lens, { steering: true, turned: 900 }, 0.1);
    expect(lens.heading).toBeLessThanOrEqual(DRIVER_EYE.lookAside + 1);
  });

  it('see a level street: the body of the car dips, the view does not', () => {
    const lens = new DriveLens();
    run(lens, {}, 1);
    const { y, down } = lens;
    run(lens, { car: { ...CAR, speedMps: 12, steer: HERO_CAR.maxSteer } }, 1);
    expect(lens.y).toBe(y);
    expect(lens.down).toBeCloseTo(down);
  });

  it('see wider up and down on an upright phone than on one held sideways', () => {
    expect(driverFov(390 / 844)).toBeGreaterThan(driverFov(820 / 1180));
    expect(driverFov(820 / 1180)).toBeGreaterThan(driverFov(1440 / 900));
    expect(driverFov(1440 / 900)).toBeGreaterThan(driverFov(844 / 390));
  });
});

describe('where his eyes are', () => {
  it('is over the saddle on two wheels, no lower than a tall raccoon and no higher than a van', () => {
    for (const { id, wheels } of VEHICLE_KINDS) {
      expect(hasRoof(id)).toBe(wheels > 2);
      if (wheels > 2) continue;
      const [x, y] = eyeOf(id);
      expect(x).toBe(0);
      expect(y).toBeGreaterThan(1.1);
      expect(y).toBeLessThan(1.75);
    }
  });

  it('looks further down at the bars than over a dash', () => {
    const lens = new DriveLens();
    const car = { ...CAR, kindId: 'scooter' } as const;
    run(lens, { on: true, car }, 2);
    expect(lens.share).toBe(1);
    expect(lens.down).toBeGreaterThan(0);
    expect(lens.x).toBeCloseTo(car.x + Math.sin(car.facing) * eyeOf('scooter')[2]);
  });

  it('is higher in a taller car', () => {
    expect(cabinLift('hatchback')).toBe(0);
    expect(cabinLift('van')).toBeGreaterThan(cabinLift('sedan'));
  });
});

describe('the choice of view', () => {
  it('opens in the seat, changes with the key, and is kept with his settings', () => {
    expect(driveViewNow()).toBe('seat');
    toggleDriveView();
    expect(useProfile.getState().settings.driveView).toBe('behind');
    toggleDriveView();
    expect(driveViewNow()).toBe('seat');
  });
});
