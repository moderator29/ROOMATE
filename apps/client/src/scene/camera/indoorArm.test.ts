import { describe, expect, it } from 'vitest';
import { CAMERA_INDOOR, INTERIOR_KIT } from '@roomate/content';
import { armUnderCeiling, indoorArm } from './indoorArm.ts';
import { indoorLens } from '../cameraFraming.ts';

describe('the indoor arm', () => {
  it('keeps the lens under the ceiling', () => {
    const aimY = CAMERA_INDOOR.aimHeight;
    const arm = armUnderCeiling(aimY, INTERIOR_KIT.ceiling, CAMERA_INDOOR.pitch);
    const lensY = aimY + Math.sin((CAMERA_INDOOR.pitch * Math.PI) / 180) * arm;
    expect(lensY).toBeLessThanOrEqual(INTERIOR_KIT.ceiling - CAMERA_INDOOR.ceilingClearance + 1e-9);
  });

  it('is as long as the stop asks when the ceiling allows it', () => {
    expect(indoorArm(2.6, INTERIOR_KIT.ceiling, 20, 1.15)).toBeCloseTo(2.6, 6);
  });

  it('is never so short he fills the lens', () => {
    expect(indoorArm(0.4, INTERIOR_KIT.ceiling, 34)).toBe(CAMERA_INDOOR.minArm);
    expect(indoorArm(4.2, INTERIOR_KIT.ceiling, 88)).toBeGreaterThanOrEqual(CAMERA_INDOOR.minArm);
  });

  it('does not depend on where in the flat he stands: a room on the outer wall gets the same arm', () => {
    /* There is no place argument left to get it wrong with. The upright phone's own lens: */
    const lens = indoorLens(390 / 844);
    const arm = indoorArm(CAMERA_INDOOR.roomArm, INTERIOR_KIT.ceiling, lens.pitch, lens.aimHeight);
    expect(arm).toBeGreaterThan(3.5);
  });
});
