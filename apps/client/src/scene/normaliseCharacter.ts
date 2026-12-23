/**
 * Bring a generated character into the model contract from BUILD_SPEC
 * "Character system": one unit is one metre, height about 1.1 m, origin at the
 * feet, centred on x and z.
 *
 * Generated rigs agree on none of that, so the model is measured and seated at
 * load time instead of trusting the file. A skinned mesh needs care: the
 * geometry's own bounding box is the bind pose, which for a generated rig can
 * be rotated or far from where the posed character actually stands. three.js
 * can compute a skinning-aware box, so that is what is used when present.
 */

import { CAMERA_READABILITY } from '@roomate/content';
import { Box3, Matrix4, SkinnedMesh, Vector3, type Object3D } from 'three';
import { posedBox } from './posedPoints.ts';

/**
 * Raccoon height in metres, from the model contract.
 *
 * It is `packages/content`'s number, not a copy of it. Until 9 December
 * this file held its own `1.1` and `CAMERA_READABILITY.characterHeight`
 * held another, and the camera's readability ceiling was worked out from
 * content's while every raccoon in the game was scaled to this one. Nothing
 * was visibly wrong only because the two happened to agree: raising the
 * content number alone would have made the camera believe the raccoon was
 * taller than he is drawn and let the player pinch further out, and raising
 * this one alone would have left the ceiling tuned for a smaller raccoon.
 * CLAUDE.md §8 — tuning numbers live in `packages/content`.
 */
export const CHARACTER_HEIGHT_M = CAMERA_READABILITY.characterHeight;

/**
 * Marks a far level's mesh (`perf/characterLod.ts`), which is never measured:
 * his size is his full model's. Whether the far files landed before or after
 * the measuring frame used to decide it, and a raccoon first seen across a
 * street could come out a quarter too small, and stay so.
 */
export const FAR_LEVEL = 'roomateFarLevel';

export interface Normalisation {
  readonly scale: number;
  readonly offset: Vector3;
  /** Height measured before scaling, in the file's own units. */
  readonly measuredHeight: number;
  /** True when a skinning-aware box was available. */
  readonly posed: boolean;
}

/**
 * Measures `object` in its own local space, as it currently stands.
 * Call it once the skeleton has been posed, so a clip that moves the hips is
 * taken into account.
 */
export function measureNormalisation(
  object: Object3D,
  targetHeight = CHARACTER_HEIGHT_M,
): Normalisation {
  // Measure with the wrapper itself untransformed, so the box comes out in the
  // space the returned scale and offset will be applied in.
  object.position.set(0, 0, 0);
  object.scale.setScalar(1);
  object.updateWorldMatrix(true, false);
  /*
   * Down from here by `updateMatrixWorld`, never `updateWorldMatrix(…, true)`:
   * a skinned mesh brings its own inverse up to date only in the first. No
   * frame is drawn behind the loading card, so nobody else had done it, and a
   * raccoon waiting there was measured metres off and put as far out of sight.
   */
  object.updateMatrixWorld(true);

  const box = new Box3();
  let posed = false;

  // Everything is gathered in `object`'s own space. Going via world space and
  // inverting afterwards looks equivalent but is not: Box3.applyMatrix4 refits
  // an axis-aligned box around the transformed corners, so a rotated ancestor
  // inflates the box and moves its centre. Here the ancestors cancel exactly,
  // because each child's world matrix and the object's share them.
  const toObject = new Matrix4();
  const inverseObject = new Matrix4().copy(object.matrixWorld).invert();

  object.traverse((child) => {
    if (child instanceof SkinnedMesh && child.userData[FAR_LEVEL] !== true) {
      // Skinning-aware: reflects the pose the bones are actually in.
      toObject.multiplyMatrices(inverseObject, child.matrixWorld);
      box.union(
        posedBox(child as SkinnedMesh)
          .clone()
          .applyMatrix4(toObject),
      );
      posed = true;
    }
  });

  // No skinned mesh, or the engine gave us nothing: fall back to the static
  // box, which setFromObject reports in world space.
  if (!posed) {
    box.setFromObject(object, true);
    box.applyMatrix4(inverseObject);
  }
  if (box.isEmpty()) {
    return { scale: 1, offset: new Vector3(), measuredHeight: targetHeight, posed };
  }

  const size = box.getSize(new Vector3());
  const centre = box.getCenter(new Vector3());

  const measuredHeight = Math.max(size.y, 1e-6);
  const scale = targetHeight / measuredHeight;

  // Feet to y=0, centred on x and z.
  const offset = new Vector3(-centre.x, -box.min.y, -centre.z);

  return { scale, offset, measuredHeight, posed };
}

/**
 * Seats a wrapper group that holds the loaded scene.
 * The wrapper must have no other transform of its own.
 */
export function applyNormalisation(wrapper: Object3D, n: Normalisation): void {
  wrapper.scale.setScalar(n.scale);
  wrapper.position.set(n.offset.x * n.scale, n.offset.y * n.scale, n.offset.z * n.scale);
}
