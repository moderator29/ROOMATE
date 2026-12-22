/**
 * What the Kerb can offer, worked out from the route data and the clock.
 *
 * Three ways to every destination — walk, Flag, the Loop — each either a
 * quote the player can agree to or a refusal with a reason. The arithmetic
 * is all `packages/sim/src/transit`; this only decides which questions to
 * ask it and in what order the answers are shown.
 */

import {
  CLOCK,
  HOME_KERB,
  KERB_DESTINATIONS,
  LOOP_ROUTE,
  RIDE_PLAYBACK,
  TRAVEL_MODES,
  destinationById,
  type KerbDestination,
  type ServiceId,
} from '@roomate/content';
import {
  departuresFrom,
  quoteFlag,
  quoteLoop,
  quoteWalk,
  rideMinutes,
  routeRunsAt,
  stopIndexOf,
  waitMinutesAt,
  type Departure,
  type FareQuote,
  type TransitRefusal,
} from '@roomate/sim';
import { dayOneClock } from '../../state/firstMorning.ts';

/** Walking pace, taken from the travel table rather than invented again. */
const WALK_SPEED_KPH = TRAVEL_MODES.find((mode) => mode.id === 'walk')?.speedKph ?? 4.6;

/** One way of getting there: a price, or an honest reason there is none. */
export interface Offer {
  readonly service: ServiceId;
  readonly quote: FareQuote | null;
  readonly refusal: TransitRefusal | null;
  /** Only the Loop has one. The next three, for the player to read. */
  readonly departures: readonly Departure[];
}

/**
 * The minute the Kerb prices a fare at.
 *
 * The sim clock only runs while the flat is on screen, and before it has
 * ever run it reads midnight on day one — which would price a first-ever
 * journey at the late-night factor for no reason a player could see. So
 * before the clock has started, the Kerb uses the hour a day begins at,
 * which is exactly what the flat will say the moment they walk in.
 */
export function kerbMinute(minuteOfDay: number, day: number): number {
  const started = minuteOfDay > 0 || day > CLOCK.startDay;
  return started ? minuteOfDay : dayOneClock().minuteOfDay;
}

/** Where a kerb is, in district metres. The player starts outside their door. */
export function kerbPoint(id: string): { readonly x: number; readonly z: number } {
  if (id === HOME_KERB.id) return { x: HOME_KERB.x, z: HOME_KERB.z };
  const found = destinationById(id);
  return found === undefined ? { x: HOME_KERB.x, z: HOME_KERB.z } : { x: found.x, z: found.z };
}

export function kerbName(id: string): string {
  if (id === HOME_KERB.id) return HOME_KERB.name;
  return destinationById(id)?.name ?? HOME_KERB.name;
}

export function metresBetweenKerbs(fromId: string, toId: string): number {
  const from = kerbPoint(fromId);
  const to = kerbPoint(toId);
  return Math.hypot(to.x - from.x, to.z - from.z);
}

/** Everywhere this kerb will take you, the one you are standing at aside. */
export function destinationsFrom(fromId: string): readonly KerbDestination[] {
  return KERB_DESTINATIONS.filter((place) => place.id !== fromId);
}

/** Real seconds of waiting for a sim wait of this many minutes. */
export function realSecondsFor(simMinutes: number): number {
  return Math.max(
    RIDE_PLAYBACK.minRealSeconds,
    Math.round(simMinutes * RIDE_PLAYBACK.realSecondsPerSimMinute),
  );
}

/**
 * The three offers for one destination, in the order the screen shows them:
 * walking first, because it is always there and always free.
 */
export function offersFor(fromId: string, toId: string, minute: number): readonly Offer[] {
  const destination = destinationById(toId);
  const distanceM = metresBetweenKerbs(fromId, toId);

  if (destination === undefined) {
    return [{ service: 'walk', quote: null, refusal: 'nowhere', departures: [] }];
  }

  const walk: Offer = destination.walkable
    ? {
        service: 'walk',
        quote: quoteWalk(toId, distanceM, WALK_SPEED_KPH),
        refusal: null,
        departures: [],
      }
    : { service: 'walk', quote: null, refusal: 'nowhere', departures: [] };

  const flagged = quoteFlag(toId, distanceM, minute);
  const flag: Offer = destination.served.includes('flag')
    ? flagged.ok
      ? { service: 'flag', quote: flagged.quote, refusal: null, departures: [] }
      : { service: 'flag', quote: null, refusal: flagged.reason, departures: [] }
    : { service: 'flag', quote: null, refusal: 'nowhere', departures: [] };

  return [walk, flag, loopOffer(fromId, toId, minute, destination, distanceM)];
}

function loopOffer(
  fromId: string,
  toId: string,
  minute: number,
  destination: KerbDestination,
  distanceM: number,
): Offer {
  if (!destination.served.includes('loop')) {
    return { service: 'loop', quote: null, refusal: 'nowhere', departures: [] };
  }
  const fromIndex = stopIndexOf(LOOP_ROUTE, fromId === HOME_KERB.id ? HOME_KERB.id : fromId);
  const toIndex = stopIndexOf(LOOP_ROUTE, toId);
  if (fromIndex < 0 || toIndex < 0) {
    return { service: 'loop', quote: null, refusal: 'nowhere', departures: [] };
  }
  if (!routeRunsAt(LOOP_ROUTE, minute)) {
    return { service: 'loop', quote: null, refusal: 'loopHours', departures: [] };
  }
  const departures = departuresFrom(LOOP_ROUTE, fromIndex, minute, 3);
  if (departures.length === 0) {
    return { service: 'loop', quote: null, refusal: 'loopHours', departures: [] };
  }
  const waitMinutes = waitMinutesAt(LOOP_ROUTE, fromIndex, minute) ?? LOOP_ROUTE.headwayMinutes;
  const minutes = rideMinutes(LOOP_ROUTE, fromIndex, toIndex);
  const made = quoteLoop(toId, distanceM, LOOP_ROUTE, realSecondsFor(waitMinutes), minutes);
  return made.ok
    ? { service: 'loop', quote: made.quote, refusal: null, departures }
    : { service: 'loop', quote: null, refusal: made.reason, departures };
}

/** How many kerbs the Loop calls at between here and there. */
export function loopStopsBetween(fromId: string, toId: string): number {
  const fromIndex = stopIndexOf(LOOP_ROUTE, fromId);
  const toIndex = stopIndexOf(LOOP_ROUTE, toId);
  if (fromIndex < 0 || toIndex < 0) return 0;
  const count = LOOP_ROUTE.stops.length;
  return (((toIndex - fromIndex) % count) + count) % count;
}
