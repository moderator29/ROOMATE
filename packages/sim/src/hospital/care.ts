/**
 * Being seen at the Mend: the desk, the wait, the bed.
 *
 * A visit is three timestamps on the sim clock — when you were put on the
 * list, when a bed became yours, when you are done — and everything the
 * desk shows is read off them. Pure: the same clock, needs, purse and seed
 * give the same visit on every device. The wait is rolled from the seeded
 * generator, never `Math.random`, and the times are the sim clock's, never
 * the wall's.
 *
 * Nothing here moves money. `admit` says what the desk would charge; the
 * caller takes it through the purse's own path and only then keeps the
 * visit. The price is read off the tier in `packages/content`, so a screen
 * can never name what being seen costs.
 */

import {
  MEND,
  NEED_KEYS,
  careTier,
  type CareTierId,
  type MendRefusalId,
  type NeedKey,
} from '@roomate/content';
import type { SimClock } from '../clock/clock.js';
import { nextInt, type RngState } from '../core/rng.js';
import { hudMeters, type Needs } from '../needs/needs.js';

const MINUTES_PER_DAY = 1440;

/** A point on the sim clock as one number: minutes since day one began. */
export function simMinute(clock: SimClock): number {
  return (clock.day - 1) * MINUTES_PER_DAY + clock.minuteOfDay;
}

/** One stay at the Mend, from the list to the door. */
export interface MendVisit {
  readonly tier: CareTierId;
  /** Sim minute you were put on the list. */
  readonly queuedAt: number;
  /** Sim minute a bed was yours. */
  readonly seenAt: number;
  /** Sim minute the treatment is over. */
  readonly doneAt: number;
  /** What the desk charged, in minor units. Zero on the free list. */
  readonly chargedMinor: number;
}

export type MendPhase = 'waiting' | 'treating' | 'done';

export interface AdmitInput {
  readonly tierId: string;
  readonly now: SimClock;
  readonly needs: Needs;
  readonly purseMinor: number;
  readonly rng: RngState;
  /** The visit already under way, if there is one. */
  readonly current: MendVisit | null;
}

export type AdmitResult =
  | {
      readonly ok: true;
      readonly visit: MendVisit;
      readonly rng: RngState;
      /** What has to leave the purse for this visit to stand. */
      readonly chargeMinor: number;
    }
  | { readonly ok: false; readonly reason: MendRefusalId };

/** Where a visit is at, at a given sim minute. */
export function mendPhase(visit: MendVisit, nowMinute: number): MendPhase {
  if (nowMinute < visit.seenAt) return 'waiting';
  if (nowMinute < visit.doneAt) return 'treating';
  return 'done';
}

/** Sim minutes until the next thing happens: a bed, or the door. Zero once done. */
export function mendMinutesLeft(visit: MendVisit, nowMinute: number): number {
  const phase = mendPhase(visit, nowMinute);
  if (phase === 'waiting') return visit.seenAt - nowMinute;
  if (phase === 'treating') return visit.doneAt - nowMinute;
  return 0;
}

/** How far through the whole visit, 0 to 1, for a progress bar. */
export function mendProgress(visit: MendVisit, nowMinute: number): number {
  const span = visit.doneAt - visit.queuedAt;
  if (span <= 0) return 1;
  return Math.min(1, Math.max(0, (nowMinute - visit.queuedAt) / span));
}

/**
 * Ask the desk to see you.
 *
 * Refused, in this order: a tier that does not exist; a visit already under
 * way; a raccoon healthy enough to be sent home (Health at or over
 * `MEND.treatment.wellAbove`); a purse that cannot cover the tier. The free
 * list can never be refused for money.
 */
export function admit(input: AdmitInput): AdmitResult {
  const tier = careTier(input.tierId);
  if (tier === undefined) return { ok: false, reason: 'unknown-tier' };
  const now = simMinute(input.now);
  if (input.current !== null && mendPhase(input.current, now) !== 'done') {
    return { ok: false, reason: 'already-in' };
  }
  if (hudMeters(input.needs).health >= MEND.treatment.wellAbove) {
    return { ok: false, reason: 'well-enough' };
  }
  if (tier.priceMinor > Math.max(0, input.purseMinor)) return { ok: false, reason: 'short' };

  const span = tier.waitMinutes.max - tier.waitMinutes.min + 1;
  const roll = nextInt(input.rng, span);
  const seenAt = now + tier.waitMinutes.min + roll.value;
  return {
    ok: true,
    rng: roll.state,
    chargeMinor: tier.priceMinor,
    visit: {
      tier: tier.id,
      queuedAt: now,
      seenAt,
      doneAt: seenAt + MEND.treatment.minutes,
      chargedMinor: tier.priceMinor,
    },
  };
}

/**
 * What a bed did for the needs between two sim minutes.
 *
 * Only the part of the stretch that overlaps the treatment counts, so the
 * caller can apply this on every tick of its own without double-counting,
 * and a visit read a day later gives exactly the hour it was owed and no
 * more. Waiting on the bench does nothing for anybody.
 */
export function treatmentGain(
  visit: MendVisit,
  fromMinute: number,
  toMinute: number,
): Partial<Record<NeedKey, number>> {
  const start = Math.max(fromMinute, visit.seenAt);
  const end = Math.min(toMinute, visit.doneAt);
  const minutes = end - start;
  if (minutes <= 0) return {};
  const out: Partial<Record<NeedKey, number>> = {};
  for (const key of NEED_KEYS) {
    const perHour = MEND.treatment.gainPerHour[key] ?? 0;
    if (perHour !== 0) out[key] = (perHour * minutes) / 60;
  }
  return out;
}
