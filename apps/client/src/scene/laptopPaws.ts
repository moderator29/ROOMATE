/**
 * Both paws on a laptop: his wrists on the near edge of it and his paws over
 * the keys, tapping while he works, still while he watches.
 */

import { Vector3 } from 'three';
import { LAPTOP } from '@roomate/content';
import { gripPaws, type Arm } from './pawGrip.ts';
import { layHand } from './seatedPaws.ts';

export interface LaptopKeys {
  /** Its middle, on the table's top, in the world. */
  readonly at: Vector3;
  readonly depth: number;
  readonly typed: boolean;
}

const targets = [new Vector3(), new Vector3()] as const;
const side = new Vector3();
const shoulder = new Vector3();
const elbow = new Vector3();
const wrist = new Vector3();
const lies = new Vector3();

/** Of an arm's length: past it his elbow is straight. */
const EASY_REACH = 0.93;

/** How far a paw is down on a key, 0 to 1: a run of taps, one paw then the other, then he reads. */
export function tapAt(seconds: number, paw: 0 | 1): number {
  const { perSecond, typesFor, readsFor } = LAPTOP.taps;
  if (seconds % (typesFor + readsFor) > typesFor) return 0;
  return Math.max(0, Math.sin((seconds * perSecond + paw * 0.5) * Math.PI * 2));
}

/**
 * Returns how far from comfortably in reach they were, metres: under nothing
 * where he has reach to spare. `ahead` is the way he faces, level; `size` how big he is drawn; `weight` 0 leaves his arms as they are.
 */
export function layOnKeys(
  arms: readonly Arm[],
  ahead: Vector3,
  keys: LaptopKeys,
  size: number,
  seconds: number,
  weight: number,
): number {
  const { wrists, taps } = LAPTOP;
  side.set(ahead.z, 0, -ahead.x);
  targets.forEach((at, i) => {
    const paw = i === 0 ? 0 : 1;
    at.copy(keys.at)
      .addScaledVector(ahead, -wrists.backShare * keys.depth)
      .addScaledVector(side, (paw === 0 ? 1 : -1) * wrists.outM * size);
    at.y += wrists.overM * size - (keys.typed ? tapAt(seconds, paw) * taps.downM : 0);
  });
  let shortM = -Infinity;
  arms.forEach((arm, i) => {
    arm.upper.getWorldPosition(shoulder);
    arm.fore.getWorldPosition(elbow);
    const reach = shoulder.distanceTo(elbow) + elbow.distanceTo(arm.hand.getWorldPosition(wrist));
    shortM = Math.max(shortM, shoulder.distanceTo(targets[i === 0 ? 0 : 1]) - reach * EASY_REACH);
  });
  gripPaws(arms, targets, weight);
  arms.forEach((arm, i) => {
    lies.copy(ahead).addScaledVector(side, i === 0 ? -0.25 : 0.25);
    layHand(arm.fore, arm.hand, lies.setY(-0.4).normalize(), weight);
  });
  return shortM;
}
