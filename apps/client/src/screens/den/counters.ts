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
 * Three of them — what is put by, how many papers are on file, how much has
 * been sent — are **derived from the jar** rather than counted into the
 * profile. A counter that is incremented on every action is a second copy of
 * a number the save already holds, and a second copy drifts: miss one call
 * site and the Milepost disagrees with the screen the player just came from.
 * These were in fact never incremented at all, so the jar could be holding
 * four papers while "Collected your second paper" read nought of two.
 *
 * Two of them cannot be counted by anything that exists yet: a friend needs
 * the multiplayer lane and a place visited needs the travel lane. Rather
 * than draw those Mileposts with a bar frozen at nought as though they were
 * live, `UNCOUNTED` names them and `counted()` leaves them out of the road
 * until the lane that owns the number lands. That is the same bargain the
 * Den makes with its own unwired rows: a Milepost that is removed is honest,
 * a Milepost that can never move is a lie with a progress bar on it.
 */

import { levelFor } from '@roomate/sim';
import { canSendCoin } from '../../state/sendCoin.ts';
import type { MilepostDef, MilepostMetric } from '@roomate/content';
import type { Txn } from '@roomate/sim';
import type { Counters, Owned, PlayerStats } from '../../state/profile.ts';
import type { HeldDocument } from '@roomate/content';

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

/**
 * The parts of the jar a Milepost is measured against.
 *
 * Passed in rather than read off the store here, so this module stays a
 * function of its arguments and the tests can hand it a jar without one.
 */
export interface JarSource {
  readonly potMinor: number;
  readonly papers: readonly HeldDocument[];
  readonly ledger: readonly Txn[];
}

/**
 * Metrics no system in the game counts yet, and who owes each one.
 *
 * Delete an entry the day its lane lands; `counters.test.ts` fails if an
 * entry here is not a metric a Milepost actually reads, so a stale one
 * cannot sit unnoticed.
 */
export const UNCOUNTED: readonly MilepostMetric[] = [
  /* A friend needs other players: the multiplayer lane. */
  'friendsMade',
  /* A place visited needs real journeys: the travel lane. */
  'placesVisited',
];

/** The Mileposts worth drawing: the ones whose number something counts. */
export function counted(all: readonly MilepostDef[]): readonly MilepostDef[] {
  return all.filter(
    (stop) => !UNCOUNTED.includes(stop.metric) && (stop.metric !== 'coinsSent' || canSendCoin()),
  );
}

/** Everything ever sent to another player, as one number. */
function coinsSent(ledger: readonly Txn[]): number {
  return ledger
    .filter((txn) => txn.kind === 'transfer-out')
    .reduce<number>((sum, txn) => sum + txn.amountMinor, 0);
}

/** Everything owned, as one number: a Milepost counts things, not lines. */
function itemsOwned(owned: Owned): number {
  return Object.values(owned).reduce<number>((sum, held) => sum + held, 0);
}

export function milepostCounters(
  profile: CounterSource,
  jar: JarSource,
): Readonly<Record<MilepostMetric, number>> {
  const counters = profile.counters;
  return {
    daysSurvived: profile.stats.daysSurvived,
    choresDone: profile.stats.choresDone,
    rentPaid: profile.stats.rentPaid,
    coinsEarned: counters['coinsEarned'] ?? 0,
    stashMinor: jar.potMinor,
    itemsOwned: itemsOwned(profile.owned),
    friendsMade: counters['friendsMade'] ?? 0,
    coinsSent: coinsSent(jar.ledger),
    papersHeld: jar.papers.length,
    placesVisited: counters['placesVisited'] ?? 0,
    level: levelFor(profile.xp),
  };
}
