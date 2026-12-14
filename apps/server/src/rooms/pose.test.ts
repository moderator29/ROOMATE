/**
 * A reported pose is believed only as far as it could be true.
 */

import { describe, expect, it } from 'vitest';
import { acceptPose, wrapAngle, type PoseLimits } from './pose.js';

const LIMITS: PoseLimits = {
  maxSpeed: 4,
  slack: 1,
  bounds: { minX: -10, maxX: 10, minZ: -10, maxZ: 10 },
};

describe('acceptPose', () => {
  it('takes the first pose where it says, inside the bounds', () => {
    const held = acceptPose(null, { x: 3, z: -2, facing: 1, speed: 2, seq: 1 }, 0, LIMITS);
    expect(held).toMatchObject({ x: 3, z: -2, seq: 1 });
    const outside = acceptPose(null, { x: 50, z: -50, facing: 0, speed: 0, seq: 1 }, 0, LIMITS);
    expect(outside).toMatchObject({ x: 10, z: -10 });
  });

  it('pulls a teleport back to what was possible', () => {
    const first = acceptPose(null, { x: 0, z: 0, facing: 0, speed: 0, seq: 1 }, 0, LIMITS);
    // Half a second at 4 m/s is 2 m, plus a metre of slack: 3 m, not 9.
    const jump = acceptPose(first, { x: 9, z: 0, facing: 0, speed: 3, seq: 2 }, 500, LIMITS);
    expect(jump?.x).toBeCloseTo(3, 5);
    expect(jump?.z).toBeCloseTo(0, 5);
  });

  it('lets an honest walk through untouched', () => {
    const first = acceptPose(null, { x: 0, z: 0, facing: 0, speed: 0, seq: 1 }, 0, LIMITS);
    const step = acceptPose(
      first,
      { x: 0.2, z: 0.1, facing: 0.5, speed: 2.2, seq: 2 },
      100,
      LIMITS,
    );
    expect(step).toMatchObject({ x: 0.2, z: 0.1, speed: 2.2 });
  });

  it('drops a pose older than the one held', () => {
    const first = acceptPose(null, { x: 0, z: 0, facing: 0, speed: 0, seq: 5 }, 0, LIMITS);
    expect(acceptPose(first, { x: 1, z: 0, facing: 0, speed: 0, seq: 5 }, 100, LIMITS)).toBeNull();
    expect(acceptPose(first, { x: 1, z: 0, facing: 0, speed: 0, seq: 4 }, 100, LIMITS)).toBeNull();
  });

  it('caps the speed it will draw and keeps the facing in one turn', () => {
    const held = acceptPose(null, { x: 0, z: 0, facing: 20, speed: 99, seq: 1 }, 0, LIMITS);
    expect(held?.speed).toBe(4);
    expect(Math.abs(held?.facing ?? 99)).toBeLessThanOrEqual(Math.PI);
    expect(wrapAngle(Math.PI * 3)).toBeCloseTo(Math.PI, 6);
  });
});
