import { describe, expect, it } from 'vitest';
import { Vector3 } from 'three';
import { HERO_CAR } from '@roomate/content';
import { seatRest } from './ride.ts';
import { wheelGrip, type DrivenPose } from './wheelGrip.ts';

const STILL: DrivenPose = { x: 0, z: 0, facing: 0, steer: 0, roll: 0, pitch: 0, bounce: 0 };

function held(pose: Partial<DrivenPose>): readonly [Vector3, Vector3] {
  const out = [new Vector3(), new Vector3()] as const;
  wheelGrip({ ...STILL, ...pose }, out);
  return out;
}

describe('his paws on the wheel', () => {
  it('are level at ten to two, either side of him and ahead of the seat', () => {
    const [left, right] = held({});
    const seat = seatRest('driver').origin;
    expect(left.y).toBeCloseTo(right.y, 5);
    expect((left.x + right.x) / 2).toBeCloseTo(HERO_CAR.seats.driver.x * HERO_CAR.fit, 5);
    expect(left.x).toBeGreaterThan(right.x);
    expect(left.z).toBeGreaterThan(seat.z);
    expect(left.distanceTo(right)).toBeGreaterThan(0.3);
  });

  it('go round with it: steering left drops the left paw and lifts the right', () => {
    const [left, right] = held({ steer: HERO_CAR.maxSteer });
    const [flat] = held({});
    expect(left.distanceTo(flat)).toBeGreaterThan(0.1);
    expect(left.y).not.toBeCloseTo(right.y, 2);
    const other = held({ steer: -HERO_CAR.maxSteer });
    expect(Math.sign(left.y - right.y)).toBe(-Math.sign(other[0].y - other[1].y));
  });

  it('go where the car goes', () => {
    const [left] = held({ x: 10, z: -4, facing: Math.PI / 2 });
    const [home] = held({});
    expect(left.x).toBeCloseTo(10 + home.z, 5);
    expect(left.z).toBeCloseTo(-4 - home.x, 5);
    expect(held({ bounce: 0.03 })[0].y).toBeGreaterThan(home.y);
  });
});
