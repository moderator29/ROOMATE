/**
 * Work that waits for the player to stop.
 *
 * Getting the next place ready is worth nothing if the walk he is on stands
 * still for it, and a quiet moment between two frames is not enough: the
 * street's plan is one piece of a tenth of a second. While he stands, nobody
 * sees a frame come late. At a door that has not opened he stands too, but
 * then his line and his phone belong to the place behind it.
 */

import { playerBody } from '../scene/cameraView.ts';
import { worldPending } from '../perf/worldLoad.ts';
import { whenIdle } from '../platform/loadChunk.ts';

/** How often he is looked at, and how many looks in a row he must be in one spot. */
const LOOK_MS = 250;
const LOOKS = 2;
/** Less than this between two looks is standing, metres: the settling of a stop. */
const STOOD_M = 0.02;
/** Once he stands, the longest a quiet moment is waited for, milliseconds. */
const IDLE_MS = 1_000;

/** Runs `work` in a quiet moment once he has stood still for half a second. Returns the cancel. */
export function whenStill(work: () => void): () => void {
  let { x, z } = playerBody;
  let still = 0;
  let cancel = (): void => undefined;
  const timer = setInterval(() => {
    const moved = Math.hypot(playerBody.x - x, playerBody.z - z);
    ({ x, z } = playerBody);
    still = moved < STOOD_M && !worldPending() ? still + 1 : 0;
    if (still < LOOKS) return;
    clearInterval(timer);
    cancel = whenIdle(work, IDLE_MS);
  }, LOOK_MS);
  return () => {
    clearInterval(timer);
    cancel();
  };
}
