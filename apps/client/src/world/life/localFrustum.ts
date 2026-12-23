/**
 * What the camera sees, in the metres of the thing being culled.
 *
 * A crowd keeps its people in its own place's metres, and a place may be
 * moved to sit on its plan (the Galleria is, by `GALLERIA_OFFSET`, and is
 * lowered a floor at a time). Tested against a frustum in the world's metres,
 * all but a few of them were outside it, and the mall stood empty.
 */

import { type Camera, type Frustum, type Matrix4, type Object3D } from 'three';

/** Fills `frustum` for testing points in `space`'s own metres; `scratch` is written over. */
export function localFrustum(
  camera: Camera,
  space: Object3D,
  frustum: Frustum,
  scratch: Matrix4,
): Frustum {
  scratch
    .multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
    .multiply(space.matrixWorld);
  return frustum.setFromProjectionMatrix(scratch);
}
