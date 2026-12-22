/**
 * A garment lifted off one of the cast (`tools/garments`), worn by somebody
 * else: real cloth with its own seams, buttons and weave, on the wearer's own
 * skeleton.
 *
 * The file holds the cloth as it sat on the raccoon it came from. Here it is
 * carried onto the wearer joint by joint (`liftedFit.ts`), hung beside his
 * body on his skeleton, and the part of his body the cloth covers stops
 * being drawn, so nothing pokes through and nothing is drawn twice. His
 * model is not changed: the cover is a second list of triangles over the
 * same vertices, and taking the garment off puts the first list back.
 *
 * The cloth is drawn with the wearer's own material and the garment's colour
 * map, so it is the same one character program as every raccoon: a garment
 * adds a draw, never a shader.
 */

import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import {
  BufferAttribute,
  BufferGeometry,
  Matrix4,
  MeshStandardMaterial,
  SkinnedMesh,
  Vector3,
  type Material,
  type Object3D,
  type Texture,
} from 'three';
import {
  BARE_FEET,
  LIFTED_MODELS,
  LIFTED_OUTER,
  WORN_MODELS,
  liftedFits,
  meshPart,
  type CharacterId,
} from '@roomate/content';
import {
  carry,
  covered,
  fitted,
  openEdges,
  capsOf,
  under,
  withoutCaps,
  type ClothSurface,
  type FitSkeleton,
  type SkinnedSurface,
} from './liftedFit.ts';
import { mendSkin } from './tailWeights.ts';

function isSkinned(object: Object3D): object is SkinnedMesh {
  return (object as Partial<SkinnedMesh>).isSkinnedMesh === true;
}

/** The skinned mesh with the most vertices under a root. */
function largestSkinned(root: Object3D, garments: boolean): SkinnedMesh | null {
  let best: SkinnedMesh | null = null;
  root.traverse((child) => {
    if (!isSkinned(child) || child.name.startsWith('garment-') !== garments) return;
    const count = child.geometry.getAttribute('position').count;
    if (best === null || count > best.geometry.getAttribute('position').count) best = child;
  });
  return best;
}

/** His body: never the face or a garment already on him. */
function bodyOf(root: Object3D): SkinnedMesh | null {
  return largestSkinned(root, false);
}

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

const jointName = (name: string): string => name.replace(/^mixamorig:?/, '');

/** Each joint where it stands at bind, in the mesh's own space (see `SkinnedGarment.sourceOf`). */
function skeletonOf(mesh: SkinnedMesh): FitSkeleton {
  const unbind = new Matrix4().copy(mesh.bindMatrix).invert();
  const inverse = new Matrix4();
  const at = new Vector3();
  const jointPosition = new Float32Array(mesh.skeleton.boneInverses.length * 3);
  mesh.skeleton.boneInverses.forEach((boneInverse, joint) => {
    inverse.copy(boneInverse).invert().premultiply(unbind);
    at.setFromMatrixPosition(inverse).toArray(jointPosition, joint * 3);
  });
  return { joints: mesh.skeleton.bones.map((bone) => jointName(bone.name)), jointPosition };
}

/* ------------------------------------------------------------------ */
/* The cover: which of a body's triangles are drawn while he is dressed */
/* ------------------------------------------------------------------ */

interface Dressed {
  /** His geometry as the model has it. */
  readonly whole: BufferGeometry;
  /** What each garment on him hides: one entry a triangle. */
  readonly hides: Map<string, Uint8Array>;
  /** The geometry drawn now, when it is not `whole`. */
  view: BufferGeometry | null;
  /** The garments on him, by item: each one's mesh and fit. */
  readonly cloths: Map<string, { readonly mesh: SkinnedMesh; readonly fit: Fit }>;
}

const DRESSED = new WeakMap<SkinnedMesh, Dressed>();

/** Draw the body without whatever his garments hide, over the same vertices. */
function redrawBody(body: SkinnedMesh, state: Dressed): void {
  state.view?.dispose();
  state.view = null;
  if (state.hides.size === 0) {
    body.geometry = state.whole;
    DRESSED.delete(body);
    return;
  }
  const index = state.whole.getIndex();
  if (index === null) return;
  const kept: number[] = [];
  const masks = [...state.hides.values()];
  for (let t = 0; t < index.count / 3; t += 1) {
    if (masks.some((mask) => mask[t] === 1)) continue;
    kept.push(index.getX(t * 3), index.getX(t * 3 + 1), index.getX(t * 3 + 2));
  }
  /* The same attributes, so no vertex is copied or uploaded twice. */
  const view = new BufferGeometry();
  for (const [name, attribute] of Object.entries(state.whole.attributes))
    view.setAttribute(name, attribute);
  view.setIndex(kept);
  view.boundingBox = state.whole.boundingBox;
  view.boundingSphere = state.whole.boundingSphere;
  state.view = view;
  body.geometry = view;
}

/** What an outer garment hides of an inner one, by the two fits: worked out once a pair. */
const UNDER = new Map<string, Uint8Array>();

/**
 * A jacket over a shirt: the shirt is drawn whole under it and the picture's
 * depth sorts the two, so the lapel's line across the shirt is clean. Only
 * what of the shirt would come through the jacket is left out (`under`).
 * Each inner garment is drawn from its own vertices with those triangles
 * left out; the caps that close its cuffs are always kept.
 */
function relayer(state: Dressed): void {
  const outers = [...state.cloths].filter(([itemId]) => LIFTED_OUTER.has(itemId));
  for (const [itemId, inner] of state.cloths) {
    const whole = inner.fit.geometry;
    if (inner.mesh.geometry !== whole) inner.mesh.geometry.dispose();
    inner.mesh.geometry = whole;
    const index = whole.getIndex();
    if (LIFTED_OUTER.has(itemId) || outers.length === 0 || index === null) continue;
    const masks = outers.map(([outerId, outer]) => {
      const key = `${whole.uuid}<${outer.fit.geometry.uuid}:${outerId}`;
      let mask = UNDER.get(key);
      if (mask === undefined) {
        const over = outer.fit.cloth;
        mask = under(inner.fit.cloth, over, openEdges(over.position, over.index));
        UNDER.set(key, mask);
      }
      return mask;
    });
    /* Its caps are not cloth another garment lies on: they are kept as they are. */
    const solid = inner.fit.cloth.index;
    const kept: number[] = Array.from(inner.fit.caps);
    for (let t = 0; t < solid.length / 3; t += 1) {
      if (masks.some((mask) => mask[t] === 1)) continue;
      kept.push(solid[t * 3] ?? 0, solid[t * 3 + 1] ?? 0, solid[t * 3 + 2] ?? 0);
    }
    const view = new BufferGeometry();
    for (const [name, attribute] of Object.entries(whole.attributes))
      view.setAttribute(name, attribute);
    view.setIndex(kept);
    view.boundingSphere = whole.boundingSphere;
    inner.mesh.geometry = view;
  }
}

function hide(
  body: SkinnedMesh,
  itemId: string,
  mask: Uint8Array,
  cloth: { readonly mesh: SkinnedMesh; readonly fit: Fit },
): void {
  let state = DRESSED.get(body);
  if (state === undefined) {
    state = { whole: body.geometry, hides: new Map(), view: null, cloths: new Map() };
    DRESSED.set(body, state);
  }
  state.hides.set(itemId, mask);
  state.cloths.set(itemId, cloth);
  relayer(state);
  redrawBody(body, state);
}

function unhide(body: SkinnedMesh, itemId: string): void {
  const state = DRESSED.get(body);
  if (state === undefined || !state.hides.delete(itemId)) return;
  const gone = state.cloths.get(itemId);
  if (gone !== undefined && gone.mesh.geometry !== gone.fit.geometry) gone.mesh.geometry.dispose();
  state.cloths.delete(itemId);
  relayer(state);
  redrawBody(body, state);
}

/** His geometry as the model has it, dressed or not. */
function wholeOf(body: SkinnedMesh): BufferGeometry {
  return DRESSED.get(body)?.whole ?? body.geometry;
}

/* ------------------------------------------------------------------ */
/* The fit: one garment on one model, worked out once                   */
/* ------------------------------------------------------------------ */

interface Fit {
  readonly geometry: BufferGeometry;
  readonly hides: Uint8Array;
  /** The fitted cloth as numbers, for laying another garment over it. */
  readonly cloth: SkinnedSurface & ClothSurface;
  /** The triangles that close its hems and cuffs, which are not in `cloth`. */
  readonly caps: Uint32Array;
}

/** By the wearer's geometry and the garment: every clone of one raccoon shares a fit. */
const FITS = new Map<string, Fit | null>();

function fitFor(
  body: SkinnedMesh,
  cloth: SkinnedMesh,
  itemId: string,
  characterId: CharacterId,
): Fit | null {
  const whole = wholeOf(body);
  const key = `${whole.uuid}:${itemId}`;
  const known = FITS.get(key);
  if (known !== undefined) return known;
  const made = fit(body, whole, cloth, itemId === BARE_FEET ? characterId : null);
  FITS.set(key, made);
  return made;
}

/**
 * `shoesOf` is set for bare feet: nothing of the wearer is under them, and
 * what is left out instead is his model's own shoes.
 */
function fit(
  body: SkinnedMesh,
  whole: BufferGeometry,
  cloth: SkinnedMesh,
  shoesOf: CharacterId | null,
): Fit | null {
  const bodyIndex = whole.getIndex();
  const clothIndex = cloth.geometry.getIndex();
  const uv = cloth.geometry.getAttribute('uv');
  if (bodyIndex === null || clothIndex === null) return null;
  const from = skeletonOf(cloth);
  const to = skeletonOf(body);
  const skinIndex = plain(cloth.geometry.getAttribute('skinIndex'));
  const skinWeight = plain(cloth.geometry.getAttribute('skinWeight'));
  const { position, normal } = fitted(
    {
      position: plain(cloth.geometry.getAttribute('position')),
      normal: plain(cloth.geometry.getAttribute('normal')),
      skinIndex,
      skinWeight,
    },
    carry(from, to),
  );
  /* The cloth's joints by the wearer's numbering: the same names, in his order. */
  const renumber = from.joints.map((name) => Math.max(0, to.joints.indexOf(name)));
  const joints = new Uint16Array(skinIndex.length);
  for (let i = 0; i < skinIndex.length; i += 1) joints[i] = renumber[skinIndex[i] ?? 0] ?? 0;

  const uvs = plain(uv);
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(position, 3));
  geometry.setAttribute('normal', new BufferAttribute(normal, 3));
  geometry.setAttribute('uv', new BufferAttribute(uvs, 2));
  geometry.setAttribute('skinIndex', new BufferAttribute(joints, 4));
  geometry.setAttribute('skinWeight', new BufferAttribute(skinWeight, 4));
  const index = Uint32Array.from(clothIndex.array);
  geometry.setIndex(new BufferAttribute(index, 1));
  geometry.computeBoundingSphere();

  const solid = withoutCaps(index, uvs);
  const caps = capsOf(index, uvs);
  const fittedCloth = {
    position,
    index: solid,
    skinIndex: joints,
    skinWeight,
    joints: to.joints,
    jointPosition: to.jointPosition,
  };
  if (shoesOf !== null) {
    const shoes = meshPart(shoesOf, 'shoes');
    /* A list made for another model would leave the wrong triangles out. */
    if (shoes === undefined || shoes.length !== bodyIndex.count / 3) return null;
    return { geometry, hides: shoes, cloth: fittedCloth, caps };
  }
  const hides = covered(
    {
      position: plain(whole.getAttribute('position')),
      index: bodyIndex.array,
      skinIndex: plain(whole.getAttribute('skinIndex')),
      skinWeight: plain(whole.getAttribute('skinWeight')),
      joints: to.joints,
      jointPosition: to.jointPosition,
    },
    fittedCloth,
    openEdges(position, solid),
  );
  return { geometry, hides, cloth: fittedCloth, caps };
}

/* ------------------------------------------------------------------ */
/* The cloth's material: the wearer's own, with the garment's colours   */
/* ------------------------------------------------------------------ */

const CLOTH = new WeakMap<Material, Map<string, MeshStandardMaterial>>();

/**
 * The wearer's material with the garment's colour map. The same hooks and
 * the same program key, so it compiles to the program his body already
 * uses, and what tunes his material later (the room's light) is read here
 * too each time he is dressed.
 */
function clothMaterial(body: SkinnedMesh, itemId: string, map: Texture | null): Material {
  const worn: Material | Material[] = body.material;
  const base = Array.isArray(worn) ? worn[0] : worn;
  if (!(base instanceof MeshStandardMaterial)) return base ?? new MeshStandardMaterial();
  let made = CLOTH.get(base);
  if (made === undefined) {
    made = new Map();
    CLOTH.set(base, made);
  }
  let material = made.get(itemId);
  if (material === undefined) {
    material = base.clone();
    material.name = `garment-${itemId}`;
    material.map = map;
    made.set(itemId, material);
  }
  material.onBeforeCompile = (shader, renderer) => {
    base.onBeforeCompile(shader, renderer);
  };
  material.customProgramCacheKey = () => base.customProgramCacheKey();
  material.envMap = base.envMap;
  material.envMapIntensity = base.envMapIntensity;
  return material;
}

/** How many lifted garments are on a raccoon now: the dev sheet waits for it before a picture. */
let onNow = 0;
export function liftedOnNow(): number {
  return onNow;
}

/**
 * Where the garment's file is, or undefined when the item is not a lifted
 * garment. Read from the lifted registry, and from the shop's own once a row
 * has been released into it, and only for a file in the garments folder: any
 * other worn model is a rigid thing on a bone and is not drawn this way.
 */
export function liftedModel(itemId: string): string | undefined {
  const model = LIFTED_MODELS[itemId]?.model ?? WORN_MODELS[itemId]?.model;
  return model?.startsWith('/assets/garments/') === true ? model : undefined;
}

export interface LiftedGarmentProps {
  readonly itemId: string;
  /** The garment's file under the public assets. */
  readonly model: string;
  /** The character's own group; his skinned body is found inside it. */
  readonly root: Object3D;
  /** Who is wearing it: bare feet need the list of his own shoes. */
  readonly characterId: CharacterId;
}

interface Placed {
  readonly mesh: SkinnedMesh;
  readonly body: SkinnedMesh;
}

function Lifted({ itemId, model, root, characterId }: LiftedGarmentProps): null {
  const gltf = useGLTF(model);
  const placed = useRef<Placed | null>(null);
  const since = useRef(1);
  const invalidate = useThree((state) => state.invalidate);

  /* A stage that draws on demand has stopped by the time the cloth's file lands: ask for a frame. */
  useEffect(() => {
    invalidate();
  }, [invalidate, gltf]);

  useFrame((_, delta) => {
    /* Dressed, the tree is walked twice a second: only a swapped model moves the body. */
    since.current += delta;
    if (placed.current !== null && placed.current.body.parent !== null && since.current < 0.5)
      return;
    since.current = 0;
    const body = bodyOf(root);
    if (placed.current !== null && placed.current.body === body) return;
    if (placed.current !== null) {
      placed.current.mesh.removeFromParent();
      unhide(placed.current.body, itemId);
      placed.current = null;
      onNow -= 1;
    }
    if (body === null || body.parent === null) return;
    const cloth = largestSkinned(gltf.scene, true);
    if (cloth === null) return;
    const made = fitFor(body, cloth, itemId, characterId);
    if (made === null) return;
    const clothMap: unknown = (cloth.material as Partial<MeshStandardMaterial>).map ?? null;
    const mesh = new SkinnedMesh(
      made.geometry,
      clothMaterial(body, itemId, clothMap as Texture | null),
    );
    mesh.name = `garment-${itemId}`;
    mesh.castShadow = body.castShadow;
    mesh.receiveShadow = body.receiveShadow;
    mesh.frustumCulled = false;
    mesh.position.copy(body.position);
    mesh.quaternion.copy(body.quaternion);
    mesh.scale.copy(body.scale);
    body.parent.add(mesh);
    mesh.bind(body.skeleton, body.bindMatrix);
    /*
     * The rig gave part of a collar to the head and neck; bodies' mend hands
     * it to the chest, once per geometry. Cloth is told how tall its wearer is.
     */
    const whole = wholeOf(body);
    whole.computeBoundingBox();
    const box = whole.boundingBox;
    if (box !== null) mendSkin(mesh, 'cloth', box.max.y - box.min.y);
    hide(body, itemId, made.hides, { mesh, fit: made });
    placed.current = { mesh, body };
    onNow += 1;
    invalidate();
  });

  useEffect(
    () => () => {
      const now = placed.current;
      if (now === null) return;
      now.mesh.removeFromParent();
      unhide(now.body, itemId);
      placed.current = null;
      onNow -= 1;
    },
    [itemId],
  );
  return null;
}

/**
 * The outer garment every dressed raccoon on the page wears over his top.
 *
 * Dev scaffolding, set by the garment sheet: an outfit has one `body` slot
 * today, so a jacket and the shirt under it cannot both be in it. When the
 * catalogue has an outer slot (asked of commerce), the jacket arrives through
 * `WornItems` like anything else and this goes.
 */
let wornOver: string | null = null;
export function wearOver(itemId: string | null): void {
  wornOver = itemId;
}

/** One lifted garment on a raccoon, and over it the outer one where a top is worn under a jacket. */
export function LiftedGarment(props: LiftedGarmentProps): React.JSX.Element {
  const over =
    wornOver !== null &&
    wornOver !== props.itemId &&
    props.itemId !== BARE_FEET &&
    LIFTED_MODELS[props.itemId]?.slots[0] === 'body' &&
    liftedFits(wornOver, props.characterId)
      ? LIFTED_MODELS[wornOver]?.model
      : undefined;
  return (
    <>
      <Lifted {...props} />
      {over === undefined || wornOver === null ? null : (
        <Lifted {...props} itemId={wornOver} model={over} />
      )}
    </>
  );
}
