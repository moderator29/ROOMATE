import { describe, expect, it } from 'vitest';
import {
  CAMERA,
  CAMERA_ARRIVAL,
  CAMERA_ORBIT,
  DUPLEX_GROUND,
  DUPLEX_UPPER,
  FIRST_LOOK,
  FLAT_3B,
  GLASSHOUSE,
  HOME_GROUNDS,
  INTERIORS,
  SEED_PLACES,
  TERN_HOUSE_12A,
  type InteriorDef,
  interiorSetting,
  isHomeInterior,
} from '@roomate/content';
import {
  type ArrivalClock,
  arrivalShare,
  arrivalTurn,
  firstHold,
  firstTurn,
  stepArrival,
  takesFirstLook,
} from './arrival.ts';

const Q = CAMERA_ARRIVAL.frontQuarterDegrees;

describe('the first look at him', () => {
  it('is for rooms: on a street, facing a front door, it stood the lens in the house', () => {
    const openAir = (id: string): boolean => interiorSetting(id).openAir === true;
    expect(takesFirstLook(true, openAir(FLAT_3B.id), false)).toBe(true);
    for (const { id } of Object.values(HOME_GROUNDS)) {
      expect(takesFirstLook(true, openAir(id), false), id).toBe(false);
    }
    expect(takesFirstLook(true, false, true)).toBe(false);
  });

  it('shows him his face in every home, and on the floor up its stairs', () => {
    for (const { id } of [FLAT_3B, TERN_HOUSE_12A, GLASSHOUSE, DUPLEX_GROUND, DUPLEX_UPPER]) {
      expect(isHomeInterior(id), id).toBe(true);
      expect(firstTurn(true, 180, CAMERA.yaw, CAMERA_ORBIT.indoorRange)).toBe(
        arrivalTurn(180, CAMERA.yaw, CAMERA_ORBIT.indoorRange),
      );
    }
    for (const { id } of Object.values(HOME_GROUNDS)) expect(isHomeInterior(id), id).toBe(false);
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
  const fresh = (): ArrivalClock => ({
    turn: 40,
    holdMs: firstHold(true),
    sinceMs: 0,
    leftAtMs: null,
  });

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

  it('keeps a place in view until he walks, however long he stands in the door', () => {
    const clock: ArrivalClock = { ...fresh(), holdMs: firstHold(false) };
    for (let spent = 0; spent < 60_000; spent += 50) {
      expect(stepArrival(clock, 50, true, false)).toBe(1);
    }
    let left = 1;
    for (let spent = 0; spent <= CAMERA_ARRIVAL.easeMs; spent += 50) {
      left = stepArrival(clock, 50, true, true);
    }
    expect(left).toBe(0);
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

/** How much floor lies before the lens and how much behind it, metres, along the way it looks past him. */
function floorSeen(
  { width, depth }: InteriorDef,
  at: { readonly x: number; readonly z: number },
  bearing: number,
): { readonly ahead: number; readonly behind: number } {
  const to = (degrees: number): number => {
    const [dx, dz] = [Math.sin((degrees * Math.PI) / 180), Math.cos((degrees * Math.PI) / 180)];
    const along = (from: number, way: number, size: number): number =>
      Math.abs(way) < 1e-9 ? Infinity : ((way > 0 ? size : 0) - from) / way;
    return Math.min(along(at.x, dx, width), along(at.z, dz, depth));
  };
  return { ahead: to(bearing + 180), behind: to(bearing) };
}

describe('the first picture of a place', () => {
  const arrivals = SEED_PLACES.flatMap(({ id, arrival }) => {
    const interior = INTERIORS[id];
    return interior === undefined ||
      isHomeInterior(interior.id) ||
      interiorSetting(interior.id).openAir === true
      ? []
      : [{ interior, arrival }];
  });
  /** Let in at the wall this camera looks at: no turn it may take shows the room. The list only shrinks. */
  const BACKWARDS = ['overnight-roof', 'tern-house-12'];
  const seen = ({ interior, arrival }: (typeof arrivals)[number], home: boolean) => {
    const facing = (arrival.facing * 180) / Math.PI;
    const turn = firstTurn(home, facing, CAMERA.yaw, CAMERA_ORBIT.indoorRange);
    return floorSeen(interior, arrival, CAMERA.yaw + turn);
  };

  it('looks into it, and not at the door or the wall behind him', () => {
    const wrong = arrivals.filter((one) => {
      const { ahead, behind } = seen(one, false);
      return ahead < behind - 0.01;
    });
    expect(wrong.map(({ interior }) => interior.id).sort()).toEqual(BACKWARDS);
  });

  it('has the lens inside the walls of a hall that draws its own, which do not fade', () => {
    const halls = arrivals.filter(({ interior }) => interiorSetting(interior.id).ownGrounds);
    expect(halls.map(({ interior }) => interior.id).sort()).toEqual([
      'riverside-intl',
      'the-deep-end',
    ]);
    for (const { interior, arrival } of halls) {
      const facing = (arrival.facing * 180) / Math.PI;
      const at = CAMERA.yaw + firstTurn(false, facing, CAMERA.yaw, CAMERA_ORBIT.indoorRange);
      const lens = {
        x: arrival.x + Math.sin((at * Math.PI) / 180) * FIRST_LOOK.reachMetres,
        z: arrival.z + Math.cos((at * Math.PI) / 180) * FIRST_LOOK.reachMetres,
      };
      /* The frame of a door stands out a step into the hall. */
      const clear = Math.min(lens.x, lens.z, interior.width - lens.x, interior.depth - lens.z);
      expect(clear, interior.id).toBeGreaterThan(1);
    }
  });

  it('looked back at the door in most of them while it showed him his face there too', () => {
    const wrong = arrivals.filter((one) => {
      const { ahead, behind } = seen(one, true);
      return ahead < behind;
    });
    expect(wrong.length).toBeGreaterThan(12);
  });
});
