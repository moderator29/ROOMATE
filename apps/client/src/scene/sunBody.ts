/**
 * What each kind of thing is drawn with in the sun's picture.
 *
 * three draws every shadow with one material of its own, and a body on bones,
 * a row of doors drawn as one and a plain mesh are three kinds of shader:
 * going from one to the other it had to look its shader up again, three times
 * a frame in 3B, and threw away about a megabyte a second doing it (23
 * December). With one for each kind, none of them changes.
 */

import { InstancedMesh, type Mesh, MeshDepthMaterial, SkinnedMesh } from 'three';

const ON_BONES = new MeshDepthMaterial();
const IN_ROWS = new MeshDepthMaterial();

/** The mesh throws a shadow, with the material of its kind; a plain one with three's own. */
export function throwsShadow(mesh: Mesh): void {
  mesh.castShadow = true;
  if (mesh instanceof SkinnedMesh) mesh.customDepthMaterial = ON_BONES;
  else if (mesh instanceof InstancedMesh) mesh.customDepthMaterial = IN_ROWS;
}
