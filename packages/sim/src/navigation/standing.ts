/**
 * Built, open, planned or locked: one reading per destination (W-13).
 *
 * The registry's `stage` (Lane 15) says how a record stands in the world.
 * This adds the player to it: a lock on an open place that this player has
 * not met reads `locked` and says what opens it. And it gives the one answer
 * the map must never get wrong: whether a journey may be offered at all.
 */

import {
  STANDING_COPY,
  STANDING_ORDER,
  type DestinationLock,
  type DestinationStanding,
} from '@roomate/content';
import { chainOf } from './places.js';
import type { DestinationRecord } from './registry.js';

/** What the player holds that a lock can ask for. */
export interface UnlockState {
  /** Ids of the papers on file. */
  readonly papers: readonly string[];
  /** The sim day it is. */
  readonly day: number;
}

export interface StandingView {
  readonly standing: DestinationStanding;
  readonly label: string;
  /** Whether "Go" may be offered. Only ever true for an open place. */
  readonly offersJourney: boolean;
  /** Said where the ways to go would be. Null when there is a way. */
  readonly instead: string | null;
  /** How to open it. Only a locked place has one. */
  readonly how: string | null;
}

type Standable = Pick<DestinationRecord, 'place' | 'stage' | 'reachedBy'>;

export function lockIsMet(lock: DestinationLock, state: UnlockState): boolean {
  switch (lock.need.kind) {
    case 'paper':
      return state.papers.includes(lock.need.paper);
    case 'day':
      return state.day >= lock.need.day;
  }
}

/** The first lock on a place or on anything it stands inside that is still shut. */
export function lockOn(
  place: string,
  locks: readonly DestinationLock[],
  state: UnlockState,
): DestinationLock | null {
  const chain = chainOf(place);
  return locks.find((lock) => chain.includes(lock.place) && !lockIsMet(lock, state)) ?? null;
}

export function standingOf(
  record: Standable,
  locks: readonly DestinationLock[],
  state: UnlockState,
): StandingView {
  const lock = record.stage === 'open' ? lockOn(record.place, locks, state) : null;
  const standing: DestinationStanding = lock === null ? record.stage : 'locked';
  const copy = STANDING_COPY[standing];
  const offersJourney = standing === 'open' && record.reachedBy.length > 0;
  return {
    standing,
    label: copy.label,
    offersJourney,
    instead: copy.instead,
    how: lock?.how ?? null,
  };
}

/** How many places stand each way, in the legend's order, leaving out none. */
export function standingCounts(
  records: readonly Standable[],
  locks: readonly DestinationLock[],
  state: UnlockState,
): readonly { readonly standing: DestinationStanding; readonly count: number }[] {
  const counts = new Map<DestinationStanding, number>();
  for (const record of records) {
    const { standing } = standingOf(record, locks, state);
    counts.set(standing, (counts.get(standing) ?? 0) + 1);
  }
  return STANDING_ORDER.map((standing) => ({ standing, count: counts.get(standing) ?? 0 }));
}
