import { describe, expect, it } from 'vitest';
import {
  CAMERA_ARRIVAL,
  FLAT_3B,
  FORKYARD_PLACE,
  GROCER,
  HOME_GROUNDS,
  MARKET_BUILDING,
  OVERNIGHT_LOBBY,
  SOCIAL_VENUE,
  interiorAt,
  interiorSetting,
} from '@roomate/content';
import {
  type ArrivalClock,
  arrivalShare,
  arrivalTurn,
  stepArrival,
  takesFirstLook,
} from './arrival.ts';

const Q = CAMERA_ARRIVAL.frontQuarterDegrees;

describe('the first look at him', () => {
  it('is for rooms: on a street, facing a front door, it stood the lens in the house', () => {
    expect(takesFirstLook(true, interiorSetting(FLAT_3B.id), false)).toBe(true);
    for (const { id } of Object.values(HOME_GROUNDS)) {
      expect(takesFirstLook(true, interiorSetting(id), false), id).toBe(false);
    }
    expect(takesFirstLook(true, {}, true)).toBe(false);
  });

  it('is not for a shop, a hall or a bar: he comes in looking at the place, not at its door', () => {
    for (const place of [GROCER, MARKET_BUILDING, SOCIAL_VENUE, FORKYARD_PLACE, OVERNIGHT_LOBBY]) {
      const id = interiorAt(place)?.id ?? '';
      expect(takesFirstLook(true, interiorSetting(id), false), id).toBe(false);
    }
  });

  it('is no turn at all when the lens already stands a quarter to his front', () => {
    expect(arrivalTurn(45 + Q, 45)).toBeCloseTo(0, 6);
    expect(arrivalTurn(45 - Q, 45)).toBeCloseTo(0, 6);
  });

  it('takes the shorter way round to a front quarter', () => {
    /* He looks away from the lens: half a turn less a quarter, either way. */
    expect(Math.abs(arrivalTurn(225, 45))).toBeCloseTo(180 - Q, 6);
    /* He looks across it: the near quarter is the smaller turn. */
    expect(arrivalTurn(135, 45)).toBeCloseTo(90 - Q, 6);
    expect(arrivalTurn(-45, 45)).toBeCloseTo(-(90 - Q), 6);
  });

  it('is held to the room indoors', () => {
    expect(arrivalTurn(225, 45, 70)).toBe(70 * Math.sign(arrivalTurn(225, 45)));
  });

  it('is all there for the hold, then eases to nothing with no step', () => {
    expect(arrivalShare(0, null)).toBe(1);
    expect(arrivalShare(CAMERA_ARRIVAL.holdMs, null)).toBe(1);
    let previous = 1;
    for (
      let ms = CAMERA_ARRIVAL.holdMs;
      ms <= CAMERA_ARRIVAL.holdMs + CAMERA_ARRIVAL.easeMs;
      ms += 16
    ) {
      const now = arrivalShare(ms, null);
      expect(now).toBeLessThanOrEqual(previous);
      expect(previous - now).toBeLessThan(0.05);
      previous = now;
    }
    expect(arrivalShare(CAMERA_ARRIVAL.holdMs + CAMERA_ARRIVAL.easeMs, null)).toBe(0);
  });

  it('starts easing at once when he walks before the hold is up, from the same place', () => {
    expect(arrivalShare(400, 400)).toBe(1);
    expect(arrivalShare(400 + CAMERA_ARRIVAL.easeMs / 2, 400)).toBeCloseTo(0.5, 6);
    expect(arrivalShare(400 + CAMERA_ARRIVAL.easeMs, 400)).toBe(0);
  });

  it('is not shortened by a walk that starts after the ease has begun', () => {
    const late = CAMERA_ARRIVAL.holdMs + 200;
    expect(arrivalShare(late, late)).toBe(arrivalShare(late, null));
  });
});

describe('the clock of the first look', () => {
  const fresh = (): ArrivalClock => ({ turn: 40, sinceMs: 0, leftAtMs: null });

  it('spends none of the hold while the room is covered or he is not drawn', () => {
    const clock = fresh();
    /* Six seconds under the veil: longer than the hold and the ease together. */
    for (let frame = 0; frame < 360; frame += 1) {
      expect(stepArrival(clock, 1000 / 60, false, false)).toBe(1);
    }
    expect(clock.sinceMs).toBe(0);
    /* Seen at last: the whole hold is still to come. */
    let held = 0;
    while (stepArrival(clock, 50, true, false) === 1) held += 50;
    expect(held).toBe(CAMERA_ARRIVAL.holdMs);
  });

  it('runs to nothing once he is seen', () => {
    const clock = fresh();
    const run = (ms: number): number => {
      let left = 1;
      for (let spent = 0; spent < ms; spent += 50) left = stepArrival(clock, 50, true, false);
      return left;
    };
    run(CAMERA_ARRIVAL.holdMs);
    expect(run(CAMERA_ARRIVAL.easeMs / 2)).toBeCloseTo(0.5, 6);
    expect(run(CAMERA_ARRIVAL.easeMs)).toBe(0);
  });

  it('counts a hitch as one short frame, not as the time it took', () => {
    const clock = fresh();
    /* Three frames of a second each, as a phone draws a room it has just built. */
    for (let frame = 0; frame < 3; frame += 1) {
      expect(stepArrival(clock, 1000, true, false)).toBe(1);
    }
    expect(clock.sinceMs).toBe(3 * CAMERA_ARRIVAL.longestFrameMs);
  });

  it('lets go at once for someone already walking, seen or not', () => {
    const clock = fresh();
    stepArrival(clock, 16, false, true);
    expect(clock.leftAtMs).toBe(0);
    let left = 1;
    for (let spent = 0; spent < CAMERA_ARRIVAL.easeMs; spent += 50) {
      left = stepArrival(clock, 50, true, false);
    }
    expect(left).toBe(0);
  });
});
