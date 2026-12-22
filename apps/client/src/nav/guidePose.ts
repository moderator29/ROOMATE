/**
 * Where the player is, for the maps: one ref the game already keeps, lent.
 *
 * A HUD slot is filled by a component with no props, so the map cannot be
 * handed the raccoon. Whoever moves him calls `useGuidePose(motion)` once,
 * beside the ref. Nothing is copied and nothing re-renders: the maps read
 * the same numbers the feet do.
 *
 * At the wheel the car says where it is (`driveFeed.ts`), and that wins.
 */

import { useEffect } from 'react';
import { driveNow } from './driveFeed.ts';

export interface GuidePose {
  readonly x: number;
  readonly z: number;
  /** Radians, 0 is +z. */
  readonly facing: number;
}

export type GuidePoseRef = { readonly current: GuidePose };

let lent: GuidePoseRef | null = null;
const wheel = { x: 0, z: 0, facing: 0 };
/** Where the feet were said to be while he drove. Null on foot. */
let feet: { readonly x: number; readonly z: number } | null = null;

/** Lends a pose to the maps; the function given back takes it away again. */
export function lendPose(pose: GuidePoseRef): () => void {
  lent = pose;
  return () => {
    if (lent === pose) lent = null;
  };
}

/** Lend the player's motion to the maps for as long as this is mounted. */
export function useGuidePose(motion: GuidePoseRef): void {
  useEffect(() => lendPose(motion), [motion]);
}

/** Where the player is now, or null before anybody has said. Read it, do not keep it. */
export function poseNow(): GuidePose | null {
  const drive = driveNow();
  const foot = lent?.current ?? null;
  if (drive.driving) {
    feet = foot === null ? null : { x: foot.x, z: foot.z };
    wheel.x = drive.x;
    wheel.z = drive.z;
    wheel.facing = drive.heading;
    return wheel;
  }
  /*
   * Just out of the car. His feet are written by the next step he takes, and
   * until then they still say where he got in, which may be streets away: the
   * car's place holds until they move.
   */
  if (feet !== null && foot !== null && foot.x === feet.x && foot.z === feet.z) return wheel;
  feet = null;
  return foot;
}
