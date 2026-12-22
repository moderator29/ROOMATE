/** The guide's wiring: the shared pin, the way out of a room, and the map's own geometry. */

import { afterEach, describe, expect, test } from 'vitest';
import {
  GAIT_MANNER,
  GUIDE_PARKING,
  GUIDE_RIBBON,
  HOME_UNIT,
  KERB,
  MINI_MAP,
  MOVEMENT,
  PLAYABLE_CHARACTER_IDS,
  ROAD_CLASSES,
  SEED_DISTRICT,
  STRIDES,
  TOWER_QUAY,
  type CharacterId,
} from '@roomate/content';
import { lineIsClear, secondsUntilWalk, startFollowing } from '@roomate/sim';
import { MARKET_ROW_LAYOUT } from '../world/marketRowLayout.ts';
import { usePin } from '../map/pins.ts';
import { guideArea, guidePlan } from './areas.ts';
import { crossingAhead } from './crossingAhead.ts';
import { feedDrive } from './driveFeed.ts';
import { lendPose, poseNow } from './guidePose.ts';
import { guideNow, guideToPin, useGuide } from './guideStore.ts';
import { groundOf } from './groundY.ts';
import { createGait, stepGait, strideAt } from '../scene/walk/gaitPhase.ts';
import { PrintTrail } from './prints.ts';
import { fitOf, sayStep } from './MiniMap.tsx';
import { placeOn, wayFrom, wayLeft } from './paintMini.ts';
import { ribbonOf } from './ribbon.ts';
import { lendSignalClock } from './signalClock.ts';
import { steerAlong } from './steer.ts';
import { planFrom } from './useGuideFollower.ts';

function must<T>(value: T | null | undefined): T {
  if (value === null || value === undefined) throw new Error('missing');
  return value;
}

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
    const hall = MARKET_ROW_LAYOUT.buildings.find((building) => building.id === 'market-hall');
    if (hall === undefined) throw new Error('no hall');
    const roof = { x: hall.x, z: hall.z };
    usePin.getState().dropAt(roof);
    guideToPin(usePin.getState().pin);
    const spot = useGuide.getState().target?.spot;
    expect(spot?.area).toBe(SEED_DISTRICT);
    const { x = roof.x, z = roof.z } = spot?.at ?? {};
    expect(
      Math.abs(x - hall.x) > hall.width / 2 || Math.abs(z - hall.z) > hall.depth / 2,
      'it stands clear of the hall',
    ).toBe(true);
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

describe('his prints', () => {
  const way = [
    { x: -18, z: 19.3 },
    { x: -40, z: 19.3 },
  ];
  const body = (id: CharacterId) => {
    const stride = STRIDES[id];
    const { quick, long } = GAIT_MANNER[id];
    return { stride, quick, long, scale: { metres: 1, legM: stride.legM } };
  };
  /** Walks him down the way with the rig's own rules, sixty looks a second. */
  const walk = (
    id: CharacterId,
    metres: number,
    speed: number,
    look: (print: ReturnType<PrintTrail['at']>, along: number, phase: number) => void,
  ) => {
    const { stride, quick, long, scale } = body(id);
    const gait = createGait();
    const trail = new PrintTrail(way);
    for (let along = 0; along < metres; along += speed / 60) {
      stepGait(gait, stride, speed / 60, 1 / 60, scale, quick, long);
      look(trail.at(along, gait, stride, 1), along, gait.phase);
    }
  };

  test('are one of his own steps apart, left and right in turn, for every raccoon', () => {
    const steps = new Set<string>();
    for (const id of PLAYABLE_CHARACTER_IDS) {
      let checked = 0;
      walk(id, 6, MOVEMENT.walkSpeed, ({ ahead }, along) => {
        if (along < 5) return;
        const { stride, quick, long, scale } = body(id);
        const { strideM } = strideAt(stride, MOVEMENT.walkSpeed, scale, quick, long);
        const lefts = ahead.filter(({ fall }) => fall.foot === 'left');
        expect((lefts[1]?.fall.along ?? 0) - (lefts[0]?.fall.along ?? 0)).toBeCloseTo(strideM, 2);
        steps.add(strideM.toFixed(2));
        ahead.forEach(({ fall }, k) => {
          expect(fall.foot).not.toBe(ahead[k + 1]?.fall.foot);
          /* He goes west: his right hand is to the north. */
          expect(Math.sign(fall.z - 19.3)).toBe(fall.foot === 'right' ? -1 : 1);
        });
        checked += 1;
      });
      expect(checked).toBeGreaterThan(5);
    }
    /* Long legs and short ones do not leave the same trail. */
    expect(steps.size).toBeGreaterThan(3);
  });

  test('stay where they are at a steady walk, and a foot comes down on each', () => {
    const places = new Map<string, number[]>();
    let pressed = 0;
    const { stride } = body('billpayer');
    walk('billpayer', 14, MOVEMENT.walkSpeed, ({ behind, ahead }, along, phase) => {
      if (along < 4) return;
      for (const { fall } of [...behind, ...ahead]) {
        const near = [...places.keys()].find((key) => Math.abs(Number(key) - fall.x) < 0.1);
        const key = near ?? String(fall.x);
        places.set(key, [...(places.get(key) ?? []), fall.x]);
      }
      /* With his left foot just down, the last print pressed is a left one, ahead of his middle. */
      const since = (((phase - stride.walk.lands[0]) % 1) + 1) % 1;
      if (since < 0.03) {
        const last = behind.at(-1);
        if (last?.fall.foot === 'left') pressed += 1;
        expect(last?.fall.along ?? 0).toBeGreaterThan(along);
        expect((last?.fall.along ?? 99) - along).toBeLessThan(0.6);
      }
    });
    expect(pressed).toBeGreaterThan(2);
    for (const spots of places.values())
      expect(Math.max(...spots) - Math.min(...spots)).toBeLessThan(0.02);
  });

  test('stop at the kerb while the figure is red', () => {
    const { stride } = body('billpayer');
    const trail = new PrintTrail(way);
    const free = trail.at(8, createGait(), stride, 1).ahead;
    const held = trail.at(8, createGait(), stride, 1, 9).ahead;
    expect(held.every(({ fall }) => fall.along <= 9)).toBe(true);
    expect(held.length).toBeLessThan(free.length);
  });
});

test('the words name the corner when there is one', () => {
  const at = { x: 0, z: 0 };
  expect(
    sayStep({ say: 'left', along: 50, at, by: 'Green Crate', onto: null, junction: null }, 43),
  ).toEqual({
    far: '45 m',
    words: 'Left at Green Crate',
    aloud: 'Left at Green Crate',
  });
  expect(sayStep({ say: 'left', along: 50, at, by: null, onto: null, junction: null }, 1).far).toBe(
    'Now',
  );
  expect(
    sayStep(
      { say: 'left', along: 50, at, by: 'Green Crate', onto: 'Plumb Lane', junction: null },
      43,
    ),
  ).toMatchObject({ words: 'Plumb Lane', aloud: 'Left into Plumb Lane' });
  expect(
    sayStep({ say: 'park', along: 50, at, by: 'Green Crate', onto: null, junction: null }, 43),
  ).toMatchObject({ words: 'Green Crate', aloud: 'Park for Green Crate' });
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
    /* The drive that moves his feet with the car: out where the car is, no jump either way. */
    for (const x of [6, 40, 80]) {
      feet.x = x;
      car(x, true);
      expect(poseNow()).toMatchObject({ x });
    }
    car(80, false);
    expect(poseNow()).toMatchObject({ x: 80 });
    feet.x = 81.4;
    expect(poseNow()).toMatchObject({ x: 81.4 });
    giveBack();
    expect(poseNow()).toBeNull();
  });
});

describe('at the lights on Market Row', () => {
  const seconds = { current: 0 };

  test('walking by himself he stands at red and crosses at green; the words agree', () => {
    const giveBack = lendSignalClock(seconds);
    /* From the flat's side of the Row to the hall's: over a signalled arm of the crossroads. */
    const from = { x: -7, z: 17.4, facing: 0 };
    expect(useGuide.getState().toPoint(SEED_DISTRICT, { x: -7, z: 34 })).toBe(true);
    planFrom(SEED_DISTRICT, from, false, null);
    const { steps, route } = useGuide.getState();
    const cross = steps.find((step) => step.say === 'cross');
    expect(cross?.junction).toMatch(/x2z2$/);
    if (cross === undefined || cross.junction === null || route === null) throw new Error('no way');
    guideNow.following = { ...startFollowing(route), along: cross.along };
    const at = { ...(wayLeft(route.points, cross.along)[0] ?? from), facing: 0 };
    seconds.current = 0;
    seconds.current = secondsUntilWalk(cross.junction, 0) + 0.5;
    expect(crossingAhead()?.says).toBe('go');
    const step = steerAlong(at);
    expect(Math.hypot(step?.x ?? 0, step?.z ?? 0)).toBeCloseTo(1);
    seconds.current += 20;
    expect(crossingAhead()?.says).toBe('wait');
    expect(steerAlong(at)).toEqual({ x: 0, z: 0, run: false });
    giveBack();
    expect(crossingAhead()?.says).toBe('look');
  });
});

describe('the ribbon on the road', () => {
  const lane = [
    { x: 0, z: 0 },
    { x: 0, z: 60 },
    { x: 40, z: 60 },
  ];
  const { noseM, tailM, stepM, reachM, spots } = GUIDE_RIBBON;

  test('starts beside the car, keeps to the way, and is brightest at the turn', () => {
    const ribbon = ribbonOf({ x: 1, z: 25, facing: 0 }, lane, 25, [60]);
    expect(ribbon[0]?.x).toBeCloseTo(1);
    expect(ribbon[0]?.z).toBeCloseTo(25 - tailM);
    expect(ribbon.length).toBeLessThanOrEqual(spots);
    expect((ribbon.length - 1) * stepM).toBeLessThanOrEqual(reachM);
    for (const spot of ribbon.filter((one) => one.z > 33 && one.z < 59))
      expect(spot.x).toBeCloseTo(0, 1);
    const brightest = ribbon.reduce((best, one) => (one.strength > best.strength ? one : best));
    expect(Math.hypot(brightest.x, brightest.z - 60)).toBeLessThan(4);
    expect(ribbon.at(-1)?.strength).toBeLessThan(0.05);
    /* With a car over the turn, the far side of it still leads. */
    const beyond = ribbon.filter((one) => one.x > 6 && one.x < 16);
    expect(Math.min(...beyond.map((one) => one.strength))).toBeGreaterThan(0.7);
  });

  test('is wider than the car, so its edges show either side, and stays in the lane', () => {
    expect(GUIDE_RIBBON.widthM).toBeGreaterThan(GUIDE_PARKING.carM.wide + 0.6);
    for (const id of ['market', 'commercial'] as const)
      for (const band of ROAD_CLASSES[id].bands)
        if (band.kind === 'running') expect(GUIDE_RIBBON.widthM).toBeLessThan(band.width);
  });

  test('past the end it lies behind the car, and never under it', () => {
    const ribbon = ribbonOf({ x: 40, z: 60, facing: Math.PI / 2 }, lane.slice(0, 2), 60, []);
    expect(ribbon.length).toBeGreaterThan(5);
    for (const spot of ribbon)
      expect(Math.hypot(spot.x - 40, spot.z - 60)).toBeGreaterThan(noseM - 0.01);
  });
});

test('the map fits its box: words over a square, under it when tall, beside it when wide', () => {
  expect(fitOf(96, 96)).toEqual({ size: 96, layout: 'over' });
  expect(fitOf(144, 192)).toEqual({ size: 144, layout: 'under' });
  expect(fitOf(228, 98)).toEqual({ size: 98, layout: 'beside' });
  expect(fitOf(100, 92)).toEqual({ size: 100, layout: 'over' });
});

test('the line starts at the player, and runs back to the end once he is past it', () => {
  const line = [
    { x: 0, z: 0 },
    { x: 0, z: 10 },
  ];
  expect(wayFrom({ x: 2, z: 4 }, line, 4)).toEqual([
    { x: 2, z: 4 },
    { x: 0, z: 4 },
    { x: 0, z: 10 },
  ]);
  expect(wayFrom({ x: 3, z: 16 }, line, 10)).toEqual([
    { x: 3, z: 16 },
    { x: 0, z: 10 },
  ]);
});

test('the marks lie on the street itself: the road, the pavement over a full kerb, and down a dropped one', () => {
  const area = must(guideArea(SEED_DISTRICT));
  const height = groundOf(SEED_DISTRICT);
  const { arena } = area.solid;
  const inside = area.crossings.filter(({ a, b }) =>
    [a, b].every(
      (end) =>
        Math.min(end.x - arena.minX, arena.maxX - end.x, end.z - arena.minZ, arena.maxZ - end.z) >
        6,
    ),
  );
  expect(inside.length).toBeGreaterThan(20);
  for (const { a, b } of inside) {
    const long = Math.hypot(b.x - a.x, b.z - a.z);
    const at = (m: number) =>
      height(a.x + ((b.x - a.x) * m) / long, a.z + ((b.z - a.z) * m) / long);
    expect(at(long / 2)).toBe(0);
    /* Up the ramp it rises little by little, with no step in it. */
    const ramp = Array.from({ length: 26 }, (_, k) => at(0.5 - k * 0.1));
    expect(Math.max(...ramp)).toBeCloseTo(KERB.height);
    for (let k = 1; k < ramp.length; k += 1)
      expect(Math.abs((ramp[k] ?? 0) - (ramp[k - 1] ?? 0))).toBeLessThan(0.03);
  }
  /* Every door stands on something: nobody walks up to a light in a hole. */
  for (const door of area.landmarks) expect(height(door.x, door.z)).toBeGreaterThan(0);
});

test('the ground is painted as far as the driving map can see from the edge of a place', () => {
  const { aheadShare, reachM, sheetMarginM } = MINI_MAP;
  /* To the top edge, ahead of a car that sits low in the box. */
  expect(sheetMarginM).toBeGreaterThanOrEqual(reachM.drive * (1 + 2 * aheadShare.drive));
});
