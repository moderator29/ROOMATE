/**
 * The thrown arc's shape: from the raccoon, up, and down into the ring on
 * the ground where the journey lands. Pure, so it is tested without a scene.
 */

import { STORY_ARC } from '@roomate/content';
import type { StoryPoint } from './director.ts';

/** The arc's three points for a throw from `from` to `to`. */
export function arcPoints(
  from: StoryPoint,
  to: StoryPoint,
): readonly [[number, number, number], [number, number, number], [number, number, number]] {
  const length = Math.hypot(to.x - from.x, to.z - from.z);
  const peak = Math.min(STORY_ARC.maxPeakM, Math.max(STORY_ARC.minPeakM, length * STORY_ARC.rise));
  const lift = STORY_ARC.liftM;
  /* A quadratic's control point sits at twice the height of the curve's top. */
  return [
    [from.x, lift, from.z],
    [to.x, lift, to.z],
    [(from.x + to.x) / 2, lift + peak * 2, (from.z + to.z) / 2],
  ];
}
