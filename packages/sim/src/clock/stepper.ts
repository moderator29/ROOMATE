/**
 * How much of a frame the simulation is allowed to feel.
 *
 * The loop that drives the flat measures real elapsed seconds and hands
 * them here before stepping, so the day takes the same real time whatever
 * the frame rate: twice as many frames each carry half as much time. The
 * one exception is a frame that took longer than the clamp, which is a
 * stall, not a frame rate.
 *
 * Pure, like everything else in this package: it reads no clock of its own.
 */

import { CLOCK } from '@roomate/content';

/**
 * The seconds a frame may advance the simulation by.
 *
 * Negative and nonsense steps are nothing, so a clock that jumps backwards
 * cannot rewind the day. Anything past `CLOCK.maxFrameSeconds` is dropped
 * and never replayed.
 */
export function frameStepSeconds(elapsedSeconds: number): number {
  if (!Number.isFinite(elapsedSeconds) || elapsedSeconds <= 0) return 0;
  return Math.min(elapsedSeconds, CLOCK.maxFrameSeconds);
}
