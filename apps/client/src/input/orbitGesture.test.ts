import { describe, expect, it } from 'vitest';
import { CAMERA_ORBIT } from '@roomate/content';
import { isDrag, orbitBy, orbitReturn } from './orbitGesture.ts';

describe('drag to orbit', () => {
  it('turns the camera round him as the finger moves across', () => {
    const turned = orbitBy({ yaw: 0, tilt: 0 }, 100, 0);
    expect(turned.yaw).toBeCloseTo(-100 * CAMERA_ORBIT.degreesPerPixel, 6);
    expect(turned.tilt).toBe(0);
  });

  it('goes all the way round outdoors without unwinding', () => {
    const turned = orbitBy({ yaw: 170, tilt: 0 }, -100, 0);
    expect(turned.yaw).toBeGreaterThanOrEqual(-180);
    expect(turned.yaw).toBeLessThan(0);
  });

  it('holds the turn inside the room indoors, and the tilt in its range', () => {
    const held = orbitBy({ yaw: 0, tilt: 0 }, -10000, 10000, CAMERA_ORBIT.indoorRange);
    expect(held.yaw).toBe(CAMERA_ORBIT.indoorRange);
    expect(held.tilt).toBe(CAMERA_ORBIT.tiltRange);
  });

  it('treats a short press as a tap, not a turn', () => {
    expect(isDrag(2, 2)).toBe(false);
    expect(isDrag(CAMERA_ORBIT.slopPixels, 0)).toBe(true);
  });

  it('keeps the turn while he stands, then eases it back behind him as he walks', () => {
    expect(orbitReturn(0, 0.016)).toBe(1);
    const back = orbitReturn(CAMERA_ORBIT.returnAfterMs + 1, 0.016);
    expect(back).toBeLessThan(1);
    expect(back).toBeGreaterThan(0.9);
  });
});
