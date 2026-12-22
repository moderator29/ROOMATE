/**
 * The mall's real models (`MALL_DRESSING`): each approved gallery piece is
 * loaded once, the named part is lifted out of its file with its own
 * transforms baked in, stood on its footprint's middle, and drawn as one
 * instanced mesh per material for every place it stands. Twenty-four tables
 * and ninety-six chairs are two draw calls, with the model's own CC0 maps.
 *
 * Loaded only when the mall is mounted, behind its own Suspense, so the rest
 * of the mall never waits on a chair. The shops' own models (`shopDressing.ts`)
 * are drawn the same way, and so are the film streets' café terraces
 * (`world/frontage/Frontage.tsx`).
 */

import { useEffect, useMemo } from 'react';
import { ModelBoundary } from '../../scene/ModelBoundary.tsx';
import {
  Box3,
  type BufferGeometry,
  CanvasTexture,
  InstancedMesh,
  MeshBasicMaterial,
  PlaneGeometry,
  type Material,
  Matrix4,
  Mesh,
  type Object3D,
  Quaternion,
  Vector3,
} from 'three';
import {
  MALL_CONTACT_SHADE,
  MALL_DRESSING,
  furnitureModelUrl,
  type MallDressingPiece,
} from '@roomate/content';
import { useAssetGLTF } from '../../perf/gltfLoaders.ts';
import { shopDressing } from './shopDressing.ts';
import { stillCaster } from '../../render/stillCasters.ts';

interface Part {
  readonly geometry: BufferGeometry;
  readonly material: Material | Material[];
}

/** A soft round shade, dark in the middle and clear at the rim, drawn once. */
let shadeMaterial: MeshBasicMaterial | null = null;
function contactShade(): MeshBasicMaterial {
  if (shadeMaterial !== null) return shadeMaterial;
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const g = canvas.getContext('2d');
  if (g === null) throw new Error('2D canvas unavailable');
  const fall = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  fall.addColorStop(0, 'rgba(0,0,0,1)');
  fall.addColorStop(0.45, 'rgba(0,0,0,0.6)');
  fall.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = fall;
  g.fillRect(0, 0, size, size);
  shadeMaterial = new MeshBasicMaterial({
    map: new CanvasTexture(canvas),
    color: '#000000',
    transparent: true,
    opacity: MALL_CONTACT_SHADE.opacity,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
  });
  return shadeMaterial;
}

const SHADE_PLANE = new PlaneGeometry(1, 1).rotateX(-Math.PI / 2);

interface Lifted {
  readonly parts: Part[];
  /** The part's footprint, metres along x and z. */
  readonly width: number;
  readonly depth: number;
}

/** The part's meshes with their transforms baked, moved so its footprint's middle is the origin. */
function liftPart(scene: Object3D, name: string): Lifted {
  const source = scene.getObjectByName(name);
  if (source === undefined) return { parts: [], width: 0, depth: 0 };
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
  return { parts, width: box.max.x - box.min.x, depth: box.max.z - box.min.z };
}

export function PieceInstances({
  piece,
}: {
  readonly piece: MallDressingPiece;
}): React.JSX.Element {
  const { scene } = useAssetGLTF(furnitureModelUrl(piece.asset, piece.level));
  const meshes = useMemo(() => {
    const matrix = new Matrix4();
    const turn = new Quaternion();
    const up = new Vector3(0, 1, 0);
    const position = new Vector3();
    const scale = new Vector3();
    const lifted = liftPart(scene, piece.part);
    const models = lifted.parts.map((part) => {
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
    if (!piece.shadow || lifted.parts.length === 0) return models;
    /* Furniture sits on a soft shade of its own footprint. */
    const shade = new InstancedMesh(SHADE_PLANE, contactShade(), piece.places.length);
    const spread = MALL_CONTACT_SHADE.spread;
    piece.places.forEach((place, i) => {
      turn.setFromAxisAngle(up, place.facing);
      position.set(place.x, place.y + MALL_CONTACT_SHADE.lift, place.z);
      scale.set(lifted.width * spread * place.scale, 1, lifted.depth * spread * place.scale);
      shade.setMatrixAt(i, matrix.compose(position, turn, scale));
    });
    shade.instanceMatrix.needsUpdate = true;
    shade.computeBoundingSphere();
    shade.renderOrder = 2;
    return [...models, shade];
  }, [scene, piece]);
  useEffect(
    () => () => {
      for (const mesh of meshes) {
        if (mesh.geometry !== SHADE_PLANE) mesh.geometry.dispose();
        mesh.dispose();
      }
    },
    [meshes],
  );
  return (
    <group>
      {meshes.map((mesh) => (
        <primitive key={mesh.uuid} object={mesh} ref={stillCaster} />
      ))}
    </group>
  );
}

export function MallDressing(): React.JSX.Element {
  const pieces = useMemo(() => [...MALL_DRESSING, ...shopDressing()], []);
  return (
    <>
      {pieces.map((piece, i) => (
        <ModelBoundary key={`${piece.asset}:${piece.part}:${String(i)}`} name={piece.asset}>
          <PieceInstances piece={piece} />
        </ModelBoundary>
      ))}
    </>
  );
}
