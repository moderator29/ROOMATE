import { describe, expect, it } from 'vitest';
import { ROOM_FRAME } from '@roomate/content';
import {
  keepRoomInFrame,
  roomBoundsAt,
  roomFitScale,
  type RoomFrameLens,
} from './roomFrame.ts';

const ROOM = { minX: 0, maxX: 12, minZ: 0, maxZ: 8 };
const LENS: RoomFrameLens = {
  distance: 6,
  pitchDegrees: 40,
  yawDegrees: 45,
  fovDegrees: 40,
  aspect: 844 / 390,
};

describe('the room fills the indoor frame', () => {
  it('leaves an aim in the middle of a big room where it is', () => {
    const big = { minX: -40, maxX: 40, minZ: -40, maxZ: 40 };
    const at = keepRoomInFrame({ x: 1, z: 2 }, big, LENS);
    expect(at.x).toBeCloseTo(1);
    expect(at.z).toBeCloseTo(2);
  });

  it('slides an aim by the outside wall back into the room', () => {
    const edge = { x: 11.5, z: 7.5 };
    const at = keepRoomInFrame(edge, ROOM, LENS);
    const cx = 6;
    const cz = 4;
    expect(Math.hypot(at.x - cx, at.z - cz)).toBeLessThan(Math.hypot(edge.x - cx, edge.z - cz));
  });

  it('never slides so far that the raccoon leaves the screen', () => {
    const wide = { minX: 0, maxX: 40, minZ: 0, maxZ: 30 };
    const edge = { x: 39.5, z: 15 };
    const at = keepRoomInFrame(edge, wide, LENS);
    const half = LENS.distance * Math.tan((LENS.fovDegrees * Math.PI) / 360) * LENS.aspect;
    expect(Math.hypot(at.x - edge.x, at.z - edge.z)).toBeLessThanOrEqual(
      Math.hypot(half, half) * ROOM_FRAME.hold + 1e-6,
    );
  });

  it('centres a room too small to fill the frame', () => {
    const cupboard = { minX: 0, maxX: 2, minZ: 0, maxZ: 2 };
    const at = keepRoomInFrame({ x: 1.6, z: 1 }, cupboard, { ...LENS, yawDegrees: 0 });
    expect(at.x).toBeCloseTo(1, 5);
  });
});

describe('the room he is in', () => {
  const rooms = [
    { x: [0, 4], z: [0, 3] },
    { x: [4, 9], z: [0, 3] },
  ] as const;
  it('is the one under his feet', () => {
    expect(roomBoundsAt(rooms, 5, 1)).toEqual({ minX: 4, maxX: 9, minZ: 0, maxZ: 3 });
  });
  it('is none outside every room', () => {
    expect(roomBoundsAt(rooms, 20, 1)).toBeUndefined();
  });
});

describe('a small room fills the frame', () => {
  it('brings the camera in for a bedroom, but not past the floor', () => {
    const bedroom = { minX: 0, maxX: 4.5, minZ: 6, maxZ: 9 };
    const scale = roomFitScale(bedroom, { ...LENS, distance: 12 });
    expect(scale).toBeLessThan(1);
    expect(scale).toBeGreaterThanOrEqual(ROOM_FRAME.fitMin);
  });
  it('leaves a big room at the stop', () => {
    expect(roomFitScale({ minX: 0, maxX: 40, minZ: 0, maxZ: 40 }, LENS)).toBe(1);
  });
});
