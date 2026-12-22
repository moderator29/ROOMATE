import { expect, it } from 'vitest';
import { Frustum, Group, Matrix4, Object3D, PerspectiveCamera, Vector3 } from 'three';
import { GALLERIA_OFFSET, mallLevelY } from '@roomate/content';
import { localFrustum } from './localFrustum.ts';

/** The Galleria as the game places it on a floor, and a camera a few metres from a shopper. */
function mallOn(floor: 'g' | 'l2'): {
  readonly crowd: Object3D;
  readonly camera: PerspectiveCamera;
  readonly shopper: Vector3;
  readonly behind: Vector3;
} {
  const y = mallLevelY(floor);
  const place = new Group();
  place.position.set(GALLERIA_OFFSET.x, -y, GALLERIA_OFFSET.z);
  const crowd = new Object3D();
  place.add(crowd);
  place.updateMatrixWorld(true);
  const camera = new PerspectiveCamera(50, 390 / 844, 0.1, 100);
  camera.position.set(GALLERIA_OFFSET.x - 30, 1.6, GALLERIA_OFFSET.z);
  camera.lookAt(GALLERIA_OFFSET.x, 1, GALLERIA_OFFSET.z);
  camera.updateMatrixWorld(true);
  return {
    crowd,
    camera,
    shopper: new Vector3(-22, y + 0.6, 0),
    behind: new Vector3(-36, y + 0.6, 0),
  };
}

it.each(['g', 'l2'] as const)('sees a shopper in front of the lens on floor %s', (floor) => {
  const { crowd, camera, shopper, behind } = mallOn(floor);
  const seen = localFrustum(camera, crowd, new Frustum(), new Matrix4());
  expect(seen.containsPoint(shopper)).toBe(true);
  expect(seen.containsPoint(behind)).toBe(false);
});
