/**
 * What a sitter's feet come down to.
 *
 * On a chair or a bench it is the floor. A high stool's is out of reach of
 * every raccoon, so it has a rail a chair's cushion below its top, and that
 * is where his feet go (`REST.cutFor.footrestM`).
 */

import { REST } from '@roomate/content';

/** A seat this near a stool's height is a high stool, metres. */
const NEAR_M = 0.05;

/**
 * How high he stands his feet, for a seat this high. Out on the street both
 * are measured from the road, and the stool stands on paving `pavedM` over it.
 */
export function footingM(seatM: number, pavedM = 0): number {
  const { stoolM, footrestM } = REST.cutFor;
  return Math.abs(seatM - pavedM - stoolM) < NEAR_M ? pavedM + footrestM : 0;
}
