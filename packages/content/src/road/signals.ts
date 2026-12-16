/**
 * Traffic signal timings: the one table both the lights on the poles and
 * Lane 12's traffic read, through `signalAt` in `packages/sim/src/road`.
 *
 * In signal seconds, which are real seconds at normal sim speed: a sim
 * minute is 1.5 real seconds, so a 20-second green is about 13 sim minutes,
 * which would be absurd written in sim time and is ordinary on a street.
 * The sim converts its clock with `CLOCK.secondsPerSimHour`, so a skipped
 * hour still lands on the right phase.
 */

export const SIGNAL_TIMING = {
  /**
   * Red and amber together before green (the founder, 16 December: "cars
   * stop and then when it correct time cars moves"): the queue sees the
   * change coming, and nobody moves until the green.
   */
  redAmber: 2,
  /** Green for one approach group. */
  green: 16,
  /** Amber after green. */
  amber: 3,
  /** Everyone red between groups, so a late runner clears the box. */
  allRed: 2,
  /** The walking figure at a junction, during its own all-walk stage. */
  walk: 8,
  /** The walking figure flashes after `walk`, with its countdown, then turns red. */
  walkFlash: 4,
} as const;

/**
 * One junction's whole loop is a minute of signal time, which divides a
 * sim day (`CLOCK.secondsPerSimHour` times 24) exactly: a junction shows
 * the same light at the same minute of every day, so the crowd's walks,
 * planned once a day, can wait for the walk phase and still be a pure
 * function of the clock. `signal.test.ts` holds the sum to this.
 */
export const SIGNAL_CYCLE_SECONDS = 60;

/** A mid-block signalled crossing: traffic holds only when somebody is crossing. */
export const CROSSING_SIGNAL = {
  /** Traffic green at least this long between two walk phases. */
  minTrafficGreen: 20,
  walk: 6,
  walkFlash: 4,
  amber: 3,
} as const;
