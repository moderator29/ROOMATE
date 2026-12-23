/**
 * Cheaper raccoons far away, with the same skeleton, clips and look.
 *
 * Every character model has two far levels written by the asset intake
 * (`docs/design/ASSET-INTAKE.md`): `lod/<id>.lod1.glb`, about 4,850
 * triangles with a 512 px KTX2 map, and `lod/<id>.lod2.glb`, about 2,450.
 * They carry no clips. Each is added to the raccoon's own cloned scene as a
 * sibling of his full mesh, bound to his own bones, so the mixer, the pose
 * layers and every gesture drive all of them at once; only the one for his
 * distance is shown. The approved model file is never touched: LOD0 is that
 * file.
 *
 * The far files are fetched only when a raccoon first stands far enough
 * away to want one, in company (`LOD_WORTH_FETCHING`), and nothing waits for
 * them: until they arrive he is drawn in full, so a raccoon never pops in or
 * waits on a download, and a flat with a few of them fetches nothing at all.
 *
 * Under a street's sun the lightest level also throws his shadow at every
 * distance (`render/shadowOnly.ts`), so there the files are fetched at once.
 */

import { handNameOf, jointMesh } from '../scene/handheld/pawJoints.ts';
import { useCallback, useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import {
  type Bone,
  type Material,
  type MeshStandardMaterial,
  type Object3D,
  type Texture,
  type WebGLRenderer,
  Skeleton,
  SkinnedMesh,
  Vector3,
} from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import {
  CHARACTER_LOD_BANDS,
  GATE_TIER,
  LOD_WORTH_FETCHING,
  lodLevelFor,
  type LodBands,
} from '@roomate/content';
import { ktx2LoaderFor } from './gltfLoaders.ts';
import { followFur } from '../scene/furLife.ts';
import { ownShadowWithin, SHADOW_ONLY_LAYER, takesShadowOnly } from '../render/shadowOnly.ts';
import { FAR_LEVEL } from '../scene/normaliseCharacter.ts';
import { bodyReady } from '../scene/bodyReady.ts';
import { mendWeights } from '../scene/tailWeights.ts';
import { perfStats } from './stats.ts';

/** The two far files for a model URL: `/a/b/boss.glb` becomes `/a/b/lod/boss.lod1.glb` and `.lod2.glb`. */
export function characterLodUrls(url: string): readonly [string, string] {
  const slash = url.lastIndexOf('/');
  const dir = url.slice(0, slash);
  const stem = url.slice(slash + 1).replace(/\.glb$/, '');
  return [`${dir}/lod/${stem}.lod1.glb`, `${dir}/lod/${stem}.lod2.glb`];
}

function skinnedIn(root: Object3D): SkinnedMesh[] {
  const out: SkinnedMesh[] = [];
  root.traverse((child) => {
    if ((child as SkinnedMesh).isSkinnedMesh === true) out.push(child as SkinnedMesh);
  });
  return out;
}

function bonesByName(root: Object3D): Map<string, Bone> {
  const out = new Map<string, Bone>();
  root.traverse((child) => {
    if ((child as Bone).isBone === true) out.set(child.name, child as Bone);
  });
  return out;
}

/**
 * The far meshes for one raccoon, made from the far files and bound to this
 * raccoon's bones. Each wears a copy of his own full mesh's material (so it
 * is lit, tuned and tinted exactly as he is) with the far file's smaller
 * map. Returns one list per level; a mesh whose bones cannot all be found
 * is left out, and the raccoon simply stays at full detail at that level.
 */
export function attachLods(scene: Object3D, far: readonly Object3D[]): SkinnedMesh[][] {
  const bones = bonesByName(scene);
  const full = skinnedIn(scene);
  return far.map((source, index) => {
    const level = index + 1;
    const made: SkinnedMesh[] = [];
    skinnedIn(source).forEach((lod, at) => {
      const base = full[at];
      const parent = base?.parent;
      if (base === undefined || parent === null || parent === undefined) return;
      const own = lod.skeleton.bones.map((bone) => bones.get(bone.name));
      if (own.some((bone) => bone === undefined)) return;
      const skeleton = new Skeleton(
        own as Bone[],
        lod.skeleton.boneInverses.map((inverse) => inverse.clone()),
      );
      mendWeights(lod);
      const mesh = new SkinnedMesh(lod.geometry, wearing(base.material, lod.material));
      mesh.name = `${base.name}-lod${level}`;
      mesh.position.copy(lod.position);
      mesh.quaternion.copy(lod.quaternion);
      mesh.scale.copy(lod.scale);
      mesh.bindMode = lod.bindMode;
      mesh.bind(skeleton, lod.bindMatrix.clone());
      /* His fingers, where the near mesh has them: a far paw left open would let go of its bottle. */
      if ([...bones.keys()].some((name) => handNameOf(name) !== name)) jointMesh(mesh);
      followFur(mesh, base.material);
      mesh.castShadow = base.castShadow;
      mesh.receiveShadow = base.receiveShadow;
      mesh.frustumCulled = base.frustumCulled;
      mesh.userData[FAR_LEVEL] = true;
      mesh.visible = false;
      parent.add(mesh);
      made.push(mesh);
    });
    return made;
  });
}

/**
 * Hands his shadow to the lightest level: a copy of each of its meshes that
 * only the sun sees, on the same bones, while the mesh it stands in for and
 * his other far levels cast nothing. His clothes keep their own shadows.
 * Null, with nothing changed, for somebody who throws none.
 */
export function castLight(
  full: readonly SkinnedMesh[],
  levels: readonly (readonly SkinnedMesh[])[],
): SkinnedMesh[] | null {
  const lightest = levels[levels.length - 1] ?? [];
  /* Paired by place, as `attachLods` pairs them. */
  const body = full.slice(0, lightest.length);
  if (body.length === 0 || !body.every((mesh) => mesh.castShadow)) return null;
  const made = lightest.map((lod) => {
    const mesh = new SkinnedMesh(lod.geometry, lod.material);
    mesh.name = `${lod.name}-shadow`;
    mesh.position.copy(lod.position);
    mesh.quaternion.copy(lod.quaternion);
    mesh.scale.copy(lod.scale);
    mesh.bindMode = lod.bindMode;
    mesh.bind(lod.skeleton, lod.bindMatrix);
    mesh.layers.set(SHADOW_ONLY_LAYER);
    mesh.castShadow = true;
    mesh.frustumCulled = lod.frustumCulled;
    mesh.userData[FAR_LEVEL] = true;
    lod.parent?.add(mesh);
    return mesh;
  });
  for (const mesh of [...body, ...levels.flat()]) mesh.castShadow = false;
  return made;
}

/** Stops everything on him throwing a shadow. Returns what did. */
export function throwNoShadow(scene: Object3D): Object3D[] {
  const thrown: Object3D[] = [];
  scene.traverse((child) => {
    if (child.castShadow) thrown.push(child);
  });
  for (const child of thrown) child.castShadow = false;
  return thrown;
}

function mapOf(material: Material | Material[]): Texture | null {
  const first = Array.isArray(material) ? material[0] : material;
  return (first as MeshStandardMaterial | undefined)?.map ?? null;
}

/** The full mesh's material, copied, with the far file's map in place of his own. */
function wearing(full: Material | Material[], far: Material | Material[]): Material {
  const source = Array.isArray(full) ? full[0] : full;
  const copy = (source ?? (Array.isArray(far) ? far[0] : far))?.clone();
  if (copy === undefined) throw new Error('A skinned mesh with no material.');
  const map = mapOf(far);
  const target = copy as MeshStandardMaterial;
  if (map !== null && target.map !== undefined) target.map = map;
  return copy;
}

const BANDS = CHARACTER_LOD_BANDS[GATE_TIER];
/** Frames between looks at somebody far off, who may have been given a coat since. */
const LOOK_AGAIN = 16;

/*
 * The frame the counts in `perfStats.characterLods` belong to. Keyed on the
 * renderer's own frame number, which does not move while frame callbacks
 * run, so it does not matter which raccoon counts first.
 */
let countedFrame = -1;
/** How many there were in the last whole frame. */
let together = 0;

function count(frame: number, level: 0 | 1 | 2): void {
  if (frame !== countedFrame) {
    countedFrame = frame;
    together = perfStats.characterLods.reduce((sum, one) => sum + one, 0);
    perfStats.characterLods = [0, 0, 0];
  }
  perfStats.characterLods[level] += 1;
}

/** One fetch per far file for the whole game, shared by every raccoon wearing that model. */
const fetched = new Map<string, Promise<Object3D>>();

function farScene(url: string, gl: WebGLRenderer): Promise<Object3D> {
  const known = fetched.get(url);
  if (known !== undefined) return known;
  const loader = new GLTFLoader()
    .setMeshoptDecoder(MeshoptDecoder)
    .setKTX2Loader(ktx2LoaderFor(gl));
  const promise = loader.loadAsync(url).then(async ({ scene }) => {
    await bodyReady(scene);
    return scene;
  });
  fetched.set(url, promise);
  return promise;
}

/**
 * Shows the level for the raccoon's distance from the camera every frame,
 * fetching the far files the first time he wants one. Call it after the
 * raccoon's materials are tuned and made his own, with a value that changes
 * when they are (the far meshes copy them). `company` is how many raccoons
 * there must be in the picture before the files are worth fetching.
 */
export function useCharacterLods(
  scene: Object3D,
  url: string,
  tuned: unknown,
  bands: LodBands = BANDS,
  company: number = LOD_WORTH_FETCHING,
): void {
  const camera = useThree((state) => state.camera);
  const gl = useThree((state) => state.gl);
  const root = useThree((state) => state.scene);
  const casting = useRef<SkinnedMesh[] | null>(null);
  const levels = useRef<SkinnedMesh[][] | null>(null);
  const full = useRef<SkinnedMesh[]>([]);
  const asked = useRef(false);
  const casts = useRef(false);
  const level = useRef<0 | 1 | 2>(0);
  /** What stopped throwing a shadow when he went too far to need one, or null while he throws his own. */
  const unshadowed = useRef<Object3D[] | null>(null);
  /* Bumped whenever the raccoon or his materials change, so a fetch that lands late is dropped. */
  const generation = useRef(0);
  const where = useMemo(() => new Vector3(), []);

  const throwAgain = useCallback((): void => {
    for (const mesh of unshadowed.current ?? []) mesh.castShadow = true;
    unshadowed.current = null;
  }, []);

  useEffect(() => {
    asked.current = false;
    casts.current = skinnedIn(scene).some((mesh) => mesh.castShadow);
    level.current = 0;
    return () => {
      generation.current += 1;
      throwAgain();
      for (const list of levels.current ?? []) {
        for (const mesh of list) {
          mesh.removeFromParent();
          const material = mesh.material;
          if (Array.isArray(material)) for (const m of material) m.dispose();
          else material.dispose();
        }
      }
      /* They wear the far level's material, disposed with it above. */
      for (const mesh of casting.current ?? []) mesh.removeFromParent();
      full.current.forEach((mesh, at) => {
        mesh.visible = true;
        if (at < (casting.current?.length ?? 0)) mesh.castShadow = true;
      });
      casting.current = null;
      levels.current = null;
    };
  }, [scene, url, tuned, throwAgain]);

  useFrame(() => {
    scene.getWorldPosition(where);
    const distance = where.distanceTo(camera.position);
    const wanted = lodLevelFor(distance, level.current, bands);
    const worth = wanted > 0 && together >= company;
    if (!asked.current && (worth || (casts.current && takesShadowOnly(root)))) {
      asked.current = true;
      const [one, two] = characterLodUrls(url);
      const mine = generation.current;
      Promise.all([farScene(one, gl), farScene(two, gl)]).then(
        (far) => {
          if (mine !== generation.current || levels.current !== null) return;
          /* The light copies take over what he throws, so he has to be throwing it. */
          throwAgain();
          full.current = skinnedIn(scene);
          levels.current = attachLods(scene, far);
          if (takesShadowOnly(root)) casting.current = castLight(full.current, levels.current);
        },
        () => {
          /* No far files: he stays at full detail, which is correct, only dearer. */
        },
      );
    }
    if (distance <= ownShadowWithin(root)) throwAgain();
    else if (unshadowed.current === null || gl.info.render.frame % LOOK_AGAIN === 0)
      unshadowed.current = [...(unshadowed.current ?? []), ...throwNoShadow(scene)];
    const ready = levels.current;
    const next = ready === null ? 0 : wanted;
    count(gl.info.render.frame, next);
    if (next === level.current || ready === null) return;
    level.current = next;
    for (const mesh of full.current) mesh.visible = next === 0;
    ready.forEach((list, index) => {
      for (const mesh of list) mesh.visible = next === index + 1;
    });
  });
}
