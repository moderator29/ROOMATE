/**
 * A raccoon's body as the game draws it, read without a renderer, for tests
 * that ask where his fur really is: on the cushion, against the backrest,
 * inside the armrests.
 *
 * The shipped model is loaded by the same glTF loader the game uses (its
 * textures dropped, which no measurement needs and which want a browser),
 * the authored clips are built onto its skeleton as in the game
 * (`authorClips.ts`), and it is normalised by the game's own
 * `measureNormalisation`, measured in the idle's first frame. Every point
 * comes back in metres in the body's frame: y up from his soles, +z the way
 * he faces.
 */

import { resolve } from 'node:path';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder } from 'meshoptimizer';
import { clone as cloneSkeleton } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import {
  AnimationMixer,
  Bone,
  Group,
  type Matrix4,
  SkinnedMesh,
  Vector3,
  type AnimationClip,
} from 'three';
import { applyNormalisation, measureNormalisation } from '../normaliseCharacter.ts';
import { authoredClips } from './authorClips.ts';

const PUBLIC = resolve(import.meta.dirname, '../../../public');

export interface PosedBody {
  /** Every skinned vertex, metres, in the body's frame (soles on y = 0). */
  readonly points: readonly Vector3[];
  /** The hip bone, metres, in the same frame. */
  readonly hip: Vector3;
  /** The balls of his feet, left then right, in the same frame. */
  readonly toes: readonly Vector3[];
  /** A joint's matrix in the same frame, by bone name, or undefined if he has none. */
  joint(name: string): Matrix4 | undefined;
}

export interface LoadedBody {
  /** The body in a clip at a time: an authored clip by name, or one of the file's own. */
  pose(clip: string, seconds?: number): PosedBody;
}

/** The shipped file without its textures or its compression, as the loader can read in Node. */
async function plainGlb(url: string): Promise<ArrayBuffer> {
  await MeshoptDecoder.ready;
  const io = new NodeIO()
    .registerExtensions(ALL_EXTENSIONS)
    .registerDependencies({ 'meshopt.decoder': MeshoptDecoder });
  const doc = await io.read(resolve(PUBLIC, url.replace(/^\//, '')));
  for (const texture of doc.getRoot().listTextures()) texture.dispose();
  for (const extension of doc.getRoot().listExtensionsUsed()) {
    if (extension.extensionName !== 'KHR_mesh_quantization') extension.dispose();
  }
  const bytes = await io.writeBinary(doc);
  return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
}

/** Reads one shipped model with its skin, ready to pose. */
export async function loadBody(url: string): Promise<LoadedBody> {
  const bytes = await plainGlb(url);
  const gltf = await new Promise<GLTF>((done, fail) => {
    new GLTFLoader().parse(bytes, '', done, fail);
  });
  /* Built from the source body and played on a clone of it, as in the game. */
  const clips: readonly AnimationClip[] = [
    ...gltf.animations,
    ...authoredClips(gltf.scene, gltf.animations),
  ];
  const scene = cloneSkeleton(gltf.scene);
  /* The wrapper the game seats the model in (`GlbRig`'s primitive). */
  const wrapper = new Group();
  wrapper.add(scene);
  const meshes: SkinnedMesh[] = [];
  scene.traverse((child) => {
    if (child instanceof SkinnedMesh) meshes.push(child as SkinnedMesh);
  });
  const hipBone = scene.getObjectByName('mixamorigHips');
  if (hipBone === undefined) throw new Error(`${url} has no hip bone`);
  const toeBones = ['mixamorigLeftToeBase', 'mixamorigRightToeBase'].map((name) => {
    const bone = scene.getObjectByName(name);
    if (bone === undefined) throw new Error(`${url} has no ${name}`);
    return bone;
  });

  /* Posed and read while the action is live: stopping it puts the bind pose back. */
  const posedIn = <T>(name: string, seconds: number, read: () => T): T => {
    const clip = clips.find((c) => c.name === name);
    if (clip === undefined) throw new Error(`${url} has no clip ${name}`);
    const mixer = new AnimationMixer(scene);
    mixer.clipAction(clip).play();
    mixer.setTime(seconds);
    wrapper.updateMatrixWorld(true);
    const out = read();
    mixer.stopAllAction();
    mixer.uncacheRoot(scene);
    return out;
  };

  posedIn('idle', 0, () => {
    applyNormalisation(wrapper, measureNormalisation(wrapper));
  });

  return {
    pose(name: string, seconds = 0): PosedBody {
      return posedIn(name, seconds, () => {
        const points: Vector3[] = [];
        const v = new Vector3();
        for (const mesh of meshes) {
          const count = mesh.geometry.getAttribute('position').count;
          for (let i = 0; i < count; i += 1) {
            mesh.getVertexPosition(i, v);
            points.push(v.clone().applyMatrix4(mesh.matrixWorld));
          }
        }
        const joints = new Map<string, Matrix4>();
        scene.traverse((child) => {
          if (child instanceof Bone) joints.set(child.name, child.matrixWorld.clone());
        });
        return {
          points,
          joint: (bone) => joints.get(bone),
          hip: hipBone.getWorldPosition(new Vector3()),
          toes: toeBones.map((bone) => bone.getWorldPosition(new Vector3())),
        };
      });
    },
  };
}
