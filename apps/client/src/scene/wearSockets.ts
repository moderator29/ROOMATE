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

import { handNameOf } from './handheld/pawJoints.ts';
import { Box3, Matrix4, Quaternion, SkinnedMesh, Vector3, type Object3D } from 'three';
import { CHARACTER_HEIGHT_M, FAR_LEVEL } from './normaliseCharacter.ts';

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
  /*
   * A bag. The rigs carry no shoulder or clavicle joint a strap could hang
   * from, and the spine is what leans when a raccoon walks, so a pack rides
   * `Spine2` and the back of the body is measured off the skin — see
   * `backFit`. The offset here is only what answers when that measurement
   * cannot be taken: a hand behind the chest joint.
   */
  back: {
    joints: ['mixamorigSpine2', 'mixamorig:Spine2', 'mixamorigSpine1', 'Spine', 'chest'],
    offset: [0, -0.02, -0.2],
    fallbackHeight: 0.62,
    fallbackForward: -0.2,
    upright: true,
  },
  'hand-right': {
    joints: ['mixamorigRightHand', 'mixamorig:RightHand', 'RightHand', 'hand_r'],
    offset: [0, -0.02, 0.02],
    fallbackHeight: 0.46,
    fallbackForward: 0.16,
    upright: false,
  },
  /*
   * One foot each, for a pair of boots: a boot on each foot steps with it,
   * where a pair hung on one foot walked the other through its own toe.
   */
  'foot-left': {
    joints: ['mixamorigLeftFoot', 'mixamorig:LeftFoot', 'LeftFoot', 'foot_l'],
    offset: [0, -0.06, 0.04],
    fallbackHeight: 0,
    fallbackForward: 0.03,
    upright: true,
  },
  'foot-right': {
    joints: ['mixamorigRightFoot', 'mixamorig:RightFoot', 'RightFoot', 'foot_r'],
    offset: [0, -0.06, 0.04],
    fallbackHeight: 0,
    fallbackForward: 0.03,
    upright: true,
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
    if (child instanceof SkinnedMesh && child.userData[FAR_LEVEL] !== true) {
      BOX.expandByObject(child);
    }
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

function firstSkinned(root: Object3D): SkinnedMesh | null {
  let body: SkinnedMesh | null = null;
  root.traverse((child) => {
    if (body === null && child instanceof SkinnedMesh) body = child;
  });
  return body;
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

/** The skin, in the character's own space, round one joint. */
interface BoneCloud {
  readonly xs: number[];
  readonly ys: number[];
  readonly zs: number[];
  /** Where the joint itself is, in the character's space. */
  readonly jointAt: Vector3;
  /** The joint's turn in the pose this was measured in. */
  readonly bindTurn: Quaternion;
}

/**
 * Every vertex this joint carries, posed, in the character's own space.
 *
 * The one instrument both measurements use, and the reason they agree: the
 * vertices are skinned by the skeleton **as it stands**, and the joint's turn
 * is read off that same skeleton, so an offset and the turn it is measured
 * against cannot disagree whatever the rigger's bind matrices say. A box
 * round the unposed mesh would answer a different question — and carry the
 * wrapper's scale into the answer, or the scale twice.
 */
function boneCloud(
  mesh: SkinnedMesh,
  root: Object3D,
  joint: Object3D,
  minWeight: number,
  alsoNamed: readonly string[] = [],
): BoneCloud | null {
  const bone = mesh.skeleton.bones.indexOf(joint as (typeof mesh.skeleton.bones)[number]);
  const position = mesh.geometry.getAttribute('position');
  const index = mesh.geometry.getAttribute('skinIndex');
  const weight = mesh.geometry.getAttribute('skinWeight');
  if (bone < 0 || position === undefined || index === undefined || weight === undefined)
    return null;
  /*
   * The bones whose skin counts as this part of the body. A joint is not
   * always where the skin is: on these rigs `Spine2` is a real bone that
   * animates and carries almost no vertices, because the rigger weighted the
   * trunk to `Spine`. Measuring the joint alone found twenty vertices on
   * nobody and quietly fell back to a guess.
   */
  const counted = new Set<number>([bone]);
  for (let b = 0; b < mesh.skeleton.bones.length; b += 1) {
    const named = mesh.skeleton.bones[b]?.name ?? '';
    /* A paw's fingers are the paw (`handheld/pawJoints.ts`). */
    if (alsoNamed.includes(named) || handNameOf(named) === joint.name) counted.add(b);
  }

  root.updateMatrixWorld(true);
  TO_ROOT.copy(root.matrixWorld).invert().multiply(mesh.matrixWorld);
  LOCAL.copy(root.matrixWorld).invert().multiply(joint.matrixWorld);
  const jointAt = new Vector3();
  const bindTurn = new Quaternion();
  LOCAL.decompose(jointAt, bindTurn, SCALE);

  const xs: number[] = [];
  const ys: number[] = [];
  const zs: number[] = [];
  for (let i = 0; i < position.count; i += 1) {
    let w = 0;
    for (let k = 0; k < 4; k += 1)
      if (counted.has(index.getComponent(i, k))) w += weight.getComponent(i, k);
    if (w < minWeight) continue;
    VERTEX.fromBufferAttribute(position, i);
    mesh.applyBoneTransform(i, VERTEX).applyMatrix4(TO_ROOT);
    xs.push(VERTEX.x);
    ys.push(VERTEX.y);
    zs.push(VERTEX.z);
  }
  if (xs.length < 20) return null;
  return { xs, ys, zs, jointAt, bindTurn };
}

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
  const cloud = boneCloud(mesh, root, joint, HEAD_WEIGHT);
  if (cloud === null) {
    headCache.set(mesh.geometry, null);
    return null;
  }
  const { xs, ys, zs, jointAt, bindTurn } = cloud;
  const crown = quantile([...ys], 0.97);
  const base = jointAt.y;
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
    top: [centreX - jointAt.x, crown - tall * HAT_SINK - base, centreZ - jointAt.z],
    eyes: [centreX - jointAt.x, eyeY - base, front - jointAt.z],
    scale: Math.min(2.5, Math.max(0.6, scale)),
    bindTurn,
  };
  headCache.set(mesh.geometry, fit);
  return fit;
}

/** How much of a skin weight makes a vertex part of the torso. */
const BACK_WEIGHT = 0.35;
/**
 * The bones the trunk's skin is actually on.
 *
 * Read off the rigs rather than assumed: `mixamorigSpine` carries about a
 * thousand vertices on these models and `mixamorigSpine2`, which the socket
 * hangs from, carries almost none. Spelt both ways, as everywhere else here,
 * because glTF cannot hold the colon.
 */
const TRUNK_BONES: readonly string[] = [
  'mixamorigSpine',
  'mixamorig:Spine',
  'mixamorigSpine1',
  'mixamorig:Spine1',
  'mixamorigSpine2',
  'mixamorig:Spine2',
  'Spine',
  'Spine1',
  'Spine2',
  'spine',
  'chest',
];
/**
 * The width across the back that the bags in `garmentShapes.ts` were drawn
 * at scale 1 for.
 *
 * Measured, not guessed: the trunk of all eighteen rigged raccoons on the
 * grid (`?weargrid=backpack-day`) runs from 0.29 m across the Caretaker to
 * 0.56 m across the Boss, and this is the middle of that. So the median
 * raccoon wears the bag at the size it was drawn, the broad ones wear a
 * bigger one, and nobody carries a pack wider than their own back.
 */
const REFERENCE_BACK_WIDTH = 0.42;

export interface BackFit {
  /**
   * From the chest joint to the outside of the raccoon's back, at the height
   * a pack rides, in the character's space.
   */
  readonly offset: Vec3;
  /** How much wider than the drawn-for back this one is: scales the bag. */
  readonly scale: number;
  /** The chest joint's turn in the pose this was measured in. See `HeadFit`. */
  readonly bindTurn: Quaternion;
}

const backCache = new WeakMap<object, BackFit | null>();

/**
 * Where this raccoon's back really is, read off the vertices its chest bone
 * carries.
 *
 * The same argument as `headFit`, and the same instrument. A pack hung at a
 * fixed distance behind the chest joint floats off the Boss, whose fur
 * stands proud of him, and buries itself in the Caretaker, who is slimmer
 * than the joint suggests — and nineteen raccoons is too many to tune by
 * hand. So the rear surface is measured, posed, once per model, and the bag
 * is built to grow backwards from it.
 *
 * `Box3.setFromObject` would answer a different question: it reads the
 * geometry box of the **unposed** mesh and can carry a scale of its own.
 */
export function backFit(root: Object3D, joint: Object3D): BackFit | null {
  const mesh = firstSkinned(root);
  if (mesh === null) return null;
  const known = backCache.get(mesh.geometry);
  if (known !== undefined) return known;
  const cloud = boneCloud(mesh, root, joint, BACK_WEIGHT, TRUNK_BONES);
  if (cloud === null) {
    backCache.set(mesh.geometry, null);
    return null;
  }
  const { xs, ys, zs, jointAt, bindTurn } = cloud;
  /* The rearmost skin, not the single furthest vertex: one stray hair would
     hang the pack in the air behind him. */
  const back = quantile([...zs], 0.04);
  const centreX = (quantile([...xs], 0.05) + quantile([...xs], 0.95)) / 2;
  /* Where a pack rides: the middle of what the chest bone carries. */
  const midY = (quantile([...ys], 0.1) + quantile([...ys], 0.9)) / 2;
  const width = quantile([...xs], 0.95) - quantile([...xs], 0.05);
  const scale =
    (Number.isFinite(width) && width > 0 ? width : REFERENCE_BACK_WIDTH) / REFERENCE_BACK_WIDTH;
  const fit: BackFit = {
    offset: [centreX - jointAt.x, midY - jointAt.y, back - jointAt.z],
    scale: Math.min(2.5, Math.max(0.6, scale)),
    bindTurn,
  };
  backCache.set(mesh.geometry, fit);
  return fit;
}

const TURNED = new Quaternion();
const SHIFT = new Vector3();

/**
 * Hang a measured thing on the joint it was measured against: at the joint,
 * turned by however far that joint has turned since, with the measured
 * offset turned the same way.
 *
 * It is what keeps shades on a face that looks round and a pack on a back
 * that leans into a walk.
 */
export function followFit(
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

/**
 * The part of the body a piece of work kit is measured against.
 *
 * - `trunk`: the chest and belly, for a tabard, a coat, an apron, a lanyard.
 * - `waist`: the top of the hips, for a belt.
 * - `foot-left` / `foot-right`: one foot each, for a pair of boots.
 */
export type KitPart = 'trunk' | 'waist' | 'foot-left' | 'foot-right';

/** The socket each part hangs from: the joint its measurement is taken against. */
export const KIT_SOCKET: Readonly<Record<KitPart, string>> = {
  trunk: 'chest',
  waist: 'hips',
  'foot-left': 'foot-left',
  'foot-right': 'foot-right',
};

/** The bones whose skin counts as each part, besides the joint itself. */
const KIT_BONES: Readonly<Record<KitPart, readonly string[]>> = {
  trunk: TRUNK_BONES,
  waist: ['mixamorigHips', 'mixamorig:Hips', 'Hips', 'hips'],
  'foot-left': ['mixamorigLeftToeBase', 'mixamorig:LeftToeBase', 'LeftToeBase'],
  'foot-right': ['mixamorigRightToeBase', 'mixamorig:RightToeBase', 'RightToeBase'],
};

/** How much of a skin weight makes a vertex part of the foot or the hips. */
const LIMB_WEIGHT = 0.5;
/** The second try for a part whose skin is shared with its neighbours. */
const LOOSE_WEIGHT = 0.2;

export interface KitFit {
  /**
   * From the joint to the piece's origin, in the character's space: the
   * middle of the trunk, the top of the hips, or the sole under a foot.
   */
  readonly offset: Vec3;
  /** Across, up and front to back, in metres, as measured. */
  readonly size: Vec3;
  /** The joint's turn in the pose this was measured in. See `HeadFit`. */
  readonly bindTurn: Quaternion;
}

const kitCache = new Map<KitPart, WeakMap<object, KitFit | null>>();

/** The hip joint's height in the character's own space, or null on a rig without one. */
function hipJointHeight(mesh: SkinnedMesh, root: Object3D): number | null {
  const hips = mesh.skeleton.bones.find((bone) => /(^|:)Hips$|mixamorigHips$/.test(bone.name));
  if (hips === undefined) return null;
  root.updateMatrixWorld(true);
  LOCAL.copy(root.matrixWorld).invert().multiply(hips.matrixWorld);
  return LOCAL.elements[13] ?? null;
}

/**
 * Every vertex of the body inside a slice of height and width, whichever
 * bone carries it. The width bound keeps the arms out.
 */
function trunkSlice(
  mesh: SkinnedMesh,
  root: Object3D,
  low: number,
  high: number,
  left: number,
  right: number,
): { readonly zs: readonly number[] } {
  const position = mesh.geometry.getAttribute('position');
  const zs: number[] = [];
  if (position === undefined) return { zs };
  root.updateMatrixWorld(true);
  TO_ROOT.copy(root.matrixWorld).invert().multiply(mesh.matrixWorld);
  for (let i = 0; i < position.count; i += 1) {
    VERTEX.fromBufferAttribute(position, i);
    mesh.applyBoneTransform(i, VERTEX).applyMatrix4(TO_ROOT);
    if (VERTEX.y < low || VERTEX.y > high || VERTEX.x < left || VERTEX.x > right) continue;
    zs.push(VERTEX.z);
  }
  return { zs };
}

/**
 * Where a piece of work kit sits on this raccoon, measured off his skin.
 *
 * The same instrument as `headFit` and `backFit`, for the same reason: a
 * tabard at a fixed distance in front of the chest joint floats off a slim
 * raccoon and disappears into a round one, and nineteen bodies are too many
 * to tune by hand. The front is the furthest skin forward at any height —
 * the belly, on most of the cast — so a flat panel lies on it rather than
 * through it.
 */
export function kitFit(root: Object3D, joint: Object3D, part: KitPart): KitFit | null {
  const mesh = firstSkinned(root);
  if (mesh === null) return null;
  let cache = kitCache.get(part);
  if (cache === undefined) {
    cache = new WeakMap();
    kitCache.set(part, cache);
  }
  const known = cache.get(mesh.geometry);
  if (known !== undefined) return known;
  const weight = part === 'trunk' ? BACK_WEIGHT : LIMB_WEIGHT;
  /*
   * The Boss, the Gym Bro and the Cook carry their hips' skin shared with
   * the spine and the thighs, so no vertex is half the hips' and the belt
   * found nothing and fell to the floor. A looser share on a second try
   * finds the hips on every rig without moving the belt on the ones that
   * already measured.
   */
  const cloud =
    boneCloud(mesh, root, joint, weight, KIT_BONES[part]) ??
    (part === 'waist' ? boneCloud(mesh, root, joint, LOOSE_WEIGHT, KIT_BONES[part]) : null);
  if (cloud === null) {
    cache.set(mesh.geometry, null);
    return null;
  }
  const { xs, ys, zs, jointAt, bindTurn } = cloud;
  const left = quantile([...xs], 0.05);
  const right = quantile([...xs], 0.95);
  const high = quantile([...ys], part === 'trunk' ? 0.9 : 0.97);
  /*
   * A round raccoon carries its belly on the hips, not the spine, so the
   * spine's skin stops at the chest and a coat measured on it ended there.
   * The trunk runs down to the hip joint at least.
   */
  const spineLow = quantile([...ys], part === 'trunk' ? 0.1 : 0.02);
  const hipsY = part === 'trunk' ? hipJointHeight(mesh, root) : null;
  const low = hipsY === null ? spineLow : Math.min(spineLow, hipsY);
  /*
   * The furthest skin forward and back, less a stray tuft. For the trunk
   * that is read off everything in the trunk's slice of the body, not only
   * what the spine carries: the Shopkeeper's pinafore and the Caretaker's
   * bib are weighted to the hips and the thighs, and a coat measured
   * without them was drawn inside them.
   */
  const slice = part === 'trunk' ? trunkSlice(mesh, root, low, high, left, right).zs : zs;
  const depths = slice.length < 20 ? zs : slice;
  const front = quantile([...depths], 0.97);
  const back = quantile([...depths], 0.03);
  /* Where the piece's origin goes: the middle of the trunk, the top of the
     hips where a belt is buckled, the sole of the foot. */
  const originY =
    part === 'trunk' ? (low + high) / 2 : part === 'waist' ? low + (high - low) * 0.8 : low;
  const fit: KitFit = {
    offset: [(left + right) / 2 - jointAt.x, originY - jointAt.y, (front + back) / 2 - jointAt.z],
    size: [right - left, high - low, front - back],
    bindTurn,
  };
  cache.set(mesh.geometry, fit);
  return fit;
}
