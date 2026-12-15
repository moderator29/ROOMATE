import { describe, expect, it } from 'vitest';
import { CAMERA_INDOOR, FLAT_3B, INTERIOR_KIT } from '@roomate/content';
import { armInsideFlat, armUnderCeiling, indoorArm } from './indoorArm.ts';

/* Two rooms side by side along x: a living room and a bedroom. */
const ROOMS = [
  { x: [0, 5], z: [0, 4] },
  { x: [5, 9], z: [0, 4] },
] as const;

describe('the indoor camera arm', () => {
  it('keeps the lens under the ceiling, so the ceiling is in frame', () => {
    const aimY = CAMERA_INDOOR.aimHeight;
    const arm = armUnderCeiling(aimY, INTERIOR_KIT.ceiling, CAMERA_INDOOR.pitch);
    const lensY = aimY + arm * Math.sin((CAMERA_INDOOR.pitch * Math.PI) / 180);
    expect(lensY).toBeCloseTo(INTERIOR_KIT.ceiling - CAMERA_INDOOR.ceilingClearance, 6);
  });

  it('is 30 to 40 degrees down, lower than the old view', () => {
    expect(CAMERA_INDOOR.pitch).toBeGreaterThanOrEqual(30);
    expect(CAMERA_INDOOR.pitch).toBeLessThanOrEqual(40);
  });

  it('pulls in before the lens would leave the flat through an outer wall', () => {
    const reach = armInsideFlat(ROOMS, [2, 2], [0, 1], 5);
    expect(reach).toBeLessThanOrEqual(2 - CAMERA_INDOOR.wallMargin + 1e-9);
    expect(reach).toBeGreaterThan(2 - CAMERA_INDOOR.wallMargin - 0.06);
  });

  it('reaches through an inner wall into the next room, which fades instead', () => {
    expect(armInsideFlat(ROOMS, [4, 2], [1, 0], 3)).toBeCloseTo(3, 6);
  });

  it('never pulls in so far that he fills the lens', () => {
    const arm = indoorArm(ROOMS, [0.3, 0, 2], [-1, 0], 4, INTERIOR_KIT.ceiling, 34);
    expect(arm).toBe(CAMERA_INDOOR.minArm);
  });

  it('keeps the full arm from a doorway outside every room', () => {
    expect(armInsideFlat(ROOMS, [20, 20], [1, 0], 3)).toBe(3);
  });

  it('stays inside Flat 3B from the middle of each of its rooms, at the house bearing', () => {
    const toward: readonly [number, number] = [Math.SQRT1_2, Math.SQRT1_2];
    for (const room of FLAT_3B.rooms) {
      const focus: [number, number, number] = [
        (room.x[0] + room.x[1]) / 2,
        0,
        (room.z[0] + room.z[1]) / 2,
      ];
      const arm = indoorArm(FLAT_3B.rooms, focus, toward, 4.2, INTERIOR_KIT.ceiling, 34);
      const x = focus[0] + toward[0] * arm * Math.cos((34 * Math.PI) / 180);
      const z = focus[2] + toward[1] * arm * Math.cos((34 * Math.PI) / 180);
      const inFlat = FLAT_3B.rooms.some(
        (r) => x >= r.x[0] && x <= r.x[1] && z >= r.z[0] && z <= r.z[1],
      );
      expect(inFlat || arm === CAMERA_INDOOR.minArm).toBe(true);
    }
  });
});
