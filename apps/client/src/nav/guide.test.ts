/** The guide's wiring: the shared pin, the way out of a room, and the map's own geometry. */

import { afterEach, describe, expect, test } from 'vitest';
import { HOME_UNIT, SEED_DISTRICT, TOWER_QUAY } from '@roomate/content';
import { lineIsClear } from '@roomate/sim';
import { usePin } from '../map/pins.ts';
import { guidePlan } from './areas.ts';
import { feedDrive } from './driveFeed.ts';
import { lendPose, poseNow } from './guidePose.ts';
import { guideToPin, useGuide } from './guideStore.ts';
import { pinShown, printsOf } from './GuideTrail.tsx';
import { sayStep } from './MiniMap.tsx';
import { placeOn, wayLeft } from './paintMini.ts';
import { planFrom } from './useGuideFollower.ts';

afterEach(() => {
  useGuide.getState().stop();
});

describe('the pin', () => {
  test('dropped on a place, it is shown the way to its door', () => {
    usePin.getState().dropOn(`${SEED_DISTRICT}/block-g/long-room`);
    guideToPin(usePin.getState().pin);
    expect(useGuide.getState().target?.spot.area).toBe(SEED_DISTRICT);
    planFrom(SEED_DISTRICT, { x: -18, z: 19, facing: 0 }, false, null);
    expect(useGuide.getState().status).toBe('guiding');
    expect(useGuide.getState().steps.at(-1)?.say).toBe('arrive');
  });

  test('dropped on a roof, it moves to the pavement; stopping lifts it', () => {
    usePin.getState().dropAt({ x: 43, z: 11 });
    guideToPin(usePin.getState().pin);
    const spot = useGuide.getState().target?.spot;
    expect(spot?.area).toBe(SEED_DISTRICT);
    expect(spot?.at).not.toEqual({ x: 43, z: 11 });
    useGuide.getState().stop();
    expect(usePin.getState().pin).toBeNull();
  });

  test('dropped in open country, it shows no way', () => {
    usePin.getState().dropAt({ x: 250, z: -400 });
    guideToPin(usePin.getState().pin);
    expect(useGuide.getState().target).toBeNull();
  });
});

test('from the flat, the way to a shop starts at the flat’s own door', () => {
  expect(useGuide.getState().toPlace(`${SEED_DISTRICT}/block-g/long-room`)).toBe(true);
  planFrom(HOME_UNIT, { x: 2, z: 2.6, facing: 0 }, false, null);
  const { door, route, status } = useGuide.getState();
  expect(status).toBe('guiding');
  expect(door).not.toBeNull();
  const plan = guidePlan(HOME_UNIT);
  route?.points.forEach((point, k) => {
    const next = route.points[k + 1];
    if (next !== undefined && plan !== null) {
      expect(lineIsClear(plan.walk.solids, point, next)).toBe(true);
    }
  });
});

test('another street is a ride, said as one', () => {
  expect(useGuide.getState().toPlace(TOWER_QUAY)).toBe(true);
  planFrom(SEED_DISTRICT, { x: -18, z: 19, facing: 0 }, false, null);
  expect(useGuide.getState().status).toBe('ride');
  expect(useGuide.getState().route).toBeNull();
});

test('the room he is already in counts as found', () => {
  const crate = `${SEED_DISTRICT}/block-d/green-crate`;
  expect(useGuide.getState().toPlace(crate)).toBe(true);
  planFrom(crate, { x: 6, z: 8.4, facing: 0 }, false, null);
  expect(useGuide.getState().status).toBe('arrived');
});

describe('the map’s face', () => {
  const frame = { size: 96, at: { x: 10, z: 10 }, pxPerM: 1, drop: 0, foot: 0 };

  test('north is up on foot, and the way the car points is up at the wheel', () => {
    expect(placeOn({ ...frame, bearing: 0 }, { x: 10, z: 0 }, 12)).toMatchObject({
      x: 48,
      y: 38,
      on: true,
    });
    /* Facing east: a point to the east is above him. */
    const up = placeOn({ ...frame, bearing: Math.PI / 2 - Math.PI }, { x: 20, z: 10 }, 12);
    expect(up.x).toBeCloseTo(48);
    expect(up.y).toBeCloseTo(38);
  });

  test('a pin off the map is held at its edge, along the line to it', () => {
    const held = placeOn({ ...frame, bearing: 0 }, { x: 210, z: 110 }, 12);
    expect(held.on).toBe(false);
    expect(held.x).toBeCloseTo(84);
    expect(held.y).toBeCloseTo(48 + 18);
    /* With words along the foot, nothing is held under them. */
    const above = placeOn({ ...frame, bearing: 0, foot: 24 }, { x: 10, z: 300 }, 12);
    expect(above.y).toBeCloseTo(96 - 12 - 24);
  });

  test('only what is left of the way is drawn', () => {
    const line = [
      { x: 0, z: 0 },
      { x: 10, z: 0 },
      { x: 10, z: 10 },
    ];
    expect(wayLeft(line, 4)).toEqual([{ x: 4, z: 0 }, ...line.slice(1)]);
    expect(wayLeft(line, 50)).toEqual([line[2]]);
  });
});

test('prints alternate paws, keep their stride and stay put', () => {
  const prints = printsOf({
    kind: 'foot',
    area: SEED_DISTRICT,
    points: [
      { x: -18, z: 19.3 },
      { x: -40, z: 19.3 },
    ],
    metres: 22,
  });
  expect(prints.length).toBeGreaterThan(18);
  const [a, b, c] = prints;
  expect(Math.sign((a?.z ?? 0) - 19.3)).toBe(-Math.sign((b?.z ?? 0) - 19.3));
  expect((a?.x ?? 0) - (c?.x ?? 0)).toBeCloseTo(1.6);
});

test('the words name the corner when there is one', () => {
  const at = { x: 0, z: 0 };
  expect(sayStep({ say: 'left', along: 50, at, by: 'Green Crate', onto: null }, 43)).toEqual({
    far: '45 m',
    words: 'Left at Green Crate',
  });
  expect(sayStep({ say: 'left', along: 50, at, by: null, onto: null }, 1).far).toBe('Now');
  expect(
    sayStep({ say: 'left', along: 50, at, by: 'Green Crate', onto: 'Plumb Lane' }, 43).words,
  ).toBe('Left into Plumb Lane');
});

describe('getting in and getting out', () => {
  const car = (x: number, driving: boolean) => {
    feedDrive({ driving, x, z: 6, heading: 1, speedMps: 0 });
  };

  test('the map goes from feet to car and back without visiting an old place', () => {
    const feet = { x: 5, z: 6, facing: 0 };
    const giveBack = lendPose({ current: feet });
    /* A drive that ended long ago is not where he is. */
    car(-90, false);
    expect(poseNow()).toMatchObject({ x: 5 });
    car(5.5, true);
    expect(poseNow()).toEqual({ x: 5.5, z: 6, facing: 1 });
    car(80, true);
    expect(poseNow()).toMatchObject({ x: 80 });
    /* Out, and nobody has written his feet yet: they still say x 5. */
    car(80, false);
    expect(poseNow()).toMatchObject({ x: 80 });
    feet.x = 81;
    expect(poseNow()).toMatchObject({ x: 81 });
    feet.x = 5;
    expect(poseNow()).toMatchObject({ x: 5 });
    giveBack();
    expect(poseNow()).toBeNull();
  });
});

test('the marker is gone before it can fill the screen, and whole from a street away', () => {
  expect(pinShown(3)).toBe(0);
  expect(pinShown(5)).toBe(0);
  expect(pinShown(6.5)).toBeCloseTo(0.5);
  expect(pinShown(20)).toBe(1);
});
