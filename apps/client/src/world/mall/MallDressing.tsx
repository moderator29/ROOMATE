/**
 * The mall's real models (`MALL_DRESSING`): each approved gallery piece is
 * loaded once, the named part is lifted out of its file with its own
 * transforms baked in, stood on its footprint's middle, and drawn as one
 * batch per material for every place it stands. Twenty-four tables
 * and ninety-six chairs are two draw calls, less the ones out of view, with the model's own CC0 maps.
 *
 * Loaded only when the mall is mounted, behind its own Suspense, so the rest
 * of the mall never waits on a chair. The shops' own models (`shopDressing.ts`)
 * are drawn the same way, and so are the film streets' café terraces
 * (`world/frontage/Frontage.tsx`).
 */

import { useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import { ModelBoundary } from '../../scene/ModelBoundary.tsx';
import {
  BatchedMesh,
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
import { cutModel } from './cutModel.ts';
import {
  MALL_CONTACT_SHADE,
  MALL_DRESSING,
  MODEL_CUTS,
  furnitureModelUrl,
  type MallDressingPiece,
} from '@roomate/content';
import { useAssetGLTF } from '../../perf/gltfLoaders.ts';
import { useReleased } from '../landscape/useReleased.ts';
import { shopDressing } from './shopDressing.ts';
import { stillCaster } from '../../render/stillCasters.ts';

interface Part {
  readonly geometry: BufferGeometry;
  readonly material: Material;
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

/** How much further off a piece keeps the level it has, metres, so an edge never flickers. */
const SWAP_SLACK_M = 1;

interface Lifted {
  readonly parts: Part[];
  /** The part's footprint, metres along x and z. */
  readonly width: number;
  readonly depth: number;
}

/** The part's meshes with their transforms baked, moved so its footprint's middle is the origin. */
function liftPart(scene: Object3D, name: string, scale: number): Lifted {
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
  const cut = MODEL_CUTS[name];
  source.traverse((child) => {
    if (!(child instanceof Mesh)) return;
    /* A glTF primitive is one mesh with one material. */
    const material = child.material as Material;
    const geometry = (child.geometry as BufferGeometry).clone();
    geometry.applyMatrix4(child.matrixWorld);
    geometry.applyMatrix4(pivot);
    if (cut !== undefined) cutModel(geometry, cut, scale);
    parts.push({ geometry, material });
  });
  return { parts, width: box.max.x - box.min.x, depth: box.max.z - box.min.z };
}

export function PieceInstances({
  piece,
}: {
  readonly piece: MallDressingPiece;
}): React.JSX.Element {
  const { further } = piece;
  const { scene } = useAssetGLTF(furnitureModelUrl(piece.asset, piece.level));
  const { scene: plainScene } = useAssetGLTF(
    furnitureModelUrl(piece.asset, further?.level ?? piece.level),
  );
  const { meshes, shapes } = useMemo(() => {
    const matrix = new Matrix4();
    const turn = new Quaternion();
    const up = new Vector3(0, 1, 0);
    const position = new Vector3();
    const scale = new Vector3();
    /* One size for all of a piece's places, so its seat comes down to the same height at each. */
    const size = piece.places[0]?.scale ?? 1;
    const lifted = liftPart(scene, piece.part, size);
    const plain = further === undefined ? [] : liftPart(plainScene, piece.part, size).parts;
    /* The two levels of each part, by its place in `meshes`: beside the camera, and further off. */
    const shapes: { readonly near: number; readonly far: number }[] = [];
    const models = lifted.parts.map((part, i) => {
      /* A batch, so a table behind the camera is not drawn with the one in front of it. */
      const { geometry } = part;
      const lighter = plain[i]?.geometry;
      const mesh = new BatchedMesh(
        piece.places.length,
        geometry.getAttribute('position').count + (lighter?.getAttribute('position').count ?? 0),
        (geometry.index?.count ?? 0) + (lighter?.index?.count ?? 0),
        part.material,
      );
      const shape = mesh.addGeometry(geometry);
      shapes.push({ near: shape, far: lighter === undefined ? shape : mesh.addGeometry(lighter) });
      piece.places.forEach((place) => {
        turn.setFromAxisAngle(up, place.facing);
        position.set(place.x, place.y, place.z);
        scale.setScalar(place.scale);
        mesh.setMatrixAt(mesh.addInstance(shape), matrix.compose(position, turn, scale));
      });
      geometry.dispose();
      lighter?.dispose();
      mesh.computeBoundingSphere();
      mesh.castShadow = piece.shadow;
      mesh.receiveShadow = true;
      return mesh;
    });
    if (!piece.shadow || lifted.parts.length === 0) return { meshes: models, shapes };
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
    return { meshes: [...models, shade], shapes };
  }, [scene, plainScene, piece, further]);
  useReleased(meshes, (gone) => {
    for (const mesh of gone) mesh.dispose();
  });
  useFrame(({ camera }) => {
    if (further === undefined) return;
    shapes.forEach(({ near, far }, i) => {
      const mesh = meshes[i];
      if (!(mesh instanceof BatchedMesh) || near === far) return;
      piece.places.forEach(({ x, y, z }, id) => {
        const { position } = camera;
        const away = Math.hypot(x - position.x, y - position.y, z - position.z);
        const was = mesh.getGeometryIdAt(id);
        const now = away < further.fromM + (was === near ? SWAP_SLACK_M : 0) ? near : far;
        if (now !== was) mesh.setGeometryIdAt(id, now);
      });
    });
  });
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
