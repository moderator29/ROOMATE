/**
 * One mesh per material for everything that never moves.
 *
 * The station is written as many small parts because that is how it is
 * read and checked; drawn that way it cost 400 to 480 draw calls a view.
 * Once its children have laid themselves out, this bakes every static mesh
 * and every instance of an instanced mesh into world space, groups them by
 * material (and by whether they cast a shadow), merges each group into one
 * geometry and hides the originals. A material whose texture changes (a
 * departure board) keeps working, because the merged mesh uses the same
 * material object.
 *
 * While baking, a unit box's texture coordinates are turned into metres on
 * each face, so stone, timber and facade textures tile at their real size
 * on every part, however it was scaled.
 */

import { useLayoutEffect, useRef, useState } from 'react';
import {
  BufferAttribute,
  InstancedMesh,
  Matrix4,
  Mesh,
  Vector3,
  type BufferGeometry,
  type Group,
  type Material,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { UNIT_BOX } from './parts.tsx';

/** Mark a mesh (or a group) to be left alone: it moves or changes shape. */
export const DYNAMIC = 'railDynamic';

const KEEP = ['position', 'normal', 'uv'] as const;

/**
 * A unit box's UVs, in metres on each face. Box faces come in the order
 * +x, -x, +y, -y, +z, -z, four vertices each: the x faces run along z and
 * y, the y faces along x and z, the z faces along x and y.
 */
function boxInMetres(size: Vector3): BufferGeometry {
  const box = UNIT_BOX.clone();
  const uv = box.getAttribute('uv');
  const spans: readonly (readonly [number, number])[] = [
    [size.z, size.y],
    [size.z, size.y],
    [size.x, size.z],
    [size.x, size.z],
    [size.x, size.y],
    [size.x, size.y],
  ];
  for (let face = 0; face < 6; face += 1) {
    const [su, sv] = spans[face] ?? [1, 1];
    for (let k = 0; k < 4; k += 1) {
      const i = face * 4 + k;
      uv.setXY(i, uv.getX(i) * su, uv.getY(i) * sv);
    }
  }
  return box;
}

/** A geometry reduced to the attributes every merged part shares, non-indexed. */
function plain(geometry: BufferGeometry, matrix: Matrix4): BufferGeometry | null {
  const flat = geometry.index === null ? geometry.clone() : geometry.toNonIndexed();
  for (const name of Object.keys(flat.attributes)) {
    if (!KEEP.some((keep) => keep === name)) flat.deleteAttribute(name);
  }
  if (flat.getAttribute('position') === undefined) return null;
  if (flat.getAttribute('normal') === undefined) flat.computeVertexNormals();
  if (flat.getAttribute('uv') === undefined) {
    const count = flat.getAttribute('position').count;
    flat.setAttribute('uv', new BufferAttribute(new Float32Array(count * 2), 2));
  }
  flat.clearGroups();
  flat.applyMatrix4(matrix);
  return flat;
}

function isDynamic(object: { userData: Record<string, unknown>; parent: unknown }): boolean {
  let at: { userData: Record<string, unknown>; parent: unknown } | null = object;
  while (at !== null) {
    if (at.userData[DYNAMIC] === true) return true;
    at = (at.parent as typeof at) ?? null;
  }
  return false;
}

interface Bucket {
  readonly material: Material;
  readonly cast: boolean;
  readonly parts: BufferGeometry[];
}

export function StaticBatch({
  children,
}: {
  readonly children: React.ReactNode;
}): React.JSX.Element {
  const root = useRef<Group>(null);
  const [merged, setMerged] = useState<readonly Mesh[]>([]);

  useLayoutEffect(() => {
    const group = root.current;
    if (group === null) return undefined;
    group.updateWorldMatrix(true, true);
    const buckets = new Map<string, Bucket>();
    const hidden: Mesh[] = [];
    const instance = new Matrix4();
    const world = new Matrix4();
    const scale = new Vector3();
    group.traverse((object) => {
      if (!(object instanceof Mesh) || Array.isArray(object.material) || isDynamic(object)) return;
      const material = object.material as Material;
      const key = `${material.uuid}:${object.castShadow ? 1 : 0}`;
      const bucket = buckets.get(key) ?? { material, cast: object.castShadow, parts: [] };
      buckets.set(key, bucket);
      if (object instanceof InstancedMesh) {
        for (let i = 0; i < object.count; i += 1) {
          object.getMatrixAt(i, instance);
          world.multiplyMatrices(object.matrixWorld, instance);
          let source = object.geometry as BufferGeometry;
          if (source === UNIT_BOX) {
            scale.setFromMatrixScale(instance);
            source = boxInMetres(scale);
          }
          const part = plain(source, world);
          if (part !== null) bucket.parts.push(part);
        }
      } else {
        let source = object.geometry as BufferGeometry;
        if (source === UNIT_BOX) {
          scale.setFromMatrixScale(object.matrixWorld);
          source = boxInMetres(scale);
        }
        const part = plain(source, object.matrixWorld);
        if (part !== null) bucket.parts.push(part);
      }
      hidden.push(object);
    });
    const meshes: Mesh[] = [];
    for (const bucket of buckets.values()) {
      if (bucket.parts.length === 0) continue;
      const geometry = mergeGeometries(bucket.parts, false);
      for (const part of bucket.parts) part.dispose();
      if (geometry === null) continue;
      geometry.computeBoundingSphere();
      const mesh = new Mesh(geometry, bucket.material);
      mesh.castShadow = bucket.cast;
      mesh.receiveShadow = true;
      mesh.matrixAutoUpdate = false;
      meshes.push(mesh);
    }
    for (const mesh of hidden) mesh.visible = false;
    setMerged(meshes);
    return () => {
      for (const mesh of hidden) mesh.visible = true;
      for (const mesh of meshes) mesh.geometry.dispose();
    };
  }, []);

  return (
    <>
      <group ref={root}>{children}</group>
      {merged.map((mesh) => (
        <primitive key={mesh.uuid} object={mesh} />
      ))}
    </>
  );
}
