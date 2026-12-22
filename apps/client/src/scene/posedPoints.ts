/**
 * Where a skinned mesh's vertices stand in the pose its bones are in now,
 * in the mesh's own space: three numbers a vertex.
 *
 * The same sum as three's `SkinnedMesh.getVertexPosition`, which works the
 * four bone matrices out again for every vertex and reads every number
 * through an accessor. Asked for a whole body, as measuring him is, that was
 * several times the cost of everything else about putting him on screen.
 * Here each bone's matrix is worked out once.
 */

import { Box3, Matrix4, Vector3, type SkinnedMesh } from 'three';

const boneNow = new Matrix4();
const point = new Vector3();

export function posedPoints(mesh: SkinnedMesh): Float32Array {
  const position = mesh.geometry.getAttribute('position');
  const joints = mesh.geometry.getAttribute('skinIndex');
  const weights = mesh.geometry.getAttribute('skinWeight');
  const out = new Float32Array(position.count * 3);
  /* A face mid-expression moves its vertices before the bones do: three knows how. */
  const morphed = mesh.morphTargetInfluences?.some((influence) => influence !== 0) ?? false;
  if (morphed) {
    for (let i = 0; i < position.count; i += 1)
      mesh.getVertexPosition(i, point).toArray(out, i * 3);
    return out;
  }
  const bones = mesh.skeleton.bones.map((bone, i) => {
    boneNow.copy(mesh.bindMatrixInverse).multiply(bone.matrixWorld);
    const inverse = mesh.skeleton.boneInverses[i];
    if (inverse !== undefined) boneNow.multiply(inverse);
    return [...boneNow.multiply(mesh.bindMatrix).elements];
  });
  for (let i = 0; i < position.count; i += 1) {
    point.fromBufferAttribute(position, i);
    let x = 0;
    let y = 0;
    let z = 0;
    for (let k = 0; k < 4; k += 1) {
      const weight = weights.getComponent(i, k);
      const m = bones[joints.getComponent(i, k)];
      if (weight === 0 || m === undefined) continue;
      x +=
        weight *
        ((m[0] ?? 0) * point.x + (m[4] ?? 0) * point.y + (m[8] ?? 0) * point.z + (m[12] ?? 0));
      y +=
        weight *
        ((m[1] ?? 0) * point.x + (m[5] ?? 0) * point.y + (m[9] ?? 0) * point.z + (m[13] ?? 0));
      z +=
        weight *
        ((m[2] ?? 0) * point.x + (m[6] ?? 0) * point.y + (m[10] ?? 0) * point.z + (m[14] ?? 0));
    }
    out[i * 3] = x;
    out[i * 3 + 1] = y;
    out[i * 3 + 2] = z;
  }
  return out;
}

/** The box round a skinned mesh in its present pose, kept on the mesh as three keeps it. */
export function posedBox(mesh: SkinnedMesh): Box3 {
  mesh.boundingBox = (mesh.boundingBox ?? new Box3()).setFromArray(posedPoints(mesh));
  return mesh.boundingBox;
}
