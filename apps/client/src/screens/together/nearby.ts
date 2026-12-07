/**
 * Who you are standing next to.
 *
 * The one piece of the Out There screen that is a rule rather than a
 * drawing, so it lives on its own and is tested without a browser. Positions
 * change ten times a second and live in refs; this turns them into the one
 * fact the interface needs — which single player, if any, is close enough to
 * deal with.
 *
 * Nearest, not everybody in range: a card about one raccoon is a card a
 * thumb can act on, and three cards at once on a 390-pixel screen is the
 * clutter the nameplates already learned to avoid.
 *
 * `DEAL_REACH_M` is the same distance the server enforces, so the card is
 * never offered for a gift the server will refuse as out of reach.
 */

import { GIFT_GUARD } from '@roomate/content';

/**
 * How close two raccoons must be to deal with each other, in metres.
 *
 * The tuning number itself lives in `@roomate/content`, which is also where
 * the server reads it, so the two can never disagree about what counts as
 * next to somebody.
 */
export const DEAL_REACH_M = GIFT_GUARD.dealReachMetres;

/**
 * Where somebody is standing. Only what the choice needs: the Out There
 * screen reads names and levels out of the roster, not out of this.
 */
export interface Standing {
  readonly sessionId: string;
  readonly x: number;
  readonly z: number;
}

export interface Where {
  readonly x: number;
  readonly z: number;
}

/**
 * The closest player within reach, or null when nobody is.
 *
 * A tie goes to whoever the caller listed first, which is the server's own
 * order, so two raccoons at exactly the same distance do not flicker between
 * each other frame by frame.
 */
export function nearestWithin(
  me: Where,
  others: readonly Standing[],
  reachMetres: number = DEAL_REACH_M,
): string | null {
  let closest: string | null = null;
  let best = Number.POSITIVE_INFINITY;
  for (const other of others) {
    const apart = Math.hypot(other.x - me.x, other.z - me.z);
    if (apart > reachMetres) continue;
    if (apart < best) {
      best = apart;
      closest = other.sessionId;
    }
  }
  return closest;
}

/**
 * How far apart two raccoons are, for the line that asks a player to walk
 * closer rather than greying a button out and saying nothing.
 */
export function apart(me: Where, them: Where): number {
  return Math.hypot(them.x - me.x, them.z - me.z);
}
