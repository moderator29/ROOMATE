/**
 * Where he is standing, for the game to open on when he comes back to it.
 *
 * The place store knows where he was put down (`landing`), and his own mover
 * is the only one that knows where he has walked since. It says so here every
 * frame, with the arrival it belongs to: a spot from before a door, a cab or
 * a flight is a spot in another place's metres, and is no use to anybody.
 */

import { MOVEMENT } from '@roomate/content';
import { isWalkable, type Obstacles } from '@roomate/sim';
import type { Landing } from '@roomate/world';

/** How far, in metres, free floor is looked for round a spot that is not. */
const REACH_M = 3;
const RING_M = 0.1;
const DIRECTIONS = 24;

const last = { x: 0, z: 0, facing: 0, arrivals: -1 };
let floor: Obstacles | null = null;

/** Said by the player's mover, every frame. */
export function standsAt(at: Landing, arrivals: number, obstacles: Obstacles): void {
  last.x = at.x;
  last.z = at.z;
  last.facing = at.facing;
  last.arrivals = arrivals;
  floor = obstacles;
}

/** The nearest spot he can stand on, facing the same way: `at` itself nearly always. */
export function onFreeFloor(at: Landing, obstacles: Obstacles): Landing | null {
  if (isWalkable(at.x, at.z, MOVEMENT.radius, obstacles)) return at;
  for (let ring = 1; ring * RING_M <= REACH_M; ring += 1) {
    for (let i = 0; i < DIRECTIONS; i += 1) {
      const turn = (i / DIRECTIONS) * Math.PI * 2;
      const x = at.x + Math.sin(turn) * ring * RING_M;
      const z = at.z + Math.cos(turn) * ring * RING_M;
      if (isWalkable(x, z, MOVEMENT.radius, obstacles)) return { x, z, facing: at.facing };
    }
  }
  return null;
}

/** Where he stands since he arrived for the `arrivals`th time, or null when nobody has said. */
export function standingSince(arrivals: number): Landing | null {
  if (floor === null || last.arrivals !== arrivals) return null;
  return onFreeFloor({ x: last.x, z: last.z, facing: last.facing }, floor);
}
