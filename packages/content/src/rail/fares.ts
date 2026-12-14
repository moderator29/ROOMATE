/**
 * What the Tailway costs, in whole coins (minor units throughout).
 *
 * A fare is quoted, shown, agreed and only then taken from the Jar
 * (`packages/sim/src/transit/network/ticket.ts`). These are tuning numbers,
 * so they live here and nowhere else. `docs/design/TRAIN.md` §7.
 */

import { coins } from '../money.js';
import { LOOP_FARE } from '../transit/fares.js';
import type { TailwayFareId } from './network.js';

export type TailwayClass = 'standard' | 'first';

export interface TailwayFare {
  readonly id: TailwayFareId;
  /** On the ticket and the receipt. */
  readonly name: string;
  readonly priceMinor: number;
  /** Metro only: the price when a journey crosses into zone 2. */
  readonly twoZoneMinor?: number;
  /** Express only: a wider seat and a hot drink. */
  readonly firstClassMinor?: number;
  /** Sim minutes a ticket stays valid from the moment it is bought. */
  readonly validMinutes: number;
  /** Counts towards the day cap, and is free once the cap is reached. */
  readonly capped: boolean;
  /** Bus tickets: every bus ridden within the validity is one fare. */
  readonly sharedAcrossRides: boolean;
}

export const TAILWAY_FARES: Readonly<Record<TailwayFareId, TailwayFare>> = {
  metro: {
    id: 'metro',
    name: 'Metro single',
    priceMinor: coins(5),
    twoZoneMinor: coins(7),
    validMinutes: 120,
    capped: true,
    sharedAcrossRides: true,
  },
  glide: {
    id: 'glide',
    name: 'The Glide',
    priceMinor: coins(12),
    validMinutes: 150,
    capped: true,
    sharedAcrossRides: false,
  },
  bus: {
    id: 'bus',
    name: 'Bus, any route',
    priceMinor: coins(4),
    validMinutes: 60,
    capped: true,
    sharedAcrossRides: true,
  },
  'night-bus': {
    id: 'night-bus',
    name: 'Night bus',
    priceMinor: coins(6),
    validMinutes: 60,
    capped: true,
    sharedAcrossRides: true,
  },
  loop: {
    id: 'loop',
    name: 'The Loop',
    priceMinor: LOOP_FARE.flatFare,
    validMinutes: 60,
    capped: false,
    sharedAcrossRides: false,
  },
  'river-ferry': {
    id: 'river-ferry',
    name: 'River Ferry',
    priceMinor: coins(5),
    validMinutes: 120,
    capped: true,
    sharedAcrossRides: false,
  },
  express: {
    id: 'express',
    name: 'Saltmere Express',
    priceMinor: coins(48),
    firstClassMinor: coins(85),
    validMinutes: 300,
    capped: false,
    sharedAcrossRides: false,
  },
  'coast-ferry': {
    id: 'coast-ferry',
    name: 'Saltmere Ferry',
    priceMinor: coins(30),
    validMinutes: 300,
    capped: false,
    sharedAcrossRides: false,
  },
};

/**
 * The day cap. Once capped fares in one sim day reach this, the rest of the
 * day is free; the fare that crosses it is charged only up to it.
 */
export const TAILWAY_DAY_CAP_MINOR = coins(16);

/** A Glide ticket also covers this many metro rides on the same journey. */
export const GLIDE_METRO_CONNECTIONS = 1;

/** A ticket stays good this long after its journey's planned arrival, to get out of the gates. */
export const TAILWAY_EXIT_GRACE_MINUTES = 30;
