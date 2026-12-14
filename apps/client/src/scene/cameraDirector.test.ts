import { describe, expect, it } from 'vitest';
import { directShot, releaseShot, useCameraDirector } from './cameraDirector.ts';

describe('the camera director', () => {
  it('holds a requested shot until it is released, counting each request', () => {
    const before = useCameraDirector.getState().serial;
    directShot({ yaw: 180, distance: 6, cut: true, at: { x: 1, y: 1.2, z: 2 } });
    expect(useCameraDirector.getState().shot?.yaw).toBe(180);
    expect(useCameraDirector.getState().serial).toBe(before + 1);
    directShot({ yaw: null, cut: false });
    expect(useCameraDirector.getState().shot?.cut).toBe(false);
    releaseShot();
    expect(useCameraDirector.getState().shot).toBeNull();
    expect(useCameraDirector.getState().serial).toBe(before + 3);
  });
});
