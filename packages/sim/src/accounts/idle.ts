/**
 * The ten-day rule: a browser stays signed in until ten days pass without
 * playing (founder, 16 December).
 *
 * Pure: the caller reads the stored mark and the clock and acts on the
 * answer.
 */

import { ACCOUNT_TUNING } from '@roomate/content';

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * True when the last time this browser played is long enough ago that the
 * player must sign in again. A mark from the future (a clock changed by
 * hand) counts as now; a missing mark is decided by the caller.
 */
export function idleTooLong(lastActiveMs: number, nowMs: number): boolean {
  if (!Number.isFinite(lastActiveMs)) return true;
  const idle = Math.max(0, nowMs - lastActiveMs);
  return idle > ACCOUNT_TUNING.idleSignOutDays * DAY_MS;
}
