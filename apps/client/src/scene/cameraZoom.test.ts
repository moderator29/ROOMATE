import { describe, expect, it } from 'vitest';
import { CAMERA_ZOOM } from '@roomate/content';
import { distanceForAspect } from './CameraRig.tsx';

/** A phone in portrait, and a desktop window. */
const PHONE = 390 / 844;
const DESKTOP = 1440 / 900;

describe('distanceForAspect', () => {
  it('defaults to the close framing, so an un-zoomed caller plays as before', () => {
    expect(distanceForAspect(PHONE)).toBe(distanceForAspect(PHONE, CAMERA_ZOOM.close));
  });

  it('stands further back when wide than when close, at every viewport', () => {
    for (const aspect of [PHONE, DESKTOP, 820 / 1180, 1180 / 820]) {
      expect(distanceForAspect(aspect, CAMERA_ZOOM.wide)).toBeGreaterThan(
        distanceForAspect(aspect, CAMERA_ZOOM.close),
      );
    }
  });

  it('stays inside the zoom’s own bounds however extreme the viewport', () => {
    for (const [name, tuning] of Object.entries(CAMERA_ZOOM)) {
      for (const aspect of [0.2, PHONE, DESKTOP, 5]) {
        const d = distanceForAspect(aspect, tuning);
        expect(d, name).toBeGreaterThanOrEqual(tuning.distanceNear);
        expect(d, name).toBeLessThanOrEqual(tuning.distanceMid);
      }
    }
  });

  it('pulls back on a narrow screen and comes in on a wide one', () => {
    expect(distanceForAspect(PHONE)).toBeGreaterThan(distanceForAspect(DESKTOP));
  });
});
