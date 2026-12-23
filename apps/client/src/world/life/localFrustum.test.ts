import { expect, it } from 'vitest';
import { Frustum, Group, Matrix4, Object3D, PerspectiveCamera, Vector3 } from 'three';
import { localFrustum } from './localFrustum.ts';

/** A mall moved to sit on its plan, lowered until the floor he is on is at nought. */
const OFFSET = { x: 40, z: 12 };

/** That mall with the player on a floor `y` up, and a camera a few metres from a shopper. */
function mallOn(y: number): {
  readonly crowd: Object3D;
  readonly camera: PerspectiveCamera;
  readonly shopper: Vector3;
  readonly behind: Vector3;
} {
  const place = new Group();
  place.position.set(OFFSET.x, -y, OFFSET.z);
  const crowd = new Object3D();
  place.add(crowd);
  place.updateMatrixWorld(true);
  const camera = new PerspectiveCamera(50, 390 / 844, 0.1, 100);
  camera.position.set(OFFSET.x - 30, 1.6, OFFSET.z);
  camera.lookAt(OFFSET.x, 1, OFFSET.z);
  camera.updateMatrixWorld(true);
  return {
    crowd,
    camera,
    shopper: new Vector3(-22, y + 0.6, 0),
    behind: new Vector3(-36, y + 0.6, 0),
  };
}

it.each([0, 11])('sees a shopper in front of the lens on a floor %i m up', (y) => {
  const { crowd, camera, shopper, behind } = mallOn(y);
  const seen = localFrustum(camera, crowd, new Frustum(), new Matrix4());
  expect(seen.containsPoint(shopper)).toBe(true);
  expect(seen.containsPoint(behind)).toBe(false);
});
