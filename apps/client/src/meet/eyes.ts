/**
 * Where a filmed raccoon looks. The body faces what its beat says; without
 * this the head goes round the room as it pleases, which on the frame after
 * a cut is a cast of four looking at nothing.
 */

import type { Blocking, CharacterId, DirectedScene } from '@roomate/content';
import { positionAt } from '../comedy/directed/stager.ts';
import { LOOK_HEIGHT_M, type Motion } from '../scene/motion.ts';

/** How far ahead he looks when his beat names nothing, metres. */
const AHEAD_M = 2.5;

const beatAt = (blocking: readonly Blocking[], t: number): Blocking | undefined =>
  blocking.filter(({ from }) => from <= t).at(-1) ?? blocking[0];

/** Puts him on his exact mark, for a shot in which one holds another (`MeetShot.closerFrom`). */
export function meetMark(scene: DirectedScene, id: CharacterId, t: number, motion: Motion): void {
  const at = beatAt(scene.cast.find((one) => one.id === id)?.blocking ?? [], t)?.at;
  if (at !== undefined) [motion.x, motion.z] = at;
}

/** Aims his eyes at what his beat looks at, or straight ahead; a walker looks where he goes. */
export function meetEyes(scene: DirectedScene, id: CharacterId, t: number, motion: Motion): void {
  const beat = beatAt(scene.cast.find((one) => one.id === id)?.blocking ?? [], t);
  if (beat === undefined || (beat.path !== undefined && t < beat.to)) {
    motion.lookAt = null;
    return;
  }
  const { look } = beat;
  const other =
    typeof look === 'string' ? scene.cast.find((one) => one.id === look)?.blocking : undefined;
  const [x, z] =
    typeof look === 'object'
      ? look
      : other !== undefined
        ? positionAt(other, t)
        : [
            motion.x + Math.sin(motion.facing) * AHEAD_M,
            motion.z + Math.cos(motion.facing) * AHEAD_M,
          ];
  motion.lookAt = { x, y: LOOK_HEIGHT_M, z };
}
