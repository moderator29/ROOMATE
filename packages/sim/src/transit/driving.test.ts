/**
 * Driving one yourself, held to what the founder asked for.
 *
 * His list, in his order: approach, enter, sit in the correct position,
 * drive, steer, brake, reverse, park, exit. Each of those is a fact here
 * rather than something a screenshot has to be squinted at to prove.
 */

import { describe, expect, it } from 'vitest';
import { DRIVING, vehicleKind } from '@roomate/content';
import {
  STOPPED,
  canEnter,
  doorSpot,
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

    const turned = drive(drive(parkedAt(0, 0, 0), FORWARD, 2), { throttle: 1, steer: 1, brake: false }, 2);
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
