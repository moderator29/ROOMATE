/**
 * Getting about, priced.
 *
 * Walking is free and slow; a cab costs coins and still costs minutes,
 * because a shortcut that costs nothing makes the city smaller. These are
 * tuning numbers and they live here, never in the engine
 * (`CLAUDE.md` section 8).
 */

import { coins } from '../money.js';

export const TRAVEL_MODES = [
  {
    id: 'walk',
    label: 'Walk',
    kind: 'walk' as const,
    fareBase: 0,
    farePerKm: 0,
    speedKph: 4.6,
    waitMinutes: 0,
    available: 'always' as const,
    minDistanceM: 0,
  },
  {
    id: 'cab',
    label: 'Cab',
    kind: 'cab' as const,
    /** Flag fall, then distance. Short hops are deliberately poor value. */
    fareBase: coins(18),
    farePerKm: coins(26),
    speedKph: 26,
    /** It does not appear the moment you raise a paw. */
    waitMinutes: 4,
    available: 'district' as const,
    /*
     * Below this, nobody takes a cab: it is the floor that stops one being
     * offered from the kitchen to the hall. It is scaled to the district
     * that exists — Market Row is 236 m across — rather than to a city that
     * does not, so a cab across the Row is a real choice and a deliberately
     * poor one: with the flag fall and the four minute wait, walking is both
     * free and quicker. The player can see both numbers and pick.
     */
    minDistanceM: 60,
  },
] as const;

/**
 * How a journey is played out while the player watches.
 *
 * The cost is never discounted: a journey takes every sim minute the fare
 * table says it does, off the same clock the flat runs on. What this tunes
 * is only the pace of the waiting — nobody should watch a bar for twenty
 * real seconds to cross a district — so the minutes are spent faster than
 * the flat spends them, and the screen says the minutes, not the seconds.
 *
 * `CLOCK.secondsPerSimHour` is 90, so the flat spends a sim minute every
 * 1.5 real seconds. A journey spends one every 0.4, which puts the longest
 * walk in Market Row at about five seconds and a cab at under three.
 */
export const TRAVEL_PLAYBACK = {
  realSecondsPerSimMinute: 0.4,
  /** Long enough to read where you are going, short enough not to wait. */
  minRealSeconds: 1.2,
} as const;
