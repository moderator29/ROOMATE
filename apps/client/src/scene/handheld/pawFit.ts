/**
 * How far one raccoon's fingers close on one thing, worked out from his own
 * paw and the thing's own shape: the bend of the knuckles and fingers that
 * lays the most skin on it without going through it, and the thumb folded
 * round the other side to wherever it lies closest. Done once for each thing
 * each paw holds.
 */

import { MathUtils, Quaternion, SkinnedMesh, Vector3, type Bone, type Object3D } from 'three';
import { PAW_JOINTS, clearOf, type HeldSolid } from '@roomate/content';
import { PAW_PARTS, handNameOf } from './pawJoints.ts';

/** A paw's three joints, as something to turn. */
export interface PawBones {
  readonly knuckle: Object3D;
  readonly finger: Object3D;
  readonly thumb: Object3D;
  readonly along: Vector3;
  /** +1 the right paw, whose palm is on its -x; -1 the left. */
  readonly sign: 1 | -1;
}

/** How a paw is closed, radians. */
export interface PawClose {
  readonly knuckle: number;
  readonly finger: number;
  readonly fold: number;
  readonly swing: number;
}

const DEG = MathUtils.DEG2RAD;
export const EASY: PawClose = {
  knuckle: PAW_JOINTS.easy[0] * DEG,
  finger: PAW_JOINTS.easy[1] * DEG,
  fold: 0,
  swing: 0,
};

export function pawBones(hand: Object3D, sign: 1 | -1): PawBones | null {
  const of = (parent: Object3D | undefined, part: string): Object3D | undefined =>
    parent?.children.find((c) => c.name !== handNameOf(c.name) && c.name.endsWith(part));
  const knuckle = of(hand, 'Knuckle');
  const finger = of(knuckle, 'Finger');
  const thumb = of(hand, 'Thumb');
  if (knuckle === undefined || finger === undefined || thumb === undefined) return null;
  const [x, y, z] = thumb.userData['along'] as [number, number, number];
  return { knuckle, finger, thumb, along: new Vector3(x, y, z), sign };
}

const ACROSS = new Vector3(0, 0, 1);
const palmWay = new Vector3();
const swung = new Vector3();
const foldAxis = new Vector3();
const swingTurn = new Quaternion();

/** The thumb's turn: swung in the plane of the paw, then folded over towards the palm. */
function thumbTurn(
  along: Vector3,
  sign: 1 | -1,
  fold: number,
  swing: number,
  out: Quaternion,
): Quaternion {
  palmWay.set(-sign, 0, 0);
  swingTurn.setFromAxisAngle(palmWay, swing);
  swung.copy(along).applyQuaternion(swingTurn);
  foldAxis.crossVectors(swung, palmWay).normalize();
  return out.setFromAxisAngle(foldAxis, fold).multiply(swingTurn);
}

/** Closes a paw: `share` of the way from open to `to`. */
export function closePaw(paw: PawBones, from: PawClose, to: PawClose, share: number): void {
  const at = (key: keyof PawClose): number => MathUtils.lerp(from[key], to[key], share);
  paw.knuckle.quaternion.setFromAxisAngle(ACROSS, paw.sign * at('knuckle'));
  paw.finger.quaternion.setFromAxisAngle(ACROSS, paw.sign * at('finger'));
  thumbTurn(paw.along, paw.sign, at('fold'), at('swing'), paw.thumb.quaternion);
  paw.knuckle.updateMatrixWorld(true);
  paw.thumb.updateMatrixWorld(true);
}

interface Skin {
  readonly at: Vector3;
  readonly shares: readonly [number, number, number];
}

/** This paw's finger and thumb skin in the hand's frame, in its own units. */
function skinOf(base: Object3D, hand: Object3D): Skin[] {
  const out: Skin[] = [];
  base.traverse((child) => {
    if (!(child instanceof SkinnedMesh)) return;
    const mesh = child as SkinnedMesh;
    const { bones, boneInverses } = mesh.skeleton;
    const inverse = boneInverses[bones.indexOf(hand as Bone)];
    const own = PAW_PARTS.map((part) =>
      bones.findIndex((b) => b.name.endsWith(part) && handNameOf(b.name) === hand.name),
    );
    if (inverse === undefined || own.some((i) => i < 0) || out.length > 0) return;
    const position = mesh.geometry.getAttribute('position');
    const joints = mesh.geometry.getAttribute('skinIndex');
    const weights = mesh.geometry.getAttribute('skinWeight');
    for (let i = 0; i < position.count; i += 1) {
      const shares: [number, number, number] = [0, 0, 0];
      for (let s = 0; s < 4; s += 1) {
        const part = own.indexOf(joints.getComponent(i, s));
        if (part >= 0) shares[part as 0 | 1 | 2] += weights.getComponent(i, s);
      }
      /* Skin at the root of a finger moves too, by its share: leave out only what hardly does. */
      if (shares[0] + shares[1] + shares[2] < 0.1) continue;
      out.push({
        at: new Vector3()
          .fromBufferAttribute(position, i)
          .applyMatrix4(mesh.bindMatrix)
          .applyMatrix4(inverse),
        shares,
      });
    }
  });
  return out;
}

const moved = new Vector3();
const part = new Vector3();
const total = new Vector3();
const knuckleTurn = new Quaternion();
const fingerTurn = new Quaternion();
const thumbNow = new Quaternion();

/** A bit of his skin with the paw turned as `knuckleTurn`, `fingerTurn` and `thumbNow` say, in the hand's units. */
function bent(
  { at, shares: [k, f, t] }: Skin,
  paw: PawBones,
  /** The fingers' joint, from the hand. */
  middle: Vector3,
  out: Vector3,
): Vector3 {
  out.copy(at).multiplyScalar(1 - k - f - t);
  if (k + f > 0) {
    part.copy(at).sub(paw.knuckle.position).applyQuaternion(knuckleTurn).add(paw.knuckle.position);
    out.addScaledVector(part, k);
    part
      .copy(at)
      .sub(middle)
      .applyQuaternion(fingerTurn)
      .add(paw.finger.position)
      .applyQuaternion(knuckleTurn)
      .add(paw.knuckle.position);
    out.addScaledVector(part, f);
  }
  if (t > 0) {
    part.copy(at).sub(paw.thumb.position).applyQuaternion(thumbNow).add(paw.thumb.position);
    out.addScaledVector(part, t);
  }
  return out;
}

/**
 * The close that puts this paw round a thing. `at` and `back` are the grip:
 * where the thing's origin is in the hand's frame, metres, and its turn
 * undone. `metres` is what one unit of the hand's frame comes to.
 */
export function fitPaw(
  base: Object3D,
  hand: Object3D,
  paw: PawBones,
  solid: HeldSolid,
  grip: { readonly at: Vector3; readonly turnInverse: Quaternion },
  metres: number,
): PawClose {
  const skin = skinOf(base, hand);
  const fingers = skin.filter(({ shares }) => shares[2] < 0.2);
  const thumb = skin.filter(({ shares }) => shares[2] >= 0.2);
  const middle = paw.knuckle.position.clone().add(paw.finger.position);
  /* How far a point of his skin is from the thing, with the paw closed so. */
  const clear = ({ at, shares: [k, f, t] }: Skin): number => {
    bent({ at, shares: [k, f, t] }, paw, middle, total);
    moved.copy(total).multiplyScalar(metres).sub(grip.at).applyQuaternion(grip.turnInverse);
    return clearOf(solid, [moved.x, moved.y, moved.z]);
  };
  const bend = (knuckle: number, finger: number): void => {
    knuckleTurn.setFromAxisAngle(ACROSS, paw.sign * knuckle * DEG);
    fingerTurn.setFromAxisAngle(ACROSS, paw.sign * finger * DEG);
  };
  thumbNow.identity();
  bend(0, 0);
  /*
   * How deep each bit of skin may go: a press, or as deep as it already is
   * with the paw open. Each its own, not the deepest of them all: a palm
   * sunk into a mug's side is no leave for a claw to go through it. The
   * pads at the root of the fingers are squashed further, or a fat paw's
   * would stop his fingertips short of the thing.
   */
  const give = ({ shares: [k, f, t] }: Skin): number =>
    PAW_JOINTS.pressM + PAW_JOINTS.rootGiveM * (1 - Math.min(1, f + t + k / 2));
  const limits = fingers.map((one) => Math.min(-give(one), clear(one)));
  /*
   * The bend that lays the most of his fingers closest, pressing the least.
   * One bend serves all of them, so a short little finger already against
   * the thing costs something and does not hold the others off.
   */
  let knuckle = 0;
  let finger = 0;
  let least = Number.POSITIVE_INFINITY;
  for (let k = 0; k <= PAW_JOINTS.mostKnuckle; k += PAW_JOINTS.stepDegrees) {
    for (let f = 0; f <= PAW_JOINTS.mostFinger; f += PAW_JOINTS.stepDegrees) {
      bend(k, f);
      let cost = 0;
      for (const [i, one] of fingers.entries()) {
        const out = clear(one);
        const over = (limits[i] ?? 0) - out;
        cost += Math.max(0, out) + Math.max(0, over) * PAW_JOINTS.pressCost;
        if (over > PAW_JOINTS.mostPressM || cost >= least) {
          cost = Number.POSITIVE_INFINITY;
          break;
        }
      }
      if (cost < least) [knuckle, finger, least] = [k, f, cost];
    }
  }
  bend(knuckle, finger);
  /* The root of the thumb is palm: it may stay where it is, like the rest. */
  const roots = thumb.map((one) => Math.min(-give(one), clear(one)));
  let best = { fold: 0, swing: 0, cost: Number.POSITIVE_INFINITY };
  const [foldFrom, foldTo] = PAW_JOINTS.thumbFold;
  const [swingFrom, swingTo] = PAW_JOINTS.thumbSwing;
  const step = PAW_JOINTS.stepDegrees * 2;
  for (let fold = foldFrom; fold <= foldTo; fold += step) {
    for (let swing = swingFrom; swing <= swingTo; swing += step) {
      thumbTurn(paw.along, paw.sign, fold * DEG, swing * DEG, thumbNow);
      let cost = (Math.abs(fold) + Math.abs(swing)) * PAW_JOINTS.thumbEffort * thumb.length;
      for (const [i, one] of thumb.entries()) {
        const out = clear(one);
        const over = (roots[i] ?? 0) - out;
        cost += Math.max(0, out) + Math.max(0, over) * PAW_JOINTS.pressCost;
        if (over > PAW_JOINTS.mostPressM || cost >= best.cost) {
          cost = Number.POSITIVE_INFINITY;
          break;
        }
      }
      if (cost < best.cost) best = { fold, swing, cost };
    }
  }
  thumbNow.identity();
  return {
    knuckle: knuckle * DEG,
    finger: finger * DEG,
    fold: best.fold * DEG,
    swing: best.swing * DEG,
  };
}

/**
 * Where an empty paw closed so touches a flat thing it is laid on: the
 * skin of its fingers furthest out past the palm, in the hand's frame,
 * metres.
 */
export function fingertips(
  base: Object3D,
  hand: Object3D,
  paw: PawBones,
  close: PawClose,
  metres: number,
): Vector3 {
  knuckleTurn.setFromAxisAngle(ACROSS, paw.sign * close.knuckle);
  fingerTurn.setFromAxisAngle(ACROSS, paw.sign * close.finger);
  const middle = paw.knuckle.position.clone().add(paw.finger.position);
  const all = skinOf(base, hand)
    .filter(({ shares }) => shares[2] < 0.2)
    .map((one) => bent(one, paw, middle, new Vector3()).multiplyScalar(metres));
  /* The palm is on -x for the right paw. */
  const down = (point: Vector3): number => -paw.sign * point.x;
  const lowest = Math.max(...all.map(down));
  const touching = all.filter((point) => down(point) > lowest - PAW_JOINTS.pressM);
  const at = touching
    .reduce((sum, point) => sum.add(point), new Vector3())
    .divideScalar(Math.max(1, touching.length));
  at.x = -paw.sign * lowest;
  return at;
}
