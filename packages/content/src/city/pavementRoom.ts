/**
 * How many people a pavement holds and where they may stand on it: one set of
 * limits for the street (who is let onto it) and for the life of the city
 * (who they are and what they do). Plain data; metres unless it says so.
 */

/**
 * The widest an ordinary raccoon is as it walks, arms, sway and tail: the
 * middle of thirteen of the cast measured through a whole walk (0.54 of their
 * height; 0.47 to 0.65) at an adult's full 1.38 m.
 */
export const RACCOON_WIDTH_M = 0.74;

export const PAVEMENT_ROOM = {
  /**
   * Clear from end to end of every pavement at every hour: two raccoons side
   * by side. Nobody stands, sits, queues or waits in it, and nothing is put
   * down in it. Walkers use it.
   */
  laneM: RACCOON_WIDTH_M * 2,
  /** From the wall to the middle of whoever stands with their back or their nose to it. */
  wallM: 0.4,
} as const;
