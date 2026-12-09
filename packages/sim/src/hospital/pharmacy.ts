/**
 * The pharmacy counter at the Mend.
 *
 * One dose of each thing per sim day, taken there and then at the counter,
 * at the shelf's own price. Pure: what is on the shelf, what it costs and
 * what it does are read from `packages/content`; whether it can be sold is
 * decided here; the purse is moved by the caller through its own path.
 */

import { MEND, medicineById, type MedicineDef, type MendRefusalId } from '@roomate/content';
import type { SimClock } from '../clock/clock.js';

/** The day each medicine was last taken, by id. */
export type Doses = Readonly<Record<string, number>>;

export type DispenseResult =
  | { readonly ok: true; readonly medicine: MedicineDef; readonly doses: Doses }
  | { readonly ok: false; readonly reason: MendRefusalId };

/** Whether the pharmacy is open at this minute of the day. The desk never shuts. */
export function pharmacyOpen(minuteOfDay: number): boolean {
  const minute = ((minuteOfDay % 1440) + 1440) % 1440;
  return minute >= MEND.pharmacy.opens && minute < MEND.pharmacy.closes;
}

/** Whether this medicine has already been taken today. */
export function takenToday(doses: Doses, medicineId: string, day: number): boolean {
  return doses[medicineId] === day;
}

/**
 * Sell one dose.
 *
 * Refused for a shut counter, a name not on the shelf, a dose already taken
 * today, or a purse that cannot cover the price — in that order, so the
 * reason a player is given is the first thing they could fix.
 */
export function dispense(
  medicineId: string,
  now: SimClock,
  purseMinor: number,
  doses: Doses,
): DispenseResult {
  if (!pharmacyOpen(now.minuteOfDay)) return { ok: false, reason: 'shut' };
  const medicine = medicineById(medicineId);
  if (medicine === undefined) return { ok: false, reason: 'unknown-medicine' };
  if (takenToday(doses, medicine.id, now.day)) return { ok: false, reason: 'taken-today' };
  if (medicine.priceMinor > Math.max(0, purseMinor)) return { ok: false, reason: 'short' };
  return { ok: true, medicine, doses: { ...doses, [medicine.id]: now.day } };
}
