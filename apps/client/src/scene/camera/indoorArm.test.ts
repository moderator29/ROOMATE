import { describe, expect, it } from 'vitest';
import { CAMERA_INDOOR, INTERIOR_KIT } from '@roomate/content';
import { armAt, armUnderCeiling, indoorArm } from './indoorArm.ts';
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

  const SIZES = [
    ['phone upright', 390, 844],
    ['small phone upright', 360, 740],
    ['phone sideways', 844, 390],
    ['tablet upright', 820, 1180],
    ['tablet sideways', 1180, 820],
    ['desktop', 1440, 900],
  ] as const;

  /** His outline's share of the screen's height with the lens this far back. */
  function share(width: number, height: number, position: number): number {
    const lens = indoorLens(width / height);
    const arm = indoorArm(
      armAt(position, 1, lens),
      INTERIOR_KIT.ceiling,
      lens.pitch,
      lens.aimHeight,
    );
    const tall = CAMERA_INDOOR.subjectHeight * Math.cos((lens.pitch * Math.PI) / 180);
    return tall / (2 * arm * Math.tan((lens.fov * Math.PI) / 360));
  }

  it.each(SIZES)('frames him at about a quarter of the screen at rest: %s', (_, width, height) => {
    expect(share(width, height, 1)).toBeGreaterThanOrEqual(0.23);
    expect(share(width, height, 1)).toBeLessThanOrEqual(0.27);
  });

  it.each(SIZES)('zooms in to about a third and out to about a fifth: %s', (_, width, height) => {
    expect(share(width, height, 0)).toBeGreaterThanOrEqual(0.32);
    expect(share(width, height, 0)).toBeLessThanOrEqual(0.36);
    expect(share(width, height, CAMERA_INDOOR.wideEnd)).toBeGreaterThanOrEqual(0.17);
    expect(share(width, height, CAMERA_INDOOR.wideEnd)).toBeLessThanOrEqual(0.215);
  });

  it('never asks for an arm the ceiling would cut short: what the data says is what he gets', () => {
    for (const [, width, height] of SIZES) {
      const lens = indoorLens(width / height);
      expect(indoorArm(lens.farArm, INTERIOR_KIT.ceiling, lens.pitch, lens.aimHeight)).toBeCloseTo(
        lens.farArm,
        6,
      );
    }
  });

  it('holds the arm under a lower ceiling and lets it run under a higher one', () => {
    const lens = indoorLens(390 / 844);
    expect(indoorArm(lens.farArm, 2.4, lens.pitch, lens.aimHeight)).toBeLessThan(lens.farArm);
    expect(indoorArm(6, 3.2, lens.pitch, lens.aimHeight)).toBeGreaterThan(lens.farArm);
  });

  it('runs the arm out without a step across the room stop', () => {
    const lens = indoorLens(390 / 844);
    let previous = armAt(0, 1, lens);
    for (let position = 0; position <= 1.6; position += 0.01) {
      const now = armAt(position, 1, lens);
      expect(now).toBeGreaterThanOrEqual(previous - 1e-9);
      expect(now - previous).toBeLessThan(0.04);
      previous = now;
    }
    expect(armAt(5, 1, lens)).toBe(lens.farArm);
  });
});
