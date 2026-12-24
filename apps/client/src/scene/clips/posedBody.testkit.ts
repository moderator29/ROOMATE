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
  type Object3D,
  SkinnedMesh,
  Vector3,
  type AnimationClip,
} from 'three';
import { applyNormalisation, measureNormalisation } from '../normaliseCharacter.ts';
import {
  AUTHORED_CLIP_DEFS,
  CHARACTERS,
  FACE_RIGS,
  REST,
  isAuthoredClip,
  seatOfBack,
  seatSpine,
  type CharacterId,
  type FaceRig,
} from '@roomate/content';
import { tuckedPositions, type SeatSide } from '../furLife.ts';

/** `furLife.ts` writes its marks under this name. */
const FUR_ATTRIBUTE = 'roomateFur';

import type { RestFrame } from '@roomate/sim';
import { feetOnM, reclineFor, seatForward, seatLip, seatOrigin, tableEdge } from '../restFit.ts';
import { findArms } from '../pawGrip.ts';
import { layPaws, pawsRest, sitsOver } from '../seatedPaws.ts';
import { findFeet, settleFeet, shinsFollow } from '../seatedFeet.ts';
import { bendLegs, findLegs, readSoles, type Sole } from '../seatedLegs.ts';
import { findTrunk, leanBack } from '../seatedSpine.ts';
import { mendWeights } from '../tailWeights.ts';
import { authoredClips } from './authorClips.ts';
import { onTheMark } from './onTheMark.ts';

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
  /** How much each of `points` is tail, 0 to 1. */
  readonly tail: readonly number[];
  /** And how much is arm, paw and all. */
  readonly arms: readonly number[];
  /** His skin's triangles, three indices into `points` each. */
  readonly triangles: readonly number[];
  /** Every clip he can play, the authored ones too. */
  readonly has: ReadonlySet<string>;
  /** The clips in the model's own file. */
  readonly own: readonly { readonly name: string; readonly seconds: number }[];
  /** The body in a clip at a time: an authored clip by name, or one of the file's own. */
  pose(clip: string, seconds?: number): PosedBody;
  /** The body sat on a seat as `CharacterRig` sits it, in the room the frame is in. */
  sit(frame: RestFrame, clip?: string, seconds?: number): PosedBody;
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

/** One shipped file as the loader hands it over, less its textures. */
export async function loadFile(url: string): Promise<GLTF> {
  const bytes = await plainGlb(url);
  return new Promise<GLTF>((done, fail) => {
    new GLTFLoader().parse(bytes, '', done, fail);
  });
}

/** The face drawn on the body in this file, as `CharacterRig` hands it to the clips. */
export function faceOf(url: string): FaceRig | null {
  const who = CHARACTERS.find((c) => c.model === url);
  return who === undefined ? null : (FACE_RIGS[who.id] ?? null);
}

/** Reads one shipped model with its skin, ready to pose. */
export async function loadBody(url: string): Promise<LoadedBody> {
  const gltf = await loadFile(url);
  /* The skin follows the right joints on the source body, before anything is built from it. */
  mendWeights(gltf.scene);
  /* Built from the source body and played on a clone of it, as in the game. */
  const clips: readonly AnimationClip[] = [
    ...onTheMark(gltf.animations),
    ...authoredClips(gltf.scene, gltf.animations, faceOf(url)),
  ];
  const scene = cloneSkeleton(gltf.scene);
  /* The wrapper the game seats the model in (`GlbRig`'s primitive). */
  const wrapper = new Group();
  wrapper.add(scene);
  const root = new Group();
  root.add(wrapper);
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
    root.updateMatrixWorld(true);
    const out = read();
    mixer.stopAllAction();
    mixer.uncacheRoot(scene);
    return out;
  };

  const legs = findLegs((name) => scene.getObjectByName(name.replace(':', '')));
  const feet = findFeet(scene, legs);
  const trunk = findTrunk((name) => scene.getObjectByName(name.replace(':', '')));
  /* A body with no model in the cast (a test's own file) sits like the stand-in. */
  const who: CharacterId = CHARACTERS.find(({ model }) => model === url)?.id ?? 'boss';
  const arms = findArms((name) => scene.getObjectByName(name.replace(':', '')));
  const at = (bone: Object3D | undefined): Vector3 =>
    bone?.getWorldPosition(new Vector3()) ?? new Vector3();
  let ankleOver = 0;
  let soles: Sole[] = [];
  posedIn('idle', 0, () => {
    applyNormalisation(wrapper, measureNormalisation(wrapper));
    root.updateMatrixWorld(true);
    ankleOver = at(legs[0]?.foot).y;
    soles = readSoles(legs, root);
  });

  const upright = meshes.map((mesh) => mesh.geometry.getAttribute('position'));
  /* Marks each body's tail before it is first read. */
  for (const mesh of meshes) tuckedPositions(mesh);
  const readBody = (seated: boolean, lean = 0, beside: SeatSide = 'sat'): PosedBody => {
    /* The tail goes up his back while he sits, as the shader draws it. */
    meshes.forEach((mesh, i) => {
      const from = upright[i];
      if (from !== undefined) mesh.geometry.setAttribute('position', from);
      const drawn = seated ? (tuckedPositions(mesh, lean, beside) ?? from) : from;
      if (drawn !== undefined) mesh.geometry.setAttribute('position', drawn);
    });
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
      hip: at(hipBone),
      toes: toeBones.map(at),
    };
  };

  /* Marked when the tail is folded (`tuckedPositions`); a body with no tail has none of it. */
  const tail = meshes.flatMap((mesh) => {
    const marks = mesh.geometry.getAttribute(FUR_ATTRIBUTE);
    const { count } = mesh.geometry.getAttribute('position');
    return Array.from(
      { length: count },
      (_, i) => (marks as typeof marks | undefined)?.getX(i) ?? 0,
    );
  });

  const armsOf = meshes.flatMap(({ geometry, skeleton }) => {
    const [joints, weights] = [
      geometry.getAttribute('skinIndex'),
      geometry.getAttribute('skinWeight'),
    ];
    const arm = skeleton.bones.map(({ name }) => /Arm|Hand/.test(name));
    return Array.from({ length: joints.count }, (_, i) =>
      [0, 1, 2, 3].reduce(
        (sum, k) =>
          sum + (arm[joints.getComponent(i, k)] === true ? weights.getComponent(i, k) : 0),
        0,
      ),
    );
  });

  let first = 0;
  const triangles = meshes.flatMap((mesh) => {
    const from = first;
    const { index } = mesh.geometry;
    first += mesh.geometry.getAttribute('position').count;
    return index === null ? [] : Array.from(index.array, (i) => i + from);
  });

  return {
    tail,
    arms: armsOf,
    triangles,
    has: new Set(clips.map((clip) => clip.name)),
    own: gltf.animations.map(({ name, duration }) => ({ name, seconds: duration })),
    pose: (name, seconds = 0) =>
      posedIn(name, seconds, () => {
        const def = isAuthoredClip(name) ? AUTHORED_CLIP_DEFS[name] : null;
        return readBody(def?.seat === true, 0, def?.car === true ? 'byDoor' : 'sat');
      }),
    sit: (frame, name = 'seated', seconds = 0) =>
      posedIn(name, seconds, () => {
        const hip = at(hipBone);
        const drawn = {
          over: hip.y,
          ahead: hip.z,
          aside: hip.x,
          thigh: at(legs[0]?.thigh).distanceTo(at(legs[0]?.shin)),
          shin: at(legs[0]?.shin).distanceTo(at(legs[0]?.foot)) + ankleOver,
          back: seatOfBack(who),
        };
        const origin = seatOrigin(frame, drawn);
        root.position.set(origin.x, origin.y, origin.z);
        root.rotation.y = frame.facing;
        root.updateMatrixWorld(true);
        const floor =
          frame.front === 'along' ? frame.origin.y + REST.sitSink : feetOnM(frame, drawn);
        const facing = new Vector3(Math.sin(frame.facing), 0, Math.cos(frame.facing));
        const paws = pawsRest(who, frame, frame.origin.y + REST.sitSink, 1, tableEdge(frame));
        const recline = reclineFor(frame, seatForward(frame, drawn), seatSpine(who), 1);
        const sits = paws.table === null ? 1 : REST.seat.table.upright;
        const lean = recline * (name === 'seated' ? sits : REST.seat.recline.busyShare);
        if (trunk !== null) {
          leanBack(trunk, facing, lean, name === 'seated' ? sitsOver(paws.seatY !== null) : 0);
        }
        bendLegs(legs, facing, 1, floor + ankleOver, soles);
        settleFeet(legs, feet, facing, 1, {
          ankleY: floor + ankleOver,
          soles,
          lip: seatLip(frame),
          soft: frame.hipOver !== undefined,
          follows: shinsFollow(who),
          size: 1,
          seconds: REST.seat.feet.swing.forSeconds,
          share: 0,
        });
        if (name === 'seated') {
          layPaws(arms, legs, hipBone, facing, paws, 1);
        }
        const out = readBody(true, lean, frame.hemmed === true ? 'byArms' : 'sat');
        root.position.set(0, 0, 0);
        root.rotation.y = 0;
        root.updateMatrixWorld(true);
        return out;
      }),
  };
}
