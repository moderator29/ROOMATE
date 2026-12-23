import { describe, expect, it } from 'vitest';
import { CAMERA_ORBIT, GAMEPAD } from '@roomate/content';
import { padCamera } from './padCamera.ts';
import { playerTurn } from './orbitGesture.ts';

const still = { look: { x: 0, y: 0 }, zoom: 0 };

function rig(): {
  orbit: { yaw: number; tilt: number; movedAt: number };
  zoom: { position: number; movedAt: number };
} {
  return { orbit: { yaw: 0, tilt: 0, movedAt: 0 }, zoom: { position: 1, movedAt: 0 } };
}

describe('a gamepad on the camera', () => {
  it('moves nothing while the stick and the triggers are at rest', () => {
    const { orbit, zoom } = rig();
    expect(padCamera(still, 0.016, orbit, zoom, 70, 1, 5)).toBe(false);
    expect(orbit).toEqual({ yaw: 0, tilt: 0, movedAt: 0 });
    expect(zoom).toEqual({ position: 1, movedAt: 0 });
  });

  it('turns at the same speed whatever the frame rate', () => {
    const slow = rig();
    const fast = rig();
    for (let i = 0; i < 10; i += 1)
      padCamera({ look: { x: 1, y: 0 }, zoom: 0 }, 0.03, slow.orbit, slow.zoom, 360, 1, i);
    for (let i = 0; i < 30; i += 1)
      padCamera({ look: { x: 1, y: 0 }, zoom: 0 }, 0.01, fast.orbit, fast.zoom, 360, 1, i);
    expect(slow.orbit.yaw).toBeCloseTo(fast.orbit.yaw, 6);
    expect(slow.orbit.yaw).toBeCloseTo(-GAMEPAD.orbitDegreesPerSecond * 0.3, 6);
  });

  it('is held to a range it is given, like a drag, and tilts no further than a drag', () => {
    const { orbit, zoom } = rig();
    for (let i = 0; i < 400; i += 1)
      padCamera({ look: { x: -1, y: 1 }, zoom: 0 }, 0.016, orbit, zoom, 70, 1, i);
    expect(orbit.yaw).toBe(70);
    expect(orbit.tilt).toBe(CAMERA_ORBIT.tiltDown);
  });

  it("counts as the player's own turn, so a held direction follows it", () => {
    const { orbit, zoom } = rig();
    const before = playerTurn.degrees;
    padCamera({ look: { x: 0.5, y: 0 }, zoom: 0 }, 0.1, orbit, zoom, 360, 1, 1);
    expect(playerTurn.degrees - before).toBeCloseTo(orbit.yaw, 6);
  });

  it('zooms in with the right trigger and out with the left, inside the ladder', () => {
    const { orbit, zoom } = rig();
    padCamera({ look: { x: 0, y: 0 }, zoom: 1 }, 0.1, orbit, zoom, 70, 1, 9);
    expect(zoom.position).toBeCloseTo(1 - GAMEPAD.zoomStopsPerSecond * 0.1, 6);
    expect(zoom.movedAt).toBe(9);
    for (let i = 0; i < 100; i += 1)
      padCamera({ look: { x: 0, y: 0 }, zoom: -1 }, 0.1, orbit, zoom, 70, 1, i);
    expect(zoom.position).toBe(1);
    for (let i = 0; i < 100; i += 1)
      padCamera({ look: { x: 0, y: 0 }, zoom: 1 }, 0.1, orbit, zoom, 70, 1, i);
    expect(zoom.position).toBe(0);
  });
});
