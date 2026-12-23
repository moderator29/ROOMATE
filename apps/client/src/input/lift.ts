/**
 * When the thumb left the glass.
 *
 * The page hears of a lift late, after whatever frame it was busy with, and
 * he runs on at full pace until it does. So the moment the browser stamped is
 * kept, and his first step at rest brakes for the time already gone: he pulls
 * up where he would have if the lift had been heard at once, or as near to it
 * as he can without going back.
 */

import { MOVEMENT } from '@roomate/content';
import type { MoverState } from '@roomate/sim';

let liftedAt: number | null = null;

/** The stick was let go at this moment, on the page's own clock. */
export function thumbLifted(at: number): void {
  liftedAt = at;
}

/** Something is steering him: an earlier lift is over and done with. */
export function stillSteered(): void {
  liftedAt = null;
}

/**
 * How he stands for his first step at rest, with the braking he has missed
 * taken off his speed. `stepped` is the time that step will brake him for by
 * itself. Told once a lift: every later step finds him as he is.
 */
export function brakedSinceLift(state: MoverState, now: number, stepped: number): MoverState {
  if (liftedAt === null) return state;
  const missed = (now - liftedAt) / 1000 - stepped;
  liftedAt = null;
  if (missed <= 0 || state.speed === 0) return state;
  return { ...state, speed: Math.max(0, state.speed - MOVEMENT.deceleration * missed) };
}
