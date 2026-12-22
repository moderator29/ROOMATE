/**
 * Builds the authored clips (`packages/content/src/clips/keys.ts`) onto one
 * model's own skeleton.
 *
 * A key pose names body parts and turns them in the raccoon's T-pose frame.
 * For each part the turn is carried down the chain the way a puppet's is
 * (`D`, accumulated from the hips out), and the bone's local rotation is
 * the rest rotation with that turn applied about the bone's own bind frame:
 *
 *   local = rest · W⁻¹ · (Dparent⁻¹ · D) · W
 *
 * where `W` is the bone's rotation in the mesh's bind space, read from the
 * skin's inverse bind matrices. So the same numbers bend every one of the
 * nineteen rigs the same way, whatever their joint axes.
 *
 * Keys are joined by a Catmull-Rom curve, sampled at 30 frames a second,
 * and each part samples a beat behind the hips (`CLIP_FOLLOW`). The clips
 * are built once per model file and shared by every raccoon wearing it.
 */

import {
  AnimationClip,
  AnimationMixer,
  Box3,
  Euler,
  Matrix4,
  Quaternion,
  QuaternionKeyframeTrack,
  SkinnedMesh,
  Vector3,
  VectorKeyframeTrack,
  type KeyframeTrack,
  type Object3D,
} from 'three';
import {
  AT_UNIT_M,
  AUTHORED_CLIP_DEFS,
  BODY_PARTS,
  CAMERA_READABILITY,
  CAN_AT_LIPS_TILT,
  CLIP_FOLLOW,
  HIP_AHEAD_OF_MIDDLE_M,
  LIPS_AHEAD_M,
  MOUTH_UNDER_NOSE_M,
  STAND_HIP_M,
  type AuthoredClipDef,
  type BodyPart,
  type FaceRig,
  type KeyPose,
  PAW,
} from '@roomate/content';
import { taskEach } from '../../perf/taskEach.ts';
import { palmOf } from '../handheld/palm.ts';
import { heldPlacement } from '../things/pawGrip.ts';
import { socketDef } from '../wearSockets.ts';
import { mouthVertex } from '../face/mouthSpot.ts';
import { posedBox, posedPoints } from '../posedPoints.ts';

const FPS = 30;
const DEG = Math.PI / 180;

const SIDE: Readonly<Record<'l' | 'r', string>> = { l: 'Left', r: 'Right' };

/** The rig bone each part drives, and the bone its aim is measured to. */
function boneNames(part: BodyPart): { readonly bone: string; readonly tip: string | null } {
  const trunk: Partial<Record<BodyPart, readonly [string, string | null]>> = {
    hips: ['Hips', 'Spine'],
    spine: ['Spine', 'Spine1'],
    chest: ['Spine1', 'Spine2'],
    upperChest: ['Spine2', 'Neck'],
    neck: ['Neck', 'Head'],
    head: ['Head', 'HeadTop_End'],
  };
  const named = trunk[part];
  if (named !== undefined)
    return {
      bone: `mixamorig:${named[0]}`,
      tip: named[1] === null ? null : `mixamorig:${named[1]}`,
    };
  const side = SIDE[part[0] === 'l' ? 'l' : 'r'];
  const limb: Record<string, readonly [string, string]> = {
    Shoulder: ['Shoulder', 'Arm'],
    Arm: ['Arm', 'ForeArm'],
    Fore: ['ForeArm', 'Hand'],
    Hand: ['Hand', 'HandMiddle4'],
    Thigh: ['UpLeg', 'Leg'],
    Shin: ['Leg', 'Foot'],
    Foot: ['Foot', 'ToeBase'],
  };
  const pair = limb[part.slice(1)] ?? ['Hips', 'Spine'];
  return { bone: `mixamorig:${side}${pair[0]}`, tip: `mixamorig:${side}${pair[1]}` };
}

const PARENT: Readonly<Record<BodyPart, BodyPart | null>> = {
  hips: null,
  spine: 'hips',
  chest: 'spine',
  upperChest: 'chest',
  neck: 'upperChest',
  head: 'neck',
  lShoulder: 'upperChest',
  lArm: 'lShoulder',
  lFore: 'lArm',
  lHand: 'lFore',
  rShoulder: 'upperChest',
  rArm: 'rShoulder',
  rFore: 'rArm',
  rHand: 'rFore',
  lThigh: 'hips',
  lShin: 'lThigh',
  lFoot: 'lShin',
  rThigh: 'hips',
  rShin: 'rThigh',
  rFoot: 'rShin',
};

interface RestPart {
  readonly bone: Object3D;
  /** Local rotation at rest. */
  readonly rest: Quaternion;
  /** Rotation in the mesh's bind space, and its inverse. */
  readonly world: Quaternion;
  readonly worldInverse: Quaternion;
  /** Unit direction from this joint to its tip, in bind space. */
  readonly aim: Vector3;
}

export interface RigRest {
  readonly parts: Partial<Record<BodyPart, RestPart>>;
  /** Every other bone, held at rest so nothing is left in a previous clip's pose. */
  readonly others: readonly { readonly bone: Object3D; readonly rest: Quaternion }[];
  readonly hips: {
    readonly bone: Object3D;
    readonly rest: Vector3;
    readonly fromBind: Matrix4;
  } | null;
  /** Height of the rig in bind units, head top to toe. */
  readonly height: number;
  /** The model, and the joints that can touch the floor, for grounding. */
  readonly root: Object3D;
  readonly contacts: readonly Object3D[];
  /** What fitting a seated clip to this body needs (`fitSeat`); null for a rig without legs. */
  readonly seat: SeatRig | null;
}

/** One part's local rotations, frame by frame, as a clip is built. */
interface Posed {
  readonly part: BodyPart;
  readonly bone: Object3D;
  readonly values: Float32Array;
}

/** One leg, for swinging the shin until the sole is down. */
interface SeatLeg {
  readonly shin: Object3D;
  readonly foot: Object3D;
  readonly shinPart: BodyPart;
  readonly footPart: BodyPart;
  readonly contacts: readonly Object3D[];
}

/**
 * A body measured standing at rest, in the model's own space, the way the
 * game scales and centres it (`measureNormalisation`): the skinned box.
 */
interface SeatRig {
  /** Metres in one model unit. */
  readonly metres: number;
  /** His soles, and his middle over them (x and z). */
  readonly floorY: number;
  readonly middle: Vector3;
  /** His own hip bone over his soles, standing, in metres. */
  readonly standHipM: number;
  /** Level, the way he faces. */
  readonly forward: Vector3;
  /** Where his ankle and toe joints rest when he stands. */
  readonly contactFloor: number;
  readonly legs: readonly SeatLeg[];
  /** His mouth in his head bone's own space, for `fitReach`; null without a head. */
  readonly mouth: { readonly head: Object3D; readonly at: Vector3 } | null;
}

function strip(name: string): string {
  return name.replace(/:/g, '');
}

/** Reads the rest pose off a model that no mixer has touched. */
export function readRest(
  root: Object3D,
  idle: AnimationClip | null = null,
  face: FaceRig | null = null,
): RigRest | null {
  let mesh: SkinnedMesh | null = null;
  root.traverse((child) => {
    if (mesh === null && child instanceof SkinnedMesh) mesh = child;
  });
  if (mesh === null) return null;
  const skinned: SkinnedMesh = mesh;
  const bones = skinned.skeleton.bones;
  const bind = new Map<string, Matrix4>();
  bones.forEach((bone, i) => {
    const inverse = skinned.skeleton.boneInverses[i];
    if (inverse !== undefined) bind.set(strip(bone.name), inverse.clone().invert());
  });
  const at = (name: string): Vector3 | null => {
    const m = bind.get(strip(name));
    return m === undefined ? null : new Vector3().setFromMatrixPosition(m);
  };
  const parts: Partial<Record<BodyPart, RestPart>> = {};
  const used = new Set<Object3D>();
  for (const part of BODY_PARTS) {
    const { bone: name, tip } = boneNames(part);
    const bone = bones.find((b) => strip(b.name) === strip(name));
    const matrix = bind.get(strip(name));
    if (bone === undefined || matrix === undefined) continue;
    const world = new Quaternion();
    matrix.decompose(new Vector3(), world, new Vector3());
    const from = at(name);
    const to = tip === null ? null : at(tip);
    const aim =
      from !== null && to !== null && to.distanceTo(from) > 1e-6
        ? to.clone().sub(from).normalize()
        : new Vector3(0, 1, 0);
    parts[part] = {
      bone,
      rest: bone.quaternion.clone(),
      world,
      worldInverse: world.clone().invert(),
      aim,
    };
    used.add(bone);
  }
  const others = bones
    .filter((bone) => !used.has(bone))
    .map((bone) => ({ bone, rest: bone.quaternion.clone() }));
  const hipsPart = parts.hips;
  const hipsBind = bind.get('mixamorigHips');
  const hips =
    hipsPart === undefined || hipsBind === undefined
      ? null
      : {
          bone: hipsPart.bone,
          rest: hipsPart.bone.position.clone(),
          /* Bind space into the hips' parent's space, for moving the hips. */
          fromBind: hipsBind.clone().multiply(hipsPart.bone.matrix.clone().invert()).invert(),
        };
  const top = at('mixamorig:HeadTop_End');
  const toe = at('mixamorig:LeftToe_End') ?? at('mixamorig:LeftToeBase');
  const height = top !== null && toe !== null ? Math.max(0.1, top.y - toe.y) : 1.8;
  const contacts = CONTACT_JOINTS.map((name) =>
    bones.find((b) => strip(b.name) === strip(name)),
  ).filter((bone): bone is (typeof bones)[number] => bone !== undefined);
  /* Measured when he first sits or drinks: it reads every vertex of him twice over. */
  let seat: { readonly rig: SeatRig | null } | null = null;
  return {
    parts,
    others,
    hips,
    height,
    root,
    contacts,
    get seat() {
      seat ??= { rig: readSeatRig(root, parts, contacts, idle, face) };
      return seat.rig;
    },
  };
}

/** Joints that rest on the floor: the ankles and the balls of the feet. */
const CONTACT_JOINTS = [
  'mixamorig:LeftFoot',
  'mixamorig:LeftToeBase',
  'mixamorig:LeftToe_End',
  'mixamorig:RightFoot',
  'mixamorig:RightToeBase',
  'mixamorig:RightToe_End',
] as const;

const euler = new Euler();
const turn = new Quaternion();
const scratch = new Quaternion();
const axisTurn = new Quaternion();
const shake = new Euler();

/** One key pose as local rotations, part by part. */
function solve(rig: RigRest, pose: KeyPose): Partial<Record<BodyPart, Quaternion>> {
  const carried: Partial<Record<BodyPart, Quaternion>> = {};
  const out: Partial<Record<BodyPart, Quaternion>> = {};
  for (const part of BODY_PARTS) {
    const rest = rig.parts[part];
    const parent = PARENT[part];
    const above = parent === null ? new Quaternion() : (carried[parent] ?? new Quaternion());
    const spec = pose[part];
    let acc: Quaternion;
    if (spec === undefined) acc = above.clone();
    else if ('dir' in spec) {
      const [x, y, z] = spec.dir;
      acc = new Quaternion().setFromUnitVectors(
        rest?.aim ?? new Vector3(0, 1, 0),
        new Vector3(x, y, z).normalize(),
      );
    } else {
      euler.set((spec.x ?? 0) * DEG, (spec.y ?? 0) * DEG, (spec.z ?? 0) * DEG, 'XYZ');
      acc = above.clone().multiply(turn.setFromEuler(euler));
    }
    carried[part] = acc;
    if (rest === undefined) continue;
    const delta = above.clone().invert().multiply(acc);
    out[part] = rest.rest
      .clone()
      .multiply(rest.worldInverse)
      .multiply(delta)
      .multiply(rest.world)
      .normalize();
  }
  return out;
}

/** Catmull-Rom through four quaternions, aligned to the same hemisphere. */
function curve(
  a: Quaternion,
  b: Quaternion,
  c: Quaternion,
  d: Quaternion,
  u: number,
  out: Quaternion,
): Quaternion {
  const align = (q: Quaternion): [number, number, number, number] => {
    const s = q.dot(b) < 0 ? -1 : 1;
    return [q.x * s, q.y * s, q.z * s, q.w * s];
  };
  const p0 = align(a);
  const p1 = align(b);
  const p2 = align(c);
  const p3 = align(d);
  const u2 = u * u;
  const u3 = u2 * u;
  const v = [0, 1, 2, 3].map((i) => {
    const x0 = p0[i] ?? 0;
    const x1 = p1[i] ?? 0;
    const x2 = p2[i] ?? 0;
    const x3 = p3[i] ?? 0;
    return (
      0.5 *
      (2 * x1 +
        (-x0 + x2) * u +
        (2 * x0 - 5 * x1 + 4 * x2 - x3) * u2 +
        (-x0 + 3 * x1 - 3 * x2 + x3) * u3)
    );
  });
  return out.set(v[0] ?? 0, v[1] ?? 0, v[2] ?? 0, v[3] ?? 1).normalize();
}

function catmull(a: number, b: number, c: number, d: number, u: number): number {
  return (
    0.5 *
    (2 * b +
      (-a + c) * u +
      (2 * a - 5 * b + 4 * c - d) * u * u +
      (-a + 3 * b - 3 * c + d) * u * u * u)
  );
}

/** Which keys bracket `t`, with their neighbours, and how far between. */
function bracket(
  def: AuthoredClipDef,
  t: number,
): { i0: number; i1: number; i2: number; i3: number; u: number } {
  const keys = def.keys;
  const last = keys.length - 1;
  let i = 0;
  while (i < last - 1 && (keys[i + 1]?.t ?? 0) <= t) i += 1;
  const t1 = keys[i]?.t ?? 0;
  const t2 = keys[i + 1]?.t ?? t1;
  const u = t2 > t1 ? Math.min(1, Math.max(0, (t - t1) / (t2 - t1))) : 0;
  /* A loop's first and last keys are the same pose: step over the seam. */
  const before = i > 0 ? i - 1 : def.loop ? Math.max(0, last - 1) : 0;
  const after = i + 2 <= last ? i + 2 : def.loop ? Math.min(last, 1) : last;
  return { i0: before, i1: i, i2: Math.min(i + 1, last), i3: after, u };
}

function wrap(def: AuthoredClipDef, t: number): number {
  if (def.loop) return ((t % def.seconds) + def.seconds) % def.seconds;
  return Math.min(def.seconds, Math.max(0, t));
}

/** Small turn about a bone's own bind frame, in the T-pose frame. */
function nudge(rest: RestPart, q: Quaternion, x: number, y: number, z: number): void {
  shake.set(x * DEG, y * DEG, z * DEG, 'XYZ');
  axisTurn.setFromEuler(shake);
  scratch.copy(rest.worldInverse).multiply(axisTurn).multiply(rest.world);
  q.multiply(scratch).normalize();
}

const SHAKEN: readonly BodyPart[] = [
  'spine',
  'chest',
  'head',
  'lArm',
  'rArm',
  'lFore',
  'rFore',
  'neck',
];

/** One clip's tracks, built on one rig. */
function buildTracks(def: AuthoredClipDef, rig: RigRest): KeyframeTrack[] {
  const solved = def.keys.map((key) => solve(rig, key.pose));
  const frames = Math.round(def.seconds * FPS) + 1;
  const times = new Float32Array(frames);
  for (let f = 0; f < frames; f += 1) times[f] = Math.min(def.seconds, f / FPS);
  const tracks: KeyframeTrack[] = [];
  const posed: Posed[] = [];
  let hipValues: Float32Array | null = null;
  const q = new Quaternion();
  for (const part of BODY_PARTS) {
    const rest = rig.parts[part];
    if (rest === undefined) continue;
    const values = new Float32Array(frames * 4);
    for (let f = 0; f < frames; f += 1) {
      const t = wrap(def, (times[f] ?? 0) - CLIP_FOLLOW[part]);
      const { i0, i1, i2, i3, u } = bracket(def, t);
      const pick = (i: number): Quaternion => solved[i]?.[part] ?? rest.rest;
      curve(pick(i0), pick(i1), pick(i2), pick(i3), u, q);
      const now = times[f] ?? 0;
      if (def.breath !== undefined && (part === 'chest' || part === 'upperChest')) {
        nudge(
          rest,
          q,
          (def.breath.degrees / 2) * Math.sin((now / def.breath.seconds) * Math.PI * 2),
          0,
          0,
        );
      }
      if (def.shiver !== undefined && SHAKEN.includes(part)) {
        const phase = BODY_PARTS.indexOf(part) * 1.7;
        const a = def.shiver;
        nudge(
          rest,
          q,
          a * Math.sin(now * Math.PI * 2 * 7.5 + phase),
          a * 0.6 * Math.sin(now * Math.PI * 2 * 5 + phase * 2),
          a * 0.8 * Math.sin(now * Math.PI * 2 * 7.5 + phase * 3 + 1),
        );
      }
      values.set([q.x, q.y, q.z, q.w], f * 4);
    }
    posed.push({ part, bone: rest.bone, values });
  }
  for (const other of rig.others) {
    const r = other.rest;
    tracks.push(
      new QuaternionKeyframeTrack(`${other.bone.name}.quaternion`, [0], [r.x, r.y, r.z, r.w]),
    );
  }
  if (rig.hips !== null) {
    const hips = rig.hips;
    const values = new Float32Array(frames * 3);
    const offset = new Vector3();
    const keyAt = def.keys.map((key) => key.pose.at ?? [0, 0, 0]);
    for (let f = 0; f < frames; f += 1) {
      const t = wrap(def, times[f] ?? 0);
      const { i0, i1, i2, i3, u } = bracket(def, t);
      const axis = (n: 0 | 1 | 2): number =>
        catmull(
          keyAt[i0]?.[n] ?? 0,
          keyAt[i1]?.[n] ?? 0,
          keyAt[i2]?.[n] ?? 0,
          keyAt[i3]?.[n] ?? 0,
          u,
        );
      offset
        .set(axis(0), axis(1), axis(2))
        .multiplyScalar(rig.height)
        .transformDirection(hips.fromBind);
      const length = new Vector3(axis(0), axis(1), axis(2)).length() * rig.height;
      offset.multiplyScalar(length * scaleOf(hips.fromBind));
      values.set([hips.rest.x + offset.x, hips.rest.y + offset.y, hips.rest.z + offset.z], f * 3);
    }
    if (def.free !== true) ground(rig, hips, posed, values, frames);
    else if (def.seat === true && rig.seat !== null) {
      const intended = Array.from({ length: frames }, (_, f) => {
        const { i0, i1, i2, i3, u } = bracket(def, wrap(def, times[f] ?? 0));
        const axis = (n: 1 | 2): number =>
          catmull(
            keyAt[i0]?.[n] ?? 0,
            keyAt[i1]?.[n] ?? 0,
            keyAt[i2]?.[n] ?? 0,
            keyAt[i3]?.[n] ?? 0,
            u,
          );
        return { up: STAND_HIP_M + axis(1) * AT_UNIT_M, forward: axis(2) * AT_UNIT_M };
      });
      fitSeat(rig, rig.seat, hips, posed, values, intended);
    }
    hipValues = values;
    tracks.push(
      new VectorKeyframeTrack(`${hips.bone.name}.position`, Array.from(times), Array.from(values)),
    );
  }
  for (const side of ['r', 'l'] as const) {
    const field = side === 'r' ? 'rPawToMouth' : 'lPawToMouth';
    if (!def.keys.some((key) => (key.pose[field] ?? 0) > 0) || rig.seat === null) continue;
    const weights = Array.from({ length: frames }, (_, f) => {
      const { i0, i1, i2, i3, u } = bracket(
        def,
        wrap(def, (times[f] ?? 0) - CLIP_FOLLOW[`${side}Fore`]),
      );
      const w = (i: number): number => def.keys[i]?.pose[field] ?? 0;
      return Math.min(1, Math.max(0, catmull(w(i0), w(i1), w(i2), w(i3), u)));
    });
    fitReach(rig, rig.seat, side, posed, hipValues, weights, def.toMouth);
  }
  for (const { bone, values } of posed) {
    tracks.push(
      new QuaternionKeyframeTrack(`${bone.name}.quaternion`, Array.from(times), Array.from(values)),
    );
  }
  return tracks;
}

/**
 * A clip that is worked out the first time somebody plays it. There are
 * dozens and a raccoon plays a handful: building every one for every model
 * the moment it arrived held the whole page still. The mixer reads a clip's
 * tracks only when it makes the action, so nothing else can tell. It is
 * worked out from the source body, which has to stay at rest: whoever wants
 * to pose a raccoon poses a clone of it, as `CharacterRig` does.
 */
function clipWhenPlayed(name: string, def: AuthoredClipDef, rig: RigRest): AnimationClip {
  const clip = new AnimationClip(name, def.seconds, []);
  let tracks: KeyframeTrack[] | null = null;
  Object.defineProperty(clip, 'tracks', {
    enumerable: true,
    get: () => (tracks ??= buildTracks(def, rig)),
  });
  return clip;
}

/** The dear ones to work out: they are fitted to a seat, a mattress or his mouth. */
const FITTED = /^(seat|sleep|bed|car|drink|sip|eat)/;

/**
 * Works out the player's dear clips before he asks for them, one a task: his
 * first sit measured his whole body and built the clip in the frame he sat.
 */
export function workOutAhead(clips: readonly AnimationClip[]): void {
  taskEach(
    clips.filter(({ name }) => FITTED.test(name)).map((clip) => () => void clip.tracks.length),
  );
}

/** The lowest floor joint's height, in the model's own space, as posed now. */
function lowest(rig: RigRest): number {
  rig.root.updateMatrixWorld(true);
  let low = Infinity;
  for (const joint of rig.contacts) {
    low = Math.min(low, at.setFromMatrixPosition(joint.matrixWorld).y);
  }
  return low;
}

const at = new Vector3();
const lifted = new Vector3();

/**
 * Carries the hips so the lowest foot is on the floor in every frame, the
 * way a planted foot is: knees bend and the body comes down with them. The
 * model is posed frame by frame to measure it, and put back at rest after.
 */
function ground(
  rig: RigRest,
  hips: NonNullable<RigRest['hips']>,
  posed: readonly Posed[],
  values: Float32Array,
  frames: number,
): void {
  const parent = hips.bone.parent;
  if (rig.contacts.length === 0 || parent === null) return;
  const restLocal = posed.map(({ bone }) => bone.quaternion.clone());
  const restPosition = hips.bone.position.clone();
  const floor = lowest(rig);
  for (let f = 0; f < frames; f += 1) {
    posed.forEach(({ bone, values: v }) => {
      bone.quaternion.set(v[f * 4] ?? 0, v[f * 4 + 1] ?? 0, v[f * 4 + 2] ?? 0, v[f * 4 + 3] ?? 1);
    });
    hips.bone.position.set(values[f * 3] ?? 0, values[f * 3 + 1] ?? 0, values[f * 3 + 2] ?? 0);
    const drop = floor - lowest(rig);
    hips.bone.getWorldPosition(at);
    lifted.copy(at).setY(at.y + drop);
    parent.worldToLocal(at);
    parent.worldToLocal(lifted);
    hips.bone.position.add(lifted.sub(at));
    values.set([hips.bone.position.x, hips.bone.position.y, hips.bone.position.z], f * 3);
  }
  posed.forEach(({ bone }, i) => {
    const rest = restLocal[i];
    if (rest !== undefined) bone.quaternion.copy(rest);
  });
  hips.bone.position.copy(restPosition);
  rig.root.updateMatrixWorld(true);
}

function scaleOf(m: Matrix4): number {
  return new Vector3().setFromMatrixColumn(m, 0).length();
}

/** In the model's own space: the root's frame, whatever it is parented to. */
function intoRoot(root: Object3D, world: Vector3): Vector3 {
  return world.applyMatrix4(rootInverse.copy(root.matrixWorld).invert());
}
const rootInverse = new Matrix4();

/** Measures the body standing at rest for `fitSeat`, before any clip has posed it. */
function readSeatRig(
  root: Object3D,
  parts: Partial<Record<BodyPart, RestPart>>,
  contacts: readonly Object3D[],
  idle: AnimationClip | null,
  face: FaceRig | null,
): SeatRig | null {
  const hips = parts.hips?.bone;
  if (hips === undefined || contacts.length === 0) return null;
  /*
   * In the idle's first frame where the file has one: the pose the game
   * scales and centres him in. Stopping the mixer puts the rest back.
   */
  const mixer = idle === null ? null : new AnimationMixer(root);
  if (mixer !== null && idle !== null) {
    mixer.clipAction(idle).play();
    mixer.setTime(0);
  }
  const measured = measureSeatRig(root, hips, parts, contacts, face);
  mixer?.stopAllAction();
  mixer?.uncacheRoot(root);
  root.updateMatrixWorld(true);
  return measured;
}

function measureSeatRig(
  root: Object3D,
  hips: Object3D,
  parts: Partial<Record<BodyPart, RestPart>>,
  contacts: readonly Object3D[],
  face: FaceRig | null,
): SeatRig | null {
  root.updateMatrixWorld(true);
  const box = new Box3();
  root.traverse((child) => {
    if (!(child instanceof SkinnedMesh)) return;
    const { geometry } = child as SkinnedMesh;
    if (geometry.getAttribute('position') === undefined) return;
    const toRoot = new Matrix4().copy(root.matrixWorld).invert().multiply(child.matrixWorld);
    box.union(
      posedBox(child as SkinnedMesh)
        .clone()
        .applyMatrix4(toRoot),
    );
  });
  const height = box.max.y - box.min.y;
  if (box.isEmpty() || !(height > 0)) return null;
  const metres = CAMERA_READABILITY.characterHeight / height;
  const hipAt = intoRoot(root, hips.getWorldPosition(new Vector3()));
  const contactFloor = Math.min(
    ...contacts.map((joint) => intoRoot(root, joint.getWorldPosition(new Vector3())).y),
  );
  const legs: SeatLeg[] = [];
  for (const side of ['l', 'r'] as const) {
    const shinPart: BodyPart = side === 'l' ? 'lShin' : 'rShin';
    const footPart: BodyPart = side === 'l' ? 'lFoot' : 'rFoot';
    const shin = parts[shinPart]?.bone;
    const foot = parts[footPart]?.bone;
    const name = side === 'l' ? 'Left' : 'Right';
    if (shin === undefined || foot === undefined) continue;
    legs.push({
      shin,
      foot,
      shinPart,
      footPart,
      contacts: contacts.filter((joint) => strip(joint.name).startsWith(`mixamorig${name}`)),
    });
  }
  return {
    metres,
    floorY: box.min.y,
    middle: box.getCenter(new Vector3()),
    standHipM: (hipAt.y - box.min.y) * metres,
    /* The way every authored clip is keyed to face (`keys.ts`); the idle stands turned. */
    forward: new Vector3(0, 0, 1),
    contactFloor,
    legs,
    mouth: measureMouth(root, parts.head?.bone, metres, face),
  };
}

/** How far either side of his middle, under and over his skull joint, his mouth is looked for. */
const MOUTH_HALF_WIDTH_M = 0.03;
const MOUTH_BELOW_SKULL_M = 0.04;
const MOUTH_ABOVE_SKULL_M = 0.06;

/**
 * His mouth: the skin it is drawn on (`mouthVertex`), a lip's thickness out.
 * For a body with no drawn face, under the tip of his nose (`MOUTH_UNDER_NOSE_M`), the nose
 * being the furthest-forward fur level with his skull joint, down his
 * middle. Higher up a cap's peak or a pair of shades can stick out
 * further, so the band is kept to the snout.
 */
function measureMouth(
  root: Object3D,
  head: Object3D | undefined,
  metres: number,
  face: FaceRig | null,
): SeatRig['mouth'] {
  if (head === undefined) return null;
  const skull = intoRoot(root, head.getWorldPosition(new Vector3())).clone();
  const v = new Vector3();
  const toRoot = new Matrix4().copy(root.matrixWorld).invert();
  let best = null as Vector3 | null;
  let drawn = null as Vector3 | null;
  root.traverse((child) => {
    if (!(child instanceof SkinnedMesh)) return;
    const mesh = child as SkinnedMesh;
    const position = mesh.geometry.getAttribute('position');
    if (position === undefined) return;
    const points = posedPoints(mesh);
    const at = face === null ? -1 : mouthVertex(position, face);
    if (at >= 0) {
      v.fromArray(points, at * 3)
        .applyMatrix4(mesh.matrixWorld)
        .applyMatrix4(toRoot);
      if (drawn === null || v.z > drawn.z) drawn = v.clone();
    }
    for (let i = 0; i < position.count; i += 1) {
      v.fromArray(points, i * 3)
        .applyMatrix4(mesh.matrixWorld)
        .applyMatrix4(toRoot);
      if (Math.abs(v.x - skull.x) * metres > MOUTH_HALF_WIDTH_M) continue;
      const up = (v.y - skull.y) * metres;
      if (up < -MOUTH_BELOW_SKULL_M || up > MOUTH_ABOVE_SKULL_M) continue;
      if (best === null || v.z > best.z) best = v.clone();
    }
  });
  if (drawn !== null) {
    drawn.z += LIPS_AHEAD_M / metres;
    return { head, at: head.worldToLocal(drawn.applyMatrix4(root.matrixWorld)) };
  }
  if (best === null) return null;
  const [down, back] = MOUTH_UNDER_NOSE_M;
  best.y -= down / metres;
  best.z -= back / metres;
  return { head, at: head.worldToLocal(best.applyMatrix4(root.matrixWorld)) };
}

const swing = new Quaternion();
const shinWorld = new Quaternion();
const footWorld = new Quaternion();
const swung = new Quaternion();
const parentInverse = new Quaternion();
const parentWorld = new Quaternion();
const sideways = new Vector3();
const LEVEL_UP = new Vector3(0, 1, 0);

/**
 * The lowest of these joints, in the model's own space, from the world
 * matrices as they stand: whoever moved a bone has already carried it down.
 * Posing the whole body again for each of the eighteen steps of a swing was
 * most of the cost of putting a raccoon on screen.
 */
function lowestOf(toRoot: Matrix4, joints: readonly Object3D[]): number {
  let low = Infinity;
  for (const joint of joints) {
    low = Math.min(low, at.setFromMatrixPosition(joint.matrixWorld).applyMatrix4(toRoot).y);
  }
  return low;
}

/** How the leg about to be swung stands now, in the world: read once, before the first step of a swing. */
function readSwing(leg: SeatLeg): void {
  leg.foot.getWorldQuaternion(footWorld);
  leg.shin.getWorldQuaternion(shinWorld);
  leg.shin.parent?.getWorldQuaternion(parentInverse).invert();
}

/**
 * Swings one shin forward about the knee by `angle` (radians) from where
 * `readSwing` found it, the foot kept level as it was.
 */
function swingShin(leg: SeatLeg, angle: number): void {
  swing.setFromAxisAngle(sideways, angle);
  swung.multiplyQuaternions(swing, shinWorld);
  leg.shin.quaternion.multiplyQuaternions(parentInverse, swung);
  leg.foot.quaternion.copy(swung).invert().multiply(footWorld);
  leg.shin.updateWorldMatrix(false, true);
}

/**
 * Fits a seated clip to this body (`AuthoredClipDef.seat`). Frame by frame:
 * the hips go to the height the keys mean on the reference body, the same
 * for everyone on the seat itself and eased up to his own standing height
 * as he rises, over his own middle; then each shin swings forward, the foot
 * kept level, until the sole is on the floor. The model is posed to measure
 * it and put back at rest after, as `ground` does.
 */
function fitSeat(
  rig: RigRest,
  seat: SeatRig,
  hips: NonNullable<RigRest['hips']>,
  posed: readonly Posed[],
  values: Float32Array,
  intended: readonly { readonly up: number; readonly forward: number }[],
): void {
  const parent = hips.bone.parent;
  if (parent === null || intended.length === 0) return;
  const root = rig.root;
  const restLocal = posed.map(({ bone }) => bone.quaternion.clone());
  const restPosition = hips.bone.position.clone();
  const byPart = new Map(posed.map((p) => [p.part, p]));
  const seatM = Math.min(...intended.map((i) => i.up));
  const rise = (seat.standHipM - seatM) / Math.max(1e-6, STAND_HIP_M - seatM);
  sideways.crossVectors(seat.forward, LEVEL_UP).normalize();
  /* Into world space for the swing: the model's own space may sit under a turned parent. */
  sideways.transformDirection(root.matrixWorld);
  const toRoot = new Matrix4().copy(root.matrixWorld).invert();
  const target = new Vector3();
  const now = new Vector3();
  intended.forEach((want, f) => {
    posed.forEach(({ bone, values: v }) => {
      bone.quaternion.set(v[f * 4] ?? 0, v[f * 4 + 1] ?? 0, v[f * 4 + 2] ?? 0, v[f * 4 + 3] ?? 1);
    });
    hips.bone.position.set(values[f * 3] ?? 0, values[f * 3 + 1] ?? 0, values[f * 3 + 2] ?? 0);
    const upM = want.up <= seatM ? want.up : seatM + (want.up - seatM) * rise;
    const aheadM = HIP_AHEAD_OF_MIDDLE_M + want.forward;
    target
      .copy(seat.middle)
      .setY(seat.floorY + upM / seat.metres)
      .addScaledVector(seat.forward, aheadM / seat.metres);
    root.updateMatrixWorld(true);
    hips.bone.getWorldPosition(now);
    target.applyMatrix4(root.matrixWorld);
    parent.worldToLocal(now);
    parent.worldToLocal(target);
    hips.bone.position.add(target.sub(now));
    hips.bone.updateWorldMatrix(false, true);
    values.set([hips.bone.position.x, hips.bone.position.y, hips.bone.position.z], f * 3);
    for (const leg of seat.legs) {
      const shinTrack = byPart.get(leg.shinPart);
      const footTrack = byPart.get(leg.footPart);
      if (shinTrack === undefined || footTrack === undefined || leg.contacts.length === 0) continue;
      if (lowestOf(toRoot, leg.contacts) >= seat.contactFloor) continue;
      readSwing(leg);
      /* Bisect the swing: through the floor at nought, clear of it at the far end. */
      let low = 0;
      let high = SHIN_SWING_MAX;
      for (let i = 0; i < 18; i += 1) {
        const mid = (low + high) / 2;
        swingShin(leg, mid);
        if (lowestOf(toRoot, leg.contacts) < seat.contactFloor) low = mid;
        else high = mid;
      }
      swingShin(leg, high);
      const s = leg.shin.quaternion;
      const t = leg.foot.quaternion;
      shinTrack.values.set([s.x, s.y, s.z, s.w], f * 4);
      footTrack.values.set([t.x, t.y, t.z, t.w], f * 4);
    }
  });
  posed.forEach(({ bone }, i) => {
    const rest = restLocal[i];
    if (rest !== undefined) bone.quaternion.copy(rest);
  });
  hips.bone.position.copy(restPosition);
  root.updateMatrixWorld(true);
}

/** The furthest a shin swings forward to put a sole down: knee nearly straight. */
const SHIN_SWING_MAX = 1.45;

const reachAt = new Vector3();
const shoulderAt = new Vector3();
const elbowAt = new Vector3();
const wristAt = new Vector3();
const toward = new Vector3();
const bendOut = new Vector3();
const elbowTo = new Vector3();
const boneWorld = new Quaternion();
const reachTurn = new Quaternion();

/** Turns a bone in world space by `by`, keeping it on its parent. */
function turnInWorld(bone: Object3D, by: Quaternion): void {
  const parent = bone.parent;
  if (parent === null) return;
  bone.getWorldQuaternion(boneWorld).premultiply(by);
  parent.getWorldQuaternion(parentWorld);
  bone.quaternion.copy(parentWorld.invert().multiply(boneWorld));
  bone.updateWorldMatrix(false, true);
}

/** Passes of reach and re-aim that settle a held rim on the lips. */
const REACH_SETTLE = 4;
const lipsAt = new Vector3();
const rimAt = new Vector3();
const wristGoal = new Vector3();

/**
 * Where a paw holds a can's rim, metres in the paw's own frame: the right
 * paw's socket (`wearSockets.ts`) and the can across the knuckles
 * (`pawGrip.ts`), its top end. A cup or a can is what goes to a mouth.
 */
const HELD = heldPlacement('fizz-can');
const RIM_IN_PAW_M: readonly [number, number, number] = rimInPaw();
/** The can's length, base to rim, in the paw's own frame: its up turned by the grip's roll. */
const CAN_IN_PAW = new Vector3(0, 1, 0).applyAxisAngle(new Vector3(0, 0, 1), HELD?.roll ?? 0);

function rimInPaw(): [number, number, number] {
  const [sx, sy, sz] = socketDef('hand-right').offset;
  if (HELD === null) return [sx, sy, sz];
  return [sx + HELD.base[0] + HELD.length, sy + HELD.base[1], sz + HELD.base[2]];
}

const canNow = new Vector3();
const canWant = new Vector3();
const tipTurn = new Quaternion();
const NO_TURN = new Quaternion();

/** Turns the paw so the can (its length `along`, in the paw's frame) points `want` (world), by `weight` of the way. */
function tipCan(hand: Object3D, along: Vector3, want: Vector3, weight: number): void {
  hand.getWorldQuaternion(boneWorld);
  canNow.copy(along).applyQuaternion(boneWorld);
  tipTurn.setFromUnitVectors(canNow, want).slerp(NO_TURN, 1 - weight);
  turnInWorld(hand, tipTurn);
}

const offLine = new Vector3();
const nearLine = new Vector3();
const rollTurn = new Quaternion();

/**
 * Rolls the paw about the line of what it holds (`line`, world) so the paw
 * is on the side of the thing nearest his own shoulder: the thing's end
 * stays at his lips and his wrist comes as close to him as it can. A held
 * thing reaches his mouth from underneath and outside, the way an arm
 * comes; left as the keys rolled it, a short arm could not get there.
 */
function rollNear(
  armBone: Object3D,
  hand: Object3D,
  endInPaw: Vector3,
  line: Vector3,
  lips: Vector3,
  weight: number,
): void {
  hand.getWorldQuaternion(boneWorld);
  /* From the wrist out to the thing's end, and the part of that across the line. */
  offLine.copy(endInPaw).applyQuaternion(boneWorld);
  const alongLine = offLine.dot(line);
  offLine.addScaledVector(line, -alongLine);
  /* Where the wrist would best be: toward the shoulder from the end, across the line. */
  armBone.getWorldPosition(shoulderAt);
  nearLine.copy(lips).addScaledVector(line, -alongLine).sub(shoulderAt);
  nearLine.addScaledVector(line, -nearLine.dot(line));
  if (offLine.lengthSq() < 1e-10 || nearLine.lengthSq() < 1e-10) return;
  const angle =
    Math.atan2(line.dot(reachAt.crossVectors(offLine, nearLine)), offLine.dot(nearLine)) * weight;
  turnInWorld(hand, rollTurn.setFromAxisAngle(line, angle));
}

/** The rim's place in the world, for a paw posed as it is now. */
function rimOf(hand: Object3D, inPaw: Vector3, out: Vector3): Vector3 {
  hand.getWorldQuaternion(boneWorld);
  return hand.getWorldPosition(out).add(reachAt.copy(inPaw).applyQuaternion(boneWorld));
}

/** Two bones: turns the upper arm and forearm so the wrist meets `goal`, the elbow bent as it was. */
function reachWrist(armBone: Object3D, foreBone: Object3D, hand: Object3D, goal: Vector3): void {
  armBone.getWorldPosition(shoulderAt);
  foreBone.getWorldPosition(elbowAt);
  hand.getWorldPosition(wristAt);
  const upper = shoulderAt.distanceTo(elbowAt);
  const lower = elbowAt.distanceTo(wristAt);
  const span = Math.min(
    upper + lower - 1e-4,
    Math.max(Math.abs(upper - lower) + 1e-4, shoulderAt.distanceTo(goal)),
  );
  toward.subVectors(goal, shoulderAt).normalize();
  bendOut.subVectors(elbowAt, shoulderAt);
  bendOut.addScaledVector(toward, -bendOut.dot(toward));
  if (bendOut.lengthSq() < 1e-12) return;
  bendOut.normalize();
  const along = (upper * upper + span * span - lower * lower) / (2 * span);
  const out = Math.sqrt(Math.max(0, upper * upper - along * along));
  elbowTo.copy(shoulderAt).addScaledVector(toward, along).addScaledVector(bendOut, out);
  reachTurn.setFromUnitVectors(
    reachAt.subVectors(elbowAt, shoulderAt).normalize(),
    toward.subVectors(elbowTo, shoulderAt).normalize(),
  );
  turnInWorld(armBone, reachTurn);
  foreBone.getWorldPosition(elbowAt);
  hand.getWorldPosition(wristAt);
  reachTurn.setFromUnitVectors(
    reachAt.subVectors(wristAt, elbowAt).normalize(),
    toward.subVectors(goal, elbowAt).normalize(),
  );
  turnInWorld(foreBone, reachTurn);
}

/**
 * Carries a paw to this body's own mouth (`KeyPose.rPawToMouth`). Frame by
 * frame, as the clip has posed him: the rim of what the paw holds (a can,
 * placed as `CarriedThing` places it) goes to the front of his mouth,
 * blended in by the keys' weight. The upper arm and forearm are turned to
 * reach it (two bones, the elbow kept on the side it was bent to) and the
 * paw is turned so the can tips to his lips (`CAN_AT_LIPS_TILT`), base up.
 * A short arm under a big head reaches as far as it can.
 */
function fitReach(
  rig: RigRest,
  seat: SeatRig,
  side: 'l' | 'r',
  posed: readonly Posed[],
  hipValues: Float32Array | null,
  weights: readonly number[],
  held: AuthoredClipDef['toMouth'],
): void {
  const arm = posed.find((p) => p.part === `${side}Arm`);
  const fore = posed.find((p) => p.part === `${side}Fore`);
  const paw = posed.find((p) => p.part === `${side}Hand`);
  const mouth = seat.mouth;
  if (arm === undefined || fore === undefined || paw === undefined || mouth === null) return;
  const hand = paw.bone;
  const root = rig.root;
  const hips = rig.hips;
  const restLocal = posed.map(({ bone }) => bone.quaternion.clone());
  const restPosition = hips?.bone.position.clone() ?? null;
  /* A can's rim, or the end of whatever the clip says he holds (`toMouth`). */
  const rimInPaw = new Vector3(...(held?.point ?? RIM_IN_PAW_M));
  const along = held === undefined ? CAN_IN_PAW.clone() : new Vector3(...held.axis).normalize();
  if (side === 'l') {
    rimInPaw.x = -rimInPaw.x;
    if (held !== undefined) along.x = -along.x;
  }
  if (held !== undefined) {
    /* A thing lies out from this body's own palm, fat or thin (`palmOf`), as it will when drawn. */
    const perUnit = (scaleOf(hand.matrixWorld) * seat.metres) / scaleOf(root.matrixWorld);
    rimInPaw.x += (side === 'r' ? -1 : 1) * (palmOf(root, hand, perUnit) - PAW.palmM);
  }
  rimInPaw.multiplyScalar(scaleOf(root.matrixWorld) / seat.metres);
  const [tx, ty, tz] = held?.tilt ?? CAN_AT_LIPS_TILT;
  const tilt = new Vector3(side === 'r' ? tx : -tx, ty, tz).normalize();
  weights.forEach((weight, f) => {
    if (weight <= 0) return;
    posed.forEach(({ bone, values: v }) => {
      bone.quaternion.set(v[f * 4] ?? 0, v[f * 4 + 1] ?? 0, v[f * 4 + 2] ?? 0, v[f * 4 + 3] ?? 1);
    });
    if (hips !== null && hipValues !== null) {
      const v = hipValues;
      hips.bone.position.set(v[f * 3] ?? 0, v[f * 3 + 1] ?? 0, v[f * 3 + 2] ?? 0);
    }
    root.updateMatrixWorld(true);
    mouth.head.localToWorld(lipsAt.copy(mouth.at));
    rimOf(hand, rimInPaw, rimAt);
    lipsAt.lerpVectors(rimAt, lipsAt, weight);
    hand.getWorldPosition(wristGoal).add(lipsAt).sub(rimAt);
    /* The rim sits off the wrist at the paw's turn, which the reach changes: settle it. */
    canWant.copy(tilt).transformDirection(root.matrixWorld);
    for (let i = 0; i < REACH_SETTLE; i += 1) {
      reachWrist(arm.bone, fore.bone, hand, wristGoal);
      tipCan(hand, along, canWant, weight);
      if (held !== undefined) rollNear(arm.bone, hand, rimInPaw, canWant, lipsAt, weight);
      rimOf(hand, rimInPaw, rimAt);
      wristGoal.add(lipsAt).sub(rimAt);
    }
    for (const track of [arm, fore, paw]) {
      const b = track.bone.quaternion;
      track.values.set([b.x, b.y, b.z, b.w], f * 4);
    }
  });
  posed.forEach(({ bone }, i) => {
    const rest = restLocal[i];
    if (rest !== undefined) bone.quaternion.copy(rest);
  });
  if (hips !== null && restPosition !== null) hips.bone.position.copy(restPosition);
  root.updateMatrixWorld(true);
}

const built = new WeakMap<Object3D, readonly AnimationClip[]>();

/** Every authored clip for this model, each built once, when first played, and shared. */
export function authoredClips(
  source: Object3D,
  fileClips: readonly AnimationClip[] = [],
  /** Where his mouth is drawn, for whatever he drinks from (`FACE_RIGS`). */
  face: FaceRig | null = null,
): readonly AnimationClip[] {
  const known = built.get(source);
  if (known !== undefined) return known;
  const rig = readRest(source, fileClips.find((clip) => clip.name === 'idle') ?? null, face);
  const clips =
    rig === null
      ? []
      : Object.entries(AUTHORED_CLIP_DEFS).map(([name, def]) => clipWhenPlayed(name, def, rig));
  built.set(source, clips);
  return clips;
}
