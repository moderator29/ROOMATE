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
 * away to want one, and nothing waits for them: until they arrive he is
 * drawn in full, so a raccoon never pops in or waits on a download, and a
 * flat where everybody stands close fetches nothing at all.
 */

import { handNameOf, jointMesh } from '../scene/handheld/pawJoints.ts';
import { useEffect, useMemo, useRef } from 'react';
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
import { CHARACTER_LOD_BANDS, GATE_TIER, lodLevelFor } from '@roomate/content';
import { ktx2LoaderFor } from './gltfLoaders.ts';
import { followFur } from '../scene/furLife.ts';
import { FAR_LEVEL } from '../scene/normaliseCharacter.ts';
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

/*
 * The frame the counts in `perfStats.characterLods` belong to. Keyed on the
 * renderer's own frame number, which does not move while frame callbacks
 * run, so it does not matter which raccoon counts first.
 */
let countedFrame = -1;

function count(frame: number, level: 0 | 1 | 2): void {
  if (frame !== countedFrame) {
    countedFrame = frame;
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
  const promise = loader.loadAsync(url).then((gltf) => gltf.scene);
  fetched.set(url, promise);
  return promise;
}

/**
 * Shows the level for the raccoon's distance from the camera every frame,
 * fetching the far files the first time he wants one. Call it after the
 * raccoon's materials are tuned and made his own, with a value that changes
 * when they are (the far meshes copy them).
 */
export function useCharacterLods(scene: Object3D, url: string, tuned: unknown): void {
  const camera = useThree((state) => state.camera);
  const gl = useThree((state) => state.gl);
  const levels = useRef<SkinnedMesh[][] | null>(null);
  const full = useRef<SkinnedMesh[]>([]);
  const asked = useRef(false);
  const level = useRef<0 | 1 | 2>(0);
  /* Bumped whenever the raccoon or his materials change, so a fetch that lands late is dropped. */
  const generation = useRef(0);
  const where = useMemo(() => new Vector3(), []);

  useEffect(() => {
    asked.current = false;
    level.current = 0;
    return () => {
      generation.current += 1;
      for (const list of levels.current ?? []) {
        for (const mesh of list) {
          mesh.removeFromParent();
          const material = mesh.material;
          if (Array.isArray(material)) for (const m of material) m.dispose();
          else material.dispose();
        }
      }
      for (const mesh of full.current) mesh.visible = true;
      levels.current = null;
    };
  }, [scene, url, tuned]);

  useFrame(() => {
    scene.getWorldPosition(where);
    const wanted = lodLevelFor(where.distanceTo(camera.position), level.current, BANDS);
    if (wanted > 0 && !asked.current) {
      asked.current = true;
      const [one, two] = characterLodUrls(url);
      const mine = generation.current;
      Promise.all([farScene(one, gl), farScene(two, gl)]).then(
        (far) => {
          if (mine !== generation.current || levels.current !== null) return;
          full.current = skinnedIn(scene);
          levels.current = attachLods(scene, far);
        },
        () => {
          /* No far files: he stays at full detail, which is correct, only dearer. */
        },
      );
    }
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
