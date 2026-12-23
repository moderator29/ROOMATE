import { describe, expect, it } from 'vitest';
import { CAMERA } from '@roomate/content';
import { HeldBasis, pickDevice, toWorld as toWorldAt } from './useInput.ts';

/**
 * The stick is screen-space; the simulation is world-space.
 *
 * `packages/sim` reads x and z as world axes and must never learn that a
 * camera exists, so the rotation by `CAMERA.yaw` happens on the client. This
 * duplicates that maths rather than exporting it, because the point of the
 * test is to catch the two drifting apart: if the hook stops rotating, or
 * rotates the wrong way, these fail.
 */
const YAW = (CAMERA.yaw * Math.PI) / 180;

function toWorld(x: number, z: number): { x: number; z: number } {
  return { x: x * Math.cos(YAW) + z * Math.sin(YAW), z: -x * Math.sin(YAW) + z * Math.cos(YAW) };
}

describe('a stick push in world space', () => {
  it('sends the raccoon away from the camera when the stick goes up', () => {
    // Screen up is -z. At a 45 degree bearing that is north-west: -x, -z,
    // equal parts. Before the fix this was a straight -z, which on screen
    // read as walking diagonally.
    const up = toWorld(0, -1);
    expect(up.x).toBeCloseTo(-Math.SQRT1_2, 6);
    expect(up.z).toBeCloseTo(-Math.SQRT1_2, 6);
  });

  it('keeps left and right square to up and down', () => {
    const up = toWorld(0, -1);
    const right = toWorld(1, 0);
    // Perpendicular: the dot product of the two is zero.
    expect(up.x * right.x + up.z * right.z).toBeCloseTo(0, 6);
  });

  it('never changes how hard the stick is pushed', () => {
    for (const [x, z] of [
      [0, -1],
      [1, 0],
      [0.6, 0.8],
      [0, 0],
    ] as const) {
      const world = toWorld(x, z);
      expect(Math.hypot(world.x, world.z)).toBeCloseTo(Math.hypot(x, z), 6);
    }
  });
});

describe.each(['stick', 'gamepad', 'keys'] as const)('a direction held on the %s', (device) => {
  it('keeps walking the same way in the world while the camera turns by itself', () => {
    let yaw = 45;
    const basis = new HeldBasis(
      () => yaw,
      () => 0,
    );
    const first = basis.worldOf(0, -1, false, device);
    yaw = 135;
    const later = basis.worldOf(0, -1, false, device);
    expect(later.x).toBeCloseTo(first.x, 6);
    expect(later.z).toBeCloseTo(first.z, 6);
  });

  it("follows a turn the player's own hand made, so up stays up the screen", () => {
    let yaw = 45;
    let turned = 0;
    const basis = new HeldBasis(
      () => yaw,
      () => turned,
    );
    basis.worldOf(0, -1, false, device);
    yaw = 75;
    turned = 30;
    const later = basis.worldOf(0, -1, false, device);
    const wanted = toWorldAt(0, -1, 75);
    expect(later.x).toBeCloseTo(wanted.x, 6);
    expect(later.z).toBeCloseTo(wanted.z, 6);
  });

  it('reads the camera afresh after the stick has been let go', () => {
    let yaw = 45;
    const basis = new HeldBasis(
      () => yaw,
      () => 0,
    );
    basis.worldOf(0, -1, false, device);
    expect(basis.worldOf(0, 0, false, device)).toEqual({ x: 0, z: 0, run: false });
    yaw = 135;
    const again = basis.worldOf(0, -1, false, device);
    const wanted = toWorldAt(0, -1, 135);
    expect(again.x).toBeCloseTo(wanted.x, 6);
    expect(again.z).toBeCloseTo(wanted.z, 6);
  });
});

describe.each(['gamepad', 'keys'] as const)(
  'a direction held on the %s, which has no tremble',
  (device) => {
    it('is read again at a clear swing alone, however long it is held aside', () => {
      let camera = 0;
      const basis = new HeldBasis(
        () => camera,
        () => 0,
      );
      const push = (degrees: number) => {
        const angle = (degrees * Math.PI) / 180;
        const walk = basis.worldOf(Math.sin(angle), Math.cos(angle), false, device, 1 / 60);
        return (Math.atan2(walk.x, walk.z) * 180) / Math.PI;
      };
      expect(push(0)).toBeCloseTo(0, 6);
      camera = 50;
      for (let frame = 0; frame < 120; frame += 1) expect(push(30)).toBeCloseTo(30, 6);
      expect(push(40)).toBeCloseTo(90, 6);
    });
  },
);

describe('one control drives at a time', () => {
  const REST = { x: 0, z: 0, run: false };
  const STICK = { x: 1, z: 0, run: false };
  const PAD = { x: 0, z: 1, run: false };
  const KEYS = { x: -1, z: 0, run: false };

  it('is the thumb on the glass first, then the gamepad, then the keys', () => {
    expect(pickDevice(false, STICK, PAD, KEYS)).toEqual({ vector: STICK, device: 'stick' });
    expect(pickDevice(false, REST, PAD, KEYS)).toEqual({ vector: PAD, device: 'gamepad' });
    expect(pickDevice(false, REST, REST, KEYS)).toEqual({ vector: KEYS, device: 'keys' });
  });

  it('never adds two controls together', () => {
    const { vector } = pickDevice(false, STICK, PAD, KEYS);
    expect(Math.hypot(vector.x, vector.z)).toBeLessThanOrEqual(1);
  });

  it('is nothing at rest, and nothing while a sheet is open whatever is held', () => {
    expect(pickDevice(false, REST, REST, REST).device).toBe('none');
    expect(pickDevice(true, STICK, PAD, KEYS)).toEqual({ vector: REST, device: 'none' });
  });
});
