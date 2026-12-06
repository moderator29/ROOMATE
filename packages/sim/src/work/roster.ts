/**
 * Standing work: the Roster.
 *
 * A shift is money today. The Roster is money every day, which is the
 * difference between surviving rent day by planning and surviving it by
 * grinding. Sign on at a site and it pays its daily rate when the day turns,
 * worked or not — and it expects you at that site's shift. Miss it and the
 * day is docked. Miss it three times and the Roster lets you go.
 *
 * One Roster at a time, deliberately: two standing jobs paying daily with no
 * attendance between them is a wage for being asleep.
 *
 * Pure, like everything in `packages/sim`: the day is handed in, the amounts
 * come from `ROSTERS` in content, and nothing here reads a clock.
 */

import { WORK, type HeldDocument, type RosterDef } from '@roomate/content';
import { allowed } from '../profile/papers.js';

/** What the player's standing work looks like, as the save holds it. */
export interface RosterState {
  readonly rosterId: string;
  readonly signedDay: number;
  /** Days the expected shift was not worked. */
  readonly misses: number;
  /** The last day the Roster paid, so a day cannot pay twice. */
  readonly lastPaidDay: number;
}

export type RosterRefusalId = 'no-paper' | 'already-signed' | 'not-here';

export type SignOn =
  | { readonly ok: true; readonly state: RosterState }
  | { readonly ok: false; readonly refusal: RosterRefusalId };

/** What the player must be and hold to sign on. */
export interface SignOnStanding {
  readonly day: number;
  readonly place: string;
  readonly papers: readonly HeldDocument[];
  /** What they are already signed on to, if anything. */
  readonly current: RosterState | null;
}

/**
 * Sign on to standing work.
 *
 * `lastPaidDay` starts at the day before the signing, so the first full day
 * on the books pays and the day you signed does not pay twice.
 */
export function signOn(roster: RosterDef, standing: SignOnStanding): SignOn {
  if (standing.current !== null) return { ok: false, refusal: 'already-signed' };
  if (standing.place !== roster.placeId) return { ok: false, refusal: 'not-here' };
  if (roster.needs !== undefined && !allowed(standing.papers, roster.needs, standing.day)) {
    return { ok: false, refusal: 'no-paper' };
  }
  return {
    ok: true,
    state: {
      rosterId: roster.id,
      signedDay: standing.day,
      misses: 0,
      lastPaidDay: standing.day - 1,
    },
  };
}

/** Whether being on the books lifts the pay of this shift. */
export function rosterCovers(
  state: RosterState | null,
  roster: RosterDef | undefined,
  shiftId: string,
): boolean {
  if (state === null || roster === undefined) return false;
  return state.rosterId === roster.id && roster.expectsShiftId === shiftId;
}

/** What one day on the books came to. Every line of it is shown. */
export interface RosterDay {
  readonly payMinor: number;
  /** What was taken off for a missed shift. Nought when nothing was. */
  readonly dockedMinor: number;
  readonly xp: number;
  readonly missed: boolean;
  /** True when this day's miss was the one that ended it. */
  readonly ended: boolean;
  readonly misses: number;
}

export interface RosterClose {
  /** Null once the Roster has ended. */
  readonly state: RosterState | null;
  readonly day: RosterDay;
}

/**
 * Close a day on the Roster: pay it, dock it, or end it.
 *
 * Called once as a day turns over. Calling it again for the same day pays
 * nothing, which is what makes it safe to call from a screen that may mount
 * more than once — `lastPaidDay` is the whole of that guard.
 *
 * A day that ends the Roster pays nothing: the keys went back that morning.
 */
export function closeRosterDay(
  roster: RosterDef,
  state: RosterState,
  day: number,
  workedExpectedShift: boolean,
): RosterClose {
  const nothing: RosterDay = {
    payMinor: 0,
    dockedMinor: 0,
    xp: 0,
    missed: false,
    ended: false,
    misses: state.misses,
  };
  if (day <= state.lastPaidDay) return { state, day: nothing };

  const misses = workedExpectedShift ? state.misses : state.misses + 1;
  if (misses > WORK.missesAllowed) {
    return {
      state: null,
      day: { payMinor: 0, dockedMinor: 0, xp: 0, missed: true, ended: true, misses },
    };
  }

  const dockedMinor = workedExpectedShift ? 0 : Math.min(roster.dailyMinor, WORK.missDockMinor);
  return {
    state: { ...state, misses, lastPaidDay: day },
    day: {
      payMinor: roster.dailyMinor - dockedMinor,
      dockedMinor,
      xp: roster.xp,
      missed: !workedExpectedShift,
      ended: false,
      misses,
    },
  };
}

/** Hand the keys back. Nothing is owed either way. */
export function signOff(): null {
  return null;
}

/** How many misses are left before the Roster ends. */
export function missesLeft(state: RosterState): number {
  return Math.max(0, WORK.missesAllowed + 1 - state.misses);
}
