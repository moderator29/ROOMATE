/**
 * A top drawn as cloth on the raccoon's own skeleton (`skinnedGarment.ts`).
 *
 * The model arrives behind a Suspense boundary, so this looks for his
 * skinned body until it is there, asks the cut worker for the garment once
 * (`garmentCutQueue.ts`), and hangs it beside the body on the same skeleton
 * when it comes back. Cuts are held per body and cut, and coloured
 * geometry per colourway, so two raccoons wearing the same model and top
 * share both.
 */

import { throwsShadow } from './sunBody.ts';
import { handNameOf } from './handheld/pawJoints.ts';
import { useEffect, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import {
  BufferAttribute,
  BufferGeometry,
  Color,
  Matrix4,
  type MeshStandardMaterial,
  SkinnedMesh,
  Vector3,
  type Object3D,
} from 'three';
import { fabricFor, garmentFor, SKINNED_CUTS, type GarmentCut } from '@roomate/content';
import { fabricVertexColours } from './fabric.ts';
import type { SkinnedGarmentArrays, SkinSource } from './skinnedGarment.ts';
import { requestCut } from './garmentCutQueue.ts';

const CUTS = new Map<string, Promise<SkinnedGarmentArrays | null>>();
const DRESSED = new Map<string, Promise<BufferGeometry | null>>();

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

/** Read through an attribute, so quantised or normalised data arrives as plain numbers. */
function plain(attribute: {
  count: number;
  itemSize: number;
  getComponent: (i: number, k: number) => number;
}): Float32Array {
  const out = new Float32Array(attribute.count * attribute.itemSize);
  for (let i = 0; i < attribute.count; i += 1) {
    for (let k = 0; k < attribute.itemSize; k += 1)
      out[i * attribute.itemSize + k] = attribute.getComponent(i, k);
  }
  return out;
}

/** What the cut needs to know about his body, as plain arrays a worker can take. */
function sourceOf(body: SkinnedMesh): SkinSource | null {
  const geometry = body.geometry;
  const index = geometry.getIndex();
  const skinIndex = geometry.getAttribute('skinIndex');
  const skinWeight = geometry.getAttribute('skinWeight');
  if (index === null || skinIndex === undefined || skinWeight === undefined) return null;
  /*
   * Each joint where it stands in the body's own (geometry) space at bind.
   *
   * Three draws a skinned point at bone world x inverse bind x bind matrix
   * x the point (the mesh's own world transform cancels out against
   * `bindMatrixInverse`, which in the attached mode is the inverse of the
   * mesh's world matrix each frame, not of the bind matrix). So a joint sits
   * at the inverse bind matrix's inverse taken back through the bind matrix.
   */
  const unbind = new Matrix4().copy(body.bindMatrix).invert();
  const jointPosition = new Float32Array(body.skeleton.boneInverses.length * 3);
  body.skeleton.boneInverses.forEach((boneInverse, joint) => {
    inverse.copy(boneInverse).invert().premultiply(unbind);
    at.setFromMatrixPosition(inverse).toArray(jointPosition, joint * 3);
  });
  return {
    position: plain(geometry.getAttribute('position')),
    skinIndex: plain(skinIndex),
    skinWeight: plain(skinWeight),
    index: Uint32Array.from(index.array),
    joints: body.skeleton.bones.map((bone) => handNameOf(bone.name).replace(/^mixamorig:?/, '')),
    jointPosition,
  };
}

function cutFor(body: SkinnedMesh, cut: GarmentCut): Promise<SkinnedGarmentArrays | null> {
  const key = `${body.geometry.uuid}:${cut}`;
  const known = CUTS.get(key);
  if (known !== undefined) return known;
  const spec = SKINNED_CUTS[cut];
  const source = sourceOf(body);
  const made =
    spec === undefined || source === null ? Promise.resolve(null) : requestCut(source, spec);
  CUTS.set(key, made);
  return made;
}

/** The cut in its colours: the body of the garment in one, the collar, cuffs and hem in the trim. */
function dressed(arrays: SkinnedGarmentArrays, main: string, trim: string): BufferGeometry {
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(arrays.position, 3));
  geometry.setAttribute('normal', new BufferAttribute(arrays.normal, 3));
  geometry.setAttribute('skinIndex', new BufferAttribute(arrays.skinIndex, 4));
  geometry.setAttribute('skinWeight', new BufferAttribute(arrays.skinWeight, 4));
  const mainColour = new Color(main);
  const trimColour = new Color(trim);
  const colour = new Float32Array(arrays.trim.length * 3);
  for (let i = 0; i < arrays.trim.length; i += 1) {
    const c = (arrays.trim[i] ?? 0) > 0.5 ? trimColour : mainColour;
    colour[i * 3] = c.r;
    colour[i * 3 + 1] = c.g;
    colour[i * 3 + 2] = c.b;
  }
  geometry.setAttribute('color', new BufferAttribute(colour, 3));
  geometry.setIndex(new BufferAttribute(arrays.index, 1));
  geometry.computeBoundingSphere();
  return geometry;
}

function geometryFor(
  body: SkinnedMesh,
  cut: GarmentCut,
  main: string,
  trim: string,
): Promise<BufferGeometry | null> {
  const key = `${body.geometry.uuid}:${cut}:${main}:${trim}`;
  const known = DRESSED.get(key);
  if (known !== undefined) return known;
  const made = cutFor(body, cut).then((arrays) =>
    arrays === null ? null : dressed(arrays, main, trim),
  );
  DRESSED.set(key, made);
  return made;
}

export interface SkinnedGarmentProps {
  readonly itemId: string;
  /** The character's own group; his skinned body is found inside it. */
  readonly root: Object3D;
}

interface Placed {
  readonly mesh: SkinnedMesh;
  readonly body: SkinnedMesh;
  readonly material: MeshStandardMaterial;
}

export function SkinnedGarment({ itemId, root }: SkinnedGarmentProps): null {
  const placed = useRef<Placed | null>(null);
  /* The body a cut has been asked for, and the geometry once it is back. */
  const asked = useRef<SkinnedMesh | null>(null);
  const ready = useRef<{ body: SkinnedMesh; geometry: BufferGeometry } | null>(null);
  const since = useRef(0);
  const garment = garmentFor(itemId);
  const spec = garment === undefined ? undefined : SKINNED_CUTS[garment.cut];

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
    if (asked.current !== body) {
      asked.current = body;
      ready.current = null;
      void geometryFor(body, garment.cut, garment.colour, garment.trim).then((geometry) => {
        if (geometry !== null && asked.current === body) ready.current = { body, geometry };
      });
      return;
    }
    const got = ready.current;
    if (got === null || got.body !== body) return;
    const material = fabricVertexColours(fabricFor(itemId, garment.cut));
    const mesh = new SkinnedMesh(got.geometry, material);
    mesh.name = `garment-${itemId}`;
    throwsShadow(mesh);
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
      asked.current = null;
      ready.current = null;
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
