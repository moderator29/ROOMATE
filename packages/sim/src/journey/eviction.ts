/**
 * Rent arrears, and the landlord who comes about them.
 *
 * `economy/household.ts` already charges rent on every due day, takes the
 * late fee when the jar is short and leaves that day unsettled. What it
 * cannot do is knock on the door: it has no idea what a person is. This
 * reads the same household state and answers three questions — how much is
 * outstanding, how patient the landlord still is, and whether he is on the
 * doorstep today.
 *
 * It holds no clock and no randomness. The one piece of state it needs is
 * the landlord's patience, which the caller carries and this file only ever
 * returns a new copy of.
 */

import { ECONOMY, EVICTION, type EvictionStage } from '@roomate/content';
import { isRentDay } from '../economy/household.js';

/** The landlord's side of the lease. Small on purpose. */
export interface LandlordState {
  /** Nought to a hundred. A hundred is a landlord who has never knocked. */
  readonly patience: number;
  /** The last day he served a notice. Nought means never. */
  readonly servedDay: number;
  /** He will not knock again before this day. Nought means no grace. */
  readonly graceUntilDay: number;
}

export function createLandlord(): LandlordState {
  return { patience: EVICTION.startPatience, servedDay: 0, graceUntilDay: 0 };
}

function clampPatience(value: number): number {
  return Math.min(EVICTION.patienceMax, Math.max(EVICTION.patienceMin, Math.round(value)));
}

/** What the household owes, worked out from the days it never settled. */
export interface Arrears {
  /** Rent days that have fallen due and were never paid. */
  readonly missedDays: number;
  /** Late fees standing on the notice, in minor units. */
  readonly feesMinor: number;
  /** The rent of those days and the fees on them, in minor units. Exact. */
  readonly owedMinor: number;
}

/**
 * Rent days between the last settled one and today that went unpaid.
 *
 * Read off `rentPaidThroughDay`, which `chargeRentThrough` only ever moves
 * forward on a day it actually took the money. So this cannot disagree with
 * the ledger, however many days are replayed at once.
 */
export function rentArrears(
  rentPaidThroughDay: number,
  day: number,
  /** Late fees the household has already run up, carried on the notice. */
  feesMinor = 0,
  rentAmount: number = ECONOMY.rentAmount,
): Arrears {
  let missedDays = 0;
  for (let d = Math.max(0, Math.floor(rentPaidThroughDay)) + 1; d <= day; d += 1) {
    if (isRentDay(d)) missedDays += 1;
  }
  return { missedDays, feesMinor, owedMinor: missedDays * rentAmount + feesMinor };
}

/** Patience, given how many rent days have gone unpaid. */
export function patienceFor(missedDays: number): number {
  return clampPatience(EVICTION.startPatience - missedDays * EVICTION.patiencePerMissedDay);
}

/** Where on the ladder a given patience sits. */
export function evictionStage(patience: number): EvictionStage {
  const at = clampPatience(patience);
  if (at <= EVICTION.finalAt) return 'final';
  if (at <= EVICTION.noticeAt) return 'notice';
  if (at < EVICTION.patienceMax) return 'warned';
  return 'clear';
}

/** Move the landlord's patience by what a choice did. */
export function movePatience(landlord: LandlordState, delta: number): LandlordState {
  return { ...landlord, patience: clampPatience(landlord.patience + delta) };
}

/**
 * Charge the landlord's patience for the rent days that have gone unpaid.
 *
 * Called when the day rolls over. It never raises patience — only paying
 * does that — and it never charges the same arrears twice, because it works
 * from the total owed rather than from the step.
 */
export function chargeArrears(landlord: LandlordState, arrears: Arrears): LandlordState {
  const floor = patienceFor(arrears.missedDays);
  if (landlord.patience <= floor) return landlord;
  return { ...landlord, patience: floor };
}

export interface NoticeCheck {
  /** True when the landlord is at the door today. */
  readonly due: boolean;
  readonly stage: EvictionStage;
  readonly arrears: Arrears;
}

/**
 * Is the landlord knocking today?
 *
 * He knocks when there is rent outstanding, when his patience has reached
 * the notice line, when he is not inside the grace a negotiation bought, and
 * not twice inside his own cooldown. Every one of those is a real number the
 * run already carries, so a player who pays their rent never sees him.
 */
export function noticeDue(
  landlord: LandlordState,
  rentPaidThroughDay: number,
  day: number,
  feesMinor = 0,
  rentMinor: number = ECONOMY.rentAmount,
): NoticeCheck {
  const arrears = rentArrears(rentPaidThroughDay, day, feesMinor, rentMinor);
  const stage = evictionStage(landlord.patience);
  if (arrears.missedDays === 0) return { due: false, stage, arrears };
  if (stage === 'clear' || stage === 'warned') return { due: false, stage, arrears };
  if (day < landlord.graceUntilDay) return { due: false, stage, arrears };
  if (landlord.servedDay > 0 && day - landlord.servedDay < EVICTION.cooldownDays) {
    return { due: false, stage, arrears };
  }
  return { due: true, stage, arrears };
}

/**
 * True when missed rent has just moved the landlord from clear to warned:
 * the day he leaves a note rather than knocking. Read from the patience
 * before and after `chargeArrears`, so it fires once per slide, never again.
 */
export function warningDue(before: LandlordState, after: LandlordState): boolean {
  return evictionStage(before.patience) === 'clear' && evictionStage(after.patience) === 'warned';
}

/** Mark the notice served today, so he does not knock again tomorrow. */
export function serveNotice(landlord: LandlordState, day: number): LandlordState {
  return { ...landlord, servedDay: day };
}

/** Grant the days a negotiation bought. */
export function grantGrace(landlord: LandlordState, day: number, days: number): LandlordState {
  if (days <= 0) return landlord;
  return { ...landlord, graceUntilDay: Math.max(landlord.graceUntilDay, day + Math.floor(days)) };
}
