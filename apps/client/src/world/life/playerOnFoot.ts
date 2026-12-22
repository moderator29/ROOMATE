/**
 * The player as the residents see them: how fast and which way, worked out
 * from where they are from one frame to the next, so nothing else has to
 * tell the street. A jump (a door, a journey) is not a sprint.
 */

import type { PlayerOnFoot } from '@roomate/sim';

/** Faster than this between two frames and they were put there, not walking. */
const JUMP_MPS = 12;
/** The longest step the player takes in a frame, seconds (`scene/LocalPlayer.tsx`). */
export const PLAYER_STEP_S = 1 / 15;
/** How quickly the measured speed follows, a second. */
const FOLLOW = 12;

export interface Footsteps {
  /**
   * `delta` is the frame's own time. A long frame moves the player only as
   * far as his step's cap, so he is measured against that: against the clock
   * on the wall, or the street's longer cap, he would seem to stand still
   * while he walked.
   */
  step(at: { readonly x: number; readonly z: number }, delta: number): PlayerOnFoot;
}

export function createFootsteps(): Footsteps {
  let was: { x: number; z: number } | null = null;
  let speed = 0;
  let heading = 0;
  return {
    step(at, delta) {
      const dt = Math.min(delta, PLAYER_STEP_S);
      if (was !== null && dt > 0) {
        const dx = at.x - was.x;
        const dz = at.z - was.z;
        const now = Math.hypot(dx, dz) / dt;
        const real = now > JUMP_MPS ? 0 : now;
        speed += (real - speed) * (1 - Math.exp(-FOLLOW * dt));
        if (real > 0.2) heading = Math.atan2(dx, dz);
      }
      was = { x: at.x, z: at.z };
      return { x: at.x, z: at.z, speed, heading };
    },
  };
}
