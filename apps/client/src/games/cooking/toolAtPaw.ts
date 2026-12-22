/**
 * A tool in a paw the game is moving: the one place that says how a knife, a
 * spoon or a pusher sits against the wrist that holds it.
 *
 * A stand-in. The everyday lane is building real grips (`scene/handheld` on
 * `d22-everyday`), with fingers that close on what they hold. It wants two
 * things for each paw, a point and a turn, so that is what a `PawHold` is;
 * when it lands, these functions are what it replaces and nothing else here
 * knows how a thing is held.
 */

import { Quaternion, Vector3, type Object3D } from 'three';

/** Where a wrist is, and how it is turned. */
export interface PawHold {
  readonly at: Vector3;
  readonly turn: Quaternion;
}

export const newHold = (): PawHold => ({ at: new Vector3(), turn: new Quaternion() });

/** From the wrist to the middle of the fist, along the way the paw points. */
const FIST = 0.05;

const UP = new Vector3(0, 1, 0);
const along = new Vector3();

/** The knife: its handle through the fist, its blade the way the wrist is turned. */
export function knifeInPaw(tool: Object3D, hold: PawHold): void {
  along.set(0, 0, FIST).applyQuaternion(hold.turn);
  tool.position.copy(hold.at).add(along);
  tool.quaternion.copy(hold.turn);
}

/**
 * A long wooden thing whose far end is at `end` and whose handle runs up
 * through the fist: turns the wrist to match, and slides in the paw as the
 * end comes nearer or goes further off.
 */
export function stirrerInPaw(tool: Object3D, end: Vector3, hold: PawHold): void {
  along.copy(hold.at);
  along.y += FIST * 0.4;
  along.sub(end).normalize();
  hold.turn.setFromUnitVectors(UP, along);
  tool.position.copy(end);
  tool.quaternion.copy(hold.turn);
}
