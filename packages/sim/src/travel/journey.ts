/**
 * A journey: the rules of leaving, travelling and arriving.
 *
 * The map chooses a destination and a way of getting there; this decides
 * whether that journey may start, what it takes out of the purse, how many
 * sim minutes it burns, and when it is over. Pure, like the rest of the
 * simulation: no timers, no `Date.now`, no `Math.random`. The caller measures
 * time and hands it in, exactly as the clock and the needs already work.
 *
 * Two rules the screens must not be allowed to soften:
 *
 * 1. **Before departure, cancelling is free.** There is no journey yet:
 *    nothing has been charged and no minute has passed, so dropping the
 *    chosen destination is the whole of it.
 * 2. **After departure, there is no cancelling.** A journey that could be
 *    unwound would make the fare and the clock optional, and a cab you can
 *    step out of mid-street is not a cost. `canCancel` says so, and there is
 *    no function that abandons a journey in flight.
 */

import { TRAVEL_PLAYBACK } from '@roomate/content';

/** How long a journey, or a wait for one, of this many sim minutes is watched for, in real seconds. */
export function journeySeconds(minutes: number): number {
  const { minRealSeconds, maxRealSeconds, realSecondsPerSimMinute } = TRAVEL_PLAYBACK;
  return Math.min(maxRealSeconds, Math.max(minRealSeconds, minutes * realSecondsPerSimMinute));
}

/**
 * What the player is looking at, which is also what the screen must say.
 *
 * Leaving is not one of these: before departure there is no journey, only a
 * destination the chooser is open on, and giving that a phase would mean a
 * journey that exists without having been paid for.
 */
export type JourneyPhase = 'travelling' | 'arrived';

/** One chosen journey, priced and timed before a coin moves. */
export interface JourneyPlan {
  /** The place being travelled to. A full place id. */
  readonly to: string;
  /** The mode's id, from the fare table. */
  readonly modeId: string;
  /** Coins in minor units. Zero when walking. */
  readonly coins: number;
  /** Sim minutes the whole journey takes, wait included. */
  readonly minutes: number;
  readonly distanceM: number;
}

export interface Journey {
  readonly plan: JourneyPlan;
  readonly phase: JourneyPhase;
  /** Sim minutes travelled so far, never past `plan.minutes`. */
  readonly elapsedMinutes: number;
  /** The place left behind, so an arrival card can name both ends. */
  readonly from: string;
}

/** Why a journey cannot start. The copy for each lives in the client. */
export type TravelRefusal = 'same-place' | 'not-offered' | 'cannot-afford' | 'unreachable';

export type JourneyStart =
  | { readonly ok: true; readonly journey: Journey }
  | { readonly ok: false; readonly reason: TravelRefusal };

export interface StartTerms {
  readonly from: string;
  readonly plan: JourneyPlan;
  /** False when the destination exists but is not somewhere to go. */
  readonly reachable: boolean;
  /** False when the mode does not serve this journey at all. */
  readonly offered: boolean;
  /** The purse, in minor units. Never changed here. */
  readonly balanceMinor: number;
}

/**
 * Whether this journey may begin, and the journey itself if it may.
 *
 * The order of the refusals is the order a player would ask the questions,
 * so the one sentence they get back is the most useful one: you are already
 * here, then there is nothing there, then that is not an option, then you
 * cannot afford it.
 */
export function startJourney(terms: StartTerms): JourneyStart {
  if (terms.plan.to === terms.from) return { ok: false, reason: 'same-place' };
  if (!terms.reachable) return { ok: false, reason: 'unreachable' };
  if (!terms.offered) return { ok: false, reason: 'not-offered' };
  if (terms.plan.coins > terms.balanceMinor) return { ok: false, reason: 'cannot-afford' };
  return {
    ok: true,
    journey: {
      plan: terms.plan,
      from: terms.from,
      phase: terms.plan.minutes <= 0 ? 'arrived' : 'travelling',
      elapsedMinutes: 0,
    },
  };
}

/** Sim minutes still to go. Zero once the journey has landed. */
export function minutesLeft(journey: Journey): number {
  return Math.max(0, journey.plan.minutes - journey.elapsedMinutes);
}

/** How far along, 0 to 1, for a bar that is honest about the remainder. */
export function journeyProgress(journey: Journey): number {
  if (journey.plan.minutes <= 0) return 1;
  return Math.min(1, Math.max(0, journey.elapsedMinutes / journey.plan.minutes));
}

/**
 * Travelled for this many sim minutes.
 *
 * Minutes never run backwards and never overshoot the plan, so the clock the
 * caller advances and the minutes this reports can never disagree.
 */
export function advanceJourney(journey: Journey, minutes: number): Journey {
  if (journey.phase === 'arrived') return journey;
  const elapsed = Math.min(journey.plan.minutes, journey.elapsedMinutes + Math.max(0, minutes));
  return {
    ...journey,
    elapsedMinutes: elapsed,
    phase: elapsed >= journey.plan.minutes ? 'arrived' : 'travelling',
  };
}

/**
 * Whether what the player has in hand can still be dropped for nothing.
 *
 * Only a destination with no journey behind it can: once a journey exists
 * the fare has left the purse and the minutes are being spent, and there is
 * no function here that unwinds either.
 */
export function canCancel(journey: Journey | null): boolean {
  return journey === null;
}
