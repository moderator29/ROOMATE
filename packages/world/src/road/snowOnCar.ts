/**
 * How much snow lies on a car: the one rule for every car there is, parked,
 * in traffic, at the kerb, in a showroom or under the player's own paws.
 *
 * Only the roof and the bonnet ever carry any. Bumpers, glass, lamps and
 * cabins never do, which is the vehicle's own materials' business
 * (`userData.roomateSnow`), not this function's.
 */

import { CAR_SNOW } from '@roomate/content';

export interface CarStanding {
  readonly state: 'parked' | 'driven';
  /** How long it has been so. `Infinity` for one that always was. */
  readonly seconds: number;
  /** In a showroom, a garage or a car park: no snow reaches it. */
  readonly underCover: boolean;
}

/** Each 0, bare, to 1, a full cap. */
export interface CarSnow {
  readonly roof: number;
  readonly bonnet: number;
}

const share = (seconds: number, over: number): number => Math.min(1, Math.max(0, seconds) / over);

export function snowOnCar({ state, seconds, underCover }: CarStanding): CarSnow {
  if (underCover) return { roof: 0, bonnet: 0 };
  const { settle, clear } = CAR_SNOW;
  return state === 'parked'
    ? { roof: share(seconds, settle.roof), bonnet: share(seconds, settle.bonnet) }
    : { roof: 1 - share(seconds, clear.roof), bonnet: 1 - share(seconds, clear.bonnet) };
}
