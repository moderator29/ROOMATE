/**
 * Finding a place for the first time.
 *
 * The founder's ask, as the audit of 10 December records it: per player, per
 * location, **granted once**, stored persistently, with the amount coming
 * from configuration in `packages/content`. The exploit he names — walking
 * back to a place to be paid for it again — is prevented by the record of
 * what has already been paid, not by a cooldown, so it survives a reload, a
 * clock change and a device with the wrong date on it.
 *
 * Two records, deliberately, and they are not the same question:
 *
 * - `seen` is every place the player has arrived at. It is what the map
 *   means by "Discovered", and it is written whether or not any money moved.
 * - `rewarded` is every place whose first-visit reward has actually been
 *   paid. It is the once-only rule, and nothing else may stand in for it.
 *
 * Keeping them apart is what lets a failed payment stay honest: the visit is
 * remembered, the reward is not claimed, and the player is told nothing
 * about money that did not move. A record that marked the place paid on the
 * strength of an attempt would quietly eat a reward.
 *
 * Pure, as `CLAUDE.md` §8 requires: no clock, no randomness, no timers.
 * Nothing here moves a coin either — it says what may be granted, and the
 * caller commits the record only once the transaction has really happened.
 */

/** Everywhere this player has been, and everywhere they have been paid for. */
export interface DiscoveryRecord {
  /** Place ids, in the order they were first reached. */
  readonly seen: readonly string[];
  /** Place ids whose first-visit reward has been paid. */
  readonly rewarded: readonly string[];
}

export const NO_DISCOVERIES: DiscoveryRecord = { seen: [], rewarded: [] };

/** Why a first-visit reward was not granted. */
export type DiscoveryRefusal = 'no-place' | 'already-rewarded' | 'no-reward';

export type DiscoveryClaim =
  | {
      readonly ok: true;
      /** Always positive, in minor units. */
      readonly amountMinor: number;
      /** The record to keep — **only once the money has really moved**. */
      readonly record: DiscoveryRecord;
    }
  | { readonly ok: false; readonly reason: DiscoveryRefusal };

export function hasSeen(record: DiscoveryRecord, placeId: string): boolean {
  return record.seen.includes(placeId);
}

export function wasRewarded(record: DiscoveryRecord, placeId: string): boolean {
  return record.rewarded.includes(placeId);
}

/** Note an arrival. Idempotent, and it never grants anything. */
export function noteVisit(record: DiscoveryRecord, placeId: string): DiscoveryRecord {
  if (placeId === '' || hasSeen(record, placeId)) return record;
  return { seen: [...record.seen, placeId], rewarded: record.rewarded };
}

/**
 * What arriving at this place may be paid, and the record that would follow.
 *
 * The caller pays first and keeps `record` only if the payment succeeded.
 * The visit itself is inside the returned record, so a granted claim writes
 * both halves in one go and the two can never disagree.
 */
export function claimDiscovery(
  record: DiscoveryRecord,
  placeId: string,
  amountMinor: number,
): DiscoveryClaim {
  if (placeId === '') return { ok: false, reason: 'no-place' };
  if (wasRewarded(record, placeId)) return { ok: false, reason: 'already-rewarded' };
  if (!Number.isInteger(amountMinor) || amountMinor <= 0) {
    return { ok: false, reason: 'no-reward' };
  }
  return {
    ok: true,
    amountMinor,
    record: {
      seen: hasSeen(record, placeId) ? record.seen : [...record.seen, placeId],
      rewarded: [...record.rewarded, placeId],
    },
  };
}
