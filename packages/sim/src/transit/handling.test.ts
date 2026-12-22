/**
 * One stick into a car, the lean of its body, and what the traffic sees.
 */

import { describe, expect, it } from 'vitest';
import { DRIVE_FEEL, DRIVING, TRAFFIC, vehicleKind } from '@roomate/content';
import { parkedAt, stepDrive, type DriveState } from './driving.js';
import {
  AT_REST_ON_SPRINGS,
  LEVEL,
  bodySpots,
  kickSprings,
  leanOf,
  readoutKph,
  roadShiver,
  stepSprings,
  stickToDrive,
} from './handling.js';
import {
  createTraffic,
  seedTraffic,
  stepTraffic,
  trafficLane,
  vehiclePose,
  type TrafficLane,
  type Walker,
} from './traffic.js';

const CAR = vehicleKind('hatchback');
const BIKE = vehicleKind('bicycle');
const STEP = 1 / 60;

/** Hold the stick one way for a while, the way a thumb does. */
function hold(
  from: DriveState,
  stick: { x: number; z: number },
  seconds: number,
  kind = CAR,
): DriveState {
  let state = from;
  for (let t = 0; t < seconds; t += STEP) {
    state = stepDrive(state, stickToDrive(stick, state, false), kind, STEP);
  }
  return state;
}

describe('the stick, as a car reads it', () => {
  it('asks for nothing inside the dead zone', () => {
    const still = stickToDrive({ x: 0.05, z: 0.05 }, parkedAt(0, 0, 0), false);
    expect(still).toEqual({ throttle: 0, steer: 0, brake: false });
  });

  it('pulls away when the stick is held sideways from rest', () => {
    /* The old mapping read a sideways push as all wheel and no throttle,
       so a parked car with the thumb held left sat there for ever. */
    const input = stickToDrive({ x: 1, z: 0 }, parkedAt(0, 0, 0), false);
    expect(input.throttle).toBeGreaterThan(0.9);
    expect(input.steer).toBe(1);
    const after = hold(parkedAt(0, 0, 0), { x: 1, z: 0 }, 4);
    expect(after.coveredM).toBeGreaterThan(5);
  });

  it('comes round to the heading the thumb holds and stays on it', () => {
    const after = hold(parkedAt(0, 0, 0), { x: 1, z: 0 }, 6);
    /* +X is a quarter turn round from +Z. */
    expect(after.facing).toBeGreaterThan(Math.PI / 2 - 0.12);
    expect(after.facing).toBeLessThan(Math.PI / 2 + 0.12);
    expect(Math.abs(after.steer)).toBeLessThan(0.15);
  });

  it('steers the same way whichever way the car points', () => {
    /* Facing +X, a push toward -Z is on the side the wheel calls positive. */
    const input = stickToDrive({ x: 0.7, z: -0.7 }, parkedAt(0, 0, Math.PI / 2), false);
    expect(input.steer).toBeGreaterThan(0);
    expect(input.throttle).toBeGreaterThan(0);
  });

  it('brakes when the stick comes back, then reverses', () => {
    const rolling = hold(parkedAt(0, 0, 0), { x: 0, z: 1 }, 3);
    expect(rolling.speedMps).toBeGreaterThan(5);
    const asked = stickToDrive({ x: 0, z: -1 }, rolling, false);
    expect(asked.brake).toBe(true);
    /* It stops as hard as the pedal stops it, not at a coast. */
    const stopSeconds = rolling.speedMps / DRIVING.brakeMps2;
    const stopped = hold(rolling, { x: 0, z: -1 }, stopSeconds + 0.1);
    expect(stopped.speedMps).toBeLessThanOrEqual(0);
    const backing = hold(stopped, { x: 0, z: -1 }, 1.5);
    expect(backing.speedMps).toBeLessThan(-0.5);
    expect(backing.z).toBeLessThan(stopped.z);
  });

  it('swings the tail to the side the thumb is on when reversing', () => {
    const backing = hold(parkedAt(0, 0, 0), { x: 0.5, z: -0.87 }, 2.5);
    expect(backing.speedMps).toBeLessThan(0);
    expect(backing.x).toBeGreaterThan(0.3);
  });

  it('does not flick into forward as a reversing car swings', () => {
    /* 110 degrees off the nose: "go" from rest, still "back" once backing. */
    const angle = (110 * Math.PI) / 180;
    const stick = { x: Math.sin(angle), z: Math.cos(angle) };
    expect(stickToDrive(stick, { facing: 0, speedMps: 0 }, false).throttle).toBeGreaterThan(0);
    expect(stickToDrive(stick, { facing: 0, speedMps: -2 }, false).throttle).toBeLessThan(0);
  });

  it('brakes hard, not at a coast, when a backing car is asked to go forward', () => {
    const state: DriveState = { ...parkedAt(0, 0, 0), speedMps: -3 };
    const next = stepDrive(state, { throttle: 1, steer: 0, brake: false }, CAR, 0.1);
    expect(next.speedMps).toBeCloseTo(-3 + DRIVING.brakeMps2 * 0.1, 5);
  });

  it('keeps the pedal whatever the stick says', () => {
    expect(stickToDrive({ x: 0, z: 1 }, parkedAt(0, 0, 0), true).brake).toBe(true);
  });
});

describe('the body on its springs', () => {
  it('sits level at rest and at a steady pace', () => {
    const still = parkedAt(0, 0, 0);
    expect(leanOf(still, still, STEP)).toEqual({ roll: 0, pitch: 0 });
  });

  it('lifts the nose pulling away and drops it on the brake', () => {
    const rest = parkedAt(0, 0, 0);
    const pulled = stepDrive(rest, { throttle: 1, steer: 0, brake: false }, CAR, STEP);
    expect(leanOf(rest, pulled, STEP).pitch).toBeLessThan(0);
    const fast: DriveState = { ...rest, speedMps: 10 };
    const braked = stepDrive(fast, { throttle: 0, steer: 0, brake: true }, CAR, STEP);
    expect(leanOf(fast, braked, STEP).pitch).toBeGreaterThan(0);
  });

  it('rolls out of the turn, and never past its cap', () => {
    const fast: DriveState = { ...parkedAt(0, 0, 0), speedMps: 10, steer: 1 };
    const one = stepDrive(fast, { throttle: 1, steer: 1, brake: false }, CAR, STEP);
    const lean = leanOf(fast, one, STEP);
    expect(lean.roll).toBeLessThan(0);
    expect(Math.abs(lean.roll)).toBeLessThanOrEqual(DRIVE_FEEL.lean.rollMaxRad);
    const other = stepDrive(
      { ...fast, steer: -1 },
      { throttle: 1, steer: -1, brake: false },
      CAR,
      STEP,
    );
    expect(leanOf(fast, other, STEP).roll).toBeGreaterThan(0);
  });

  it('leans a two-wheeler into the turn, the other way from a car', () => {
    const fast: DriveState = { ...parkedAt(0, 0, 0), speedMps: 5, steer: 1 };
    const input = { throttle: 1, steer: 1, brake: false };
    const car = leanOf(fast, stepDrive(fast, input, CAR, STEP), STEP, CAR);
    const bike = leanOf(fast, stepDrive(fast, input, BIKE, STEP), STEP, BIKE);
    expect(Math.sign(bike.roll)).toBe(-Math.sign(car.roll));
    expect(Math.abs(bike.roll)).toBeGreaterThan(Math.abs(car.roll));
    expect(Math.abs(bike.roll)).toBeLessThanOrEqual(DRIVE_FEEL.lean.twoWheelRollMaxRad);
  });
});

describe('the body on its springs', () => {
  const nose = { roll: 0, pitch: 0.03 };

  it('dips, comes back past level once, and is still inside a second and a half', () => {
    let body = AT_REST_ON_SPRINGS;
    for (let t = 0; t < 1.5; t += STEP) body = stepSprings(body, nose, STEP, CAR);
    expect(body.pitch).toBeCloseTo(nose.pitch, 3);
    let least = 1;
    for (let t = 0; t < 1.5; t += STEP) {
      body = stepSprings(body, LEVEL, STEP, CAR);
      least = Math.min(least, body.pitch);
    }
    expect(least).toBeLessThan(-0.003);
    expect(least).toBeGreaterThan(-nose.pitch / 2);
    expect(Math.abs(body.pitch)).toBeLessThan(0.001);
  });

  it('does not snap on the first frame', () => {
    expect(stepSprings(AT_REST_ON_SPRINGS, nose, STEP, CAR).pitch).toBeLessThan(nose.pitch / 2);
  });

  it('never rolls a bicycle past the lean it asked for', () => {
    let body = AT_REST_ON_SPRINGS;
    for (let t = 0; t < 2; t += STEP) {
      body = stepSprings(body, { roll: 0.2, pitch: 0 }, STEP, BIKE);
      expect(body.roll).toBeLessThanOrEqual(0.2001);
    }
  });

  it('jumps on a kerb, nods at a wall, and stays finite through a long frame', () => {
    const kerb = kickSprings(AT_REST_ON_SPRINGS, { what: 'kerb', speedMps: 8 }, true);
    let most = 0;
    let body = kerb;
    for (let t = 0; t < 1.5; t += STEP) {
      body = stepSprings(body, LEVEL, STEP, CAR);
      most = Math.max(most, body.heave);
    }
    expect(most).toBeGreaterThan(0.01);
    expect(most).toBeLessThanOrEqual(DRIVE_FEEL.springs.heaveMaxM);
    expect(Math.abs(body.heave)).toBeLessThan(0.001);
    const wall = kickSprings(AT_REST_ON_SPRINGS, { what: 'wall', speedMps: 6 }, true);
    expect(stepSprings(wall, LEVEL, STEP, CAR).pitch).toBeGreaterThan(0);
    const long = stepSprings(wall, nose, 0.5, CAR);
    expect(Math.abs(long.pitch)).toBeLessThan(0.1);
  });

  it('shivers with the road at speed and is dead still parked', () => {
    expect(roadShiver(12.3, 0)).toBe(0);
    let most = 0;
    for (let m = 0; m < 20; m += 0.1) most = Math.max(most, Math.abs(roadShiver(m, 1)));
    expect(most).toBeGreaterThan(0.001);
    expect(most).toBeLessThanOrEqual(DRIVE_FEEL.springs.roadM);
  });
});

describe('the read-out', () => {
  it('shows whole kilometres an hour, zero at rest, never negative', () => {
    expect(readoutKph(0.1)).toBe(0);
    expect(readoutKph(10)).toBe(36);
    expect(readoutKph(-2.5)).toBe(9);
  });
});

describe('what the traffic sees of a driven car', () => {
  it('marks the whole body, nose to tail and flank to flank', () => {
    const spots = bodySpots(parkedAt(10, 20, 0), CAR);
    const zs = spots.map((spot) => spot.z);
    const xs = spots.map((spot) => spot.x);
    expect(Math.min(...zs)).toBeCloseTo(20 - CAR.length / 2, 5);
    expect(Math.max(...zs)).toBeCloseTo(20 + CAR.length / 2, 5);
    expect(Math.min(...xs)).toBeCloseTo(10 - CAR.width / 2, 5);
    expect(Math.max(...xs)).toBeCloseTo(10 + CAR.width / 2, 5);
    for (const spot of spots) expect(spot.facing).toBe(0);
  });

  it('gives a bicycle one line of points down its middle', () => {
    const spots = bodySpots(parkedAt(0, 0, 0), BIKE);
    for (const spot of spots) expect(spot.x).toBeCloseTo(0, 6);
    expect(spots.length).toBeGreaterThanOrEqual(2);
  });

  /**
   * The founder's recording of 15 December is a van through a raccoon. The
   * same fault with a car in place of the raccoon: the traffic was told
   * where the driven car's middle was and nothing else, so the vehicle
   * behind stopped for a point two metres inside the boot.
   */
  const LANE: readonly TrafficLane[] = [
    trafficLane('east', { x: -110, z: 2.6 }, { x: 110, z: 2.6 }),
  ];
  /* The player's car, stopped across the lane: as wide a target as it gets. */
  const STOPPED_CAR = parkedAt(30, 2.6, 0);

  function deepestOverlap(walkers: readonly Walker[]): number {
    let state = seedTraffic(createTraffic('market-row-01'), LANE, 8);
    let deepest = 0;
    for (let frame = 0; frame < 30 * 90; frame += 1) {
      state = stepTraffic(state, LANE, 1 / 30, { hour: 8, walkers });
      for (const vehicle of state.vehicles) {
        const lane = LANE[0];
        if (lane === undefined) throw new Error('No lane.');
        const pose = vehiclePose(lane, vehicle);
        const kind = vehicleKind(vehicle.kindId);
        /* How far its nose is past the near flank of the stopped car. */
        const nose = pose.x + kind.length / 2;
        const tail = pose.x - kind.length / 2;
        const flank = STOPPED_CAR.x - CAR.width / 2;
        if (tail < flank && nose > flank) deepest = Math.max(deepest, nose - flank);
      }
    }
    return deepest;
  }

  it('stops the vehicle behind at the bodywork, not at the middle', () => {
    expect(deepestOverlap(bodySpots(STOPPED_CAR, CAR))).toBe(0);
  });

  it('was the fault: a single point at the middle lets a bonnet into the car', () => {
    /* What the scene used to hand the traffic. Kept as the proof the test
       above is measuring something. */
    const middleOnly: readonly Walker[] = [{ x: STOPPED_CAR.x, z: STOPPED_CAR.z }];
    const stopsAt = TRAFFIC.stopGapM;
    expect(stopsAt).toBeGreaterThan(CAR.width / 2);
    /* Lengthways the middle is two metres in: a car stopped along the lane. */
    const along = parkedAt(30, 2.6, Math.PI / 2);
    const tail = along.x - CAR.length / 2;
    let state = seedTraffic(createTraffic('market-row-01'), LANE, 8);
    let deepest = 0;
    for (let frame = 0; frame < 30 * 90; frame += 1) {
      state = stepTraffic(state, LANE, 1 / 30, { hour: 8, walkers: middleOnly });
      for (const vehicle of state.vehicles) {
        const lane = LANE[0];
        if (lane === undefined) throw new Error('No lane.');
        const pose = vehiclePose(lane, vehicle);
        const kind = vehicleKind(vehicle.kindId);
        const nose = pose.x + kind.length / 2;
        if (pose.x - kind.length / 2 < tail && nose > tail)
          deepest = Math.max(deepest, nose - tail);
      }
    }
    expect(deepest).toBeGreaterThan(0.2);
  });

  it('holds the same car clear when it is seen whole', () => {
    const along = parkedAt(30, 2.6, Math.PI / 2);
    const tail = along.x - CAR.length / 2;
    const walkers = bodySpots(along, CAR);
    let state = seedTraffic(createTraffic('market-row-01'), LANE, 8);
    let deepest = 0;
    let stoppedBehind = false;
    for (let frame = 0; frame < 30 * 90; frame += 1) {
      state = stepTraffic(state, LANE, 1 / 30, { hour: 8, walkers });
      for (const vehicle of state.vehicles) {
        const lane = LANE[0];
        if (lane === undefined) throw new Error('No lane.');
        const pose = vehiclePose(lane, vehicle);
        const kind = vehicleKind(vehicle.kindId);
        const nose = pose.x + kind.length / 2;
        if (pose.x - kind.length / 2 < tail && nose > tail)
          deepest = Math.max(deepest, nose - tail);
        if (nose < tail && tail - nose < DRIVE_FEEL.roomBehindM + 4 && vehicle.speedMps < 0.2)
          stoppedBehind = true;
      }
    }
    expect(deepest).toBe(0);
    expect(stoppedBehind).toBe(true);
  });
});
