/**
 * A kind of vehicle or aircraft on the field, drawn only where it shows.
 *
 * Its owner writes every copy into a mesh nobody draws. The camera gets the
 * ones in its picture. The sun gets the few that stand close enough to the
 * hall to darken its glass or the ground outside it: its map covers the hall
 * and no more (`SunRig.tsx`), and a fuel truck by the runway was drawn into
 * it every frame for nothing.
 */

import { type Camera, InstancedMesh, Matrix4, type Object3D, Vector3 } from 'three';
import { AIRPORT, interiorAt } from '@roomate/content';
import { InViewInstances } from '../../render/inViewInstances.ts';
import { SHADOW_ONLY_LAYER } from '../../render/shadowOnly.ts';

/** How far from the middle of the hall a thing's edge may stand and still throw a shadow on the map. */
const SUN_REACH_M = 30;

const HALL = (() => {
  const rooms = interiorAt(AIRPORT)?.rooms ?? [];
  const middle = (axis: 'x' | 'z'): number =>
    (Math.min(...rooms.map((r) => r[axis][0])) + Math.max(...rooms.map((r) => r[axis][1]))) / 2;
  return new Vector3(middle('x'), 0, middle('z'));
})();

const matrix = new Matrix4();
const at = new Vector3();

export class FieldCopies {
  /** What to mount. */
  readonly objects: readonly Object3D[];
  private readonly view: InViewInstances;
  private readonly cast: InstancedMesh | null;
  private readonly reach: number;

  /** `all` is its owner's to write and to dispose; it is never mounted. */
  constructor(
    private readonly all: InstancedMesh,
    casts: boolean,
  ) {
    this.view = new InViewInstances(all);
    this.reach = SUN_REACH_M + (all.geometry.boundingSphere?.radius ?? 0);
    this.cast = casts
      ? new InstancedMesh(all.geometry, all.material, all.instanceMatrix.count)
      : null;
    if (this.cast !== null) {
      this.cast.name = `${all.name}-shadow`;
      this.cast.layers.set(SHADOW_ONLY_LAYER);
      this.cast.castShadow = true;
      this.cast.frustumCulled = false;
      this.cast.visible = false;
    }
    this.objects = this.cast === null ? [this.view.mesh] : [this.view.mesh, this.cast];
  }

  /** Once a frame, after the owner has written. */
  look(camera: Camera): void {
    this.view.look(camera);
    const { cast, all, reach } = this;
    if (cast === null) return;
    let count = 0;
    for (let i = 0; i < all.count; i += 1) {
      all.getMatrixAt(i, matrix);
      if (matrix.getMaxScaleOnAxis() === 0) continue;
      at.setFromMatrixPosition(matrix).setY(0);
      if (at.distanceTo(HALL) > reach) continue;
      cast.setMatrixAt(count, matrix);
      count += 1;
    }
    cast.count = count;
    cast.visible = count > 0;
    cast.instanceMatrix.needsUpdate = count > 0;
  }

  dispose(): void {
    this.view.dispose();
    this.cast?.dispose();
  }
}
