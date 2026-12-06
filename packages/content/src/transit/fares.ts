/**
 * What getting about costs, as tuning.
 *
 * Two paid ways to travel and one free one:
 *
 * - **Walk** — free, always, however late it is. It is the floor under every
 *   refusal in this file: nothing here may ever leave a raccoon stranded.
 * - **a Flag** — one vehicle, hailed at the kerb, door to door, priced by
 *   distance with a factor for the hour. Quick, and the expensive one.
 * - **the Loop** — a shared vehicle on a fixed route with stops and a
 *   timetable (`routes.ts`). One flat fare whatever the distance, and slow.
 *
 * Money is integers in minor units and there is no currency symbol anywhere
 * in ROOMATE: the unit is the Coin. The arithmetic that reads these numbers
 * lives in `packages/sim/src/transit/fare.ts`, and the **factor is resolved
 * there from this data and the sim clock — it never travels on a message
 * from a client.**
 */

import { coins } from '../money.js';

/**
 * A stretch of the day, and what a Flag costs in it.
 *
 * The factor is in basis points so a fare is whole-number arithmetic from
 * end to end: 10_000 is the plain fare, 12_500 is a quarter more. Bands are
 * tried in order and the first that covers the minute wins, so `quiet` is
 * last and catches everything the named hours do not.
 */
export interface FareBand {
  readonly id: string;
  /** Player-facing, three words at most. Shown beside the quote. */
  readonly label: string;
  /** Sim minute of day the band begins, and where it ends. Wraps midnight. */
  readonly fromMinute: number;
  readonly toMinute: number;
  readonly factorBp: number;
}

export const FARE_BAND_PLAIN = 10_000;

export const FARE_BANDS: readonly FareBand[] = [
  { id: 'morning-rush', label: 'Morning rush', fromMinute: 420, toMinute: 600, factorBp: 12_500 },
  { id: 'evening-rush', label: 'Evening rush', fromMinute: 1020, toMinute: 1200, factorBp: 12_000 },
  { id: 'late', label: 'Late night', fromMinute: 1320, toMinute: 300, factorBp: 13_500 },
  { id: 'quiet', label: 'Quiet hours', fromMinute: 0, toMinute: 1440, factorBp: FARE_BAND_PLAIN },
];

export const HAIL_FARE = {
  /** Paid for raising a paw at all. */
  flagFall: coins(14),
  /** Then distance, counted in hundreds of metres so a short hop is honest. */
  perHundredMetres: coins(3),
  /** Nobody is charged less than this, however short the trip. */
  minimumFare: coins(20),
  /** Fares land on a whole Coin. This is the step they are rounded to. */
  roundToMinor: 100,
  /**
   * How long a car takes to reach the kerb, in real seconds.
   *
   * An honest number, shown before the player commits and then counted down
   * on screen: the base, plus a second for every fifty metres it has to come.
   * Capped, because waiting is not the game.
   */
  waitSecondsBase: 12,
  waitSecondsPerFiftyMetres: 1,
  waitSecondsMax: 40,
  /** Door to door, on the street. Slower than the open road, as it should be. */
  speedKph: 24,
  /** Below this a Flag is not offered: nobody hails a car to go next door. */
  minDistanceM: 50,
  /** When a Flag can be hailed at all, in sim minutes. Wraps midnight. */
  servesFromMinute: 300,
  servesToMinute: 1500,
} as const;

export const LOOP_FARE = {
  /** One fare, any distance, any hour it runs. The cheap way across the Row. */
  flatFare: coins(6),
  /** No factor on a public fare. The band never touches it. */
  factorBp: FARE_BAND_PLAIN,
} as const;

/**
 * How a ride is played out while the player watches.
 *
 * The journey still costs every sim minute the fare table says it does. What
 * this tunes is the pace of watching it: a ride that took a real minute
 * would be a loading screen with a view.
 */
export const RIDE_PLAYBACK = {
  realSecondsPerSimMinute: 0.45,
  minRealSeconds: 1.4,
  /** A ride can always be skipped. The fare and the clock are unchanged. */
  skippable: true,
} as const;
