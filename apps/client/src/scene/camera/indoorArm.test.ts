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
    const arm = indoorArm(lens.roomArm, INTERIOR_KIT.ceiling, lens.pitch, lens.aimHeight);
    expect(arm).toBeCloseTo(lens.roomArm, 6);
  });

  it.each([
    ['phone upright', 390, 844],
    ['small phone upright', 360, 740],
    ['phone sideways', 844, 390],
    ['tablet upright', 820, 1180],
    ['tablet sideways', 1180, 820],
    ['desktop', 1440, 900],
  ])('frames him at a quarter to a third of the screen at rest: %s', (_, width, height) => {
    const lens = indoorLens(width / height);
    const arm = indoorArm(lens.roomArm, INTERIOR_KIT.ceiling, lens.pitch, lens.aimHeight);
    /* His drawn height over what the lens sees at that distance: his outline on the glass. */
    const tall = CAMERA_INDOOR.subjectHeight * Math.cos((lens.pitch * Math.PI) / 180);
    const share = tall / (2 * arm * Math.tan((lens.fov * Math.PI) / 360));
    expect(share).toBeGreaterThanOrEqual(0.25);
    expect(share).toBeLessThanOrEqual(0.32);
  });
});
