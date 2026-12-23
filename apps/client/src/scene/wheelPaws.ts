/**
 * Paws closed round a steering wheel, as a driver's hands are: each at ten
 * to two, its palm on the outside of the rim, the fingers over the top and
 * round the back, the thumb along the front. `pawGrip.ts` brings the wrists
 * there; this turns the paws and closes the fingers.
 *
 * The founder, 23 December: "all of them hand be on the steering like human
 * being hand ... not even holding the steering make it looks real".
 */

import { MathUtils, Matrix4, Quaternion, Vector3, type Object3D } from 'three';
import { closePaw, EASY, pawBones, type PawBones, type PawClose } from './handheld/pawFit.ts';
import type { Arm } from './pawGrip.ts';

/** How far round from three and nine o'clock a paw holds, radians. */
const UP_THE_RIM = 0.42;
/** From the wrist to the middle of the rim: along the paw, and out of the palm, metres. */
const ALONG_PAW = 0.04;
const OFF_PALM = 0.02;
/** How far the fingers lean in over the rim from straight ahead, as a slope. */
const LEAN_IN = 0.35;

const DEG = MathUtils.DEG2RAD;
const CLOSED: PawClose = { knuckle: 52 * DEG, finger: 68 * DEG, fold: 34 * DEG, swing: 0 };

const out = new Vector3();
const fingers = new Vector3();
const palm = new Vector3();
const across = new Vector3();
const basis = new Matrix4();
const laid = new Quaternion();
const held = new Quaternion();
const place = new Vector3();
const size = new Vector3();

/**
 * One paw on the rim, in the wheel's own frame: its face is to -Z, the
 * driver, and +X is his left. `side` is 1 for the left paw, -1 the right.
 */
function onRim(side: 1 | -1): void {
  out.set(side * Math.cos(UP_THE_RIM), Math.sin(UP_THE_RIM), 0);
  fingers.set(0, 0, 1).addScaledVector(out, -LEAN_IN).normalize();
  palm.copy(out).negate();
  palm.addScaledVector(fingers, -palm.dot(fingers)).normalize();
}

/** Where each wrist goes for its paw to be round the rim, in the world, left then right. */
export function wristsOnWheel(
  wheel: Object3D,
  rimM: number,
  into: readonly [Vector3, Vector3],
): void {
  wheel.updateWorldMatrix(true, false);
  into.forEach((wrist, i) => {
    onRim(i === 0 ? 1 : -1);
    wrist
      .copy(out)
      .multiplyScalar(rimM)
      .addScaledVector(fingers, -ALONG_PAW)
      .addScaledVector(palm, -OFF_PALM);
    wheel.localToWorld(wrist);
  });
}

const known = new WeakMap<Object3D, PawBones | null>();

function bonesOf(hand: Object3D, sign: 1 | -1): PawBones | null {
  const before = known.get(hand);
  if (before !== undefined) return before;
  const found = pawBones(hand, sign);
  /* Paws are given their joints a little after the model: ask again until they are there. */
  if (found !== null) known.set(hand, found);
  return found;
}

/** Turns both paws to the rim and closes them on it, once the wrists are there. */
export function closeOnWheel(arms: readonly Arm[], wheel: Object3D, weight: number): void {
  if (weight <= 0.001) return;
  arms.forEach(({ hand }, i) => {
    const side = i === 0 ? 1 : -1;
    if (hand.parent === null) return;
    onRim(side);
    fingers.transformDirection(wheel.matrixWorld);
    palm.transformDirection(wheel.matrixWorld);
    /* The rigs are all one family: y runs to the fingers, x out of the left palm and into the right. */
    palm.multiplyScalar(side);
    across.crossVectors(palm, fingers);
    laid.setFromRotationMatrix(basis.makeBasis(palm, fingers, across));
    hand.parent.matrixWorld.decompose(place, held, size);
    hand.quaternion.slerp(held.invert().multiply(laid), weight);
    hand.updateMatrixWorld(true);
    const paw = bonesOf(hand, side === 1 ? -1 : 1);
    if (paw !== null) closePaw(paw, EASY, CLOSED, weight);
  });
}
