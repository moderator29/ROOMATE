/**
 * A stay at the Mend, from the door to the door: the desk, the bench, being
 * called, the bed, the bill.
 *
 * A stay is a handful of sim minutes and two flags, and everything the
 * player sees is read off them. Pure: the same clock, needs, purse and seed
 * give the same stay on every device. The wait is rolled from the seeded
 * generator, never `Math.random`, and the times are the sim clock's, never
 * the wall's.
 *
 * **The bill is written at the desk and paid at the end.** `admit` quotes
 * every line — the desk fee for the tier, the bed, and whatever the doctor
 * will hand over — and the purse has to cover the total before a name goes
 * on the list, so the bill a player reads on the way in is the bill they
 * pay on the way out, to the coin. Nothing here moves money: `settle` says
 * what leaves the purse and the caller takes it through the wallet's own
 * path, keeping the stay as paid only if that succeeded.
 */

import {
  MEDICINES,
  MEND,
  MEND_COPY,
  NEED_KEYS,
  careTier,
  medicineById,
  type CareTierId,
  type MedicineDef,
  type MendRefusalId,
  type NeedKey,
} from '@roomate/content';
import type { SimClock } from '../clock/clock.js';
import { nextInt, type RngState } from '../core/rng.js';
import { hudMeters, type Needs } from '../needs/needs.js';
import { splitBill } from '../life/bill.js';

const MINUTES_PER_DAY = 1440;

/**
 * A point on the sim clock as one whole number: minutes since day one began.
 * The clock runs in fractions of a minute; a stay is kept in whole ones, so
 * the save reads back exactly what was written.
 */
export function simMinute(clock: SimClock): number {
  return (clock.day - 1) * MINUTES_PER_DAY + Math.floor(clock.minuteOfDay);
}

/** One line on the Mend's bill. */
export interface MendBillLine {
  readonly id: 'desk-fee' | 'bed' | 'medicine';
  readonly label: string;
  readonly amountMinor: number;
}

/** One stay at the Mend, from the list to the door. */
export interface MendStay {
  readonly tier: CareTierId;
  /** Sim minute you were put on the list. */
  readonly queuedAt: number;
  /** Sim minute your name is called and bed one is yours. */
  readonly calledAt: number;
  /** Sim minute you lay down, or null while you have not. */
  readonly bedAt: number | null;
  /** What the doctor hands over at the end, or null for nothing. */
  readonly medicineId: string | null;
  /** Every line of the bill, fixed when the desk took your name. */
  readonly bill: readonly MendBillLine[];
  readonly paid: boolean;
  /**
   * The treatment is over and the bill is open, for good: written once, so
   * no clock starting over, reload or journey puts him back in the bed or
   * takes the bill away. Only paying ends it.
   */
  readonly treated: boolean;
}

export type StayStage = 'waiting' | 'called' | 'treating' | 'discharged' | 'paid';

/** Where a stay is at, at a given sim minute. */
export function stayStage(stay: MendStay, now: number): StayStage {
  if (stay.paid) return 'paid';
  if (stay.treated) return 'discharged';
  if (stay.bedAt === null) return now < stay.calledAt ? 'waiting' : 'called';
  return now < stay.bedAt + MEND.treatment.minutes ? 'treating' : 'discharged';
}

/** The whole bill, in minor units. */
export function stayBillTotal(bill: readonly MendBillLine[]): number {
  return bill.reduce((sum, line) => sum + line.amountMinor, 0);
}

/** Sim minutes until the next thing happens: your name, or the end of the treatment. */
export function stayMinutesLeft(stay: MendStay, now: number): number {
  const stage = stayStage(stay, now);
  if (stage === 'waiting') return stay.calledAt - now;
  if (stage === 'treating' && stay.bedAt !== null) {
    return stay.bedAt + MEND.treatment.minutes - now;
  }
  return 0;
}

/** How far through the current stretch, 0 to 1, for a ring: the bench, or the bed. */
export function stayProgress(stay: MendStay, now: number): number {
  const stage = stayStage(stay, now);
  const span = (from: number, to: number): number =>
    to <= from ? 1 : Math.min(1, Math.max(0, (now - from) / (to - from)));
  if (stage === 'waiting') return span(stay.queuedAt, stay.calledAt);
  if (stage === 'treating' && stay.bedAt !== null) {
    return span(stay.bedAt, stay.bedAt + MEND.treatment.minutes);
  }
  return 1;
}

/**
 * What the doctor will hand over: the shelf's answer to whichever need is
 * lowest. Ties go to the order needs are listed in, so the same needs always
 * get the same sachet.
 */
export function prescribe(needs: Needs): MedicineDef {
  let lowest: NeedKey = NEED_KEYS[0] ?? 'energy';
  for (const key of NEED_KEYS) if (needs[key] < needs[lowest]) lowest = key;
  const medicine = medicineById(MEND.prescription[lowest]);
  /* Every prescription id is on the shelf; `hospital.test.ts` holds that. */
  return medicine ?? (MEDICINES[0] as MedicineDef);
}

export interface MendQuote {
  readonly tier: CareTierId;
  readonly bill: readonly MendBillLine[];
  readonly totalMinor: number;
  readonly medicineId: string | null;
}

/**
 * What the desk would write on the bill for this tier, for this raccoon,
 * with this purse. On the free list a purse that cannot cover the medicine
 * is quoted without it, because the bench is never refused for money.
 */
export function quoteStay(tierId: string, needs: Needs, purseMinor: number): MendQuote | null {
  const tier = careTier(tierId);
  if (tier === undefined) return null;
  const medicine = prescribe(needs);
  const lines: MendBillLine[] = [];
  if (tier.priceMinor > 0) {
    lines.push({ id: 'desk-fee', label: MEND_COPY.bill.deskFee, amountMinor: tier.priceMinor });
  }
  lines.push({ id: 'bed', label: MEND_COPY.bill.bed, amountMinor: 0 });
  const withMedicine = tier.priceMinor + medicine.priceMinor <= Math.max(0, purseMinor);
  const keepMedicine = withMedicine || tier.priceMinor > 0;
  if (keepMedicine) {
    lines.push({
      id: 'medicine',
      label: `${MEND_COPY.bill.medicine}: ${medicine.name}`,
      amountMinor: medicine.priceMinor,
    });
  }
  return {
    tier: tier.id,
    bill: lines,
    totalMinor: stayBillTotal(lines),
    medicineId: keepMedicine ? medicine.id : null,
  };
}

export interface AdmitInput {
  readonly tierId: string;
  readonly now: SimClock;
  readonly needs: Needs;
  readonly purseMinor: number;
  readonly rng: RngState;
  /** The stay already under way, if there is one. */
  readonly current: MendStay | null;
}

export type AdmitResult =
  | { readonly ok: true; readonly stay: MendStay; readonly rng: RngState }
  | { readonly ok: false; readonly reason: MendRefusalId };

/**
 * Ask the desk to take your name.
 *
 * Refused, in this order: a tier that does not exist; a bill still open from
 * the last time; a stay already under way and not yet paid; a raccoon healthy enough to be sent home (Health at
 * or over `MEND.treatment.wellAbove`); a purse that cannot cover the quote.
 * The free list can never be refused for money.
 */
export function admit(input: AdmitInput): AdmitResult {
  const tier = careTier(input.tierId);
  if (tier === undefined) return { ok: false, reason: 'unknown-tier' };
  const now = simMinute(input.now);
  if (openBill(input.current, now) > 0) return { ok: false, reason: 'bill-open' };
  if (input.current !== null && stayStage(input.current, now) !== 'paid') {
    return { ok: false, reason: 'already-in' };
  }
  if (hudMeters(input.needs).health >= MEND.treatment.wellAbove) {
    return { ok: false, reason: 'well-enough' };
  }
  const priced = quoteStay(tier.id, input.needs, input.purseMinor);
  if (priced === null) return { ok: false, reason: 'unknown-tier' };
  if (priced.totalMinor > Math.max(0, input.purseMinor)) return { ok: false, reason: 'short' };

  const span = tier.waitMinutes.max - tier.waitMinutes.min + 1;
  const roll = nextInt(input.rng, span);
  return {
    ok: true,
    rng: roll.state,
    stay: {
      tier: tier.id,
      queuedAt: now,
      calledAt: now + tier.waitMinutes.min + roll.value,
      bedAt: null,
      medicineId: priced.medicineId,
      bill: priced.bill,
      paid: false,
      treated: false,
    },
  };
}

/** Lie down in bed one. Only once your name has been called. */
export function takeBed(
  stay: MendStay,
  now: number,
):
  | { readonly ok: true; readonly stay: MendStay }
  | { readonly ok: false; readonly reason: MendRefusalId } {
  if (stayStage(stay, now) !== 'called') return { ok: false, reason: 'not-called' };
  return { ok: true, stay: { ...stay, bedAt: now } };
}

/**
 * Whether a called patient took so long that the bed went to the next name.
 * They go back on the list, called again after the shortest wait of their
 * tier; nothing on the bill changes.
 */
export function bedLapsed(stay: MendStay, now: number): MendStay | null {
  if (stayStage(stay, now) !== 'called') return null;
  if (now - stay.calledAt < MEND.treatment.holdBedMinutes) return null;
  const tier = careTier(stay.tier);
  return { ...stay, calledAt: now + (tier?.waitMinutes.min ?? 0) };
}

/**
 * A stay read back against a clock that went backwards — a reload starts the
 * flat's clock over — keeps its place: every time on it moves back by the
 * same amount, so the wait left and the treatment left are what they were.
 * Null when the clock did not go back and nothing needs moving.
 */
export function rebaseStay(stay: MendStay, now: number): MendStay | null {
  if (stay.paid || stay.treated || now >= stay.queuedAt) return null;
  const shift = now - stay.queuedAt;
  return {
    ...stay,
    queuedAt: now,
    calledAt: stay.calledAt + shift,
    bedAt: stay.bedAt === null ? null : stay.bedAt + shift,
  };
}

/** What a bed did for the needs between two sim minutes. */
export function treatmentGain(
  stay: MendStay,
  fromMinute: number,
  toMinute: number,
): Partial<Record<NeedKey, number>> {
  if (stay.bedAt === null || stay.treated) return {};
  const start = Math.max(fromMinute, stay.bedAt);
  const end = Math.min(toMinute, stay.bedAt + MEND.treatment.minutes);
  const minutes = end - start;
  if (minutes <= 0) return {};
  const share = minutes / MEND.treatment.minutes;
  const out: Partial<Record<NeedKey, number>> = {};
  for (const key of NEED_KEYS) {
    const whole = MEND.treatment.gain[key] ?? 0;
    if (whole !== 0) out[key] = whole * share;
  }
  return out;
}

export type MendSettleResult =
  | {
      readonly ok: true;
      /** What has to leave the purse for this to stand. Zero is a free stay. */
      readonly chargeMinor: number;
      /**
       * What the purse could not find, if anything: the flat covers it, the
       * way it covers the carried-in bill, and the receipt says so.
       */
      readonly coveredMinor: number;
      readonly stay: MendStay;
      /** What the doctor hands over, to be taken there and then. */
      readonly medicine: MedicineDef | null;
    }
  | { readonly ok: false; readonly reason: MendRefusalId };

/**
 * Pay the bill at the desk. Only once discharged; the amount is the bill's
 * own total, never a number the caller names.
 *
 * The desk took the name only once the purse covered the quoteStay, so a short
 * purse here means something else was bought in between. The door must
 * still open, so the bill is split the way the carried-in bill is: the
 * purse pays what it holds and the flat covers the rest, on the receipt.
 */
export function settleStay(stay: MendStay, now: number, purseMinor: number): MendSettleResult {
  const stage = stayStage(stay, now);
  if (stage === 'paid') return { ok: false, reason: 'nothing-owed' };
  if (stage !== 'discharged') return { ok: false, reason: 'not-called' };
  const split = splitBill(stayBillTotal(stay.bill), purseMinor);
  return {
    ok: true,
    chargeMinor: split.paidMinor,
    coveredMinor: split.coveredMinor,
    stay: { ...stay, paid: true },
    medicine: stay.medicineId === null ? null : (medicineById(stay.medicineId) ?? null),
  };
}

/**
 * What he owes the Mend right now, in minor units: the stay's own bill from
 * the moment he is discharged until he pays it at the desk, wherever he goes
 * in between. Nothing is ever added to it. Zero is nothing owed.
 */
export function openBill(stay: MendStay | null, now: number): number {
  if (stay === null || stayStage(stay, now) !== 'discharged') return 0;
  return stayBillTotal(stay.bill);
}

/** The stay with its end written down, once; null when there is nothing to write. */
export function dischargeStay(stay: MendStay, now: number): MendStay | null {
  if (stay.treated || stayStage(stay, now) !== 'discharged') return null;
  return { ...stay, treated: true };
}

/**
 * What walking out of the door does to a stay. Waiting or called, the place
 * is given up and nothing is owed. Discharged with the bill open, he goes
 * and the bill stays. In a bed, nobody walks anywhere.
 */
export function leaveMend(
  stay: MendStay | null,
  now: number,
): 'free' | 'gives-up-place' | 'bill-open' | 'in-bed' {
  if (stay === null) return 'free';
  const stage = stayStage(stay, now);
  if (stage === 'paid') return 'free';
  if (stage === 'discharged') return openBill(stay, now) > 0 ? 'bill-open' : 'free';
  if (stage === 'treating') return 'in-bed';
  return 'gives-up-place';
}
