/**
 * One ride, from raising a paw to standing somewhere else.
 *
 * Four phases, and the player can see every one of them: waiting at the
 * kerb while the vehicle comes, getting in, riding, arrived. The fare is
 * taken once, on getting in, and it is the `fareMinor` on the quote the
 * player agreed to — `payRide` cannot charge anything else, because it has
 * no other number to charge.
 *
 * Money moves only through `economy/wallet.ts`'s own `debit`, so a ride
 * cannot overdraw a wallet, cannot write a balance by hand and cannot leave
 * the ledger disagreeing with the purse.
 *
 * Pure: no timers and no clock of its own. The caller hands it elapsed
 * seconds, which is what makes a ride replay identically.
 */

import type { ServiceId } from '@roomate/content';
import { debit, type Wallet, type WalletClock } from '../economy/wallet.js';
import { journeySeconds } from '../travel/journey.js';
import { affordsQuote, waitMinutes, type FareQuote, type TransitRefusal } from './fare.js';

export type RidePhase = 'waiting' | 'boarding' | 'riding' | 'arrived';

export interface RideState {
  readonly quote: FareQuote;
  readonly phase: RidePhase;
  /** Real seconds left in this phase. Counted down and shown. */
  readonly secondsLeft: number;
  /** What the wallet actually lost. Zero until the player gets in. */
  readonly paidMinor: number;
}

/** How long the ride itself is watched for, in real seconds: as long as any journey of those minutes. */
export function playbackSeconds(quote: FareQuote): number {
  return journeySeconds(quote.rideMinutes);
}

/** How long the wait at the kerb is watched for, in real seconds. On foot there is none. */
export function waitPlaybackSeconds(quote: FareQuote): number {
  return quote.service === 'walk' ? 0 : journeySeconds(waitMinutes(quote));
}

/** Stand at the kerb and wait. Nothing has been charged yet. */
export function hailRide(quote: FareQuote): RideState {
  return { quote, phase: 'waiting', secondsLeft: waitPlaybackSeconds(quote), paidMinor: 0 };
}

/**
 * Let real seconds pass.
 *
 * Waiting ends with the vehicle at the kerb, where it stays until the player
 * gets in: nobody is put in a car by a timer. The ride itself ends on its
 * own, and `skipRide` ends it early without touching the fare.
 */
export function advanceRide(state: RideState, elapsedSeconds: number): RideState {
  if (elapsedSeconds <= 0) return state;
  if (state.phase === 'boarding' || state.phase === 'arrived') return state;
  const left = state.secondsLeft - elapsedSeconds;
  if (left > 0) return { ...state, secondsLeft: left };
  if (state.phase === 'waiting') return { ...state, phase: 'boarding', secondsLeft: 0 };
  return { ...state, phase: 'arrived', secondsLeft: 0 };
}

export type BoardResult =
  | { readonly ok: true; readonly state: RideState; readonly wallet: Wallet }
  | { readonly ok: false; readonly reason: TransitRefusal };

/**
 * Get in, and pay the agreed fare.
 *
 * The only place in this lane where coins move. It debits
 * `state.quote.fareMinor` — the figure the player was shown — and nothing
 * else: there is no multiplier here, no band lookup and no second sum.
 * A free ride (walking) moves nothing and writes no ledger entry.
 */
export function boardRide(
  state: RideState,
  wallet: Wallet,
  note: string,
  at: WalletClock,
): BoardResult {
  if (state.phase !== 'boarding' && state.phase !== 'waiting') {
    return { ok: false, reason: 'none' };
  }
  const fare = state.quote.fareMinor;
  if (fare === 0) {
    return {
      ok: true,
      wallet,
      state: { ...state, phase: 'riding', secondsLeft: playbackSeconds(state.quote), paidMinor: 0 },
    };
  }
  if (!affordsQuote(wallet.balanceMinor, state.quote)) return { ok: false, reason: 'short' };
  const paid = debit(wallet, fare, 'spend', note, at);
  if (!paid.ok) return { ok: false, reason: 'short' };
  return {
    ok: true,
    wallet: paid.wallet,
    state: {
      ...state,
      phase: 'riding',
      secondsLeft: playbackSeconds(state.quote),
      paidMinor: fare,
    },
  };
}

/** Skip the view. The fare and the sim minutes are exactly as agreed. */
export function skipRide(state: RideState): RideState {
  if (state.phase !== 'riding') return state;
  return { ...state, phase: 'arrived', secondsLeft: 0 };
}

/** Give up before getting in. Nothing was charged, so there is no refund. */
export function abandonRide(state: RideState): RideState | null {
  return state.phase === 'waiting' || state.phase === 'boarding' ? null : state;
}

/**
 * Whether this ride can be taken at all, before the player commits.
 *
 * Walking is never refused. A paid ride is refused for want of coins, and
 * the screen says so in one line with walking still on it.
 */
export function canTakeRide(
  balanceMinor: number,
  quote: FareQuote,
): { readonly ok: true } | { readonly ok: false; readonly reason: TransitRefusal } {
  if (quote.service === 'walk') return { ok: true };
  return affordsQuote(balanceMinor, quote) ? { ok: true } : { ok: false, reason: 'short' };
}

/** Which services a ride can be on. Re-exported so a screen imports one place. */
export type RideService = ServiceId;
