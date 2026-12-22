/**
 * A flat's household as it is kept between rooms: the jar, the dirt, the
 * rent day, and where the flat's own clock had got to.
 *
 * A room is opened by a code and closes a few minutes after the last player
 * leaves; the home is what is still there the next time. It belongs to one
 * player, the one whose flat it is, and is found by their purse's id.
 */

import { z } from 'zod';
import type { HouseholdState, SimClock } from '@roomate/sim';

/** One room's claim on a household: who, and until when without a renewal. */
export interface Lease {
  readonly by: string;
  readonly until: number;
}

export interface HomeRecord {
  /** `h_` and the owner's purse id. */
  readonly homeId: string;
  /** Goes up by one on every write. The store refuses a write from a stale one. */
  readonly version: number;
  /** The jar, the cleanliness and the rent day. The floor's own dirt is not kept. */
  readonly household: StoredHousehold;
  /** The flat's sim time when it was last saved. Its time stands still while nobody is home. */
  readonly clock: SimClock;
  /**
   * The id of every payment into the jar already counted, oldest first: a
   * purse's ledger line is the proof that Coin left it, and this is the
   * proof that it arrived.
   */
  readonly paidIn: readonly string[];
  /** The room keeping this household now, or null. */
  readonly lease: Lease | null;
  readonly savedAt: number;
}

export type StoredHousehold = Pick<
  HouseholdState,
  'balance' | 'cleanliness' | 'rentPaidThroughDay' | 'choresDone' | 'lateFeesMinor' | 'rentMinor'
>;

const recordSchema = z.object({
  homeId: z.string(),
  version: z.number().int().positive(),
  household: z.object({
    balance: z.number().int().nonnegative(),
    cleanliness: z.number().min(0).max(100),
    rentPaidThroughDay: z.number().int().nonnegative(),
    choresDone: z.number().int().nonnegative(),
    lateFeesMinor: z.number().int().nonnegative(),
    rentMinor: z.number().int().nonnegative(),
  }),
  clock: z.object({ day: z.number().int().positive(), minuteOfDay: z.number().min(0).max(1440) }),
  paidIn: z.array(z.string()),
  lease: z.object({ by: z.string(), until: z.number() }).nullable(),
  savedAt: z.number(),
});

/** A stored record, checked. A file somebody edited by hand fails here, not in a room. */
export function parseHome(stored: unknown): HomeRecord {
  return recordSchema.parse(stored);
}

/** A home id as a file name and a row key: ids are made here and hold nothing else. */
const SAFE_HOME_ID = /^h_[a-z]_[A-Za-z0-9_-]{8,64}$/;

export function isHomeId(value: string): boolean {
  return SAFE_HOME_ID.test(value);
}

/** The home of the player whose purse this is. */
export function homeIdOf(purseId: string): string {
  return `h_${purseId}`;
}

export function storedHousehold(household: HouseholdState): StoredHousehold {
  return {
    balance: household.balance,
    cleanliness: household.cleanliness,
    rentPaidThroughDay: household.rentPaidThroughDay,
    choresDone: household.choresDone,
    lateFeesMinor: household.lateFeesMinor,
    rentMinor: household.rentMinor,
  };
}
