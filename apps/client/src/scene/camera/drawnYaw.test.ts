/**
 * A push up the glass goes up the picture he sees, however far the lens is
 * behind where it is going; and a thumb that rests is never read again.
 */
import { describe, expect, it } from 'vitest';
import { PerspectiveCamera, Vector3 } from 'three';
import { FLAT_3B } from '@roomate/content';
import { HeldBasis } from '../../input/useInput.ts';
import { drawnYaw } from './drawnYaw.ts';
import { UPRIGHT, Walk } from './walkThrough.testkit.ts';

const scratch = new Vector3();
const DEG = Math.PI / 180;
const apart = (a: number, b: number): number =>
  Math.abs(((((a - b + 180) % 360) + 360) % 360) - 180);

/** The camera as the rig puts it, from the lens. */
function drawn({ lens }: Walk): PerspectiveCamera {
  const camera = new PerspectiveCamera(lens.fov, UPRIGHT);
  camera.position.set(lens.eye.x, lens.eye.y, lens.eye.z);
  camera.lookAt(lens.look.x, lens.look.y, lens.look.z);
  camera.updateMatrixWorld();
  return camera;
}

/** How far a push up the glass goes to the side of up on the picture, in degrees. */
function astray(camera: PerspectiveCamera, move: { x: number; z: number }): number {
  const way = camera.getWorldDirection(new Vector3());
  return apart(Math.atan2(move.x, move.z) / DEG, Math.atan2(way.x, way.z) / DEG);
}

describe('the stick and the picture', () => {
  it('sends him up the picture at any lag of the lens, for a new press', () => {
    const walk = new Walk(FLAT_3B, { x: 5.8, z: 5.5, facing: 1.57 }, UPRIGHT);
    let [worst, without] = [0, 0];
    const look = (): void => {
      const camera = drawn(walk);
      const push = (yaw: number): { x: number; z: number } =>
        new HeldBasis(
          () => yaw,
          () => 0,
        ).worldOf(0, -1, true);
      worst = Math.max(worst, astray(camera, push(drawnYaw(camera, walk.lens.yaw, scratch))));
      without = Math.max(without, astray(camera, push(walk.lens.yaw)));
    };
    for (const [x, z] of [
      [9, 4.2],
      [5.8, 5.5],
      [2.3, 5.5],
      [2.2, 6.8],
      [2.3, 4.4],
    ] as const) {
      const from = walk.frame.bind(walk);
      walk.frame = (input, hand) => {
        from(input, hand);
        look();
      };
      expect(walk.to(x, z, true)).toBe(true);
      walk.frame = from;
    }
    walk.done();
    expect(worst).toBeLessThan(0.01);
    /* Read against where the lens was going, up was not up at all. */
    expect(without).toBeGreaterThan(45);
  });

  it('does not veer under a thumb that rests, however the picture turns', () => {
    const camera = new PerspectiveCamera();
    let bearing = 0;
    const held = new HeldBasis(
      () => drawnYaw(camera, bearing, scratch),
      () => 0,
    );
    const first = held.worldOf(0, -1, true);
    for (bearing = 0; bearing < 360; bearing += 5) {
      camera.position.set(Math.sin(bearing * DEG), 0, Math.cos(bearing * DEG));
      camera.lookAt(0, 0, 0);
      camera.updateMatrixWorld();
      expect(held.worldOf(0, -1, true)).toEqual(first);
    }
  });

  it('counts on from the turns already made', () => {
    const camera = new PerspectiveCamera();
    camera.position.set(1, 0, 0);
    camera.lookAt(0, 0, 0);
    camera.updateMatrixWorld();
    expect(drawnYaw(camera, 440, scratch)).toBeCloseTo(450, 6);
    expect(drawnYaw(camera, -260, scratch)).toBeCloseTo(-270, 6);
  });
});
