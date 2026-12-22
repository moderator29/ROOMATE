/**
 * The corner a player takes with his thumb hard over and nothing else: from a
 * road pace, at the crossings of the real city, with the view coming round
 * behind him as it does in the game, because the stick is read against it.
 */

import { describe, expect, it } from 'vitest';
import { COURTESY_CAR, vehicleKind } from '@roomate/content';
import {
  onRoad,
  parkedAt,
  stepDriveAmong,
  stickToDrive,
  topSpeedOf,
  type DriveState,
  type DriveWorld,
} from '@roomate/sim';
import { MARKET_ROW_LAYOUT } from '../marketRowLayout.ts';
import { ON_FOOT, stepChase, type ChaseInput } from './chase.ts';
import { lanesOfDistrict, roadsOfDistrict } from './lanes.ts';

const KIND = vehicleKind(COURTESY_CAR.kindId);
const ROADS = roadsOfDistrict(MARKET_ROW_LAYOUT);
const WORLD = { obstacles: MARKET_ROW_LAYOUT.obstacles, vehicles: [], roads: ROADS };
/** Nothing but tarmac, for what the wheel alone does to the pace. */
const OPEN = {
  obstacles: { boxes: [], arena: { minX: -999, maxX: 999, minZ: -999, maxZ: 999 } },
  vehicles: [],
  roads: null,
};
const STEP = 1 / 30;
const PACE_MPS = 40 / 3.6;

/** Every corner of the car on the carriageway. */
function onTheRoad(car: DriveState): boolean {
  const [sin, cos] = [Math.sin(car.facing), Math.cos(car.facing)];
  return [1, -1].every((end) =>
    [1, -1].every((side) => {
      const [along, across] = [(end * KIND.length) / 2, (side * KIND.width) / 2];
      return onRoad(car.x + sin * along + cos * across, car.z + cos * along - sin * across, ROADS);
    }),
  );
}

interface Run {
  readonly turned: number;
  readonly kerbed: boolean;
  readonly bumps: number;
  readonly slowest: number;
  readonly after: number;
}

/** Drives at `from`, puts the thumb over (`side` 1 left, -1 right, by `thumb` radians) `lateM` past it. */
function corner(
  from: DriveState,
  lateM: number,
  side: number,
  thumb = Math.PI / 2,
  world: DriveWorld = WORLD,
): Run {
  const viewOf = (car: DriveState): ChaseInput => ({
    riding: true,
    car: { ...car, length: KIND.length, width: KIND.width, height: 1.8 },
    speedMps: car.speedMps,
    pace: car.speedMps / topSpeedOf(KIND),
    aspect: 390 / 844,
    drag: { yaw: 0, tilt: 0, held: false },
    footWay: (car.facing * 180) / Math.PI,
    openArm: () => 1,
    others: [],
    reducedMotion: false,
  });
  let car: DriveState = { ...from, speedMps: PACE_MPS };
  let view = ON_FOOT;
  for (let t = 0; t < 4; t += STEP) view = stepChase(view, viewOf(car), STEP).state;
  let kerbed = false;
  let bumps = 0;
  let slowest = car.speedMps;
  let done = false;
  let after = 0;
  for (let t = 0; t < 6; t += STEP) {
    const frame = stepChase(view, viewOf(car), STEP);
    view = frame.state;
    const over = car.coveredM >= lateM && !done;
    const way = (frame.way * Math.PI) / 180 + (over ? side * thumb : 0);
    const stick = { x: Math.sin(way), z: Math.cos(way) };
    const step = stepDriveAmong(car, stickToDrive(stick, car, false), KIND, STEP, world);
    car = step.state;
    if (step.bump !== null) bumps += 1;
    if (!onTheRoad(car)) kerbed = true;
    slowest = Math.min(slowest, car.speedMps);
    if (Math.abs(car.facing - from.facing) >= Math.PI / 2 - 0.05) done = true;
    if (done) after += STEP;
    if (after > 0.8) break;
  }
  return {
    turned: Math.abs(car.facing - from.facing),
    kerbed,
    bumps,
    slowest,
    after: car.speedMps,
  };
}

/** Where every lane comes to a street across it: his middle where the crossing begins. */
const MOUTHS = lanesOfDistrict(MARKET_ROW_LAYOUT).flatMap((lane) => {
  const facing = Math.atan2(lane.toX - lane.fromX, lane.toZ - lane.fromZ);
  const [ux, uz] = [Math.sin(facing), Math.cos(facing)];
  const { bounds, def, streets } = MARKET_ROW_LAYOUT;
  return streets.flatMap((street) => {
    const alongIt = ux * (street.to.x - street.from.x) + uz * (street.to.z - street.from.z);
    if (Math.abs(alongIt) > 1) return [];
    const centre = (street.from.x - lane.fromX) * ux + (street.from.z - lane.fromZ) * uz;
    const x = lane.fromX + ux * centre;
    const z = lane.fromZ + uz * centre;
    /* A crossing with road on every side of it, not one at the district's edge. */
    const room = Math.min(x - bounds.minX, bounds.maxX - x, z - bounds.minZ, bounds.maxZ - z);
    if (room < 24) return [];
    const half = street.width / 2 - def.grid.pavement;
    return [{ id: `${lane.id} over ${street.id}`, x: x - ux * half, z: z - uz * half, facing }];
  });
});

describe('a corner with the thumb hard over', () => {
  it('fits between the kerbs at every crossing, from 40 km/h and with no brake', () => {
    expect(MOUTHS.length).toBeGreaterThan(3);
    for (const { id, facing, x, z } of MOUTHS)
      for (const side of [1, -1])
        for (const lateM of [0, 1.5, 3]) {
          /* At the mouth of it or a little past: a thumb is never early. */
          const { turned, kerbed, bumps } = corner(parkedAt(x, z, facing), lateM, side);
          const what = `${id}, ${side > 0 ? 'left' : 'right'}, ${String(lateM)} m late`;
          expect(turned, what).toBeGreaterThan(Math.PI / 2 - 0.1);
          expect(bumps, what).toBe(0);
          expect(kerbed, what).toBe(false);
        }
  });

  it('is taken at a corner’s pace, and he pulls away as the thumb comes back', () => {
    const { slowest, after } = corner(parkedAt(0, 0, 0), 0, 1, Math.PI / 2, OPEN);
    expect(slowest).toBeLessThan(PACE_MPS * 0.75);
    expect(after).toBeGreaterThan(slowest + 1);
  });

  it('costs a gentle thumb no speed at all', () => {
    const { slowest } = corner(parkedAt(0, 0, 0), 0, 1, 0.25, OPEN);
    expect(slowest).toBeGreaterThanOrEqual(PACE_MPS);
  });
});
