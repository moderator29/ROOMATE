import { describe, expect, it } from 'vitest';
import { CAMERA_INDOOR, CAMERA_STREET } from '@roomate/content';
import { indoorLens, streetLens } from './cameraFraming.ts';

const UPRIGHT = 390 / 844;
const SIDEWAYS = 844 / 390;

/** Degrees below level that the top edge of the picture looks at. */
const topEdge = (lens: { readonly pitch: number; readonly fov: number }): number =>
  lens.pitch - lens.fov / 2;

describe('the lens held upright', () => {
  it('is the shipped one on a wide window, indoors and out', () => {
    expect(indoorLens(SIDEWAYS).fov).toBe(CAMERA_INDOOR.fov);
    expect(indoorLens(SIDEWAYS).pitch).toBe(CAMERA_INDOOR.pitch);
    expect(streetLens(SIDEWAYS).fov).toBe(CAMERA_STREET.fov);
    expect(streetLens(SIDEWAYS).pitch).toBe(CAMERA_STREET.pitch);
  });

  it('looks out over the raccoon rather than down on him', () => {
    for (const [lens, wide] of [
      [indoorLens(UPRIGHT), indoorLens(SIDEWAYS)],
      [streetLens(UPRIGHT), streetLens(SIDEWAYS)],
    ] as const) {
      /* Never steeper than the wide hold by more than a touch, and never a look down. */
      expect(lens.pitch).toBeLessThanOrEqual(wide.pitch + 2);
      expect(lens.pitch).toBeLessThanOrEqual(25);
      expect(lens.fov).toBeGreaterThan(wide.fov);
      /* Above level, so the far wall and the sky are in the picture. */
      expect(topEdge(lens)).toBeLessThan(-10);
    }
  });

  it('changes smoothly while a window is dragged between the two', () => {
    let before = indoorLens(0.5);
    for (let aspect = 0.52; aspect <= 1.4; aspect += 0.02) {
      const now = indoorLens(aspect);
      expect(Math.abs(now.pitch - before.pitch)).toBeLessThan(1.5);
      expect(Math.abs(now.fov - before.fov)).toBeLessThan(2.5);
      before = now;
    }
  });
});
