import { describe, expect, it } from 'vitest';
import { CAMERA_INDOOR } from '@roomate/content';
import { NO_ROOM, wallFadeAt, wallSpared, type FadeRoom } from './wallFade.ts';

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

  it('keeps the dither to an edge: the band between whole and gone is narrow', () => {
    expect(CAMERA_INDOOR.fadeSoftness).toBeLessThanOrEqual(0.4);
  });

  it('fades more the nearer the camera, with no step', () => {
    let previous = 0;
    for (let z = 0; z <= 4; z += 0.01) {
      const here = wallFadeAt([0, 1.2, z], EYE, FOCUS);
      expect(here).toBeGreaterThanOrEqual(previous - 1e-12);
      expect(here - previous).toBeLessThan(0.06);
      previous = here;
    }
  });

  it('is off when the rig turns it off (the map stops)', () => {
    expect(wallFadeAt([0, 1.2, 2.5], EYE, FOCUS, 0)).toBe(0);
  });

  describe('in a room whose walls are known', () => {
    /* He stands against the outside wall, in the north-west; the lens is past the south and east walls. */
    const room: FadeRoom = [0, 5.6, 12.6, 18];
    const eye = [6, 2.16, 18.4] as const;
    const him = [0.8, 0.7, 13.6] as const;
    const at = (x: number, z: number): number =>
      wallFadeAt([x, 1.2, z], eye, him, 1, CAMERA_INDOOR, room);

    it('keeps the wall along his side, right down to the corner nearest the lens', () => {
      for (let z = 12.7; z < 17.6; z += 0.1) expect(at(0.15, z), z.toFixed(1)).toBe(0);
      expect(wallFadeAt([0.15, 1.2, 17], eye, him)).toBe(1);
    });

    it('still takes away the walls the lens is outside of', () => {
      expect(at(5.6, 16)).toBe(1);
      expect(at(3, 18)).toBe(1);
      /* Its corner too: no stub of it is left standing at the end of the wall that stays. */
      expect(at(0.1, 18)).toBe(1);
      expect(wallSpared([5.6, 1.2, 16], eye, room)).toBe(false);
    });

    it('spares nothing where nobody has said which room it is', () => {
      expect(wallSpared([0.15, 1.2, 17], eye, NO_ROOM)).toBe(false);
    });
  });
});
