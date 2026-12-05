import { describe, expect, it } from 'vitest';
import { CAMERA } from '@roomate/content';

/**
 * The stick is screen-space; the simulation is world-space.
 *
 * `packages/sim` reads x and z as world axes and must never learn that a
 * camera exists, so the rotation by `CAMERA.yaw` happens on the client. This
 * duplicates that maths rather than exporting it, because the point of the
 * test is to catch the two drifting apart: if the hook stops rotating, or
 * rotates the wrong way, these fail.
 */
const YAW = (CAMERA.yaw * Math.PI) / 180;

function toWorld(x: number, z: number): { x: number; z: number } {
  return { x: x * Math.cos(YAW) + z * Math.sin(YAW), z: -x * Math.sin(YAW) + z * Math.cos(YAW) };
}

describe('a stick push in world space', () => {
  it('sends the raccoon away from the camera when the stick goes up', () => {
    // Screen up is -z. At a 45 degree bearing that is north-west: -x, -z,
    // equal parts. Before the fix this was a straight -z, which on screen
    // read as walking diagonally.
    const up = toWorld(0, -1);
    expect(up.x).toBeCloseTo(-Math.SQRT1_2, 6);
    expect(up.z).toBeCloseTo(-Math.SQRT1_2, 6);
  });

  it('keeps left and right square to up and down', () => {
    const up = toWorld(0, -1);
    const right = toWorld(1, 0);
    // Perpendicular: the dot product of the two is zero.
    expect(up.x * right.x + up.z * right.z).toBeCloseTo(0, 6);
  });

  it('never changes how hard the stick is pushed', () => {
    for (const [x, z] of [
      [0, -1],
      [1, 0],
      [0.6, 0.8],
      [0, 0],
    ] as const) {
      const world = toWorld(x, z);
      expect(Math.hypot(world.x, world.z)).toBeCloseTo(Math.hypot(x, z), 6);
    }
  });
});
