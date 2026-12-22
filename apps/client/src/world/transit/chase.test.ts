import { describe, expect, it } from 'vitest';
import { DRIVE_VIEW, VEHICLE_KINDS } from '@roomate/content';
import {
  LOOK_AHEAD,
  ON_FOOT,
  blendShots,
  chaseLens,
  chaseShot,
  clearOfCar,
  stepChase,
  stepLookBack,
  type ChaseInput,
  type ChaseState,
  type ChasedCar,
  type OtherVehicle,
} from './chase.ts';

const drivable = VEHICLE_KINDS.filter((kind) => kind.priceMinor > 0);

function inside(car: ChasedCar, at: { x: number; y: number; z: number }): boolean {
  const dx = at.x - car.x;
  const dz = at.z - car.z;
  const across = Math.abs(dx * Math.cos(car.facing) - dz * Math.sin(car.facing));
  const along = Math.abs(dx * Math.sin(car.facing) + dz * Math.cos(car.facing));
  return across < car.width / 2 + 0.2 && along < car.length / 2 + 0.2 && at.y < car.height + 0.2;
}

describe('the lens and the car it follows', () => {
  it('never goes inside, pulling away or backing against a wall, in any car he can drive', () => {
    for (const kind of drivable) {
      for (const aspect of [390 / 844, 844 / 390]) {
        /* Every bearing the view passes through as it swings, every length of arm a wall leaves it. */
        for (let clear = 0; clear <= 1; clear += 0.05) {
          for (let turn = 0; turn < 360; turn += 5) {
            const height = kind.wheels === 2 ? 1.8 : kind.height + kind.cabinHeight + 0.3;
            const car = {
              x: 3,
              z: -7,
              facing: 0.6,
              length: kind.length,
              width: kind.width,
              height,
            };
            const lens = chaseLens(aspect, 0.5, kind.length);
            const { eye } = chaseShot(car, lens, (turn * Math.PI) / 180, clear);
            expect(inside(car, eye), `${kind.id} ${String(clear)} ${String(turn)}`).toBe(false);
          }
        }
      }
    }
  });

  it('is raised over the roof on a slope and never in a jump', () => {
    const car = { x: 0, z: 0, facing: 0, length: 4.6, width: 2, height: 1.7 };
    let last = clearOfCar(0, -6, car);
    expect(last).toBe(0);
    for (let z = -6; z <= 0; z += 0.02) {
      const now = clearOfCar(0, z, car);
      expect(Math.abs(now - last)).toBeLessThan(0.1);
      last = now;
    }
    expect(last).toBeCloseTo(car.height + DRIVE_VIEW.chase.roofM);
  });

  it('holds the car still in the picture at any speed: the arm does not trail', () => {
    const lens = chaseLens(390 / 844, 1, 4.6);
    const at = (x: number): number => {
      const { eye } = chaseShot(
        { x, z: 0, facing: 1.57, length: 4.6, width: 2, height: 1.7 },
        lens,
        1.57,
        1,
      );
      return x - eye.x;
    };
    expect(at(80)).toBeCloseTo(at(0));
  });
});

describe('looking out of the back', () => {
  it('turns once he is really backing, and comes round again going forward', () => {
    let view = LOOK_AHEAD;
    for (let t = 0; t < 0.4; t += 0.1) view = stepLookBack(view, -1.5, 0.1);
    expect(view.back).toBe(false);
    view = stepLookBack(view, 0, 0.1);
    for (let t = 0; t < 0.9; t += 0.1) view = stepLookBack(view, -1.5, 0.1);
    expect(view.back).toBe(true);
    for (let t = 0; t < 3; t += 0.1) view = stepLookBack(view, 0, 0.1);
    expect(view.back).toBe(true);
    for (let t = 0; t < 0.9; t += 0.1) view = stepLookBack(view, 2, 0.1);
    expect(view.back).toBe(false);
  });
});

describe('one frame of the view at the wheel', () => {
  const HATCH: ChasedCar = { x: 0, z: 0, facing: 0, length: 4.6, width: 1.9, height: 1.8 };
  const STILL: ChaseInput = {
    riding: true,
    car: HATCH,
    speedMps: 0,
    pace: 0,
    aspect: 390 / 844,
    drag: { yaw: 0, tilt: 0, held: false },
    footWay: 90,
    openArm: () => 1,
    others: [],
    reducedMotion: false,
  };
  const run = (from: ChaseState, input: ChaseInput, seconds: number, dt = 1 / 30): ChaseState => {
    let state = from;
    for (let t = 0; t < seconds; t += dt) state = stepChase(state, input, dt).state;
    return state;
  };
  const SEATED = run(ON_FOOT, STILL, 4);
  const foot = { eye: { x: 4, y: 2.8, z: 0 }, look: { x: 0, y: 1, z: 0 }, fov: 55 };

  it('glides in from the lens on foot and out to it, never through the car', () => {
    let state = ON_FOOT;
    let last = foot.eye;
    for (const riding of [true, false]) {
      for (let t = 0; t < 6; t += 1 / 30) {
        const frame = stepChase(state, { ...STILL, riding }, 1 / 30);
        state = frame.state;
        const seen = frame.shot === null ? foot : blendShots(foot, frame.shot, frame.weight, HATCH);
        expect(Math.hypot(seen.eye.x - last.x, seen.eye.z - last.z)).toBeLessThan(0.6);
        expect(inside(HATCH, seen.eye)).toBe(false);
        last = seen.eye;
      }
      expect(stepChase(state, { ...STILL, riding }, 0).weight).toBeCloseTo(riding ? 1 : 0, 2);
    }
    expect(last).toEqual(foot.eye);
  });

  it('lets him look round the car, and goes home once he lets go and it moves', () => {
    const held = stepChase(SEATED, { ...STILL, drag: { yaw: 120, tilt: 5, held: true } }, 1 / 30);
    expect(held.state.round.yaw).toBe(120);
    const letGo = { ...STILL, drag: { yaw: 120, tilt: 5, held: false } };
    expect(run(held.state, letGo, 6).round.yaw).toBe(120);
    const away = { ...letGo, speedMps: 6 };
    expect(run(held.state, away, 0.3).round.yaw).toBeGreaterThan(40);
    expect(run(held.state, away, 1.5).round.yaw).toBeLessThan(8);
    /* And the walls and the car still count while he looks. */
    const walled = { ...STILL, openArm: () => 0, drag: { yaw: 75, tilt: 0, held: true } };
    const { shot } = stepChase(run(SEATED, walled, 1), walled, 1 / 30);
    expect(shot === null ? true : inside(HATCH, shot.eye)).toBe(false);
  });

  it('does not move while no time passes', () => {
    const driving = { ...STILL, speedMps: 9, pace: 0.8, car: { ...HATCH, facing: 1 } };
    const some = run(SEATED, driving, 0.2);
    expect(stepChase(some, { ...driving, aspect: 2, riding: false }, 0).state).toEqual(some);
  });

  it('cuts, and leaves speed out of it, for somebody who asked for less motion', () => {
    const calm = { ...STILL, reducedMotion: true, pace: 1, speedMps: 12 };
    const { state, weight, shot } = stepChase(ON_FOOT, calm, 1 / 30);
    expect(weight).toBe(1);
    expect(state.way).toBeCloseTo(0);
    expect(shot?.fov).toBeCloseTo(DRIVE_VIEW.chase.upright.fov);
    expect(shot === null ? 0 : -shot.eye.z).toBeCloseTo(DRIVE_VIEW.chase.upright.backM);
  });

  it('goes over to the other hold without a jump when the phone is turned', () => {
    let state = SEATED;
    let last = stepChase(state, STILL, 0).shot;
    for (let t = 0; t < 2; t += 1 / 60) {
      const frame = stepChase(state, { ...STILL, aspect: 844 / 390 }, 1 / 60);
      expect(Math.abs((frame.shot?.eye.z ?? 0) - (last?.eye.z ?? 0))).toBeLessThan(0.3);
      expect(Math.abs((frame.shot?.fov ?? 0) - (last?.fov ?? 0))).toBeLessThan(2.5);
      state = frame.state;
      last = frame.shot;
    }
    expect(last?.fov).toBeCloseTo(DRIVE_VIEW.chase.wide.fov, 0);
  });

  it('is never inside a van, pulling out from between two of them, and never jumps', () => {
    const van = (z: number): OtherVehicle => ({
      minX: -1,
      maxX: 1,
      minZ: z - 2.5,
      maxZ: z + 2.5,
      topM: 2.55,
    });
    /* One a metre off his tail, one in front, and one that comes up the lane beside him. */
    const parked = [van(-5.8), van(6.2)];
    let state = ON_FOOT;
    let [x, z, facing, speedMps] = [0, 0, 0, 0];
    let last: { x: number; y: number; z: number } | null = null;
    for (let t = 0; t < 9; t += 1 / 30) {
      if (t > 3) {
        speedMps = Math.min(9, speedMps + 4 / 30);
        facing = t < 3.8 ? facing + 0.8 / 30 : Math.max(0, facing - 0.8 / 30);
        x += (Math.sin(facing) * speedMps) / 30;
        z += (Math.cos(facing) * speedMps) / 30;
      }
      const passing = { ...van(-30 + t * 8), minX: 2.2, maxX: 4.2 };
      const others = [...parked, passing];
      const car = { ...HATCH, x, z, facing };
      const frame = stepChase(state, { ...STILL, car, speedMps, others }, 1 / 30);
      state = frame.state;
      if (frame.shot === null) throw new Error('no view');
      const { eye } = blendShots(foot, frame.shot, frame.weight, car, others);
      for (const box of others) {
        const over = eye.x > box.minX && eye.x < box.maxX && eye.z > box.minZ && eye.z < box.maxZ;
        if (over) expect(eye.y, `at ${t.toFixed(2)} s`).toBeGreaterThan(box.topM + 0.2);
      }
      if (last !== null)
        expect(
          Math.hypot(eye.x - last.x, eye.y - last.y, eye.z - last.z),
          `at ${t.toFixed(2)} s`,
        ).toBeLessThan(0.75);
      last = eye;
    }
  });

  it('stands on his side of the car while he waits, square behind once he is away, and never turns the stick', () => {
    const across = (state: ChaseState, speedMps: number): { eyeX: number; way: number } => {
      const frame = stepChase(state, { ...STILL, speedMps }, 1 / 30);
      if (frame.shot === null) throw new Error('no view');
      return { eyeX: frame.shot.eye.x, way: frame.way };
    };
    const waiting = across(SEATED, 0);
    expect(waiting.eyeX).toBeGreaterThan(1.5);
    expect(Math.abs(waiting.way)).toBeLessThan(0.5);
    const away = across(run(SEATED, { ...STILL, speedMps: 11, pace: 1 }, 5), 11);
    expect(Math.abs(away.eyeX)).toBeLessThan(0.1);
    const calm = run(ON_FOOT, { ...STILL, reducedMotion: true }, 1);
    expect(calm.side).toBe(0);
  });

  it('keeps the car in the middle of the picture all through a full-lock turn at speed', () => {
    let state = SEATED;
    let facing = 0;
    let [x, z] = [0, 0];
    for (let t = 0; t < 4; t += 1 / 30) {
      facing += 1.4 / 30;
      x += (Math.sin(facing) * 9) / 30;
      z += (Math.cos(facing) * 9) / 30;
      const car = { ...HATCH, x, z, facing };
      const frame = stepChase(state, { ...STILL, car, speedMps: 9, pace: 0.7 }, 1 / 30);
      state = frame.state;
      if (frame.shot === null) throw new Error('no view');
      const { eye, look } = frame.shot;
      const aim = Math.atan2(look.x - eye.x, look.z - eye.z);
      const at = Math.atan2(x - eye.x, z - eye.z);
      expect(Math.abs(Math.sin(aim - at))).toBeLessThan(0.02);
    }
  });
});
