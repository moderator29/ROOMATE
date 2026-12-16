/**
 * Where the flat stands with the landlord, as one reading.
 *
 * The simulation already charges rent, keeps the arrears and counts the days
 * (`packages/sim/src/economy/household.ts`). This decides nothing: it folds
 * the four numbers the HUD already holds into the three facts pause states —
 * how long you have, how far the jar has got, and whether a due day has gone
 * past unpaid. Pure, so the card can be tested without a running flat.
 */

import { ECONOMY } from '@roomate/content';

export interface RentReading {
  /** Whole sim days until the next rent day. Nought means it falls today. */
  readonly dueIn: number;
  /** A rent day has gone by that was never settled. */
  readonly late: boolean;
  /** What the jar is still short, in minor units. Nought when covered. */
  readonly shortMinor: number;
  /** How far the jar has got towards one rent, 0 to 1. */
  readonly fraction: number;
}

export interface RentInput {
  readonly day: number;
  readonly daysUntilRent: number;
  /** The last day rent was settled for. Nought means never. */
  readonly rentPaidThroughDay: number;
  /** What is in the jar, in minor units. */
  readonly balance: number;
  /** This home's weekly rent, by its tier. Left out, the shared flat's. */
  readonly rentMinor?: number;
}

/** The most recent rent day on or before `day`. Nought before the first. */
function lastRentDay(day: number): number {
  return Math.floor(Math.max(day, 0) / ECONOMY.rentEveryDays) * ECONOMY.rentEveryDays;
}

export function rentStanding(input: RentInput): RentReading {
  const owedThrough = lastRentDay(input.day);
  const rent = input.rentMinor ?? ECONOMY.rentAmount;
  const short = Math.max(0, rent - input.balance);
  return {
    dueIn: Math.max(0, input.daysUntilRent),
    late: owedThrough > input.rentPaidThroughDay,
    shortMinor: short,
    fraction: Math.min(1, Math.max(0, input.balance / rent)),
  };
}
