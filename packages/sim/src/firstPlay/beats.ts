/**
 * Which beat of the first 15 minutes is due (`FIRST_SESSION_BEATS`). Pure.
 */

import {
  FIRST_SESSION_BEATS,
  type FirstSessionBeat,
  type FirstSessionDeed,
} from '@roomate/content';

export interface DueBeat {
  readonly beat: FirstSessionBeat;
  /** Past its time: the flat should nudge towards it. */
  readonly late: boolean;
}

/**
 * The first beat whose deed is not yet done, and whether it is running late.
 * Null once every beat has landed: the opening is over.
 */
export function firstSessionBeat(
  secondsPlayed: number,
  done: ReadonlySet<FirstSessionDeed>,
): DueBeat | null {
  const beat = FIRST_SESSION_BEATS.find((one) => !done.has(one.doneBy));
  if (beat === undefined) return null;
  return { beat, late: secondsPlayed > beat.bySeconds };
}
