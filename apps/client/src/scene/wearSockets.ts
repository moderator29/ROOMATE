/**
 * Where a worn thing hangs on a raccoon.
 *
 * `packages/content` says which slot an item fills and names the socket that
 * slot sits on — `head-top`, `eyes`, `neck`, `chest`, `hand-right`, `feet` —
 * in plain language, because content holds no three.js and must stay true
 * whatever the skeleton turns out to be. This is the one file that turns a
 * socket into a joint, which is what keeps the catalogue from having to know
 * a bone name.
 *
 * The three generated raccoons are auto-rigged, so their joints carry the
 * usual humanoid names. Each socket lists the joints it would accept, best
 * first: a rig that spells `Head` differently, or a model that arrives with
 * no skeleton at all, costs one more name here rather than a rewrite.
 *
 * When no joint answers, the thing still goes on. It hangs off the character's
 * own root at a measured fraction of its height instead — a cap slightly over
 * the top, slippers on the floor — so a placeholder capsule, or a model whose
 * rig has been swapped, never leaves a player's purchase invisible. A thing
 * that sits a centimetre out is a thing a player can see they bought; a thing
 * that is not drawn is a refund request.
 */

import { Box3, Matrix4, Quaternion, SkinnedMesh, Vector3, type Object3D } from 'three';
import { CHARACTER_HEIGHT_M } from './normaliseCharacter.ts';

export type Vec3 = [number, number, number];

interface SocketDef {
  /** Joint names to look for, best first. */
  readonly joints: readonly string[];
  /** Metres from the joint's own origin, in the joint's space. */
  readonly offset: Vec3;
  /**
   * Where it hangs when no joint answers: a share of the character's height,
   * measured from the floor under the feet.
   */
  readonly fallbackHeight: number;
  /** Metres forward of the body centre, for the fallback. */
  readonly fallbackForward: number;
  /**
   * Keep the thing level instead of taking the joint's own turn.
   *
   * A bone's local axes are the rigger's business, not ours: the crown joint
   * on these raccoons lies on its side, so a cap that copied it came out
   * edge-on. Everything that sits on a body — a cap, shades, a chain — stays
   * level with the raccoon and only follows where the joint goes. A thing
   * held in a paw takes the paw's turn, because that is the whole point of
   * holding it.
   */
  readonly upright: boolean;
}

/**
 * The joint each socket rides, and where it sits when there is none.
 *
 * The heights are fractions of `CHARACTER_HEIGHT_M`, which is the contract
 * every character is seated to, so they hold for a tall raccoon and a short
 * one alike.
 */
const SOCKETS: Readonly<Record<string, SocketDef>> = {
  /*
   * glTF cannot carry a colon in a node name, so the generated rigs arrive
   * as `mixamorigHead`, not `mixamorig:Head`. Both spellings are listed, and
   * the plain ones after them, so a rig exported another way still answers.
   * `HeadTop_End` is the crown itself, which is where a hat goes.
   */
  'head-top': {
    /*
     * The head joint with a lift, not `HeadTop_End`. The crown joint on
     * these rigs sits behind and above the skull, so a hat hung on it rode
     * off the back of the head; the head joint is where the shades land, and
     * the top of the skull is a measured lift above it.
     */
    joints: ['mixamorigHead', 'mixamorig:Head', 'mixamorigHeadTop_End', 'Head', 'head'],
    offset: [0, 0.32, 0],
    fallbackHeight: 0.95,
    fallbackForward: 0,
    upright: true,
  },
  eyes: {
    joints: ['mixamorigHead', 'mixamorig:Head', 'Head', 'head'],
    offset: [0, 0.05, 0.1],
    fallbackHeight: 0.88,
    fallbackForward: 0.12,
    upright: true,
  },
  neck: {
    /*
     * The throat, measured down from the head rather than up from the neck
     * joint: on these rigs `Neck` sits low enough that a scarf hung on it
     * came out as a hoop round the chest.
     */
    joints: ['mixamorigHead', 'mixamorig:Head', 'mixamorigNeck', 'Neck', 'neck'],
    offset: [0, -0.03, 0.04],
    fallbackHeight: 0.78,
    fallbackForward: 0.1,
    upright: true,
  },
  /*
   * A body garment wraps the torso rather than sitting on the front of it,
   * so this is centred on the spine instead of pushed forward the way a
   * pinned badge would be. Down a little from Spine2, which is the top of
   * the chest: the shell has to cover the belly as well as the ribs.
   */
  chest: {
    joints: ['mixamorigSpine2', 'mixamorig:Spine2', 'mixamorigSpine1', 'Spine', 'chest'],
    offset: [0, -0.08, 0.05],
    fallbackHeight: 0.62,
    fallbackForward: 0.02,
    upright: true,
  },
  /*
   * Trousers. The hips joint is the root of both legs, so a pair hung here
   * follows the walk from the waist and the legs themselves are drawn down
   * from it — which is as far as a rigid garment can honestly go without a
   * second skin on the skeleton. See the report: this is the known limit.
   */
  hips: {
    joints: ['mixamorigHips', 'mixamorig:Hips', 'Hips', 'hips', 'root'],
    offset: [0, -0.02, 0],
    fallbackHeight: 0.46,
    fallbackForward: 0.01,
    upright: true,
  },
  'hand-right': {
    joints: ['mixamorigRightHand', 'mixamorig:RightHand', 'RightHand', 'hand_r'],
    offset: [0, -0.02, 0.02],
    fallbackHeight: 0.46,
    fallbackForward: 0.16,
    upright: false,
  },
  feet: {
    joints: ['mixamorigLeftFoot', 'mixamorig:LeftFoot', 'mixamorigHips', 'Hips', 'root'],
    offset: [0, 0, 0],
    fallbackHeight: 0.03,
    fallbackForward: 0.04,
    upright: true,
  },
};

/** Every socket a slot could name, so a lookup never returns undefined. */
export function socketDef(socket: string): SocketDef {
  return SOCKETS[socket] ?? SOCKETS['chest'] ?? FALLBACK;
}

const FALLBACK: SocketDef = {
  joints: [],
  offset: [0, 0, 0],
  fallbackHeight: 0.6,
  fallbackForward: 0.1,
  upright: true,
};

/** The first joint of these names found under `root`, or null. */
export function findJoint(root: Object3D, names: readonly string[]): Object3D | null {
  for (const name of names) {
    const found = root.getObjectByName(name);
    if (found) return found;
  }
  return null;
}

/** Where a worn thing sits: the joint it follows, or a height off the root. */
export interface SocketMount {
  /** The joint it copies each frame, or null when the rig has none. */
  readonly joint: Object3D | null;
  /** Metres off that joint, or off the floor under the feet when there is none. */
  readonly offset: Vec3;
  /** Whether it stays level with the raccoon instead of taking the joint's turn. */
  readonly upright: boolean;
}

/**
 * Work out where to hang the thing in a slot.
 *
 * `root` is the character's own group, whose origin is the floor under the
 * feet; the joints, if there are any, are somewhere inside it.
 */
export function mountFor(root: Object3D, socket: string): SocketMount {
  const def = socketDef(socket);
  const joint = findJoint(root, def.joints);
  if (joint !== null) return { joint, offset: def.offset, upright: def.upright };
  return {
    joint: null,
    offset: [0, def.fallbackHeight * CHARACTER_HEIGHT_M, def.fallbackForward],
    upright: def.upright,
  };
}

/**
 * How big this raccoon is drawn, against the one the offsets were written for.
 *
 * Every offset in this file is in metres on a character seated to
 * `CHARACTER_HEIGHT_M`. The flat seats its raccoons; a preview stage does it
 * a few frames later and to its own framing, so a cap sized in absolute
 * metres sat a hand above the head there while it sat on the head in the
 * living room. Measuring the body each time and scaling the offsets and the
 * thing itself by what comes back is what makes one socket table right in
 * both places — and right again for a raccoon the player has made taller.
 *
 * Only the skinned body counts: the worn things hang beside it in the same
 * group, and a cap measuring itself would grow every time it was measured.
 */
export function characterFit(root: Object3D): number {
  BOX.makeEmpty();
  root.traverse((child) => {
    if (child instanceof SkinnedMesh) BOX.expandByObject(child);
  });
  if (BOX.isEmpty()) return 1;
  BOX.getSize(SIZE);
  root.updateWorldMatrix(true, false);
  root.matrixWorld.decompose(POSITION, ROTATION, SCALE);
  const metres = SCALE.y === 0 ? SIZE.y : SIZE.y / SCALE.y;
  const fit = metres / CHARACTER_HEIGHT_M;
  // A measurement taken mid-pose, or before the model is seated, must not
  // throw a cap across the room.
  return Number.isFinite(fit) && fit > 0.2 && fit < 5 ? fit : 1;
}

/**
 * Follow a joint without inheriting its scale.
 *
 * A worn thing is **not** parented to the bone. The generated rigs are not
 * authored at one unit to one metre inside the skeleton — a joint's own space
 * carries whatever scale the chain above it has — so a cap built at real size
 * and hung off the head came out the size of the raccoon, and a cap scaled to
 * suit one model was wrong on the next.
 *
 * Instead the thing lives beside the model, in the character's own space
 * where a metre is a metre, and copies the joint's position and rotation each
 * frame. The scale never travels; the animation does, and nothing has to be
 * measured per model.
 */
export function followJoint(
  joint: Object3D,
  root: Object3D,
  piece: Object3D,
  offset: Vec3,
  upright = true,
): void {
  joint.updateWorldMatrix(true, false);
  root.updateWorldMatrix(true, false);
  LOCAL.copy(root.matrixWorld).invert().multiply(joint.matrixWorld);
  LOCAL.decompose(POSITION, ROTATION, SCALE);
  piece.position.copy(POSITION);
  // Level with the raccoon, who is already turned by the group above this
  // one, or turned with the joint when the thing is held rather than worn.
  if (upright) piece.quaternion.identity();
  else piece.quaternion.copy(ROTATION);
  piece.translateX(offset[0]);
  piece.translateY(offset[1]);
  piece.translateZ(offset[2]);
}

/*
 * Scratch values. This runs once per worn thing per frame on a phone, so it
 * allocates nothing.
 */
const BOX = new Box3();
const SIZE = new Vector3();
const LOCAL = new Matrix4();
const POSITION = new Vector3();
const ROTATION = new Quaternion();
const SCALE = new Vector3();

const VERTEX = new Vector3();
const TO_ROOT = new Matrix4();

function quantile(values: number[], q: number): number {
  if (values.length === 0) return 0;
  values.sort((a, b) => a - b);
  return values[Math.min(values.length - 1, Math.floor(values.length * q))] ?? 0;
}

/** How much of a skin weight on the spine makes a vertex part of the torso. */
const TORSO_WEIGHT = 0.5;
/** How far a garment may stretch or shrink to meet a body, on any axis. */
const TORSO_STRETCH = { min: 0.6, max: 2.6 } as const;
/** How much a garment stands proud of the fur it is measured against. */
const TORSO_EASE = 1.22;

export interface BodyFit {
  /** From the spine joint to the middle of the garment's barrel, in the character's space. */
  readonly centre: Vec3;
  /** Multipliers on the garment as it is cut, to wrap this torso. */
  readonly scale: Vec3;
  /** The spine joint's turn when the torso was measured. See `HeadFit.bindTurn`. */
  readonly bindTurn: Quaternion;
}

export interface BodyShell {
  readonly halfWidth: number;
  readonly halfDepth: number;
  /** From the bottom of the hem to the top of the shoulders, as cut. */
  readonly height: number;
  /** From the bottom of the hem to the middle of the barrel, as cut. */
  readonly hemToCentre: number;
}

const bodyCache = new WeakMap<object, BodyFit | null>();

function firstSkinned(root: Object3D): SkinnedMesh | null {
  let body: SkinnedMesh | null = null;
  root.traverse((child) => {
    if (body === null && child instanceof SkinnedMesh) body = child;
  });
  return body;
}

/**
 * Where this raccoon's torso really is, read off the vertices its spine
 * bones carry.
 *
 * A hooded top hung a fixed drop below the top of the chest sat on the
 * Boss's shoulders like a collar and rode behind the slimmer raccoons'
 * necks: every model has its own build and its own spine. So each is
 * measured once, in the pose it stands in: the top and bottom of the torso,
 * its width and its depth, and the garment is stretched to wrap that, fur
 * and all. Cached per model geometry; the answer is relative to the spine
 * joint, so it holds wherever the raccoon stands.
 */
export function bodyFit(root: Object3D, joint: Object3D, shell: BodyShell): BodyFit | null {
  const mesh = firstSkinned(root);
  if (mesh === null) return null;
  const known = bodyCache.get(mesh.geometry);
  if (known !== undefined) return known;

  /* The spine and the hips: on these rigs the belly is carried by the hips. */
  const spine = new Set<number>();
  mesh.skeleton.bones.forEach((bone, i) => {
    if (/spine|hips/i.test(bone.name)) spine.add(i);
  });
  const position = mesh.geometry.getAttribute('position');
  const index = mesh.geometry.getAttribute('skinIndex');
  const weight = mesh.geometry.getAttribute('skinWeight');
  if (spine.size === 0 || position === undefined || index === undefined || weight === undefined) {
    bodyCache.set(mesh.geometry, null);
    return null;
  }
  root.updateMatrixWorld(true);
  TO_ROOT.copy(root.matrixWorld).invert().multiply(mesh.matrixWorld);
  LOCAL.copy(root.matrixWorld).invert().multiply(joint.matrixWorld);
  const bindTurn = new Quaternion();
  LOCAL.decompose(JOINT_AT, bindTurn, SCALE);

  const xs: number[] = [];
  const ys: number[] = [];
  const zs: number[] = [];
  for (let i = 0; i < position.count; i += 1) {
    let w = 0;
    for (let k = 0; k < 4; k += 1)
      if (spine.has(index.getComponent(i, k))) w += weight.getComponent(i, k);
    if (w < TORSO_WEIGHT) continue;
    VERTEX.fromBufferAttribute(position, i);
    mesh.applyBoneTransform(i, VERTEX).applyMatrix4(TO_ROOT);
    xs.push(VERTEX.x);
    ys.push(VERTEX.y);
    zs.push(VERTEX.z);
  }
  if (xs.length < 20) {
    bodyCache.set(mesh.geometry, null);
    return null;
  }
  const low = quantile([...ys], 0.03);
  const high = quantile([...ys], 0.97);
  const left = quantile([...xs], 0.02);
  const right = quantile([...xs], 0.98);
  const back = quantile([...zs], 0.02);
  const front = quantile([...zs], 0.98);
  const clamp = (v: number): number =>
    Number.isFinite(v) ? Math.min(TORSO_STRETCH.max, Math.max(TORSO_STRETCH.min, v)) : 1;
  const tall = clamp((high - low) / shell.height);
  const fit: BodyFit = {
    centre: [
      (left + right) / 2 - JOINT_AT.x,
      low + shell.hemToCentre * tall - JOINT_AT.y,
      (back + front) / 2 - JOINT_AT.z,
    ],
    scale: [
      clamp(((right - left) / 2 / shell.halfWidth) * TORSO_EASE),
      tall,
      clamp(((front - back) / 2 / shell.halfDepth) * TORSO_EASE),
    ],
    bindTurn,
  };
  bodyCache.set(mesh.geometry, fit);
  return fit;
}

/**
 * The face width, at eye level in the character's own space, that the hats,
 * phones and shades in `WornItems` were drawn at scale 1 for. Measured off
 * the grid (`?weargrid=`): the cook's face, where they always fitted.
 */
const REFERENCE_HEAD_WIDTH = 0.4;
/** How much of a skin weight makes a vertex part of the head. */
const HEAD_WEIGHT = 0.5;
/** How far down from the crown a hat sits, as a share of the head's height. */
const HAT_SINK = 0.18;
/** Eye level, as a share of the head's height above the head joint. */
const EYE_LEVEL = 0.5;

export interface HeadFit {
  /** From the head joint to where a hat sits on the crown, in the character's space. */
  readonly top: Vec3;
  /** From the head joint to the front of the face at eye level. */
  readonly eyes: Vec3;
  /** How much bigger than the drawn-for head this one is: scales head and face things. */
  readonly scale: number;
  /**
   * The head joint's turn, in the character's space, in the pose the
   * offsets were measured in. A head thing turns with the head by however
   * far the head has turned from this, so shades stay on a face that looks
   * round and a cap stays on a head that nods.
   */
  readonly bindTurn: Quaternion;
}

const headCache = new WeakMap<object, HeadFit | null>();
const JOINT_AT = new Vector3();

/**
 * Where this raccoon's head really is, read off the vertices its head bone
 * carries.
 *
 * A fixed lift above the head joint was right for the cook and wrong for
 * everybody else: the Boss's fur stands a hand proud of his skull, so a cap
 * at the lift sank out of sight, and the Bill-Payer's head joint sits so far
 * below his crown that his shades and headphones were drawn inside it. So
 * each model is measured once, in the pose it stands in: the crown, the front of
 * the face at eye level and the width of the head, relative to the head
 * joint and in the character's own space. Cached per model geometry.
 */
export function headFit(root: Object3D, joint: Object3D): HeadFit | null {
  const mesh = firstSkinned(root);
  if (mesh === null) return null;
  const known = headCache.get(mesh.geometry);
  if (known !== undefined) return known;

  const bone = mesh.skeleton.bones.indexOf(joint as (typeof mesh.skeleton.bones)[number]);
  const position = mesh.geometry.getAttribute('position');
  const index = mesh.geometry.getAttribute('skinIndex');
  const weight = mesh.geometry.getAttribute('skinWeight');
  if (bone < 0 || position === undefined || index === undefined || weight === undefined) {
    headCache.set(mesh.geometry, null);
    return null;
  }
  /*
   * Measured in the pose the raccoon is standing in now, not the bind pose:
   * the head vertices are skinned by the skeleton as it is, and the joint's
   * turn is read off the same skeleton, so the offsets and the turn agree by
   * construction whatever the rigger's bind matrices say.
   */
  root.updateMatrixWorld(true);
  TO_ROOT.copy(root.matrixWorld).invert().multiply(mesh.matrixWorld);
  LOCAL.copy(root.matrixWorld).invert().multiply(joint.matrixWorld);
  const bindTurn = new Quaternion();
  LOCAL.decompose(JOINT_AT, bindTurn, SCALE);

  const xs: number[] = [];
  const ys: number[] = [];
  const zs: number[] = [];
  for (let i = 0; i < position.count; i += 1) {
    let w = 0;
    for (let k = 0; k < 4; k += 1)
      if (index.getComponent(i, k) === bone) w += weight.getComponent(i, k);
    if (w < HEAD_WEIGHT) continue;
    VERTEX.fromBufferAttribute(position, i);
    mesh.applyBoneTransform(i, VERTEX).applyMatrix4(TO_ROOT);
    xs.push(VERTEX.x);
    ys.push(VERTEX.y);
    zs.push(VERTEX.z);
  }
  if (xs.length < 20) {
    headCache.set(mesh.geometry, null);
    return null;
  }
  const crown = quantile([...ys], 0.97);
  const base = JOINT_AT.y;
  const tall = Math.max(0.05, crown - base);
  const centreX = (quantile([...xs], 0.05) + quantile([...xs], 0.95)) / 2;
  const centreZ = (quantile([...zs], 0.05) + quantile([...zs], 0.95)) / 2;
  /* The front of the face at eye level, not the tip of the snout below it. */
  const eyeY = base + tall * EYE_LEVEL;
  const band: number[] = [];
  const across: number[] = [];
  for (let i = 0; i < ys.length; i += 1) {
    if (Math.abs((ys[i] ?? 0) - eyeY) < tall * 0.12) {
      band.push(zs[i] ?? 0);
      across.push(xs[i] ?? 0);
    }
  }
  /* Across the face at eye level, so the ears and the cheek tufts do not count. */
  const width =
    across.length > 0
      ? quantile([...across], 0.85) - quantile([...across], 0.15)
      : quantile([...xs], 0.85) - quantile([...xs], 0.15);
  const front = band.length > 0 ? quantile(band, 0.92) : quantile([...zs], 0.9);
  const scale =
    (Number.isFinite(width) && width > 0 ? width : REFERENCE_HEAD_WIDTH) / REFERENCE_HEAD_WIDTH;
  const fit: HeadFit = {
    top: [centreX - JOINT_AT.x, crown - tall * HAT_SINK - base, centreZ - JOINT_AT.z],
    eyes: [centreX - JOINT_AT.x, eyeY - base, front - JOINT_AT.z],
    scale: Math.min(2.5, Math.max(0.6, scale)),
    bindTurn,
  };
  headCache.set(mesh.geometry, fit);
  return fit;
}

const TURNED = new Quaternion();
const SHIFT = new Vector3();

/**
 * Hang a thing on a measured head or torso: at the joint, turned by however
 * far the joint has turned since it was measured, with the measured offset
 * turned the same way.
 */
export function followHead(
  joint: Object3D,
  root: Object3D,
  piece: Object3D,
  fit: { readonly bindTurn: Quaternion },
  offset: Vector3,
): void {
  joint.updateWorldMatrix(true, false);
  root.updateWorldMatrix(true, false);
  LOCAL.copy(root.matrixWorld).invert().multiply(joint.matrixWorld);
  LOCAL.decompose(POSITION, ROTATION, SCALE);
  TURNED.copy(fit.bindTurn).invert().premultiply(ROTATION);
  piece.quaternion.copy(TURNED);
  SHIFT.copy(offset).applyQuaternion(TURNED);
  piece.position.copy(POSITION).add(SHIFT);
}
