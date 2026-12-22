/**
 * Where the player is, for the maps: one ref the game already keeps, lent.
 *
 * A HUD slot is filled by a component with no props, so the map cannot be
 * handed the raccoon. Whoever moves him calls `useGuidePose(motion)` once,
 * beside the ref. Nothing is copied and nothing re-renders: the maps read
 * the same numbers the feet do.
 *
 * At the wheel `x` and `z` must be the car's.
 */

import { useEffect } from 'react';

export interface GuidePose {
  readonly x: number;
  readonly z: number;
  /** Radians, 0 is +z. */
  readonly facing: number;
}

export type GuidePoseRef = { readonly current: GuidePose };

let lent: GuidePoseRef | null = null;

/** Lend the player's motion to the maps for as long as this is mounted. */
export function useGuidePose(motion: GuidePoseRef): void {
  useEffect(() => {
    lent = motion;
    return () => {
      if (lent === motion) lent = null;
    };
  }, [motion]);
}

/** Where the player is now, or null before anybody has said. */
export function poseNow(): GuidePose | null {
  return lent?.current ?? null;
}
