import { describe, expect, it } from 'vitest';
import {
  CAMERA,
  CAMERA_ARRIVAL,
  CAMERA_FOREGROUND,
  CAMERA_ORBIT,
  DUPLEX_GROUND,
  DUPLEX_UPPER,
  FIRST_LOOK,
  FLAT_3B,
  GLASSHOUSE,
  HOME_GROUNDS,
  INTERIORS,
  PORTALS,
  SEED_PLACES,
  TERN_HOUSE_12A,
  type InteriorDef,
  drawsItsOwnWalls,
  interiorAt,
  interiorSetting,
  isHomeInterior,
} from '@roomate/content';
import {
  ARRIVAL_CUT,
  type ArrivalClock,
  arrivalShare,
  arrivalTurn,
  firstHold,
  firstTurn,
  floorAlong,
  stepArrival,
  takesFirstLook,
} from './arrival.ts';
import { landingFor } from '../../world/place/arrive.ts';
import { indoorLens } from '../cameraFraming.ts';
import { coveredShare } from './foregroundFade.ts';
import { insideHall } from './insideHall.ts';
import { unfading } from './unfading.ts';

const Q = CAMERA_ARRIVAL.frontQuarterDegrees;

describe('the first look at him', () => {
  it('is for rooms: on a street, facing a front door, it stood the lens in the house', () => {
    const openAir = (id: string): boolean => interiorSetting(id).openAir === true;
    expect(takesFirstLook(true, openAir(FLAT_3B.id), true, false)).toBe(true);
    for (const { id } of Object.values(HOME_GROUNDS)) {
      expect(takesFirstLook(true, openAir(id), true, false), id).toBe(false);
    }
    /* With reduced motion: no flourish at home, and the place itself anywhere else. */
    expect(takesFirstLook(true, false, true, true)).toBe(false);
    expect(takesFirstLook(true, false, false, true)).toBe(true);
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

  it('is gone at once when he walks, with reduced motion', () => {
    expect(arrivalShare(400, 400, ARRIVAL_CUT)).toBe(1);
    expect(arrivalShare(401, 400, ARRIVAL_CUT)).toBe(0);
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
  { x, z }: { readonly x: number; readonly z: number },
  bearing: number,
): { readonly ahead: number; readonly behind: number } {
  const stands = { x, z, width, depth };
  return { ahead: floorAlong(stands, bearing + 180), behind: floorAlong(stands, bearing) };
}

describe('the first picture of a place', () => {
  const upright = indoorLens(390 / 844, undefined, false);
  const LENS = {
    flat: upright.roomArm * Math.cos((upright.pitch * Math.PI) / 180),
    y: upright.aimHeight + upright.roomArm * Math.sin((upright.pitch * Math.PI) / 180),
  };
  const arrivals = SEED_PLACES.flatMap(({ id, arrival }) => {
    const interior = INTERIORS[id];
    return interior === undefined ||
      isHomeInterior(interior.id) ||
      interiorSetting(interior.id).openAir === true
      ? []
      : [{ interior, arrival }];
  });
  /** Put down facing the wall he is beside. The list only shrinks. */
  const BACKWARDS = ['tern-house-12'];
  /** Where every door, lift and stair into one puts him down: a door's own spot, not the place's arrival. */
  const doors = PORTALS.flatMap((portal) => {
    const interior = portal.to === null ? null : interiorAt(portal.to);
    return interior === null ||
      isHomeInterior(interior.id) ||
      interiorSetting(interior.id).openAir === true
      ? []
      : [{ id: portal.id, interior, arrival: landingFor(portal) }];
  });
  const seen = (
    { interior, arrival }: Pick<(typeof doors)[number], 'interior' | 'arrival'>,
    home: boolean,
  ) => {
    const facing = (arrival.facing * 180) / Math.PI;
    const turn = firstTurn(home, facing, CAMERA.yaw, CAMERA_ORBIT.indoorRange, {
      ...arrival,
      width: interior.width,
      depth: interior.depth,
      solids: unfading(interior.objects),
      lens: LENS,
    });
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
      const at =
        CAMERA.yaw +
        firstTurn(false, facing, CAMERA.yaw, CAMERA_ORBIT.indoorRange, {
          ...arrival,
          width: interior.width,
          depth: interior.depth,
        });
      const wanted = {
        x: arrival.x + Math.sin((at * Math.PI) / 180) * FIRST_LOOK.reachMetres,
        y: 2.4,
        z: arrival.z + Math.cos((at * Math.PI) / 180) * FIRST_LOOK.reachMetres,
      };
      const { lens } = insideHall(wanted, { x: arrival.x, y: 0.7, z: arrival.z }, interior);
      /* The frame of a door stands out a step into the hall. */
      const clear = Math.min(lens.x, lens.z, interior.width - lens.x, interior.depth - lens.z);
      expect(clear, interior.id).toBeGreaterThanOrEqual(1);
    }
  });

  it('looks into it from every door that leads there, and not only from where it is opened', () => {
    expect(doors.length).toBeGreaterThan(30);
    const wrong = doors.filter((one) => {
      const { ahead, behind } = seen(one, false);
      return ahead < behind - 0.01;
    });
    expect(wrong.map(({ id }) => id)).toEqual([]);
    /* Held to a drag's range, as it was, it looked back into the lift he had stepped out of. */
    const held = doors.filter(({ interior, arrival }) => {
      const turn = firstTurn(false, (arrival.facing * 180) / Math.PI, CAMERA.yaw, Infinity);
      const range = CAMERA_ORBIT.indoorRange;
      const { ahead, behind } = floorSeen(
        interior,
        arrival,
        CAMERA.yaw + Math.max(-range, Math.min(range, turn)),
      );
      return ahead < behind - 0.01;
    });
    expect([...new Set(held.map(({ interior }) => interior.id))].sort()).toEqual([
      'overnight-floor-9',
      'overnight-roof',
      'tern-house-12',
    ]);
  });

  /** The lens as he comes in there, by the map, the address, a door, a stair or a lift. */
  const lensAt = (
    { interior, arrival }: Pick<(typeof doors)[number], 'interior' | 'arrival'>,
    held: boolean,
  ) => {
    const lens = indoorLens(390 / 844, undefined, false);
    const facing = (arrival.facing * 180) / Math.PI;
    const turn = firstTurn(false, facing, CAMERA.yaw, CAMERA_ORBIT.indoorRange, {
      ...arrival,
      width: interior.width,
      depth: interior.depth,
      solids: unfading(interior.objects),
      lens: LENS,
    });
    const way = ((CAMERA.yaw + turn) * Math.PI) / 180;
    const flat = lens.roomArm * Math.cos((lens.pitch * Math.PI) / 180);
    const look = { x: arrival.x, y: lens.aimHeight, z: arrival.z };
    const at = {
      x: arrival.x + Math.sin(way) * flat,
      y: lens.aimHeight + lens.roomArm * Math.sin((lens.pitch * Math.PI) / 180),
      z: arrival.z + Math.cos(way) * flat,
    };
    return held && drawsItsOwnWalls(interior.id) ? insideHall(at, look, interior).lens : at;
  };
  const inside = ({ x, z }: { x: number; z: number }, { width, depth }: InteriorDef): boolean =>
    x > 0 && z > 0 && x < width && z < depth;

  it('has nothing between the lens and him that does not fade, by whichever way he comes in', () => {
    const ways = [...arrivals, ...doors];
    const behindAWall = (held: boolean) =>
      ways.filter(
        (one) =>
          /* The interior kit's walls fade for the lens; a hall that draws its own has walls that stay. */
          drawsItsOwnWalls(one.interior.id) && !inside(lensAt(one, held), one.interior),
      );
    expect(behindAWall(true)).toEqual([]);
    /* The club from the square: black, with him nowhere in it. */
    expect(behindAWall(false).map(({ interior }) => interior.id)).toContain('the-deep-end');
    for (const one of ways.filter(({ interior }) => drawsItsOwnWalls(interior.id))) {
      const { x, y, z } = lensAt(one, true);
      for (const thing of one.interior.objects) {
        const box = {
          x: thing.x,
          z: thing.z,
          halfWidth: thing.width / 2,
          halfDepth: thing.depth / 2,
          turn: (thing.rotation * Math.PI) / 180,
          base: thing.elevation ?? 0,
          top: (thing.elevation ?? 0) + thing.height,
          hung: false,
        };
        const hides = coveredShare(box, [x, y, z], [one.arrival.x, 0, one.arrival.z]);
        expect(hides, `${one.interior.id}: ${thing.id}`).toBeLessThan(0.5);
      }
    }
  });

  it('has none of the place’s own fittings between the lens and him, which do not fade', () => {
    const ways = [...arrivals.map((one) => ({ id: 'the map', ...one })), ...doors];
    expect(ways.some(({ interior }) => unfading(interior.objects).length > 0)).toBe(true);
    for (const one of ways) {
      const { x, y, z } = lensAt(one, true);
      for (const thing of unfading(one.interior.objects)) {
        const hides = coveredShare(thing, [x, y, z], [one.arrival.x, 0, one.arrival.z]);
        expect(hides, `${one.interior.id} by ${one.id}: ${thing.id ?? ''}`).toBeLessThanOrEqual(
          CAMERA_FOREGROUND.coverGone,
        );
      }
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
