import { describe, expect, it } from 'vitest';
import { DRIVE_VIEW, VEHICLE_KINDS } from '@roomate/content';
import {
  LOOK_AHEAD,
  chaseLens,
  chaseShot,
  clearOfCar,
  stepLookBack,
  type ChasedCar,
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
