/**
 * An arm that reaches his own face the way an arm does.
 *
 * The clips put the paw where it had to be and let everything between it
 * and the shoulder fall where it would: on every one of the twenty bodies
 * the elbow came up and across his chest, and the wrist made up the
 * difference, bent past 100 degrees and turned past 130 at the one joint.
 * His forearm looked like a hose.
 *
 * Here the elbow is put out to his side and down, the upper arm and the
 * forearm are turned so the elbow bends the way it was modelled to, and
 * what turn is left is shared between forearm and wrist. A round thing can
 * be held from any side, so the side is picked (`easiest`) for the
 * straightest wrist.
 */

import {
  Line3,
  MathUtils,
  Matrix4,
  Quaternion,
  SkinnedMesh,
  Vector3,
  type Bone,
  type Object3D,
} from 'three';
import { ARM, LIPS_AHEAD_M, type FaceRig } from '@roomate/content';
import { mouthVertex } from '../face/mouthSpot.ts';
import { elbowFor, type Arm } from '../pawGrip.ts';

/** One arm as it was modelled, the model facing +z. */
export interface ArmRest {
  /** +1 his right, -1 his left. */
  readonly sign: 1 | -1;
  readonly upperTurn: Quaternion;
  readonly foreTurn: Quaternion;
  readonly handTurn: Quaternion;
  /** The bones' own directions, and the axis his elbow bends about. */
  readonly upperWay: Quaternion;
  readonly foreWay: Quaternion;
  /** His shoulder, and the length of the two bones, in the model's own units. */
  readonly shoulder: Vector3;
  readonly lengths: readonly [number, number];
}

/** One arm on its way to a place, in the body's own directions. */
export interface ArmPose {
  readonly elbow: Vector3;
  readonly upper: Quaternion;
  readonly fore: Quaternion;
  /** Degrees between the forearm and the paw. */
  readonly wristDegrees: number;
  /** Degrees the forearm turns about itself, and what is left for the wrist to. */
  readonly foreTwist: number;
  readonly wristTwist: number;
  /** Metres the paw falls short of the place. */
  readonly short: number;
}

const X = new Vector3(1, 0, 0);
const Y = new Vector3(0, 1, 0);
const basis = new Matrix4();

/** The turn that takes +x to `along` with +y as near `hinge` as it can be. */
function wayOf(along: Vector3, hinge: Vector3): Quaternion {
  const x = along.clone().normalize();
  const y = hinge.clone().addScaledVector(x, -hinge.dot(x));
  if (y.lengthSq() < 1e-8) y.set(0, 1, 0).addScaledVector(x, -x.y);
  y.normalize();
  return new Quaternion().setFromRotationMatrix(
    basis.makeBasis(x, y, new Vector3().crossVectors(x, y)),
  );
}

/** How a joint is turned in the skin's own bind pose, the model facing +z. */
export function bindTurn(base: Object3D, bone: Object3D): Quaternion {
  const turn = new Quaternion();
  base.traverse((child) => {
    if (!(child instanceof SkinnedMesh)) return;
    const { bones, boneInverses } = (child as SkinnedMesh).skeleton;
    const inverse = boneInverses[bones.indexOf(bone as Bone)];
    inverse?.clone().invert().decompose(new Vector3(), turn, new Vector3());
  });
  return turn;
}

/** Reads an arm off the skin's own bind pose, or null where it is not bound. */
export function restOfArm(base: Object3D, arm: Arm, sign: 1 | -1): ArmRest | null {
  let rest: ArmRest | null = null;
  base.traverse((child) => {
    if (rest !== null || !(child instanceof SkinnedMesh)) return;
    const { bones, boneInverses } = (child as SkinnedMesh).skeleton;
    const read = (bone: Object3D): { at: Vector3; turn: Quaternion } | null => {
      const inverse = boneInverses[bones.indexOf(bone as Bone)];
      if (inverse === undefined) return null;
      const at = new Vector3();
      const turn = new Quaternion();
      inverse.clone().invert().decompose(at, turn, new Vector3());
      return { at, turn };
    };
    const [upper, fore, hand] = [read(arm.upper), read(arm.fore), read(arm.hand)];
    if (upper === null || fore === null || hand === null) return;
    /* In a T-pose the forearm folds forward: about the upright, one way for each arm. */
    const hinge = new Vector3(0, sign, 0);
    rest = {
      sign,
      upperTurn: upper.turn,
      foreTurn: fore.turn,
      handTurn: hand.turn,
      upperWay: wayOf(fore.at.clone().sub(upper.at), hinge),
      foreWay: wayOf(hand.at.clone().sub(fore.at), hinge),
      shoulder: upper.at,
      lengths: [upper.at.distanceTo(fore.at), fore.at.distanceTo(hand.at)],
    };
  });
  return rest;
}

/**
 * The arm that puts the wrist at `wrist` with the paw turned `hand`. All in
 * the body's own directions: +z ahead, +x his left.
 */
export function reachTo(
  rest: ArmRest,
  shoulder: Vector3,
  wrist: Vector3,
  hand: Quaternion,
  [upperM, foreM]: readonly [number, number],
): ArmPose {
  const [out, down, ahead] = ARM.elbow;
  const towards = new Vector3(-rest.sign * out, -down, ahead).add(shoulder);
  const elbow = elbowFor(shoulder, wrist, towards, upperM, foreM, new Vector3());
  const upperDir = elbow.clone().sub(shoulder).normalize();
  const foreDir = wrist.clone().sub(elbow).normalize();
  const hinge = new Vector3().crossVectors(upperDir, foreDir);
  const upper = wayOf(upperDir, hinge)
    .multiply(rest.upperWay.clone().invert())
    .multiply(rest.upperTurn);
  const bent = wayOf(foreDir, hinge).multiply(rest.foreWay.clone().invert());
  const fore = bent.clone().multiply(rest.foreTurn);
  /* What the paw still has to do past the forearm: a turn about its length, and a bend. */
  const left = bent.clone().multiply(rest.handTurn).invert().premultiply(hand);
  const about = new Vector3(left.x, left.y, left.z).dot(foreDir);
  let twist = 2 * Math.atan2(about, left.w);
  if (twist > Math.PI) twist -= 2 * Math.PI;
  if (twist < -Math.PI) twist += 2 * Math.PI;
  const most = ARM.mostTwist * MathUtils.DEG2RAD;
  const taken = MathUtils.clamp(twist * ARM.foreShare, -most, most);
  fore.premultiply(new Quaternion().setFromAxisAngle(foreDir, taken));
  const bend = left.clone().multiply(new Quaternion().setFromAxisAngle(foreDir, -twist));
  return {
    elbow,
    upper,
    fore,
    wristDegrees: 2 * Math.acos(Math.min(1, Math.abs(bend.w))) * MathUtils.RAD2DEG,
    foreTwist: taken * MathUtils.RAD2DEG,
    wristTwist: (twist - taken) * MathUtils.RAD2DEG,
    short: Math.max(0, shoulder.distanceTo(wrist) - (upperM + foreM)),
  };
}

/** His mouth: which way it is from his head joint, in that joint's own frame, and where on the model. */
export interface Lips {
  readonly inHead: Vector3;
  readonly onModel: Vector3;
  /** A scatter of his head's skin on the model, from his mouth: what a paw must keep out of. */
  readonly headFromMouth: readonly Vector3[];
}

/** The skin his mouth is drawn on, a lip's thickness out (`mouthVertex`). `unitM` is one model unit in metres. */
export function lipsOf(base: Object3D, head: Object3D, face: FaceRig, unitM: number): Lips | null {
  let lips: Lips | null = null;
  base.traverse((child) => {
    if (lips !== null || !(child instanceof SkinnedMesh)) return;
    const mesh = child as SkinnedMesh;
    const inverse = mesh.skeleton.boneInverses[mesh.skeleton.bones.indexOf(head as Bone)];
    const position = mesh.geometry.getAttribute('position');
    const at = mouthVertex(position, face);
    if (inverse === undefined || at < 0) return;
    const onModel = new Vector3().fromBufferAttribute(position, at).applyMatrix4(mesh.bindMatrix);
    onModel.z += LIPS_AHEAD_M / unitM;
    const bones = mesh.geometry.getAttribute('skinIndex');
    const weights = mesh.geometry.getAttribute('skinWeight');
    const own = mesh.skeleton.bones.indexOf(head as Bone);
    const headFromMouth: Vector3[] = [];
    for (let i = 0; i < position.count; i += 1) {
      let share = 0;
      for (let k = 0; k < 4; k += 1)
        if (bones.getComponent(i, k) === own) share += weights.getComponent(i, k);
      if (share < 0.8) continue;
      const point = new Vector3()
        .fromBufferAttribute(position, i)
        .applyMatrix4(mesh.bindMatrix)
        .sub(onModel);
      if (point.length() * unitM < ARM.face.withinM) headFromMouth.push(point);
    }
    const every = Math.max(1, Math.floor(headFromMouth.length / ARM.face.points));
    lips = {
      onModel,
      inHead: onModel.clone().applyMatrix4(inverse),
      headFromMouth: headFromMouth.filter((_, i) => i % every === 0),
    };
  });
  return lips;
}

/** A round thing as a paw has it: where the wrist is from the end at his lips, and how it is turned. */
export interface RoundHold {
  /** The wrist from that end, metres, in the paw's own frame. */
  readonly fromEnd: Vector3;
  /** Base to end, in the paw's own frame. */
  readonly axis: Vector3;
  /** Any one way across it, in the paw's own frame. */
  readonly across: Vector3;
}

/**
 * The paw's turn that holds a round thing with its end at his lips: `round`
 * from straight ahead of him to his own side, `tip` base over end, and the
 * paw `spin` round it. Radians, in the body's own directions.
 */
export function pawRound(
  hold: RoundHold,
  sign: 1 | -1,
  round: number,
  tip: number,
  spin: number,
): Quaternion {
  const way = new Vector3(
    sign * Math.sin(round) * Math.cos(tip),
    -Math.sin(tip),
    -Math.cos(round) * Math.cos(tip),
  );
  const side = new Vector3().crossVectors(way, new Vector3(0, 1, 0));
  side.applyAxisAngle(way, spin);
  return wayOf(way, side).multiply(wayOf(hold.axis, hold.across).invert());
}

/** Which side of him a round thing comes to his lips from, and which side of it his paw is. */
export interface Approach {
  readonly round: number;
  readonly spin: number;
}

const line = new Line3();
const nearest = new Vector3();

/** How far a limb `thick` round from `from` to `to` is into the skin, metres, worst point. */
function into(skin: readonly Vector3[], from: Vector3, to: Vector3, thick: number): number {
  line.set(from, to);
  let worst = 0;
  for (const point of skin) {
    line.closestPointToPoint(point, true, nearest);
    worst = Math.max(worst, thick - nearest.distanceTo(point));
  }
  return worst;
}

/** The approach that asks least of his arm over every tip it will be drunk at. */
export function easiest(
  rest: ArmRest,
  shoulder: Vector3,
  mouth: Vector3,
  /** His head's skin, from his mouth, metres. */
  face: readonly Vector3[],
  hold: RoundHold,
  lengths: readonly [number, number],
): Approach {
  const { round, spinDegrees, tips: tipsAt, cost } = ARM.approach;
  let best: Approach = { round: 0, spin: 0 };
  let least = Number.POSITIVE_INFINITY;
  const wrist = new Vector3();
  const tips = new Vector3();
  const palm = new Vector3();
  for (let r = round[0]; r <= round[1]; r += round[2]) {
    for (let s = -180; s < 180; s += spinDegrees) {
      let sum = 0;
      for (const tip of tipsAt) {
        const at = { round: r * MathUtils.DEG2RAD, spin: s * MathUtils.DEG2RAD };
        const hand = pawRound(hold, rest.sign, at.round, tip * MathUtils.DEG2RAD, at.spin);
        wrist.copy(hold.fromEnd).applyQuaternion(hand);
        /* The way his palm looks: down is a paw over his nose, ahead a paw between it and his cheek. */
        palm.copy(X).multiplyScalar(-rest.sign).applyQuaternion(hand);
        const over = Math.max(0, -palm.y);
        const behind = Math.max(0, palm.z);
        tips.copy(Y).multiplyScalar(ARM.face.pawM).applyQuaternion(hand).add(wrist);
        const inFace = into(face, wrist, tips, ARM.face.thickM);
        wrist.add(mouth);
        const arm = reachTo(rest, shoulder, wrist, hand, lengths);
        sum +=
          Math.max(0, arm.wristDegrees - ARM.easyWrist) * cost.wrist +
          Math.max(0, Math.abs(arm.wristTwist) - ARM.easyTwist) * cost.twist +
          Math.abs(arm.foreTwist) * cost.fore +
          arm.short * cost.short +
          over * cost.over +
          behind * cost.behind +
          inFace * cost.inFace;
        if (sum >= least) break;
      }
      if (sum < least) {
        least = sum;
        best = { round: r * MathUtils.DEG2RAD, spin: s * MathUtils.DEG2RAD };
      }
    }
  }
  return best;
}
