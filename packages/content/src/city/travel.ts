/**
 * Getting about, priced.
 *
 * Walking is free and slow; a cab costs coins and still costs minutes,
 * because a shortcut that costs nothing makes the city smaller. These are
 * tuning numbers and they live here, never in the engine
 * (`CLAUDE.md` section 8).
 */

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
    /*
     * Unused for a cab: a cab is a taxi, and its fare is the one taxi fare,
     * `HAIL_FARE` priced by `taxiFareMinor` in `packages/sim`.
     */
    fareBase: 0,
    farePerKm: 0,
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
 * Two real seconds at the very most, on the founder's word of 23 December:
 * "users don't have the Patience, should be less than 2 seconds". The place
 * he is going to is got ready behind the door meanwhile, so these seconds are
 * the wait and not a wait before it. While they play, the clock of the room
 * he left stands still: the promised minutes pass, and only those.
 *
 * One rule for every way there is, the Kerb's cars and its Loop too, a wait at
 * the kerb and a ride alike. Only the train ride and the flight have their own
 * length and their own skip.
 */
export const TRAVEL_PLAYBACK = {
  realSecondsPerSimMinute: 0.1,
  /** A place nearby: time for one line. */
  minRealSeconds: 1.2,
  maxRealSeconds: 2,
} as const;

/**
 * Where a journey may put a raccoon down on the street.
 *
 * A place's arrival point is written in the world graph and the street's
 * buildings are placed by the generator, so a landing can fall inside a
 * building. It is moved to the nearest point this far clear of every wall,
 * looking out in rings this far apart, no further than this.
 */
export const TRAVEL_LANDING = {
  clearanceM: 0.8,
  stepM: 0.5,
  maxM: 30,
  directions: 16,
} as const;

/**
 * Which way the Go sheet's one tap takes. Walking is the practical choice
 * while it is close to the quickest (within `walkSlack` times it, plus
 * `walkGraceMinutes`), but never past `walkMostMinutes`: nobody walks
 * eighteen minutes to the airport with a train there in sixteen.
 */
export const WAY_CHOICE = {
  walkSlack: 1.5,
  walkGraceMinutes: 2,
  walkMostMinutes: 15,
} as const;
