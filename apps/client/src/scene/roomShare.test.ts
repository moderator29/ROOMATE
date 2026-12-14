import { describe, expect, it } from 'vitest';
import { PerspectiveCamera } from 'three';
import { roomShare } from './roomShare.ts';

const ROOM = { minX: -2, maxX: 2, minZ: -2, maxZ: 2 };

function lens(at: [number, number, number], aim: [number, number, number]): PerspectiveCamera {
  const camera = new PerspectiveCamera(40, 844 / 390, 0.1, 100);
  camera.position.set(...at);
  camera.lookAt(...aim);
  camera.updateMatrixWorld(true);
  return camera;
}

describe('the share of the frame that is the room', () => {
  it('is all of it from inside the room, looking at the floor', () => {
    expect(roomShare(lens([0, 2, 0.01], [0, 0, 0]), ROOM, 0, 2.6)).toBe(1);
  });

  it('is none of it looking away from the room', () => {
    expect(roomShare(lens([10, 2, 10], [20, 0, 20]), ROOM, 0, 2.6)).toBe(0);
  });

  it('falls as the aim slides past the room towards the outside', () => {
    const centred = roomShare(lens([4, 5, 4], [0, 0, 0]), ROOM, 0, 2.6);
    const offside = roomShare(lens([7, 5, 4], [3, 0, 0]), ROOM, 0, 2.6);
    expect(offside).toBeLessThan(centred);
  });
});
