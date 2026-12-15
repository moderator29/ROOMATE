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
  Euler,
  type Matrix4,
  Quaternion,
  QuaternionKeyframeTrack,
  SkinnedMesh,
  Vector3,
  VectorKeyframeTrack,
  type KeyframeTrack,
  type Object3D,
} from 'three';
import {
  AUTHORED_CLIP_DEFS,
  BODY_PARTS,
  CLIP_FOLLOW,
  type AuthoredClipDef,
  type BodyPart,
  type KeyPose,
} from '@roomate/content';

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
}

function strip(name: string): string {
  return name.replace(/:/g, '');
}

/** Reads the rest pose off a model that no mixer has touched. */
export function readRest(root: Object3D): RigRest | null {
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
  return { parts, others, hips, height, root, contacts };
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

/** One clip, built on one rig. */
export function buildClip(name: string, def: AuthoredClipDef, rig: RigRest): AnimationClip {
  const solved = def.keys.map((key) => solve(rig, key.pose));
  const frames = Math.round(def.seconds * FPS) + 1;
  const times = new Float32Array(frames);
  for (let f = 0; f < frames; f += 1) times[f] = Math.min(def.seconds, f / FPS);
  const tracks: KeyframeTrack[] = [];
  const posed: { readonly bone: Object3D; readonly values: Float32Array }[] = [];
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
    posed.push({ bone: rest.bone, values });
    tracks.push(
      new QuaternionKeyframeTrack(
        `${rest.bone.name}.quaternion`,
        Array.from(times),
        Array.from(values),
      ),
    );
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
    tracks.push(
      new VectorKeyframeTrack(`${hips.bone.name}.position`, Array.from(times), Array.from(values)),
    );
  }
  return new AnimationClip(name, def.seconds, tracks);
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
  posed: readonly { readonly bone: Object3D; readonly values: Float32Array }[],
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

const built = new WeakMap<Object3D, readonly AnimationClip[]>();

/** Every authored clip, built for this model once and shared. */
export function authoredClips(source: Object3D): readonly AnimationClip[] {
  const known = built.get(source);
  if (known !== undefined) return known;
  const rig = readRest(source);
  const clips =
    rig === null
      ? []
      : Object.entries(AUTHORED_CLIP_DEFS).map(([name, def]) => buildClip(name, def, rig));
  built.set(source, clips);
  return clips;
}
