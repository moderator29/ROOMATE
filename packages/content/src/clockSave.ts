/**
 * How the sim clock is kept across a reload (W-09).
 *
 * The rules that read these live in `packages/sim/src/clock/saved.ts`.
 */

export const CLOCK_SAVE = {
  /**
   * The most sim time a spell away from the game may move the clock, in sim
   * minutes. Time away runs at the live rate and stops here.
   *
   * Eight hours is a night's sleep: close the game in the evening and it is
   * the small hours or the morning when you come back, never next week. A
   * booked night is therefore still booked, and rent can never be missed by
   * more than one day turning while nobody was looking.
   */
  offlineCapMinutes: 480,
  /**
   * How far the clock moves between writes, in sim minutes. One is the
   * smallest step the clock chip shows, so a reload can never lose a minute
   * a player saw.
   */
  saveEveryMinutes: 1,
  /** The latest day a save may claim. Anything past it is a damaged file. */
  maxDay: 100_000,
  /** The most holds one save keeps. Lapsed ones are dropped first. */
  maxHolds: 24,
} as const;
