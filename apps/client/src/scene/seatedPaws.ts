/**
 * Two paws at rest on a sitter are never a pair: one lies on his thigh, the
 * other on the seat beside him, or further up his other thigh where his arms
 * are too short to lie there (`shortArms`: who he is, never asked each frame,
 * or his paw would hop between the two as he breathes). Each hand is bent at the wrist to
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
  /** The seat's top in the world, or null where he has no room or no reach beside him. */
  readonly seatY: number | null;
  /** The table he is sat up to: its top, and a point on its near edge in front of him; in the world. */
  readonly table: { readonly topY: number; readonly edge: Vector3 } | null;
  /** From his hip bone out to where a paw comes down, metres. */
  readonly outM: number;
  /** How far a resting wrist rides over what it is on, metres: a thigh, and a seat. */
  readonly overThighM: number;
  readonly overSeatM: number;
  /** How big he is drawn. */
  readonly size: number;
}

/** How one raccoon's paws rest on one seat, whose top is at `topY` in the world. */
export function pawsRest(
  who: CharacterId,
  seat: Pick<RestFrame, 'hipOver'>,
  topY: number,
  scale: number,
  table: PawsRest['table'] = null,
): PawsRest {
  const short: readonly CharacterId[] = REST.seat.paws.shortArms;
  return {
    table,
    seatY: seat.hipOver === undefined || short.includes(who) ? null : topY,
    outM: (seatSide(who) + REST.seat.paws.clearM) * scale,
    overThighM: REST.sitPawOverThighM * scale,
    overSeatM: REST.seat.paws.overSeatM * scale,
    size: scale,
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
const elbow = new Vector3();
const wrist = new Vector3();
const lies = new Vector3();
const turn = new Quaternion();
const world = new Quaternion();
const parent = new Quaternion();

/** Bends the hand at the wrist so it points `along`, from the way his forearm does. */
export function layHand(fore: Object3D, hand: Object3D, along: Vector3, weight: number): void {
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

/** Both forearms on the table's edge, one paw further in than the other, palms down. */
function layOnTable(
  arms: readonly Arm[],
  hips: Object3D,
  ahead: Vector3,
  table: NonNullable<PawsRest['table']>,
  size: number,
  weight: number,
): void {
  const { wrists, overM } = REST.seat.table;
  side.set(ahead.z, 0, -ahead.x);
  hips.getWorldPosition(from);
  /* His own middle, brought forward to the edge. */
  from.addScaledVector(ahead, to.subVectors(table.edge, from).dot(ahead));
  targets.forEach((at, i) => {
    const wristAt = wrists[i];
    if (wristAt === undefined) return;
    at.copy(from)
      .addScaledVector(ahead, wristAt.inM * size)
      .addScaledVector(side, (i === 0 ? 1 : -1) * wristAt.outM * size)
      .setY(table.topY + overM * size);
  });
  gripPaws(arms, targets, weight);
  arms.forEach((arm, i) => {
    lies.copy(ahead).addScaledVector(side, i === 0 ? -1.4 : 1);
    layHand(arm.fore, arm.hand, lies.setY(-0.08).normalize(), weight);
  });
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
  if (rest.table !== null) {
    layOnTable(arms, hips, ahead, rest.table, rest.size, weight);
    return null;
  }
  legs.forEach((leg, i) => {
    const at = targets[i === 0 ? 0 : 1];
    leg.thigh.getWorldPosition(at);
    at.lerp(leg.shin.getWorldPosition(knee), i === PAW_ON_SEAT ? paws.nearThigh : paws.farThigh);
    at.y += rest.overThighM;
  });
  const down = rest.seatY !== null;
  if (rest.seatY !== null) {
    side.set(ahead.z, 0, -ahead.x);
    hips.getWorldPosition(from);
    targets[PAW_ON_SEAT].copy(from)
      .addScaledVector(side, -rest.outM)
      .addScaledVector(ahead, paws.aheadM)
      .setY(rest.seatY + rest.overSeatM);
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
