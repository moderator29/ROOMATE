/**
 * What a ride costs, and the one rule that matters: the quote is the price.
 *
 * A quote is produced here, in whole minor units, from the tuning in
 * `packages/content/src/transit/fares.ts` and the sim clock. The player is
 * shown it before they agree to anything, and `payRide` in `ride.ts` debits
 * exactly the `fareMinor` on the quote it is handed. There is no second
 * calculation, no surcharge applied later and no rounding at the till.
 *
 * **The factor is resolved here.** Which band of the day it is, and what that
 * does to the fare, is read from the route data and the clock on the deciding
 * side. It is never carried on a message from a client, and a client that
 * sends a price is a client whose price is ignored. This is a standing ruling.
 *
 * Pure: no `Math.random`, no `Date.now`, no timers. Integers throughout, so
 * no fare can land on a floating-point remainder.
 */

import {
  CLOCK,
  FARE_BANDS,
  FARE_BAND_PLAIN,
  HAIL_FARE,
  LOOP_FARE,
  type FareBand,
  type ServiceId,
  type TransitRoute,
} from '@roomate/content';

/** Why a ride was not offered. The screen turns these into its own lines. */
export type TransitRefusal = 'short' | 'hours' | 'loopHours' | 'near' | 'nowhere' | 'here' | 'none';

/** A price the player has been shown and has not yet agreed to. */
export interface FareQuote {
  readonly service: ServiceId;
  /** The destination this quote is for. A quote is not transferable. */
  readonly destinationId: string;
  readonly distanceM: number;
  /** Whole minor units. The amount the wallet will lose, and no other. */
  readonly fareMinor: number;
  /** Which stretch of the day priced it, and by how much. */
  readonly bandId: string;
  readonly bandLabel: string;
  readonly factorBp: number;
  /** Real seconds at the kerb before it arrives. Honest, and counted down. */
  readonly waitSeconds: number;
  /** Sim minutes in the vehicle, at least one. */
  readonly rideMinutes: number;
}

export type QuoteResult =
  | { readonly ok: true; readonly quote: FareQuote }
  | { readonly ok: false; readonly reason: TransitRefusal };

/** A minute of day, wrapped into the day. Accepts any integer. */
export function minuteOfDay(minute: number): number {
  const day = 1440;
  return ((Math.floor(minute) % day) + day) % day;
}

/**
 * Whether a minute falls in a window that may wrap past midnight.
 *
 * A Flag runs from five in the morning until one the next, which is a window
 * whose end is a smaller number than its start. Spelling that out once here
 * is why neither the bands nor the timetable has to think about midnight.
 */
export function withinWindow(fromMinute: number, toMinute: number, minute: number): boolean {
  const at = minuteOfDay(minute);
  const from = minuteOfDay(fromMinute);
  const to = minuteOfDay(toMinute);
  if (from === to) return true;
  return from < to ? at >= from && at < to : at >= from || at < to;
}

/** Which band of the day a minute falls in. The last band catches the rest. */
export function fareBandAt(minute: number): FareBand {
  for (const band of FARE_BANDS) {
    if (withinWindow(band.fromMinute, band.toMinute, minute)) return band;
  }
  const last = FARE_BANDS.at(-1);
  if (last === undefined) throw new Error('No fare bands are defined.');
  return last;
}

/** Rounds to the fare step, never below the minimum. Whole minor units. */
function settle(rawMinor: number): number {
  const step = HAIL_FARE.roundToMinor;
  const stepped = Math.round(rawMinor / step) * step;
  return Math.max(HAIL_FARE.minimumFare, stepped);
}

/**
 * The one taxi fare in the game.
 *
 * The Kerb's Flag (`quoteFlag`) and the map's cab (`travelCost` in
 * `packages/world/src/travel.ts`) both charge this, so a ride costs the same
 * however it was called. Flag fall, then distance by the hundred metres,
 * then the hour's factor, then rounded to a whole Coin. Every step is
 * integer arithmetic on minor units, and the result is the number both the
 * screen and the wallet use.
 *
 * `minute` is the sim minute of the day. A price quoted with no clock to
 * hand (planning a trip on the map) is the plain, quiet-hours fare.
 */
export function taxiFareMinor(distanceM: number, minute?: number): number {
  const factorBp = minute === undefined ? FARE_BAND_PLAIN : fareBandAt(minute).factorBp;
  const hundreds = Math.max(0, distanceM) / 100;
  const raw = HAIL_FARE.flagFall + Math.round(HAIL_FARE.perHundredMetres * hundreds);
  return settle(Math.round((raw * factorBp) / FARE_BAND_PLAIN));
}

/** Sim minutes for a distance at a speed, at least one. */
export function minutesFor(distanceM: number, speedKph: number): number {
  if (speedKph <= 0) return 1;
  return Math.max(1, Math.round((distanceM / 1000 / speedKph) * 60));
}

/** How long a car takes to reach the kerb. Longer trips come from further. */
export function flagWaitSeconds(distanceM: number): number {
  const extra = Math.floor(Math.max(0, distanceM) / 50) * HAIL_FARE.waitSecondsPerFiftyMetres;
  return Math.min(HAIL_FARE.waitSecondsMax, HAIL_FARE.waitSecondsBase + extra);
}

/** The same wait in sim minutes, which is what it costs and what the player is told. */
export function waitMinutes({ waitSeconds }: Pick<FareQuote, 'waitSeconds'>): number {
  return (waitSeconds * 60) / CLOCK.secondsPerSimHour;
}

/** Every sim minute a way costs, door to door: the wait and the ride. */
export function journeyMinutes(quote: Pick<FareQuote, 'waitSeconds' | 'rideMinutes'>): number {
  return waitMinutes(quote) + quote.rideMinutes;
}

export function flagRuns(minute: number): boolean {
  return withinWindow(HAIL_FARE.servesFromMinute, HAIL_FARE.servesToMinute, minute);
}

/** A quote for a hailed car, or the reason there is not one. */
export function quoteFlag(destinationId: string, distanceM: number, minute: number): QuoteResult {
  if (distanceM <= 0) return { ok: false, reason: 'here' };
  if (distanceM < HAIL_FARE.minDistanceM) return { ok: false, reason: 'near' };
  if (!flagRuns(minute)) return { ok: false, reason: 'hours' };
  const band = fareBandAt(minute);
  return {
    ok: true,
    quote: {
      service: 'flag',
      destinationId,
      distanceM: Math.round(distanceM),
      fareMinor: taxiFareMinor(distanceM, minute),
      bandId: band.id,
      bandLabel: band.label,
      factorBp: band.factorBp,
      waitSeconds: flagWaitSeconds(distanceM),
      rideMinutes: minutesFor(distanceM, HAIL_FARE.speedKph),
    },
  };
}

/**
 * A quote for the shared route: one flat fare, whatever the distance.
 *
 * No band touches a public fare, so the factor is the plain one and the
 * screen says so rather than showing a factor of nothing.
 */
export function quoteLoop(
  destinationId: string,
  distanceM: number,
  route: TransitRoute,
  waitSeconds: number,
  rideMinutes: number,
): QuoteResult {
  if (distanceM <= 0) return { ok: false, reason: 'here' };
  return {
    ok: true,
    quote: {
      service: 'loop',
      destinationId,
      distanceM: Math.round(distanceM),
      fareMinor: LOOP_FARE.flatFare,
      bandId: 'flat',
      bandLabel: route.name,
      factorBp: LOOP_FARE.factorBp,
      waitSeconds,
      rideMinutes: Math.max(1, Math.round(rideMinutes)),
    },
  };
}

/** Walking: free, always offered, and the floor under every refusal. */
export function quoteWalk(destinationId: string, distanceM: number, speedKph: number): FareQuote {
  return {
    service: 'walk',
    destinationId,
    distanceM: Math.round(Math.max(0, distanceM)),
    fareMinor: 0,
    bandId: 'walk',
    bandLabel: '',
    factorBp: FARE_BAND_PLAIN,
    waitSeconds: 0,
    rideMinutes: minutesFor(Math.max(0, distanceM), speedKph),
  };
}

/** Whether a balance covers a quote. Nothing moves. */
export function affordsQuote(balanceMinor: number, quote: FareQuote): boolean {
  return balanceMinor >= quote.fareMinor;
}
