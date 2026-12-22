/**
 * The player's arrival in the flat: how long they have played on this visit
 * and whether they have walked yet. Comedy waits for both
 * (`COMEDY_TUNING.arrival`), so a scene never lands on somebody who has just
 * come in and is finding the stick. Counted in played seconds, so a paused
 * flat does not count.
 */

import { COMEDY_TUNING } from '@roomate/content';

export interface Arrival {
  readonly seconds: number;
  /** Where they came in. */
  readonly from: { readonly x: number; readonly z: number };
  readonly walked: boolean;
}

export function arriveAt(x: number, z: number): Arrival {
  return { seconds: 0, from: { x, z }, walked: false };
}

export function stepArrival(arrival: Arrival, dtSeconds: number, x: number, z: number): Arrival {
  const { from, walked } = arrival;
  return {
    seconds: arrival.seconds + dtSeconds,
    from,
    walked: walked || Math.hypot(x - from.x, z - from.z) >= COMEDY_TUNING.arrival.walkedMetres,
  };
}

/** Whether this visit is too young for any scene, walked or not. */
export function justIn(arrival: Arrival): boolean {
  return arrival.seconds < COMEDY_TUNING.arrival.quietSeconds;
}

/** Whether the player is still arriving: no bit of the dice's starts. */
export function stillArriving(arrival: Arrival, coaching: boolean): boolean {
  return coaching || !arrival.walked || justIn(arrival);
}
