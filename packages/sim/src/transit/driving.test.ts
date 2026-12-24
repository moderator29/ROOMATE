/**
 * Driving one yourself, held to what the founder asked for.
 *
 * His list, in his order: approach, enter, sit in the correct position,
 * drive, steer, brake, reverse, park, exit. Each of those is a fact here
 * rather than something a screenshot has to be squinted at to prove.
 */

import type { CorridorVehicle } from './yield.js';
import { describe, expect, it } from 'vitest';
import { DRIVING, OWNED_KERB, vehicleKind } from '@roomate/content';
import {
  STOPPED,
  bumpRadiusOf,
  canEnter,
  driveIsClear,
  endsOf,
  stepDriveClear,
  doorSpot,
  exitSide,
  type AroundCar,
  type ExitSide,
  exitSpot,
  isParked,
  parkedAt,
  seatSpot,
  stepDrive,
  topSpeedOf,
  type DriveInput,
  type DriveState,
} from './driving.js';

const CAR = vehicleKind('hatchback');
const BIKE = vehicleKind('bicycle');
const STEP = 1 / 60;

/** Hold an input for a while, a frame at a time. */
function drive(state: DriveState, input: DriveInput, seconds: number, kind = CAR): DriveState {
  let out = state;
  for (let t = 0; t < seconds; t += STEP) out = stepDrive(out, input, kind, STEP);
  return out;
}

const FORWARD: DriveInput = { throttle: 1, steer: 0, brake: false };

describe('getting in and out', () => {
  it('offers the door from beside the car, not from across the street', () => {
    const car = parkedAt(0, 0, 0);
    const door = doorSpot(car, CAR);
    expect(canEnter(car, CAR, door)).toBe(true);
    expect(canEnter(car, CAR, { x: door.x + DRIVING.enterReachM + 1, z: door.z })).toBe(false);
  });

  it('puts the door beside the car and never inside it', () => {
    const door = doorSpot(parkedAt(0, 0, 0), CAR);
    expect(Math.abs(door.x)).toBeGreaterThan(CAR.width / 2);
  });

  it('seats the driver inside the body, on the driver’s side', () => {
    const seat = seatSpot(parkedAt(0, 0, 0), CAR);
    expect(Math.abs(seat.x)).toBeLessThan(CAR.width / 2);
    expect(Math.abs(seat.z)).toBeLessThan(CAR.length / 2);
    expect(seat.x).not.toBe(0);
  });

  it('sits a rider on the middle line of a two-wheeler', () => {
    expect(seatSpot(parkedAt(0, 0, 0), BIKE).x).toBeCloseTo(0, 6);
  });

  it('will not let anybody in while it is moving, and puts them out at the door', () => {
    const rolling = drive(parkedAt(0, 0, 0), FORWARD, 1);
    expect(isParked(rolling)).toBe(false);
    expect(canEnter(rolling, CAR, doorSpot(rolling, CAR))).toBe(false);
    const stopped = drive(rolling, { throttle: 0, steer: 0, brake: true }, 3);
    expect(isParked(stopped)).toBe(true);
    expect(exitSpot(stopped, CAR)).toEqual(doorSpot(stopped, CAR));
  });
});

describe('the side he gets out on', () => {
  const open = { boxes: [], arena: { minX: -50, maxX: 50, minZ: -50, maxZ: 50 } };
  const stopped = parkedAt(0, 0, 0);
  /** A van alongside, this far from the flank on that side of a car that faces up Z. */
  const van = (
    side: 1 | -1,
    gap: number,
  ): { minX: number; maxX: number; minZ: number; maxZ: number } => {
    const near = CAR.width / 2 + gap;
    const [a, b] = [side * near, side * (near + 2)];
    return { minX: Math.min(a, b), maxX: Math.max(a, b), minZ: -2.7, maxZ: 2.7 };
  };

  const around = { vehicles: [], obstacles: open, kerb: null, coming: [] };
  const sideOf = (state: DriveState, vehicles: AroundCar['vehicles'], more = {}): ExitSide =>
    exitSide(state, CAR, { ...around, vehicles, ...more }).side;

  it('is his own while there is room there', () => {
    expect(sideOf(stopped, [])).toBe('driver');
    expect(sideOf(stopped, [van(1, 2.5)])).toBe('driver');
    expect(sideOf(stopped, [van(-1, 0.6)])).toBe('driver');
  });

  it('is the far one with a van close beside his own', () => {
    for (const gap of [0.4, 1, 1.6]) {
      expect(sideOf(stopped, [van(1, gap)])).toBe('far');
    }
    const [own, far] = [exitSpot(stopped, CAR), exitSpot(stopped, CAR, 'far')];
    expect(far.x).toBeCloseTo(-own.x);
    expect(far.z).toBeCloseTo(own.z);
  });

  it('is never into a wall, and is the roomier one with a van on both', () => {
    const far = exitSpot(stopped, CAR, 'far');
    const wall = { minX: far.x - 1, maxX: far.x + 0.1, minZ: -5, maxZ: 5 };
    expect(sideOf(stopped, [van(1, 0.6)], { obstacles: { ...open, boxes: [wall] } })).toBe(
      'driver',
    );
    expect(sideOf(stopped, [van(1, 0.5), van(-1, 1.7)])).toBe('far');
    expect(sideOf(stopped, [van(1, 1.7), van(-1, 0.5)])).toBe('driver');
  });

  it('lets him back in from where it put him', () => {
    expect(canEnter(stopped, CAR, exitSpot(stopped, CAR, 'far'))).toBe(true);
    expect(canEnter(stopped, CAR, { x: 0, z: -CAR.length / 2 - 2 })).toBe(false);
  });

  it('turns with the car', () => {
    const turned = parkedAt(10, 5, Math.PI / 2);
    const own = exitSpot(turned, CAR);
    const beside = { minX: 7, maxX: 13, minZ: own.z - 1.5, maxZ: own.z };
    expect(sideOf(turned, [beside])).toBe('far');
    expect(exitSpot(turned, CAR, 'far').z).toBeCloseTo(10 - own.z);
  });

  it('is the kerb side on a street, whichever side the wheel is on', () => {
    expect(sideOf(stopped, [], { kerb: 'far' })).toBe('far');
    expect(sideOf(stopped, [], { kerb: 'driver' })).toBe('driver');
    /* A car parked near it, with room for him between, is no reason to step into the road. */
    expect(sideOf(stopped, [van(-1, 1.8)], { kerb: 'far' })).toBe('far');
  });

  it('is the road side only when there is no standing at the kerb', () => {
    expect(sideOf(stopped, [van(-1, 0.7)], { kerb: 'far' })).toBe('driver');
    const { x } = exitSpot(stopped, CAR, 'far');
    const wall = { minX: x - 1, maxX: x + 0.1, minZ: -5, maxZ: 5 };
    const obstacles = { ...open, boxes: [wall] };
    expect(sideOf(stopped, [], { kerb: 'far', obstacles })).toBe('driver');
  });

  it('is not in front of anything that could not stop in time: he waits for it', () => {
    /** A car this far up the road behind him, in the lane by that side. */
    const car = (side: 1 | -1, back: number, speedMps = 10): CorridorVehicle => ({
      ...{ x: side * 2.4, z: -back, facing: 0, speedMps },
      ...{ length: CAR.length, width: CAR.width },
    });
    const at = (coming: readonly CorridorVehicle[], kerb: ExitSide): ReturnType<typeof exitSide> =>
      exitSide(stopped, CAR, { ...around, kerb, coming });
    expect(at([car(1, 14)], 'driver')).toEqual({ side: 'far', clear: true });
    expect(at([car(1, 14), car(-1, 14)], 'driver')).toEqual({ side: 'driver', clear: false });
    expect(at([car(1, 90)], 'driver')).toEqual({ side: 'driver', clear: true });
    /* Gone by already, and one in the next lane but one. */
    expect(at([car(1, -8)], 'driver').clear).toBe(true);
    expect(at([{ ...car(1, 14), x: 6 }], 'driver')).toEqual({ side: 'driver', clear: true });
  });
});

describe('driving', () => {
  it('gets going, and never past what the forecourt advertised', () => {
    const moving = drive(parkedAt(0, 0, 0), FORWARD, 2);
    expect(moving.speedMps).toBeGreaterThan(1);
    expect(moving.z).toBeGreaterThan(1);
    const out = drive(parkedAt(0, 0, 0), FORWARD, 60);
    expect(out.speedMps).toBeLessThanOrEqual(topSpeedOf(CAR) + 1e-6);
  });

  it('stops shorter on the brake than it does coasting', () => {
    const rolling = drive(parkedAt(0, 0, 0), FORWARD, 3);
    const braked = drive(rolling, { throttle: 0, steer: 0, brake: true }, 1);
    const coasted = drive(rolling, STOPPED, 1);
    expect(Math.abs(braked.speedMps)).toBeLessThan(Math.abs(coasted.speedMps));
  });

  it('reverses, slower than it goes forward', () => {
    const back = drive(parkedAt(0, 0, 0), { throttle: -1, steer: 0, brake: false }, 60);
    expect(back.speedMps).toBeLessThan(0);
    expect(Math.abs(back.speedMps)).toBeLessThan(topSpeedOf(CAR) * DRIVING.reverseShare + 1e-6);
    expect(back.z).toBeLessThan(0);
  });

  it('turns where it is pointed, and not on the spot', () => {
    const still = drive(parkedAt(0, 0, 0), { throttle: 0, steer: 1, brake: false }, 1.5);
    expect(still.facing).toBeCloseTo(0, 6);
    /* The wheels come over all the same: a parked car on full lock is a
       picture the studio shot needs. */
    expect(still.steer).toBeGreaterThan(0.9);

    const turned = drive(
      drive(parkedAt(0, 0, 0), FORWARD, 2),
      { throttle: 1, steer: 1, brake: false },
      2,
    );
    expect(Math.abs(turned.facing)).toBeGreaterThan(0.2);
    expect(turned.x).not.toBeCloseTo(0, 2);
  });

  it('turns the other way about in reverse, which is how you park', () => {
    const back = drive(parkedAt(0, 0, 0), { throttle: -1, steer: 1, brake: false }, 2);
    const forth = drive(parkedAt(0, 0, 0), { throttle: 1, steer: 1, brake: false }, 2);
    expect(Math.sign(back.facing)).toBe(-Math.sign(forth.facing));
  });

  it('counts the metres covered, for the wheels that have to turn with them', () => {
    const moved = drive(parkedAt(0, 0, 0), FORWARD, 2);
    expect(moved.coveredM).toBeGreaterThan(0);
    expect(moved.coveredM).toBeCloseTo(Math.hypot(moved.x, moved.z), 1);
  });

  it('does nothing at all on a frame of no time, however hidden the tab was', () => {
    const car = parkedAt(4, 5, 1);
    expect(stepDrive(car, FORWARD, CAR, 0)).toEqual(car);
  });
});

describe('a wall is a wall', () => {
  /* A room of open road with one block in the middle of it, which is the
     shape a street is: an arena you cannot leave and buildings you cannot
     drive through. */
  const WALLED = {
    boxes: [{ minX: 8, maxX: 14, minZ: -3, maxZ: 3 }],
    arena: { minX: -30, maxX: 30, minZ: -30, maxZ: 30 },
  };

  it('measures the bumper from the ends, not from the middle', () => {
    const [nose, tail] = endsOf(parkedAt(0, 0, 0), CAR);
    expect(nose.z).toBeGreaterThan(0);
    expect(tail.z).toBeLessThan(0);
    expect(bumpRadiusOf(CAR)).toBeLessThan(CAR.width / 2);
  });

  it('comes over into its own lane from the kerb with nobody steering, inside the length kept clear', () => {
    let state = parkedAt(0, 0, 0);
    /* Along +Z the right is -X; pulling out, its lane is this far to its left. */
    const out = 3.9;
    let there = 0;
    let clear = 0;
    for (let t = 0; t < 10; t += STEP) {
      const laneRightM = -(out - state.x);
      state = stepDrive(
        state,
        { throttle: 1, steer: 0, brake: false, road: 0, laneRightM },
        CAR,
        STEP,
      );
      if (there === 0 && state.x > 1.9) there = state.z;
      /* Its near wheels over the inside line of the cycle lane. */
      if (clear === 0 && state.x > 3.45) clear = state.z;
    }
    expect(state.x).toBeCloseTo(out, 1);
    expect(state.facing).toBeCloseTo(0, 2);
    expect(there).toBeGreaterThan(0);
    expect(there).toBeLessThan(OWNED_KERB.pullOutM);
    expect(clear).toBeGreaterThan(0);
    expect(clear).toBeLessThan(26);
  });

  it('knows a car in the road from a car in a building', () => {
    expect(driveIsClear(parkedAt(0, 0, 0), CAR, WALLED)).toBe(true);
    expect(driveIsClear(parkedAt(11, 0, 0), CAR, WALLED)).toBe(false);
  });

  it('stops at the wall instead of driving through it', () => {
    let car = parkedAt(0, 0, Math.PI / 2);
    for (let t = 0; t < 6; t += STEP) car = stepDriveClear(car, FORWARD, CAR, STEP, WALLED);
    expect(car.x).toBeLessThan(8);
    expect(car.speedMps).toBe(0);
    expect(driveIsClear(car, CAR, WALLED)).toBe(true);
  });

  it('can be backed away from the wall it stopped at', () => {
    let car = parkedAt(0, 0, Math.PI / 2);
    for (let t = 0; t < 6; t += STEP) car = stepDriveClear(car, FORWARD, CAR, STEP, WALLED);
    const stuck = car.x;
    for (let t = 0; t < 2; t += STEP) {
      car = stepDriveClear(car, { throttle: -1, steer: 0, brake: false }, CAR, STEP, WALLED);
    }
    expect(car.x).toBeLessThan(stuck - 0.5);
  });

  it('keeps the car inside the arena', () => {
    let car = parkedAt(0, 0, 0);
    for (let t = 0; t < 12; t += STEP) car = stepDriveClear(car, FORWARD, CAR, STEP, WALLED);
    expect(car.z).toBeLessThan(30);
    expect(isParked(car)).toBe(true);
  });

  it('still turns the wheels while it is held against something', () => {
    const nosed = parkedAt(7.4, 0, Math.PI / 2);
    const held = stepDriveClear(nosed, { throttle: 1, steer: 1, brake: false }, CAR, STEP, WALLED);
    expect(Math.abs(held.steer)).toBeGreaterThan(0);
  });
});
