/**
 * The mall's real models (`MALL_DRESSING`): each approved gallery piece is
 * loaded once, the named part is lifted out of its file with its own
 * transforms baked in, stood on its footprint's middle, and drawn as one
 * instanced mesh per material for every place it stands. Twenty-four tables
 * and ninety-six chairs are two draw calls, with the model's own CC0 maps.
 *
 * Loaded only when the mall is mounted, behind its own Suspense, so the rest
 * of the mall never waits on a chair. The shops' own models (`shopDressing.ts`)
 * are drawn the same way.
 */

import { Suspense, useEffect, useMemo } from 'react';
import {
  Box3,
  type BufferGeometry,
  InstancedMesh,
  type Material,
  Matrix4,
  Mesh,
  type Object3D,
  Quaternion,
  Vector3,
} from 'three';
import { MALL_DRESSING, furnitureModelUrl, type MallDressingPiece } from '@roomate/content';
import { useAssetGLTF } from '../../perf/gltfLoaders.ts';
import { shopDressing } from './shopDressing.ts';

interface Part {
  readonly geometry: BufferGeometry;
  readonly material: Material | Material[];
}

/** The part's meshes with their transforms baked, moved so its footprint's middle is the origin. */
function liftPart(scene: Object3D, name: string): Part[] {
  const source = scene.getObjectByName(name);
  if (source === undefined) return [];
  scene.updateMatrixWorld(true);
  const box = new Box3().setFromObject(source);
  const pivot = new Matrix4().makeTranslation(
    -(box.min.x + box.max.x) / 2,
    -box.min.y,
    -(box.min.z + box.max.z) / 2,
  );
  const parts: Part[] = [];
  source.traverse((child) => {
    if (!(child instanceof Mesh)) return;
    const geometry = (child.geometry as BufferGeometry).clone();
    geometry.applyMatrix4(child.matrixWorld);
    geometry.applyMatrix4(pivot);
    parts.push({ geometry, material: child.material as Material | Material[] });
  });
  return parts;
}

function PieceInstances({ piece }: { readonly piece: MallDressingPiece }): React.JSX.Element {
  const { scene } = useAssetGLTF(furnitureModelUrl(piece.asset, piece.level));
  const meshes = useMemo(() => {
    const matrix = new Matrix4();
    const turn = new Quaternion();
    const up = new Vector3(0, 1, 0);
    const position = new Vector3();
    const scale = new Vector3();
    return liftPart(scene, piece.part).map((part) => {
      const mesh = new InstancedMesh(part.geometry, part.material, piece.places.length);
      piece.places.forEach((place, i) => {
        turn.setFromAxisAngle(up, place.facing);
        position.set(place.x, place.y, place.z);
        scale.setScalar(place.scale);
        mesh.setMatrixAt(i, matrix.compose(position, turn, scale));
      });
      mesh.instanceMatrix.needsUpdate = true;
      mesh.computeBoundingSphere();
      mesh.castShadow = piece.shadow;
      mesh.receiveShadow = true;
      return mesh;
    });
  }, [scene, piece]);
  useEffect(
    () => () => {
      for (const mesh of meshes) {
        mesh.geometry.dispose();
        mesh.dispose();
      }
    },
    [meshes],
  );
  return (
    <group>
      {meshes.map((mesh) => (
        <primitive key={mesh.uuid} object={mesh} />
      ))}
    </group>
  );
}

export function MallDressing(): React.JSX.Element {
  const pieces = useMemo(() => [...MALL_DRESSING, ...shopDressing()], []);
  return (
    <>
      {pieces.map((piece, i) => (
        <Suspense key={`${piece.asset}:${piece.part}:${String(i)}`} fallback={null}>
          <PieceInstances piece={piece} />
        </Suspense>
      ))}
    </>
  );
}
