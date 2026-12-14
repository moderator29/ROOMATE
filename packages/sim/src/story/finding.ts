/**
 * "Finding people", told as beats (STORY-MODE.md §2b).
 *
 * A travel wait is priced, so its beats can be dealt out in advance. A
 * network wait is not: it may be half a second or it may fail. So the walk
 * beats pace themselves on the seconds the player has watched, and the last
 * beat — finding somebody — is ticked only when the room really answered.
 * A story that claims to have found people and then has not is worse than
 * the spinner it replaced.
 *
 * Pure: seconds and a connection state in, the beat to draw out. The caller
 * owns the clock.
 */

/** What the connection is doing, as far as this telling cares. */
export type FindingLink = 'looking' | 'found' | 'failed';

export type FindingState =
  /** A walk beat is running. */
  | 'walking'
  /** Every walk beat is done and the room has not answered yet. */
  | 'holding'
  /** The room answered: the last beat is ticked. */
  | 'found'
  /** The room never answered: the retry lives on this beat. */
  | 'failed';

export interface FindingMark {
  /** Which beat is on screen, counted from zero. The find is `walkBeats`. */
  readonly index: number;
  /** How far through it, 0 to 1. */
  readonly progress: number;
  readonly state: FindingState;
  /** Beats in the whole telling: the walk beats and the find. */
  readonly total: number;
}

/**
 * The beat to draw after `seconds` of watching.
 *
 * - Looking: the walk beats run one after another, each `beatSeconds` long,
 *   and the last of them holds full once they are spent.
 * - Found: the find beat, ticked — whenever it lands, even mid-walk. The
 *   walk is the raccoon's own pacing; the find is a fact, and a fact does
 *   not wait for the pacing to catch up.
 * - Failed: the beat the search had reached, marked failed. The find is
 *   never shown as ticked.
 */
export function findingAt(
  seconds: number,
  link: FindingLink,
  walkBeats: number,
  beatSeconds: number,
): FindingMark {
  const walks = Math.max(1, Math.floor(walkBeats));
  const total = walks + 1;
  if (link === 'found') return { index: walks, progress: 1, state: 'found', total };

  const span = Math.max(0.001, beatSeconds);
  const ran = Math.max(0, seconds) / span;
  const reached = Math.min(walks - 1, Math.floor(ran));
  const spent = ran >= walks;
  const progress = spent ? 1 : ran - reached;

  if (link === 'failed') return { index: reached, progress, state: 'failed', total };
  return { index: reached, progress, state: spent ? 'holding' : 'walking', total };
}
