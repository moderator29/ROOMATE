/**
 * The household: one jar of coins, one rent day, and a flat that gets dirtier
 * the more it is lived in.
 *
 * Rent is charged exactly once per due day. That is the whole reason this is
 * a pure function of the clock rather than something that fires on a timer:
 * replaying the same days gives the same ledger.
 */

import {
  CHORES,
  ECONOMY,
  ECONOMY_COPY,
  FLAT_WORK,
  QUEST_COPY,
  type ChoreId,
} from '@roomate/content';
import type { SimClock } from '../clock/clock.js';
import type { HouseholdState, InteractionEffects } from '../interact/interact.js';
import { createFloorDirt, dirtyFloor, sweepFloor } from '../clean/floorDirt.js';

export type HouseholdEventKind =
  'rent-due' | 'rent-paid' | 'rent-missed' | 'flat-messy' | 'flat-grimy';

export interface HouseholdEvent {
  readonly kind: HouseholdEventKind;
  /** Player-facing, written in `packages/content`. */
  readonly text: string;
  readonly day: number;
  readonly moneyDelta: number;
}

/** A new household, paying `rentMinor` a week (the shared flat's by default). */
export function createHousehold(rentMinor: number = ECONOMY.rentAmount): HouseholdState {
  return {
    rentMinor,
    balance: ECONOMY.startBalance,
    cleanliness: ECONOMY.startCleanliness,
    floorDirt: createFloorDirt(),
    rentPaidThroughDay: 0,
    choresDone: 0,
    lateFeesMinor: 0,
  };
}

function clampCleanliness(value: number): number {
  return Math.min(ECONOMY.cleanlinessMax, Math.max(ECONOMY.cleanlinessMin, value));
}

/** True on a rent day. Day 7, 14, 21 with the default lease. */
export function isRentDay(day: number): boolean {
  return day > 0 && day % ECONOMY.rentEveryDays === 0;
}

/** The next rent day on or after `day`. */
export function nextRentDay(day: number): number {
  return Math.ceil(Math.max(day, 1) / ECONOMY.rentEveryDays) * ECONOMY.rentEveryDays;
}

/** Whole sim days until rent, 0 on the day itself. */
export function daysUntilRent(clock: SimClock): number {
  return nextRentDay(clock.day) - clock.day;
}

export interface HouseholdStep {
  readonly household: HouseholdState;
  readonly events: readonly HouseholdEvent[];
}

/**
 * Charges rent for every due day between the last settled one and today.
 * A day already settled is never charged twice, and a day that cannot be
 * paid puts the late fee **on the notice** and stays unsettled, so the
 * arrears keep showing and the jar never goes below nothing.
 *
 * It used to take the fee out of the jar. The household that misses rent is
 * by definition the one that cannot cover the rent, so that is the one case
 * where the subtraction was certain to leave a negative balance — a jar
 * owing coins, which no screen in this game can say out loud.
 */
export function chargeRentThrough(household: HouseholdState, day: number): HouseholdStep {
  const events: HouseholdEvent[] = [];
  let balance = household.balance;
  let paidThrough = household.rentPaidThroughDay;
  let fees = household.lateFeesMinor;

  for (let d = paidThrough + 1; d <= day; d += 1) {
    if (!isRentDay(d)) continue;
    if (balance >= household.rentMinor) {
      balance -= household.rentMinor;
      paidThrough = d;
      events.push({
        kind: 'rent-paid',
        text: ECONOMY_COPY.rentPaid,
        day: d,
        moneyDelta: -household.rentMinor,
      });
    } else {
      fees += ECONOMY.lateFee;
      events.push({
        kind: 'rent-missed',
        text: ECONOMY_COPY.rentMissed,
        day: d,
        moneyDelta: 0,
      });
      break;
    }
  }

  return {
    household: { ...household, balance, rentPaidThroughDay: paidThrough, lateFeesMinor: fees },
    events,
  };
}

/**
 * One step of household time: the flat gets dirtier, and a day that rolls
 * over on a rent day takes its money.
 */
export function stepHousehold(
  household: HouseholdState,
  dtHours: number,
  occupants: number,
  clock: SimClock,
  previousDay: number,
): HouseholdStep {
  const dirtied = clampCleanliness(
    household.cleanliness -
      ECONOMY.cleanlinessDropPerOccupantHour * Math.max(0, occupants) * Math.max(0, dtHours),
  );

  let next: HouseholdState = {
    ...household,
    cleanliness: dirtied,
    floorDirt: dirtyFloor(household.floorDirt, occupants, dtHours),
  };
  const events: HouseholdEvent[] = [];

  if (clock.day > previousDay) {
    const rent = chargeRentThrough(next, clock.day);
    next = rent.household;
    events.push(...rent.events);
    if (daysUntilRent(clock) <= QUEST_COPY.rentAlertDays && daysUntilRent(clock) > 0) {
      events.push({
        kind: 'rent-due',
        text: ECONOMY_COPY.rentDue,
        day: clock.day,
        moneyDelta: 0,
      });
    }
  }

  if (dirtied < ECONOMY.grimyBelow && household.cleanliness >= ECONOMY.grimyBelow) {
    events.push({
      kind: 'flat-grimy',
      text: ECONOMY_COPY.flatGrimy,
      day: clock.day,
      moneyDelta: 0,
    });
  } else if (dirtied < ECONOMY.messyBelow && household.cleanliness >= ECONOMY.messyBelow) {
    events.push({
      kind: 'flat-messy',
      text: ECONOMY_COPY.flatMessy,
      day: clock.day,
      moneyDelta: 0,
    });
  }

  return { household: next, events };
}

/** Extra sanity drain per sim hour while the flat is grim. */
export function grimySanityDrain(household: HouseholdState): number {
  return household.cleanliness < ECONOMY.grimyBelow ? ECONOMY.grimySanityPerHour : 0;
}

/** Applies a finished interaction to the household. */
/**
 * A roommate's own doing, applied to the flat and nothing else.
 *
 * The three of them live here, they do not bankroll the player: what they do
 * moves the flat's cleanliness and clears the washing up, but it never pays
 * into the household purse and never counts towards the player's chores.
 * Otherwise the rent quest wins itself while you watch television.
 */
export function applyAgentInteractionToHousehold(
  household: HouseholdState,
  effects: InteractionEffects,
): HouseholdState {
  const sweep = sweptBy(household, effects);
  return {
    ...household,
    cleanliness: clampCleanliness(
      household.cleanliness + effects.cleanlinessDelta + sweep.cleanlinessGain,
    ),
    ...(sweep.floor === undefined ? {} : { floorDirt: sweep.floor }),
  };
}

/** What a finished sweep did to the floor and the flat; nothing for any other action. */
function sweptBy(
  household: HouseholdState,
  effects: InteractionEffects,
): { readonly floor: HouseholdState['floorDirt']; readonly cleanlinessGain: number } {
  if (effects.sweptPatch === undefined) return { floor: undefined, cleanlinessGain: 0 };
  const result = sweepFloor(household.floorDirt, effects.sweptPatch);
  return { floor: result.floor, cleanlinessGain: result.cleanlinessGain };
}

/**
 * Coins from a raccoon's own purse into the rent jar (SYS-114): how money
 * earned in the city reaches the rent. Whole minor units above nothing, or
 * null; the purse side is the caller's, debited first.
 */
export function payIntoRent(household: HouseholdState, amountMinor: number): HouseholdState | null {
  if (!Number.isInteger(amountMinor) || amountMinor <= 0) return null;
  return { ...household, balance: household.balance + amountMinor };
}

/**
 * Why paid flat work is refused on `day`, or null when it is still open:
 * `FLAT_WORK.paidPerDay` paid jobs a day, and a new day opens it again.
 */
export function flatWorkRefusal(household: HouseholdState, day: number): string | null {
  const work = household.flatWork;
  if (work === undefined || work.day !== day) return null;
  return work.paid >= FLAT_WORK.paidPerDay ? FLAT_WORK.refusal : null;
}

/** The player's own doing, finished on sim `day`: the jar, the flat and the rota. */
export function applyInteractionToHousehold(
  household: HouseholdState,
  effects: InteractionEffects,
  day: number,
): HouseholdState {
  const chore = effects.isChore ? choreForInteraction(effects.interactionId) : undefined;
  const work = household.flatWork;
  const paidToday = work !== undefined && work.day === day ? work.paid : 0;
  const sweep = sweptBy(household, effects);
  return {
    ...household,
    balance: household.balance + effects.moneyDelta + (chore?.reward ?? 0),
    cleanliness: clampCleanliness(
      household.cleanliness + effects.cleanlinessDelta + sweep.cleanlinessGain,
    ),
    ...(sweep.floor === undefined ? {} : { floorDirt: sweep.floor }),
    choresDone: household.choresDone + (effects.isChore ? 1 : 0),
    ...(effects.moneyDelta > 0 ? { flatWork: { day, paid: paidToday + 1 } } : {}),
  };
}

/** Which chore an interaction counts as, if any. */
export function choreForInteraction(
  interactionId: string,
): { readonly id: ChoreId; readonly reward: number } | undefined {
  const chore = CHORES.find((c) => c.interactionIds.includes(interactionId));
  return chore ? { id: chore.id, reward: chore.reward } : undefined;
}
