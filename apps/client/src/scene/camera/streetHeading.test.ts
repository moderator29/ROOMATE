import { MARKET_ROW_LAYOUT, MARKET_ROW_WAYS } from '../../world/marketRow.ts';
import { cycleLanesOfDistrict, lanesOfDistrict } from '../../world/transit/lanes.ts';
import { describe, expect, it } from 'vitest';
import { CAMERA_STREET, MARKET_ROW, TRAFFIC } from '@roomate/content';
import { stepMovement, type MoverState } from '@roomate/sim';
import { cameraBlockersOf, generateDistrict, openView, type CameraBlocker } from '@roomate/world';
import { turnTowards, type Turning } from '../cameraFraming.ts';
import {
  arriveHeading,
  openWay,
  roadUnder,
  stepHeading,
  type OutdoorWays,
} from './streetHeading.ts';

/** One street along X and one along Z, crossing at the origin. */
const EAST = { from: { x: -60, z: 0 }, to: { x: 60, z: 0 }, width: 12 };
const NORTH = { from: { x: 0, z: -60 }, to: { x: 0, z: 60 }, width: 12 };
const WAYS: OutdoorWays = { streets: [EAST, NORTH], squares: [] };
const OPEN: readonly CameraBlocker[] = [];

const turn = (a: number, b: number): number =>
  Math.abs(((((b - a + 180) % 360) + 360) % 360) - 180);
const DEG = Math.PI / 180;

/** Walk in a straight line, a tenth of a metre a step. */
function walk(
  state: ReturnType<typeof arriveHeading>,
  dx: number,
  dz: number,
  metres: number,
  ways: OutdoorWays | undefined = WAYS,
  steering = false,
): void {
  for (let i = 0; i < Math.round(metres * 10); i += 1)
    stepHeading(state, ways, OPEN, state.x + dx * 0.1, state.z + dz * 0.1, steering);
}

describe('where the view looks on arrival', () => {
  it('is along the street, the way he half faces, not at the shop he faces', () => {
    /* On the north pavement, facing the shops and a little to the east. */
    const seen = arriveHeading(WAYS, OPEN, -30, 5, 25);
    expect(seen.kind).toBe('street');
    expect(turn(seen.heading, 90)).toBeLessThan(1e-6);
  });

  it('is toward the longer end when he faces square across it', () => {
    expect(turn(arriveHeading(WAYS, OPEN, -30, 5, 0).heading, 90)).toBeLessThan(1e-6);
    expect(turn(arriveHeading(WAYS, OPEN, 30, 5, 0).heading, -90)).toBeLessThan(1e-6);
  });

  it('has a view at every front door on Market Row: never a wall within sixteen metres', () => {
    const layout = generateDistrict(MARKET_ROW);
    const blockers = cameraBlockersOf(layout);
    const ways = {
      streets: layout.streets,
      squares: layout.square === null ? [] : [layout.square],
    };
    let checked = 0;
    for (const building of layout.buildings) {
      /* A step out of the door, facing back at it: the picture that was a shop window. */
      const outX = Math.sign(building.entrance.x - building.x);
      const outZ = Math.sign(building.entrance.z - building.z);
      const across = Math.abs(building.entrance.x - building.x) > building.width / 2 - 0.5;
      const x = building.entrance.x + (across ? outX * 2 : 0);
      const z = building.entrance.z + (across ? 0 : outZ * 2);
      const facing = Math.atan2(building.x - x, building.z - z) / DEG;
      const seen = arriveHeading(ways, blockers, x, z, facing);
      if (seen.kind !== 'street') continue;
      checked += 1;
      const view = openView(blockers, { x, y: 1.6, z }, seen.heading, 16);
      expect(view, `${building.id} at ${x.toFixed(1)}, ${z.toFixed(1)}`).toBeGreaterThanOrEqual(16);
    }
    expect(checked).toBeGreaterThan(40);
  });
});

describe('where the view looks as he walks', () => {
  it('stays along the street while he crosses it, steps round things, or turns on the spot', () => {
    const state = arriveHeading(WAYS, OPEN, -30, -4, 90);
    walk(state, 0, 1, 8);
    expect(turn(state.heading, 90)).toBeLessThan(1e-6);
    walk(state, Math.SQRT1_2, -Math.SQRT1_2, 3);
    expect(turn(state.heading, 90)).toBeLessThan(1e-6);
    const before = { ...state };
    for (let i = 0; i < 200; i += 1) stepHeading(state, WAYS, OPEN, state.x, state.z, false);
    expect(state).toEqual(before);
  });

  it('takes the corner with him', () => {
    const state = arriveHeading(WAYS, OPEN, -20, 0, 90);
    walk(state, 1, 0, 20);
    expect(turn(state.heading, 90)).toBeLessThan(1e-6);
    walk(state, 0, 1, 4);
    expect(turn(state.heading, 0)).toBeLessThan(1e-6);
  });

  it('turns nothing while the camera is in his hands, and has not forgotten where he went', () => {
    const state = arriveHeading(WAYS, OPEN, -40, 0, 90);
    walk(state, -1, 0, 10, WAYS, true);
    expect(turn(state.heading, 90)).toBeLessThan(1e-6);
    walk(state, -1, 0, 0.3);
    expect(turn(state.heading, -90)).toBeLessThan(1e-6);
  });

  it('in open ground looks the way he goes, and aside from a wall', () => {
    const state = arriveHeading(undefined, OPEN, 0, 0, 0);
    expect(state.kind).toBe('square');
    walk(state, 1, 0, 4, undefined);
    expect(turn(state.heading, 90)).toBeLessThan(25);
    const wall: CameraBlocker = { minX: -20, maxX: 20, minZ: 6, maxZ: 12, top: 12 };
    const chosen = openWay([wall], 0, 0, 0);
    expect(openView([wall], { x: 0, y: 1.6, z: 0 }, chosen, 16)).toBeGreaterThanOrEqual(16);
    expect(turn(chosen, 0)).toBeLessThanOrEqual(90);
  });
});

/**
 * A full reversal: he runs one way, then the stick goes hard the other way.
 * Two movers, because the shared one is about to change from turning on the
 * run to braking, planting and swinging round. What is asked holds for both.
 */
describe('turning back on himself', () => {
  type Frame = { x: number; z: number; speed: number };
  const FLOOR = { boxes: [], arena: { minX: -500, maxX: 500, minZ: -500, maxZ: 500 } };
  const DT = 1 / 30;

  const today = (): Frame[] => {
    let at: MoverState = { x: -40, z: 0, facing: Math.PI / 2, speed: 0 };
    return Array.from({ length: 360 }, (_, i) => {
      at = stepMovement(at, { x: i < 90 ? 1 : -1, z: 0, run: true }, DT, FLOOR);
      return { x: at.x, z: at.z, speed: at.speed };
    });
  };
  const planted = (): Frame[] => {
    let x = -40;
    let speed = 0;
    return Array.from({ length: 360 }, (_, i) => {
      /* Up to a run, brake over a third of a second, stand planted for a quarter, and off the other way. */
      const wanted = i < 90 ? 3.6 : i < 108 ? 0 : -3.6;
      speed += Math.max(-0.36, Math.min(0.36, wanted - speed));
      /* The plant is not a dead stop: the body rocks a hair as he swings. */
      x += speed * DT + (i >= 100 && i < 108 ? (i % 2 === 0 ? 0.002 : -0.002) : 0);
      return { x, z: 0, speed: Math.abs(speed) };
    });
  };

  it.each([
    ['the mover of today', today],
    ['a mover that brakes and plants', planted],
  ])('brings the view round once, late and smoothly, with %s', (_name, run) => {
    for (const ways of [WAYS, undefined]) {
      const frames = run();
      const state = arriveHeading(ways, OPEN, -40, 0, 90);
      const view: Turning = { at: state.heading, speed: 0 };
      let targets = 0;
      let last = state.heading;
      let fastest = 0;
      let covered = 0;
      let turnedAfter = 0;
      for (const [i, frame] of frames.entries()) {
        const before = state.heading;
        stepHeading(state, ways, OPEN, frame.x, frame.z, false);
        if (i >= 90) covered += Math.abs(frame.x - (frames[i - 1]?.x ?? frame.x));
        if (turn(before, state.heading) > 1) {
          targets += 1;
          turnedAfter ||= covered;
          /* Never picked while he is nearly still. */
          expect(frame.speed).toBeGreaterThan(1);
        }
        turnTowards(view, state.heading, CAMERA_STREET.settleMs, DT);
        fastest = Math.max(fastest, turn(last, view.at) / DT);
        last = view.at;
      }
      /* Straight down the street; in the open, near enough to the way he goes. */
      expect(turn(view.at, -90)).toBeLessThan(ways === undefined ? 9 : 2);
      /* Once on a street. In the open it may follow an arc, never go back and forth. */
      expect(targets).toBeLessThanOrEqual(ways === undefined ? 4 : 1);
      expect(targets).toBeGreaterThanOrEqual(1);
      if (ways !== undefined) expect(turnedAfter).toBeGreaterThan(1.5);
      /* A half turn in about half a second, eased: nowhere near a cut. */
      expect(fastest).toBeLessThan(900);
      expect(fastest * DT).toBeLessThan(30);
    }
  });
});

describe('the lane a car belongs in', () => {
  it('is on the right of the street, whichever way he drives it', () => {
    const east = 90 * DEG;
    /* On the middle line, both ways, then in each lane. */
    expect(roadUnder(WAYS, -30, 0, east)?.laneRightM).toBeCloseTo(TRAFFIC.laneOffsetM);
    expect(roadUnder(WAYS, -30, 0, -east)?.laneRightM).toBeCloseTo(TRAFFIC.laneOffsetM);
    expect(roadUnder(WAYS, -30, TRAFFIC.laneOffsetM, east)?.laneRightM).toBeCloseTo(0);
    expect(roadUnder(WAYS, -30, -TRAFFIC.laneOffsetM, -east)?.laneRightM).toBeCloseTo(0);
    expect(roadUnder(WAYS, -30, 40, east)).toBeUndefined();
    /* The nearer pavement: his right in his own lane, his left on the wrong side of the road. */
    expect(roadUnder(WAYS, -30, 5, east)?.kerb).toBe('right');
    expect(roadUnder(WAYS, -30, -5, -east)?.kerb).toBe('right');
    expect(roadUnder(WAYS, -30, -5, east)?.kerb).toBe('left');
  });

  it('is the one the traffic drives in on Market Row, and the red one on a bicycle', () => {
    const lanes = [
      ...lanesOfDistrict(MARKET_ROW_LAYOUT),
      ...cycleLanesOfDistrict(MARKET_ROW_LAYOUT),
    ];
    for (const [by, id] of [
      ['traffic', 'street-e2-back'],
      ['cycle', 'cycle-street-e2-back'],
    ] as const) {
      const lane = lanes.find((one) => one.id === id);
      expect(lane).toBeDefined();
      const under = roadUnder(MARKET_ROW_WAYS, -30, lane?.fromZ ?? 0, -90 * DEG, by);
      expect(under?.laneRightM, by).toBeCloseTo(0);
    }
  });
});
