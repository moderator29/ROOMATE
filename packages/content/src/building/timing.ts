/**
 * The time a crossing costs, kept apart from the portal table so every
 * building's portals — Number 14's and the Lantern's — read one set of
 * numbers without importing the table they are part of.
 */
/**
 * How long a crossing takes, in seconds. These are the tuning numbers
 * CLAUDE.md §8 keeps out of system code: the transition reads them, nothing
 * else decides them.
 */
export const PORTAL_TIMING = {
  /** A door is a step through. Long enough to hide the swap, no longer. */
  door: 0.55,
  /** The street door, which also swaps a whole district in. */
  street: 1.1,
  /** Per flight of stairs. Quick and noisy, as a stair should be. */
  stairPerFlight: 0.42,
  /** The lift's own delay before it moves at all: the doors, the wait. */
  liftWait: 0.9,
  /** Plus this per floor it travels. The lift is never the fast option. */
  liftPerFloor: 0.3,
} as const;


/** A climb of `n` flights, rounded to the hundredth. */
export const flights = (n: number): number =>
  Number((PORTAL_TIMING.stairPerFlight * n).toFixed(2));

/**
 * The longest a ride ever takes. A tall building's car speeds up on a long
 * run (`docs/design/HOTELS.md` §6), so twelve floors is not four times three.
 */
export const LIFT_MAX_SECONDS = 3.6;

/** A lift ride of `n` floors: the wait, then the travel, capped for a tall building. */
export const liftRide = (n: number): number =>
  Math.min(
    LIFT_MAX_SECONDS,
    Number((PORTAL_TIMING.liftWait + PORTAL_TIMING.liftPerFloor * n).toFixed(2)),
  );
