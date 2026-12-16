/**
 * Every raccoon stands on the floor in every clip he stands in.
 *
 * The founder's 3am stills showed the thief and the Boss apparently hanging
 * over the kitchen floor (16 December). This reads each shipped model's own
 * skeleton, builds the authored clips onto it the way the game does
 * (`authorClips.ts`), plays every standing clip frame by frame and measures
 * the lowest ankle or toe joint against where it is in the file's own idle,
 * which is the pose the game seats every raccoon on the floor by
 * (`CharacterRig`, `measureNormalisation`).
 *
 * The files are read without their meshes or textures: only the bones and
 * the clips matter here.
 */

import { describe, expect, it } from 'vitest';
import { resolve } from 'node:path';
import { NodeIO, type Node as GltfNode } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder } from 'meshoptimizer';
import {
  AnimationClip,
  AnimationMixer,
  Bone,
  BufferGeometry,
  Group,
  Matrix4,
  MeshBasicMaterial,
  Object3D,
  PropertyBinding,
  QuaternionKeyframeTrack,
  Skeleton,
  SkinnedMesh,
  Vector3,
  VectorKeyframeTrack,
  type KeyframeTrack,
} from 'three';
import { AUTHORED_CLIP_DEFS, CAMERA_READABILITY, CHARACTERS } from '@roomate/content';
import { authoredClips } from './authorClips.ts';
import { applyPose, resolvePose, type Stance } from '../studio/idlePose.ts';

const PUBLIC = resolve(import.meta.dirname, '../../../public');

/**
 * The file's clips a raccoon plays standing on the spot. The game lays the
 * spine stabiliser over these (`applyPose`), so the check does too: it was
 * the stabiliser, pulling a crouching `reach` upright, that lifted every
 * raccoon a third of a metre off the floor at the fridge.
 */
const STANDING_FILE_CLIPS = [
  'idle',
  'reach',
  'stand-use',
  'scrub',
  'eat',
  'lean',
  'look-around',
  'phone',
  'wave',
  'push',
  'dance',
] as const;

/** How far a foot may leave the idle's floor and still be standing on it, metres. */
const TOLERANCE_M = 0.06;

const CONTACT = /^mixamorig:?(Left|Right)(Foot|ToeBase|Toe_End)$/;

interface Loaded {
  readonly root: Object3D;
  readonly clips: readonly AnimationClip[];
  /** File units to metres, the game's own normalisation in miniature. */
  readonly toMetres: number;
}

async function load(url: string): Promise<Loaded> {
  await MeshoptDecoder.ready;
  const io = new NodeIO()
    .registerExtensions(ALL_EXTENSIONS)
    .registerDependencies({ 'meshopt.decoder': MeshoptDecoder });
  const doc = await io.read(resolve(PUBLIC, url.replace(/^\//, '')));
  const gltf = doc.getRoot();
  const made = new Map<GltfNode, Object3D>();
  const skin = gltf.listSkins()[0];
  const joints = new Set(skin?.listJoints() ?? []);
  const make = (node: GltfNode): Object3D => {
    const object = joints.has(node) ? new Bone() : new Object3D();
    object.name = PropertyBinding.sanitizeNodeName(node.getName());
    object.position.fromArray(node.getTranslation());
    object.quaternion.fromArray(node.getRotation());
    object.scale.fromArray(node.getScale());
    made.set(node, object);
    for (const child of node.listChildren()) object.add(make(child));
    return object;
  };
  const root = new Group();
  for (const scene of gltf.listScenes()) {
    for (const node of scene.listChildren()) root.add(make(node));
  }
  if (skin !== undefined) {
    const bones = skin.listJoints().map((joint) => made.get(joint) as Bone);
    const inverse = skin.getInverseBindMatrices()?.getArray() ?? new Float32Array();
    const inverses = bones.map((_, i) => new Matrix4().fromArray(inverse, i * 16));
    const mesh = new SkinnedMesh(new BufferGeometry(), new MeshBasicMaterial());
    root.add(mesh);
    mesh.bind(new Skeleton(bones, inverses), new Matrix4());
  }
  const clips = gltf.listAnimations().map((animation) => {
    const tracks: KeyframeTrack[] = [];
    for (const channel of animation.listChannels()) {
      const node = channel.getTargetNode();
      const sampler = channel.getSampler();
      const input = sampler?.getInput() ?? null;
      const output = sampler?.getOutput() ?? null;
      if (node === null || input === null || output === null) continue;
      /* Element by element, so a quantised track comes back in real units. */
      const times = Array.from({ length: input.getCount() }, (_, i) => input.getScalar(i));
      const values = Array.from({ length: output.getCount() }, (_, i) =>
        output.getElement(i, []),
      ).flat();
      const name = PropertyBinding.sanitizeNodeName(node.getName());
      const path = channel.getTargetPath();
      if (path === 'translation') {
        tracks.push(new VectorKeyframeTrack(`${name}.position`, times, values));
      } else if (path === 'rotation') {
        tracks.push(new QuaternionKeyframeTrack(`${name}.quaternion`, times, values));
      }
    }
    return new AnimationClip(animation.getName(), -1, tracks);
  });
  const toMetres = CAMERA_READABILITY.characterHeight / heightOf(root);
  return { root, clips, toMetres };
}

/** Head top to the lowest toe, as the file stands at rest. */
function heightOf(root: Object3D): number {
  root.updateMatrixWorld(true);
  const top = root.getObjectByName('mixamorigHeadTop_End');
  const low = lowest(root);
  return top === undefined ? 1 : Math.max(0.1, top.getWorldPosition(at).y - low);
}

const at = new Vector3();

function lowest(root: Object3D): number {
  root.updateMatrixWorld(true);
  let low = Infinity;
  root.traverse((child) => {
    if (CONTACT.test(child.name)) low = Math.min(low, child.getWorldPosition(at).y);
  });
  return low;
}

/** Lowest and highest the feet get over a whole clip, in file units. */
function feetRange(
  root: Object3D,
  clip: AnimationClip,
  stance: Stance | null,
): { low: number; high: number } {
  const mixer = new AnimationMixer(root);
  const action = mixer.clipAction(clip);
  action.play();
  let low = Infinity;
  let high = -Infinity;
  const steps = Math.max(2, Math.ceil(clip.duration * 15));
  for (let i = 0; i <= steps; i += 1) {
    mixer.setTime((clip.duration * i) / steps);
    /* Standing still on a file clip: no stance, the stabiliser full on. */
    if (stance !== null) applyPose(stance, 0, 1);
    const y = lowest(root);
    low = Math.min(low, y);
    high = Math.max(high, y);
  }
  action.stop();
  mixer.uncacheRoot(root);
  return { low, high };
}

/** The idle's floor: where the game seats the raccoon (its first frames). */
function idleFloor(root: Object3D, clips: readonly AnimationClip[]): number {
  const idle = clips.find((clip) => clip.name === 'idle');
  if (idle === undefined) return lowest(root);
  const mixer = new AnimationMixer(root);
  mixer.clipAction(idle).play();
  mixer.setTime(0);
  const y = lowest(root);
  mixer.uncacheRoot(root);
  return y;
}

const GROUNDED = Object.entries(AUTHORED_CLIP_DEFS)
  .filter(([, def]) => def.free !== true)
  .map(([name]) => name);

/** Every raccoon with a model of his own: any of them can be cast in a bit. */
const CAST = CHARACTERS.flatMap((character) =>
  character.model === null ? [] : [{ id: character.id, model: character.model }],
);

describe.each(CAST)('$id stands on the floor', ({ id, model }) => {
  it('in every grounded authored clip and every standing file clip', async () => {
    const { root, clips, toMetres } = await load(model);
    /* Built before anything has posed the bones, as in the game. */
    const authored = authoredClips(root);
    const floor = idleFloor(root, clips);
    const off: string[] = [];
    const stance = resolvePose(root, id);
    const check = (clip: AnimationClip, stabilised: boolean): void => {
      const { low, high } = feetRange(root, clip, stabilised ? stance : null);
      const under = (floor - low) * toMetres;
      const over = (high - floor) * toMetres;
      if (under > TOLERANCE_M || over > TOLERANCE_M) {
        off.push(`${clip.name}: ${over.toFixed(3)} m over, ${under.toFixed(3)} m under`);
      }
    };
    /* An authored clip poses the whole body, and the stabiliser stands aside for it. */
    for (const clip of authored) if (GROUNDED.includes(clip.name)) check(clip, false);
    for (const clip of clips) {
      if ((STANDING_FILE_CLIPS as readonly string[]).includes(clip.name)) check(clip, true);
    }
    expect(off, `${id}'s feet leave the floor`).toEqual([]);
  });
});
