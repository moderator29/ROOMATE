/**
 * The raccoon walking itself to where the journey is going.
 *
 * STORY-MODE.md §1, the founder: "showing the character moving to places
 * ... the ai version of the character doing stuffs by itself quickly". So
 * while a journey plays and its landing is on this street, the raccoon walks
 * there on screen, driving the same mover the stick drives. The sim reads x
 * and z as world axes, so this hands back a world-space intent.
 *
 * It decides nothing: the journey lands where its plan says whenever the
 * playback ends, whether the walk got there or not.
 */

import { STORY_WALK } from '@roomate/content';
import type { MoveInput } from '@roomate/sim';

export function steerToward(
  at: { readonly x: number; readonly z: number },
  goal: { readonly x: number; readonly z: number },
): MoveInput | null {
  const dx = goal.x - at.x;
  const dz = goal.z - at.z;
  const left = Math.hypot(dx, dz);
  if (left <= STORY_WALK.stopM || left > STORY_WALK.maxM) return null;
  return { x: dx / left, z: dz / left, run: left > STORY_WALK.runOverM };
}

/** True when a landing is close enough to walk to on screen. */
export function walkable(
  at: { readonly x: number; readonly z: number },
  goal: { readonly x: number; readonly z: number },
): boolean {
  const left = Math.hypot(goal.x - at.x, goal.z - at.z);
  return left > STORY_WALK.stopM && left <= STORY_WALK.maxM;
}
