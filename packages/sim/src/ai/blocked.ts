/**
 * Objects a roommate could not reach, and when to try them again.
 *
 * A failed walk used to put the object on a list until the day turned, so
 * one wedge on the way to bed sent a raccoon to the sofa for the night. Now
 * each entry carries a sim minute after which it is forgotten
 * (`AI.blockedRetryMinutes`): long enough not to walk the same raccoon into
 * the same corner straight away, short enough that the bed is tried again.
 */

import { AI } from '@roomate/content';

export interface BlockedObject {
  readonly objectId: string;
  /** Absolute sim minute (day * 1440 + minute of day) the block lifts. */
  readonly untilMinute: number;
}

/** Block `objectId` from `now`, keeping one entry per object and a short list. */
export function blockObject(
  blocked: readonly BlockedObject[],
  objectId: string,
  now: number,
): readonly BlockedObject[] {
  const rest = blocked.filter((entry) => entry.objectId !== objectId && entry.untilMinute > now);
  return [...rest, { objectId, untilMinute: now + AI.blockedRetryMinutes }].slice(
    -AI.blockedObjects,
  );
}

/** Whether `objectId` is still blocked at `now`. */
export function isBlocked(
  blocked: readonly BlockedObject[],
  objectId: string,
  now: number,
): boolean {
  return blocked.some((entry) => entry.objectId === objectId && entry.untilMinute > now);
}
