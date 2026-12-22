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

import { useEffect, useMemo, useRef } from 'react';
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
import {
  MALL_CONTACT_SHADE,
  MALL_DRESSING,
  furnitureModelUrl,
  type MallDressingPiece,
} from '@roomate/content';
import { useAssetGLTF } from '../../perf/gltfLoaders.ts';
import { useReleased } from '../landscape/useReleased.ts';
import { MALL_TILES } from './mallTiles.ts';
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
    /* A glTF primitive is one mesh with one material. */
    const material = child.material as Material;
    const geometry = (child.geometry as BufferGeometry).clone();
    geometry.applyMatrix4(child.matrixWorld);
    geometry.applyMatrix4(pivot);
    parts.push({ geometry, material });
  });
  return { parts, width: box.max.x - box.min.x, depth: box.max.z - box.min.z };
}

/** Which of a piece's places are drawn: those this far from the player, metres, `from` up to `to`. */
interface Band {
  readonly from: number;
  readonly to: number;
  readonly viewerRef: { readonly current: { readonly x: number; readonly z: number } };
}

export function PieceInstances({
  piece,
  casts = piece.shadow,
  band,
}: {
  readonly piece: MallDressingPiece;
  /** Whether it is drawn into the sun's map as well. It has its shade on the floor either way. */
  readonly casts?: boolean;
  readonly band?: Band;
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
      /* A batch, so a table behind the camera is not drawn with the one in front of it. */
      const { geometry } = part;
      const mesh = new BatchedMesh(
        piece.places.length,
        geometry.getAttribute('position').count,
        geometry.index?.count ?? 0,
        part.material,
      );
      const shape = mesh.addGeometry(geometry);
      piece.places.forEach((place) => {
        turn.setFromAxisAngle(up, place.facing);
        position.set(place.x, place.y, place.z);
        scale.set(place.scale, place.scale * (place.rise ?? 1), place.scale);
        mesh.setMatrixAt(mesh.addInstance(shape), matrix.compose(position, turn, scale));
      });
      geometry.dispose();
      mesh.computeBoundingSphere();
      mesh.castShadow = casts;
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
  }, [scene, piece, casts]);
  useReleased(meshes, (gone) => {
    for (const mesh of gone) mesh.dispose();
  });
  const shown = useRef<boolean[]>([]);
  useEffect(() => {
    shown.current = [];
  }, [meshes]);
  useFrame(() => {
    if (band === undefined) return;
    const { x, z } = band.viewerRef.current;
    piece.places.forEach((place, i) => {
      const was = shown.current[i];
      /* A step wider than it opened, so nothing standing on the line flickers. */
      const slack = was === true ? MALL_TILES.bandSlackM : 0;
      const away = Math.hypot(place.x - x, place.z - z);
      const now = away >= band.from - slack && away < band.to + slack;
      if (now === was) return;
      shown.current[i] = now;
      for (const mesh of meshes) if (mesh instanceof BatchedMesh) mesh.setVisibleAt(i, now);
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

/**
 * Furniture in the game: the half model beside him, the far one down the
 * hall, and past `goneM` a chair is a few pixels under whoever sits on it.
 */
function NearAndFar({
  piece,
  viewerRef,
}: {
  readonly piece: MallDressingPiece;
  readonly viewerRef: Band['viewerRef'];
}): React.JSX.Element {
  const { nearM, goneM } = MALL_TILES;
  const near = useMemo(() => ({ from: -1, to: nearM, viewerRef }), [nearM, viewerRef]);
  const far = useMemo(() => ({ from: nearM, to: goneM, viewerRef }), [nearM, goneM, viewerRef]);
  /* Its shade on the floor is the near one's, wherever it stands. */
  const light = useMemo(() => ({ ...piece, level: 2 as const, shadow: false }), [piece]);
  return (
    <>
      <PieceInstances piece={piece} casts={false} band={near} />
      <PieceInstances piece={light} band={far} />
    </>
  );
}

interface MallDressingProps {
  /** Stand only the furniture between these heights: the floor a player is on (the game). */
  readonly between?: readonly [number, number] | undefined;
  /** Where the player is, when `between` is given. */
  readonly viewerRef: Band['viewerRef'];
}

export function MallDressing({ between, viewerRef }: MallDressingProps): React.JSX.Element {
  const pieces = useMemo(() => {
    const all = [...MALL_DRESSING, ...shopDressing()];
    if (between === undefined) return all;
    return all
      .map((piece) => ({
        ...piece,
        places: piece.places.filter((place) => place.y >= between[0] && place.y < between[1]),
      }))
      .filter((piece) => piece.places.length > 0);
  }, [between]);
  return (
    <>
      {pieces.map((piece, i) => (
        <ModelBoundary key={`${piece.asset}:${piece.part}:${String(i)}`} name={piece.asset}>
          {between !== undefined && piece.shadow ? (
            <NearAndFar piece={piece} viewerRef={viewerRef} />
          ) : (
            <PieceInstances piece={piece} />
          )}
        </ModelBoundary>
      ))}
    </>
  );
}
