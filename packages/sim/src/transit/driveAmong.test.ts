/**
 * A driven car among other vehicles, walls and kerbs.
 *
 * The fault this guards: a car the player drove went through every other
 * vehicle on the street, parked or moving, because the only things it was
 * ever tested against were buildings.
 */

import { describe, expect, it } from 'vitest';
import { DRIVE_FEEL, vehicleKind } from '@roomate/content';
import type { Bounds, Obstacles } from '../world/collision.js';
import { parkedAt, stepDriveClear, type DriveInput, type DriveState } from './driving.js';
import { bodyCircles, onRoad, stepDriveAmong, type Bump, type DriveWorld } from './driveAmong.js';
import { footprintBounds } from './yield.js';

const CAR = vehicleKind('hatchback');
const VAN = vehicleKind('van');
const BIKE = vehicleKind('bicycle');
const STEP = 1 / 60;
const FORWARD: DriveInput = { throttle: 1, steer: 0, brake: false };
const BACK: DriveInput = { throttle: -1, steer: 0, brake: false };

const OPEN: Obstacles = {
  boxes: [],
  arena: { minX: -200, maxX: 200, minZ: -200, maxZ: 200 },
};
/** A road down the Z axis, eleven metres wide, with pavement either side. */
const ROAD: readonly Bounds[] = [{ minX: -5.5, maxX: 5.5, minZ: -200, maxZ: 200 }];

function world(vehicles: readonly Bounds[], roads: readonly Bounds[] | null = null): DriveWorld {
  return { obstacles: OPEN, vehicles, roads };
}

interface Run {
  readonly state: DriveState;
  readonly bumps: readonly Bump[];
}

function run(
  from: DriveState,
  input: DriveInput,
  seconds: number,
  among: DriveWorld,
  kind = CAR,
): Run {
  let state = from;
  const bumps: Bump[] = [];
  for (let t = 0; t < seconds; t += STEP) {
    const step = stepDriveAmong(state, input, kind, STEP, among);
    state = step.state;
    if (step.bump !== null) bumps.push(step.bump);
  }
  return { state, bumps };
}

/** How far the nose of `state` is past the near end of a box ahead of it on +Z. */
function into(state: DriveState, box: Bounds, kind = CAR): number {
  return state.z + kind.length / 2 - box.minZ;
}

describe('another vehicle is as solid as a wall', () => {
  const parked = footprintBounds(0, 20, 0, VAN.length, VAN.width);

  it('was the fault: the old step drives straight through a parked van', () => {
    let state = parkedAt(0, 0, 0);
    for (let t = 0; t < 8; t += STEP) state = stepDriveClear(state, FORWARD, CAR, STEP, OPEN);
    expect(state.z).toBeGreaterThan(parked.maxZ);
  });

  it('stops at the van and never enters it', () => {
    let state = parkedAt(0, 0, 0);
    let deepest = Number.NEGATIVE_INFINITY;
    const among = world([parked]);
    for (let t = 0; t < 8; t += STEP) {
      state = stepDriveAmong(state, FORWARD, CAR, STEP, among).state;
      deepest = Math.max(deepest, into(state, parked));
    }
    /* The bump circle sits a little inside the bodywork, by design. */
    expect(deepest).toBeLessThan(CAR.width * 0.1);
    expect(state.z).toBeLessThan(parked.minZ);
    /* And it got close: it stopped at the van, not a car's length short. */
    expect(into(state, parked)).toBeGreaterThan(-0.6);
  });

  it('reports one bump at the pace it arrived, then rests against it', () => {
    const { state, bumps } = run(parkedAt(0, 0, 0), FORWARD, 8, world([parked]));
    expect(bumps.length).toBeGreaterThanOrEqual(1);
    expect(bumps[0]?.what).toBe('vehicle');
    expect(bumps[0]?.speedMps).toBeGreaterThan(DRIVE_FEEL.bump.minMps);
    /* Leaning on it afterwards is quiet: no bump every frame. */
    const leaning = run(state, FORWARD, 2, world([parked]));
    expect(leaning.bumps).toEqual([]);
    expect(Math.abs(leaning.state.speedMps)).toBeLessThan(DRIVE_FEEL.bump.minMps);
  });

  it('rolls back off a little after a bump, and only a little', () => {
    let state = parkedAt(0, 0, 0);
    const among = world([parked]);
    let after: DriveState | null = null;
    for (let t = 0; t < 8 && after === null; t += STEP) {
      const step = stepDriveAmong(state, FORWARD, CAR, STEP, among);
      if (step.bump !== null) after = step.state;
      state = step.state;
    }
    if (after === null) throw new Error('It never met the van.');
    expect(after.speedMps).toBeLessThan(0);
    expect(after.speedMps).toBeGreaterThanOrEqual(-DRIVE_FEEL.bump.bounceMaxMps);
  });

  it('backs away from what it bumped', () => {
    const met = run(parkedAt(0, 0, 0), FORWARD, 8, world([parked])).state;
    const away = run(met, BACK, 2, world([parked])).state;
    expect(away.z).toBeLessThan(met.z - 1);
  });

  it('stops for one coming across its side as well as its nose', () => {
    /* A car broadside on, in the path of the driven car's reverse. */
    const behind = footprintBounds(0, -12, Math.PI / 2, CAR.length, CAR.width);
    const { state } = run(parkedAt(0, 0, 0), BACK, 10, world([behind]));
    expect(state.z - CAR.length / 2).toBeGreaterThan(behind.maxZ - CAR.width * 0.1);
  });

  it('is not trapped by a vehicle already against it, and cannot go further in', () => {
    /* A van that pulled out half on top of the car's nose. */
    const onTop = footprintBounds(0, CAR.length / 2 + 1, 0, VAN.length, VAN.width);
    const start = parkedAt(0, 0, 0);
    const forward = run(start, FORWARD, 2, world([onTop])).state;
    expect(forward.z).toBeCloseTo(0, 5);
    const back = run(start, BACK, 2, world([onTop])).state;
    expect(back.z).toBeLessThan(-1);
  });

  it('takes no notice of a vehicle across the district', () => {
    const far = footprintBounds(0, 150, 0, VAN.length, VAN.width);
    const free = run(parkedAt(0, 0, 0), FORWARD, 3, world([]));
    const withFar = run(parkedAt(0, 0, 0), FORWARD, 3, world([far]));
    expect(withFar.state).toEqual(free.state);
  });

  it('holds a bicycle to the same rule', () => {
    const { state } = run(parkedAt(0, 0, 0), FORWARD, 12, world([parked]), BIKE);
    expect(state.z + BIKE.length / 2).toBeLessThan(parked.minZ + BIKE.width);
  });

  it('covers the body with circles close enough that a car cannot slip between', () => {
    const circles = bodyCircles(parkedAt(0, 0, 0), VAN);
    for (let k = 1; k < circles.length; k += 1) {
      const a = circles[k - 1];
      const b = circles[k];
      if (a === undefined || b === undefined) throw new Error('Missing circle.');
      expect(Math.hypot(b.x - a.x, b.z - a.z)).toBeLessThanOrEqual(VAN.width);
    }
  });
});

describe('walls still hold', () => {
  it('stops at a building and says it was a wall', () => {
    const walled: Obstacles = { ...OPEN, boxes: [{ minX: -10, maxX: 10, minZ: 20, maxZ: 30 }] };
    const { state, bumps } = run(parkedAt(0, 0, 0), FORWARD, 8, {
      obstacles: walled,
      vehicles: [],
      roads: null,
    });
    expect(state.z + CAR.length / 2).toBeLessThan(20 + CAR.width * 0.1);
    expect(bumps[0]?.what).toBe('wall');
  });

  it('does nothing at all for a step of no time', () => {
    const start = parkedAt(0, 0, 0);
    expect(stepDriveAmong(start, FORWARD, CAR, 0, world([]))).toEqual({ state: start, bump: null });
  });
});

describe('the kerb', () => {
  it('knows the road from the pavement', () => {
    expect(onRoad(0, 0, ROAD)).toBe(true);
    expect(onRoad(7, 0, ROAD)).toBe(false);
  });

  it('lets a car run at its own pace on the road', () => {
    const { state, bumps } = run(parkedAt(0, 0, 0), FORWARD, 5, world([], ROAD));
    expect(state.speedMps).toBeGreaterThan(DRIVE_FEEL.kerb.crawlMps * 2);
    expect(bumps).toEqual([]);
  });

  it('scrubs a car down to a crawl on the pavement, with one thump on the way up', () => {
    /* Up to speed along the road, then turned across the kerb. */
    const fast: DriveState = { ...parkedAt(0, 0, Math.PI / 2), speedMps: 10 };
    const { state, bumps } = run(fast, FORWARD, 3, world([], ROAD));
    expect(onRoad(state.x, state.z, ROAD)).toBe(false);
    expect(state.speedMps).toBeLessThanOrEqual(DRIVE_FEEL.kerb.crawlMps + 0.2);
    expect(state.speedMps).toBeGreaterThan(1);
    expect(bumps.filter((bump) => bump.what === 'kerb').length).toBe(1);
  });

  it('lets a car creep off the pavement and pick up again on the road', () => {
    const onPavement = parkedAt(8, 0, -Math.PI / 2);
    const { state } = run(onPavement, FORWARD, 5, world([], ROAD));
    expect(state.x).toBeLessThan(0);
  });

  it('is the same drive twice', () => {
    const a = run(parkedAt(0, 0, 0.3), FORWARD, 6, world([], ROAD));
    const b = run(parkedAt(0, 0, 0.3), FORWARD, 6, world([], ROAD));
    expect(a).toEqual(b);
  });
});
