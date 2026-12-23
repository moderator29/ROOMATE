/**
 * Out of doors, the last word on how fast the lens may go: after the street
 * rule and the walls, and never faster against him than indoors. It gathers
 * way and settles, so no corner and no awning makes it jump.
 */
import { CAMERA_FOLLOW } from '@roomate/content';

export interface Leash {
  /** Where the lens was and where he was, the frame before. */
  readonly eye: { x: number; y: number; z: number };
  x: number;
  z: number;
  /** Metres a second against him. */
  speed: number;
  fresh: boolean;
}

export const newLeash = (): Leash => ({
  eye: { x: 0, y: 0, z: 0 },
  x: 0,
  z: 0,
  speed: 0,
  fresh: true,
});

/** Holds `eye` to it; `free` where it was just put down, or he turns it himself. */
export function holdLens(
  leash: Leash,
  eye: { x: number; y: number; z: number },
  x: number,
  z: number,
  seconds: number,
  free: boolean,
): void {
  const { hidden, gathers } = CAMERA_FOLLOW.cap;
  const { eye: last } = leash;
  if (free || leash.fresh) leash.speed = 0;
  else {
    const fromX = last.x + x - leash.x;
    const fromZ = last.z + z - leash.z;
    const far = Math.hypot(eye.x - fromX, eye.y - last.y, eye.z - fromZ);
    leash.speed = Math.min(hidden, leash.speed + gathers * seconds, far / Math.max(seconds, 1e-4));
    const share = far < 1e-4 ? 1 : Math.min(1, (leash.speed * seconds) / far);
    eye.x = fromX + (eye.x - fromX) * share;
    eye.y = last.y + (eye.y - last.y) * share;
    eye.z = fromZ + (eye.z - fromZ) * share;
  }
  last.x = eye.x;
  last.y = eye.y;
  last.z = eye.z;
  leash.x = x;
  leash.z = z;
  leash.fresh = false;
}
