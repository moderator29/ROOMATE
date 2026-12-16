/**
 * A top drawn as cloth on the raccoon's own skeleton (`skinnedGarment.ts`).
 *
 * The model arrives behind a Suspense boundary, so this looks for his
 * skinned body each frame until it is there, cuts the garment from it once,
 * and hangs it beside the body on the same skeleton. Cut geometry is held
 * per body and cut, so two raccoons wearing the same model and top share it.
 */

import { useEffect, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import {
  BufferAttribute,
  BufferGeometry,
  Color,
  Matrix4,
  MeshStandardMaterial,
  SkinnedMesh,
  Vector3,
  type Object3D,
} from 'three';
import { garmentFor, SKINNED_CUTS, type GarmentCut } from '@roomate/content';
import { cutGarment } from './skinnedGarment.ts';

const CUT_CACHE = new Map<string, BufferGeometry | null>();

function isSkinned(object: Object3D): object is SkinnedMesh {
  return (object as Partial<SkinnedMesh>).isSkinnedMesh === true;
}

/** His body: the skinned mesh with the most vertices, which is never the face or a prop. */
function bodyOf(root: Object3D): SkinnedMesh | null {
  let best: SkinnedMesh | null = null;
  root.traverse((child) => {
    if (!isSkinned(child) || child.name.startsWith('garment-')) return;
    const count = child.geometry.getAttribute('position').count;
    if (best === null || count > best.geometry.getAttribute('position').count) best = child;
  });
  return best;
}

const at = new Vector3();
const inverse = new Matrix4();

function geometryFor(
  body: SkinnedMesh,
  cut: GarmentCut,
  main: string,
  trim: string,
): BufferGeometry | null {
  const key = `${body.geometry.uuid}:${cut}:${main}:${trim}`;
  const known = CUT_CACHE.get(key);
  if (known !== undefined) return known;
  const spec = SKINNED_CUTS[cut];
  const source = body.geometry;
  const index = source.getIndex();
  const skinIndex = source.getAttribute('skinIndex');
  const skinWeight = source.getAttribute('skinWeight');
  const position = source.getAttribute('position');
  if (spec === undefined || index === null || skinIndex === undefined || skinWeight === undefined) {
    CUT_CACHE.set(key, null);
    return null;
  }
  /* Read through the attributes so quantised or normalised data arrives as plain numbers. */
  const read = (attribute: {
    count: number;
    itemSize: number;
    getComponent: (i: number, k: number) => number;
  }): Float32Array => {
    const out = new Float32Array(attribute.count * attribute.itemSize);
    for (let i = 0; i < attribute.count; i += 1) {
      for (let k = 0; k < attribute.itemSize; k += 1)
        out[i * attribute.itemSize + k] = attribute.getComponent(i, k);
    }
    return out;
  };
  const bindInverse = body.bindMatrixInverse;
  const jointHeight = body.skeleton.boneInverses.map((boneInverse) => {
    inverse.copy(boneInverse).invert().premultiply(bindInverse);
    return at.setFromMatrixPosition(inverse).y;
  });
  const cutArrays = cutGarment(
    {
      position: read(position),
      skinIndex: read(skinIndex),
      skinWeight: read(skinWeight),
      index: index.array,
      joints: body.skeleton.bones.map((bone) => bone.name.replace(/^mixamorig:?/, '')),
      jointHeight,
    },
    spec,
  );
  if (cutArrays === null) {
    CUT_CACHE.set(key, null);
    return null;
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(cutArrays.position, 3));
  geometry.setAttribute('normal', new BufferAttribute(cutArrays.normal, 3));
  geometry.setAttribute('skinIndex', new BufferAttribute(cutArrays.skinIndex, 4));
  geometry.setAttribute('skinWeight', new BufferAttribute(cutArrays.skinWeight, 4));
  const mainColour = new Color(main);
  const trimColour = new Color(trim);
  const colour = new Float32Array(cutArrays.trim.length * 3);
  for (let i = 0; i < cutArrays.trim.length; i += 1) {
    const c = (cutArrays.trim[i] ?? 0) > 0.5 ? trimColour : mainColour;
    colour[i * 3] = c.r;
    colour[i * 3 + 1] = c.g;
    colour[i * 3 + 2] = c.b;
  }
  geometry.setAttribute('color', new BufferAttribute(colour, 3));
  geometry.setIndex(new BufferAttribute(cutArrays.index, 1));
  geometry.computeBoundingSphere();
  CUT_CACHE.set(key, geometry);
  return geometry;
}

export interface SkinnedGarmentProps {
  readonly itemId: string;
  /** The character's own group; his skinned body is found inside it. */
  readonly root: Object3D;
}

export function SkinnedGarment({ itemId, root }: SkinnedGarmentProps): null {
  const placed = useRef<{
    mesh: SkinnedMesh;
    body: SkinnedMesh;
    material: MeshStandardMaterial;
  } | null>(null);
  const garment = garmentFor(itemId);
  const spec = garment === undefined ? undefined : SKINNED_CUTS[garment.cut];

  const since = useRef(0);

  useFrame((_, delta) => {
    if (garment === undefined || spec === undefined) return;
    /*
     * Once he is dressed, the tree is walked twice a second, not every frame:
     * only a swapped model (a new build or look) moves the body.
     */
    since.current += delta;
    if (placed.current !== null && placed.current.body.parent !== null && since.current < 0.5)
      return;
    since.current = 0;
    const body = bodyOf(root);
    if (placed.current !== null && placed.current.body === body) return;
    if (placed.current !== null) {
      placed.current.mesh.removeFromParent();
      placed.current.material.dispose();
      placed.current = null;
    }
    if (body === null || body.parent === null) return;
    const geometry = geometryFor(body, garment.cut, garment.colour, garment.trim);
    if (geometry === null) return;
    const material = new MeshStandardMaterial({
      vertexColors: true,
      roughness: spec.roughness,
      metalness: 0,
    });
    const mesh = new SkinnedMesh(geometry, material);
    mesh.name = `garment-${itemId}`;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    mesh.position.copy(body.position);
    mesh.quaternion.copy(body.quaternion);
    mesh.scale.copy(body.scale);
    body.parent.add(mesh);
    mesh.bind(body.skeleton, body.bindMatrix);
    placed.current = { mesh, body, material };
  });

  useEffect(
    () => () => {
      const now = placed.current;
      if (now === null) return;
      now.mesh.removeFromParent();
      now.material.dispose();
      placed.current = null;
    },
    [],
  );
  return null;
}
