/**
 * The numbers the Mileposts are measured against.
 *
 * `MILEPOST_METRICS` in content names every counter a Milepost may read, and
 * `road()` in the sim matches them up. This gathers them from the one place
 * the client keeps them: the profile. Everything that is already counted
 * elsewhere in the save — days, chores, rent, what the player owns, the
 * level — is read from there rather than counted twice; the rest live in
 * `counters`, which anything may add to.
 *
 * A metric with nothing behind it reads as nought, which is honest: the
 * Milepost sits at the start of its bar until something counts it.
 */

import { levelFor } from '@roomate/sim';
import type { MilepostMetric } from '@roomate/content';
import type { Counters, Owned, PlayerStats } from '../../state/profile.ts';

/**
 * What the counters are read off: the parts of the profile that hold a
 * number. Named rather than taking the whole store, so the one thing this
 * module needs from the save file is visible in its signature.
 */
export interface CounterSource {
  readonly stats: PlayerStats;
  readonly counters: Counters;
  readonly owned: Owned;
  readonly xp: number;
}

/** Everything owned, as one number: a Milepost counts things, not lines. */
function itemsOwned(owned: Owned): number {
  return Object.values(owned).reduce<number>((sum, held) => sum + held, 0);
}

export function milepostCounters(
  profile: CounterSource,
): Readonly<Record<MilepostMetric, number>> {
  const counters = profile.counters;
  return {
    daysSurvived: profile.stats.daysSurvived,
    choresDone: profile.stats.choresDone,
    rentPaid: profile.stats.rentPaid,
    coinsEarned: counters['coinsEarned'] ?? 0,
    stashMinor: counters['stashMinor'] ?? 0,
    itemsOwned: itemsOwned(profile.owned),
    friendsMade: counters['friendsMade'] ?? 0,
    coinsSent: counters['coinsSent'] ?? 0,
    papersHeld: counters['papersHeld'] ?? 0,
    placesVisited: counters['placesVisited'] ?? 0,
    level: levelFor(profile.xp),
  };
}
