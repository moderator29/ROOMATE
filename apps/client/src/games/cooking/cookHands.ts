/**
 * Where the cook's two wrists are asked to be, from what the game is doing:
 * the knife over the food, the spoon in the pan. Pure, so a test can ask it
 * of every raccoon at every worktop.
 */

import { type Vector3 } from 'three';
import type { CookState } from '@roomate/sim';
import { KITCHEN, panPlace } from './look.ts';

/** How far down the knife is, 0 waiting to 1 on the board, this long after a cut. */
export function knifeDown(sinceCut: number): number {
  if (sinceCut < 0.05) return sinceCut / 0.05;
  if (sinceCut < 0.1) return 1;
  return sinceCut < 0.26 ? 1 - (sinceCut - 0.1) / 0.16 : 0;
}

/** The knife's wrist: over the food and ready, or down through it. */
export function knifeWrist(
  out: Vector3,
  top: number,
  wristZ: number,
  down: number,
  ready: boolean,
): Vector3 {
  const { board, food, knife } = KITCHEN;
  const waits = ready ? 0.1 : 0.06;
  return out.set(knife.x, top + board.thick + food + 0.03 + waits * (1 - down), wristZ);
}

/** Where the bowl of the spoon is. `lift` takes it up out of the pan, 0 to 1. */
export function spoonEnd(
  out: Vector3,
  top: number,
  spoon: CookState['spoon'],
  lift: number,
): Vector3 {
  const place = panPlace(spoon.x, spoon.y);
  return out.set(place.x, top + KITCHEN.pan.sits + 0.014 + lift * 0.1, place.z);
}

/** The spoon's wrist: near his own side, following the bowl a little way. */
export function spoonWrist(out: Vector3, top: number, wristZ: number, end: Vector3): Vector3 {
  const { pan } = KITCHEN;
  return out.set(
    0.21 + (end.x - pan.x) * 0.25,
    top + 0.17,
    wristZ - 0.035 + (end.z - pan.z) * 0.18,
  );
}
