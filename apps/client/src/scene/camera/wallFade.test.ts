import { describe, expect, it } from 'vitest';
import { CAMERA_INDOOR } from '@roomate/content';
import { wallFadeAt } from './wallFade.ts';

const EYE = [0, 2.2, 4] as const;
const FOCUS = [0, 0.85, 0] as const;

describe('near walls fade, never cut', () => {
  it('fades a wall between the camera and the raccoon', () => {
    expect(wallFadeAt([0, 1.2, 2.5], EYE, FOCUS)).toBeGreaterThan(0.5);
  });

  it('leaves the wall behind him whole', () => {
    expect(wallFadeAt([0, 1.2, -1.5], EYE, FOCUS)).toBe(0);
  });

  it('leaves a wall level with him whole, so he is never standing in a hole', () => {
    expect(wallFadeAt([1, 1.2, 0.05], EYE, FOCUS)).toBe(0);
    expect(wallFadeAt([1, 1.2, 0], EYE, FOCUS)).toBe(0);
  });

  it('takes away a wall he stands right against on the camera side, so it cannot hide him', () => {
    /* His own radius is 0.3 m: a wall cannot be nearer his middle than that. */
    expect(wallFadeAt([0, 1.2, 0.46], EYE, FOCUS)).toBe(CAMERA_INDOOR.fadeMost);
  });

  it('takes a wall between him and the lens away entirely: no haze of dots is left over the room', () => {
    expect(CAMERA_INDOOR.fadeMost).toBe(1);
    expect(wallFadeAt([0, 1.2, 1.5], EYE, FOCUS)).toBe(1);
    expect(wallFadeAt([0, 1.2, 3.9], EYE, FOCUS)).toBe(1);
  });

  it('ends at a line, not a strip of dots: a wall along the line of sight shows the whole band', () => {
    let first = Number.POSITIVE_INFINITY;
    let last = 0;
    let previous = 0;
    for (let z = 0; z <= 4; z += 0.001) {
      const here = wallFadeAt([0, 1.2, z], EYE, FOCUS);
      expect(here).toBeGreaterThanOrEqual(previous - 1e-12);
      if (here > 0 && here < 1) {
        first = Math.min(first, z);
        last = z;
      }
      previous = here;
    }
    expect(last - first).toBeLessThan(0.05);
  });

  it('is off when the rig turns it off (the map stops)', () => {
    expect(wallFadeAt([0, 1.2, 2.5], EYE, FOCUS, 0)).toBe(0);
  });
});
