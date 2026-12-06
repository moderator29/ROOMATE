import { describe, expect, it } from 'vitest';
import { CAMERA, CAMERA_FEEL, CAMERA_LADDER, CAMERA_ZOOM } from '@roomate/content';
import {
  clampDistance,
  clearDistance,
  distanceForAspect,
  followFraction,
  pitchForAspect,
} from './cameraFraming.ts';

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

describe('clearDistance', () => {
  it('keeps the lens above everything in the flat, at every pitch', () => {
    for (const pitch of [CAMERA.pitchLandscape, CAMERA.pitchPortrait, 89]) {
      const d = clearDistance(pitch, 0.6);
      const height = 0.6 + Math.sin((pitch * Math.PI) / 180) * d;
      expect(height, `${pitch} degrees`).toBeGreaterThanOrEqual(CAMERA_FEEL.clearHeight - 1e-6);
    }
  });

  it('needs more room the shallower the angle', () => {
    expect(clearDistance(CAMERA.pitchLandscape, 0.6)).toBeGreaterThan(
      clearDistance(CAMERA.pitchPortrait, 0.6),
    );
  });
});

describe('clampDistance', () => {
  it('never lets the player pinch the camera into a wall', () => {
    for (const aspect of [PHONE, DESKTOP]) {
      const pitch = pitchForAspect(aspect);
      const closest = distanceForAspect(aspect, CAMERA_LADDER[0]);
      const held = clampDistance(closest, pitch, 0.6);
      const height = 0.6 + Math.sin((pitch * Math.PI) / 180) * held;
      expect(height).toBeGreaterThan(CAMERA_FEEL.clearHeight - 1e-6);
    }
  });

  it('leaves a sensible distance alone', () => {
    const pitch = pitchForAspect(PHONE);
    const d = distanceForAspect(PHONE);
    expect(clampDistance(d, pitch, 0.6)).toBe(d);
  });

  it('stops the widest pinch from leaving the ladder', () => {
    const top = Math.max(...CAMERA_LADDER.map((stop) => stop.distanceMid));
    expect(clampDistance(1e6, pitchForAspect(DESKTOP), 0.6)).toBeLessThanOrEqual(top);
  });
});

describe('followFraction', () => {
  const { deadzone, deadzoneFalloff } = CAMERA_FEEL;

  it('ignores a step inside the slack, so small moves do not shove the room', () => {
    expect(followFraction(0, deadzone, deadzoneFalloff)).toBe(0);
    expect(followFraction(deadzone * 0.5, deadzone, deadzoneFalloff)).toBe(0);
    expect(followFraction(deadzone, deadzone, deadzoneFalloff)).toBe(0);
  });

  it('eases in rather than switching on at the edge of the slack', () => {
    const justOut = followFraction(deadzone + 0.01, deadzone, deadzoneFalloff);
    expect(justOut).toBeGreaterThan(0);
    expect(justOut).toBeLessThan(0.1);
  });

  it('rises with the gap and ends up centring the raccoon', () => {
    let previous = 0;
    for (let gap = deadzone; gap < deadzone + deadzoneFalloff * 2; gap += 0.05) {
      const f = followFraction(gap, deadzone, deadzoneFalloff);
      expect(f).toBeGreaterThanOrEqual(previous - 1e-9);
      expect(f).toBeLessThanOrEqual(1);
      previous = f;
    }
    expect(followFraction(6, deadzone, deadzoneFalloff)).toBe(1);
  });
});
