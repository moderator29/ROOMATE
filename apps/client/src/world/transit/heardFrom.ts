/**
 * Where the player is, for everything that reads him rather than draws him:
 * the ear, his footsteps and breath, the pose other players are sent.
 *
 * On his feet that is the mover. At the wheel the mover only stands beside
 * the driver's door, so the answer is the car.
 */

import type { MoverState } from '@roomate/sim';
import type { Motion } from '../../scene/motion.ts';

/** `car` is where the vehicle he is in stands this frame, or null on his feet. */
export function followPlayer(
  motion: Motion,
  mover: MoverState,
  car: { readonly x: number; readonly z: number } | null,
): void {
  if (car !== null) {
    motion.x = car.x;
    motion.z = car.z;
    motion.facing = mover.facing;
    motion.speed = 0;
    return;
  }
  motion.x = mover.x;
  motion.z = mover.z;
  motion.facing = mover.facing;
  motion.speed = mover.speed;
}
