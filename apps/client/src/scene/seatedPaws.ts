/**
 * Two paws at rest on a sitter are never a pair: one lies on his thigh, the
 * other on the seat beside him if his arm is long enough to lie there, or
 * further up his other thigh if it is not. Each hand is bent at the wrist to
 * lie along what it rests on.
 */

import { Quaternion, Vector3, type Object3D } from 'three';
import { REST, seatSide, type CharacterId } from '@roomate/content';
import type { RestFrame } from '@roomate/sim';
import { gripPaws, type Arm } from './pawGrip.ts';
import type { Leg } from './seatedLegs.ts';

/** Which side's paw is on the seat: his right, the side his tail is not. */
export const PAW_ON_SEAT = 1;

export interface PawsRest {
  /** The seat's top in the world, or null where there is no room beside him. */
  readonly seatY: number | null;
  /** From his hip bone out to where a paw comes down, metres. */
  readonly outM: number;
  /** How far a resting wrist rides over what it is on, metres: a thigh, and a seat. */
  readonly overThighM: number;
  readonly overSeatM: number;
}

/** How one raccoon's paws rest on one seat, whose top is at `topY` in the world. */
export function pawsRest(
  who: CharacterId,
  seat: Pick<RestFrame, 'hipOver'>,
  topY: number,
  scale: number,
): PawsRest {
  return {
    seatY: seat.hipOver === undefined ? null : topY,
    outM: (seatSide(who) + REST.seat.paws.clearM) * scale,
    overThighM: REST.sitPawOverThighM * scale,
    overSeatM: REST.seat.paws.overSeatM * scale,
  };
}

/** How far over he sits, radians, on the arm he has out on a seat with room for it. */
export function sitsOver(roomBeside: boolean): number {
  return roomBeside ? (REST.seat.paws.overDegrees * Math.PI) / 180 : 0;
}

const targets = [new Vector3(), new Vector3()] as const;
const knee = new Vector3();
const from = new Vector3();
const to = new Vector3();
const side = new Vector3();
const shoulder = new Vector3();
const elbow = new Vector3();
const wrist = new Vector3();
const lies = new Vector3();
const turn = new Quaternion();
const world = new Quaternion();
const parent = new Quaternion();

function armLength(arm: Arm): number {
  arm.upper.getWorldPosition(shoulder);
  arm.fore.getWorldPosition(elbow);
  arm.hand.getWorldPosition(wrist);
  return shoulder.distanceTo(elbow) + elbow.distanceTo(wrist);
}

/** Bends the hand at the wrist so it points `along`, from the way his forearm does. */
function layHand(fore: Object3D, hand: Object3D, along: Vector3, weight: number): void {
  from.subVectors(hand.getWorldPosition(wrist), fore.getWorldPosition(elbow)).normalize();
  to.copy(from)
    .lerp(along, weight * REST.seat.paws.bend)
    .normalize();
  turn.setFromUnitVectors(from, to);
  hand.getWorldQuaternion(world).premultiply(turn);
  if (hand.parent !== null) world.premultiply(hand.parent.getWorldQuaternion(parent).invert());
  hand.quaternion.copy(world);
  hand.updateMatrixWorld(true);
}

/**
 * Lays both paws. `ahead` is the way he faces, level. Returns where the paw
 * on the seat came down, in the world, or null when neither did.
 */
export function layPaws(
  arms: readonly Arm[],
  legs: readonly Leg[],
  hips: Object3D,
  ahead: Vector3,
  rest: PawsRest,
  weight: number,
): Vector3 | null {
  const { paws } = REST.seat;
  legs.forEach((leg, i) => {
    const at = targets[i === 0 ? 0 : 1];
    leg.thigh.getWorldPosition(at);
    at.lerp(leg.shin.getWorldPosition(knee), i === PAW_ON_SEAT ? paws.nearThigh : paws.farThigh);
    at.y += rest.overThighM;
  });
  const arm = arms[PAW_ON_SEAT];
  let down = false;
  if (rest.seatY !== null && arm !== undefined) {
    side.set(ahead.z, 0, -ahead.x);
    const reach = armLength(arm);
    hips.getWorldPosition(from);
    to.copy(from)
      .addScaledVector(side, -rest.outM)
      .addScaledVector(ahead, paws.aheadM)
      .setY(rest.seatY + rest.overSeatM);
    down = shoulder.distanceTo(to) <= reach * paws.stretch;
    if (down) targets[PAW_ON_SEAT].copy(to);
  }
  gripPaws(arms, targets, weight);
  arms.forEach((each, i) => {
    const thigh = legs[i];
    if (down && i === PAW_ON_SEAT) {
      side.set(ahead.z, 0, -ahead.x);
      lies.copy(ahead).addScaledVector(side, -0.35).normalize();
    } else if (thigh !== undefined) {
      thigh.thigh.getWorldPosition(from);
      lies.copy(thigh.shin.getWorldPosition(knee)).sub(from).normalize();
    } else return;
    layHand(each.fore, each.hand, lies, weight);
  });
  return down ? targets[PAW_ON_SEAT] : null;
}
