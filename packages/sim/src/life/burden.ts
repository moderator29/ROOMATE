/**
 * What one raccoon's trouble lands on the others.
 *
 * The point of a shared flat is that an absence is not free. A raccoon kept
 * in at the Mend is a rent share nobody has found and a bin nobody is
 * taking out, and the other two can see exactly what it is costing them.
 *
 * Pure arithmetic over the rent that already exists in `ECONOMY`, so
 * retuning the rent moves the burden with it and nothing has to be
 * remembered twice.
 */

import { dailyRentShareMinor, ECONOMY, type Spell, type SpellDef } from '@roomate/content';
import { hoursBetween, type SimClock } from '../clock/clock.js';
import { stageOf } from './spell.js';

export interface Burden {
  /** Their share of the rent for the days away, in minor units. */
  readonly rentShareMinor: number;
  /** Chores of theirs that nobody did. */
  readonly chores: number;
  /** Days the absence has run. */
  readonly days: number;
  /** How it reads on the other raccoons' screen. */
  readonly line: string;
}

/**
 * What `days` away costs the raccoons still in the flat.
 *
 * `days` is days in a stage that takes the raccoon out of the flat, not
 * days since the Spell began. A raccoon ill in his own bed is not a rent
 * share nobody found; the day he is kept in at the Mend is.
 */
export function burdenOf(def: SpellDef, days: number): Burden {
  const whole = Math.max(0, days);
  const perDay = dailyRentShareMinor(ECONOMY.rentAmount, ECONOMY.rentEveryDays);
  return {
    rentShareMinor: def.burden.rentShare ? Math.round(perDay * whole) : 0,
    chores: Math.round(def.burden.choresPerDay * whole),
    days: whole,
    line: def.burden.line,
  };
}

/**
 * Days this Spell has actually had somebody out of the flat, so far.
 *
 * Only the stage running now is counted: it is the one the clock can
 * measure. A chapter that goes away twice is two burdens, told twice, and
 * that is the honest way round — the screen never bills for a day the
 * raccoon spent in his own bed.
 */
export function daysAway(def: SpellDef, spell: Spell, now: SimClock): number {
  const stage = stageOf(def, spell);
  if (stage === undefined || !stage.awayFromFlat || spell.ending !== null) return 0;
  const hours = hoursBetween(spell.stageStarted, now);
  return Math.max(0, hours / 24);
}

/** One raccoon's share of one day of rent. What the screen puts on the row. */
export function rentSharePerDayMinor(): number {
  return dailyRentShareMinor(ECONOMY.rentAmount, ECONOMY.rentEveryDays);
}
