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
