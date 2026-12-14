/**
 * Journeys across the Tailway: Lane 15's call.
 *
 * `planJourneys(from, to, minute)` returns the honest ways to get from one
 * point in the city to another from this minute: walking, always, and every
 * public-transport journey that the real timetable can carry, found by a
 * round-based earliest-arrival search over the network (a ride per round,
 * with walked interchanges between stops close together).
 *
 * The map never offers what this did not return. So there is no train where
 * no rail runs, none after the last train, none to a station that is not
 * open, and no ride that loses to walking (`JOURNEY_TUNING.beatWalkByMinutes`).
 */

import {
  JOURNEY_TUNING,
  TAILWAY_LINES,
  TAILWAY_STOPS,
  tailwayStop,
  type CityPoint,
  type TailwayClass,
  type TailwayLine,
  type TailwayMode,
  type TailwayStop,
} from '@roomate/content';
import { tailwayFareForRides } from './fares.js';
import {
  tailwayCalls,
  tailwayDirections,
  tailwayTripsCalling,
  type TailwayDirection,
} from './timetable.js';

export type JourneyLeg =
  | {
      readonly kind: 'walk';
      readonly from: CityPoint;
      readonly to: CityPoint;
      readonly metres: number;
      readonly minutes: number;
    }
  | {
      readonly kind: 'ride';
      readonly lineId: string;
      readonly mode: TailwayMode;
      readonly fromStop: string;
      readonly toStop: string;
      readonly departs: number;
      readonly arrives: number;
      readonly stops: number;
      readonly platform: string | null;
      readonly direction: TailwayDirection;
    };

type RideLeg = Extract<JourneyLeg, { kind: 'ride' }>;
type WalkLeg = Extract<JourneyLeg, { kind: 'walk' }>;

export interface JourneyOption {
  /** The main mode: walking, or the mode of the longest ride. */
  readonly mode: 'walk' | TailwayMode;
  readonly legs: readonly JourneyLeg[];
  /** Absolute sim minute the player sets off. */
  readonly departs: number;
  readonly arrives: number;
  readonly minutes: number;
  /** What the Jar will lose, the day cap applied. */
  readonly fareMinor: number;
  readonly transfers: number;
  readonly recommended: boolean;
}

export interface JourneyPlanOptions {
  /** Capped fares already paid today, for the day cap. */
  readonly spentTodayMinor?: number;
  readonly cls?: TailwayClass;
  /**
   * How far a walk is, in metres: the map passes its street router so one
   * measure applies everywhere. Defaults to the straight line times
   * `JOURNEY_TUNING.walkDetour`.
   */
  readonly walkMetres?: (from: CityPoint, to: CityPoint) => number;
}

/** Metres walked between two points: streets are not straight lines. */
export function tailwayWalkMetres(from: CityPoint, to: CityPoint): number {
  return Math.round(Math.hypot(to.x - from.x, to.z - from.z) * JOURNEY_TUNING.walkDetour);
}

/** Whole sim minutes to walk a distance, rounded up. */
export function tailwayWalkMinutes(metres: number): number {
  return Math.ceil(metres / ((JOURNEY_TUNING.walkKph * 1000) / 60));
}

/** Metres on foot between two city points: the map's street router, or the default. */
export type WalkMeasure = (from: CityPoint, to: CityPoint) => number;

function walkLeg(
  from: CityPoint,
  to: CityPoint,
  measure: WalkMeasure = tailwayWalkMetres,
): WalkLeg {
  const metres = Math.max(0, Math.round(measure(from, to)));
  return { kind: 'walk', from, to, metres, minutes: tailwayWalkMinutes(metres) };
}

interface Label {
  readonly arrives: number;
  readonly legs: readonly JourneyLeg[];
  readonly rides: number;
}

interface Origin {
  readonly stopId: string;
  readonly label: Label;
}

const OPEN_STOPS: readonly TailwayStop[] = TAILWAY_STOPS.filter((stop) => stop.status === 'open');

/** Open stops within a walk of each other, for interchanges. */
function interchangesFrom(stop: TailwayStop): readonly TailwayStop[] {
  return OPEN_STOPS.filter(
    (other) =>
      other.id !== stop.id &&
      tailwayWalkMetres(stop.at, other.at) <= JOURNEY_TUNING.transferWalkMetres,
  );
}

function rideable(line: TailwayLine, modes: ReadonlySet<TailwayMode> | null): boolean {
  return modes === null || modes.has(line.mode);
}

/**
 * Earliest arrival at every open stop from a set of starting labels, using
 * at most `JOURNEY_TUNING.maxRides` rides. Deterministic: lines and stops are
 * visited in table order, and ties keep the first label found.
 */
function tailwayReach(
  origins: readonly Origin[],
  modes: ReadonlySet<TailwayMode> | null = null,
): ReadonlyMap<string, Label> {
  const best = new Map<string, Label>();
  let marked = new Set<string>();
  const offer = (stopId: string, label: Label, into: Set<string>): void => {
    const known = best.get(stopId);
    if (known !== undefined && known.arrives <= label.arrives) return;
    best.set(stopId, label);
    into.add(stopId);
  };
  for (const origin of origins) offer(origin.stopId, origin.label, marked);

  for (let round = 0; round < JOURNEY_TUNING.maxRides && marked.size > 0; round += 1) {
    const next = new Set<string>();
    for (const stopId of marked) {
      const label = best.get(stopId);
      if (label === undefined) continue;
      const ready = label.arrives + (label.rides > 0 ? JOURNEY_TUNING.transferMinutes : 0);
      for (const line of TAILWAY_LINES) {
        if (!rideable(line, modes) || !line.stops.includes(stopId)) continue;
        for (const direction of tailwayDirections(line)) {
          const calls = tailwayCalls(line, direction);
          const index = calls.findIndex((call) => call.stopId === stopId);
          if (index < 0 || index === calls.length - 1) continue;
          const trip = tailwayTripsCalling(
            line,
            direction,
            index,
            ready,
            ready + JOURNEY_TUNING.maxWaitMinutes,
          )[0];
          const boardAt = calls[index];
          if (trip === undefined || boardAt === undefined) continue;
          for (let j = index + 1; j < calls.length; j += 1) {
            const call = calls[j];
            if (call === undefined) continue;
            const alight = tailwayStop(call.stopId);
            if (alight === undefined || alight.status !== 'open') continue;
            const ride: RideLeg = {
              kind: 'ride',
              lineId: line.id,
              mode: line.mode,
              fromStop: stopId,
              toStop: call.stopId,
              departs: trip.starts + boardAt.depart,
              arrives: trip.starts + call.arrive,
              stops: j - index,
              platform: line.platforms[stopId]?.[direction] ?? null,
              direction,
            };
            offer(
              call.stopId,
              { arrives: ride.arrives, legs: [...label.legs, ride], rides: label.rides + 1 },
              next,
            );
          }
        }
      }
    }
    for (const stopId of [...next]) {
      const stop = tailwayStop(stopId);
      const label = best.get(stopId);
      if (stop === undefined || label === undefined) continue;
      for (const other of interchangesFrom(stop)) {
        const leg = walkLeg(stop.at, other.at);
        offer(
          other.id,
          { arrives: label.arrives + leg.minutes, legs: [...label.legs, leg], rides: label.rides },
          next,
        );
      }
    }
    marked = next;
  }
  return best;
}

function isRide(leg: JourneyLeg): leg is RideLeg {
  return leg.kind === 'ride';
}

/** The mode of the longest ride. */
function mainMode(rides: readonly RideLeg[]): TailwayMode {
  let longest = rides[0];
  for (const ride of rides) {
    if (longest === undefined || ride.arrives - ride.departs > longest.arrives - longest.departs) {
      longest = ride;
    }
  }
  return longest?.mode ?? 'bus';
}

/** Mode families searched separately, so a bus-only or ferry option is offered beside the fastest. */
const SEARCHES: readonly (ReadonlySet<TailwayMode> | null)[] = [
  null,
  new Set<TailwayMode>(['metro', 'glide', 'intercity']),
  new Set<TailwayMode>(['bus']),
  new Set<TailwayMode>(['ferry']),
];

/** Open stops within the walking reach of a point, nearest first. */
export function tailwayStopsNear(
  point: CityPoint,
  measure: WalkMeasure = tailwayWalkMetres,
): readonly TailwayStop[] {
  /* No walk is shorter than the straight line, so that cut comes first and is cheap. */
  return OPEN_STOPS.filter(
    (stop) =>
      Math.hypot(stop.at.x - point.x, stop.at.z - point.z) <= JOURNEY_TUNING.maxAccessMetres,
  )
    .map((stop) => ({ stop, metres: measure(point, stop.at) }))
    .filter((entry) => entry.metres <= JOURNEY_TUNING.maxAccessMetres)
    .sort((a, b) => a.metres - b.metres || a.stop.id.localeCompare(b.stop.id))
    .map((entry) => entry.stop);
}

/** The best ride journey a search finds from origins to a point, or null. */
function bestTo(
  reach: ReadonlyMap<string, Label>,
  to: CityPoint,
  measure: WalkMeasure,
): { legs: readonly JourneyLeg[]; arrives: number } | null {
  let found: { legs: readonly JourneyLeg[]; arrives: number } | null = null;
  for (const stop of tailwayStopsNear(to, measure)) {
    const label = reach.get(stop.id);
    if (label === undefined || label.rides === 0) continue;
    const out = walkLeg(stop.at, to, measure);
    const arrives = label.arrives + out.minutes;
    if (found === null || arrives < found.arrives) {
      found = { legs: out.metres > 0 ? [...label.legs, out] : label.legs, arrives };
    }
  }
  return found;
}

/** Shapes a found journey into an option, setting off just in time for the first ride. */
function optionOf(
  legs: readonly JourneyLeg[],
  arrives: number,
  minute: number,
  options: JourneyPlanOptions,
): JourneyOption | null {
  const rides = legs.filter(isRide);
  const firstRide = rides[0];
  if (firstRide === undefined) return null;
  const access = legs[0]?.kind === 'walk' ? legs[0].minutes : 0;
  const departs = Math.max(minute, firstRide.departs - access);
  const fare = tailwayFareForRides(rides, options);
  return {
    mode: mainMode(rides),
    legs,
    departs,
    arrives,
    minutes: arrives - departs,
    fareMinor: fare.fareMinor,
    transfers: rides.length - 1,
    recommended: false,
  };
}

function signature(option: JourneyOption): string {
  return option.legs
    .filter(isRide)
    .map((ride) => `${ride.lineId}:${ride.fromStop}>${ride.toStop}@${ride.departs}`)
    .join('|');
}

/**
 * Every honest way from one city point to another, from an absolute sim
 * minute. Walking is always first in the list unless a ride is recommended;
 * the recommended option is first.
 */
export function planJourneys(
  from: CityPoint,
  to: CityPoint,
  minute: number,
  options: JourneyPlanOptions = {},
): readonly JourneyOption[] {
  const measure = options.walkMetres ?? tailwayWalkMetres;
  const walking = walkLeg(from, to, measure);
  const walkTime = walking.minutes;
  const walk: JourneyOption = {
    mode: 'walk',
    legs: [walking],
    departs: minute,
    arrives: minute + walkTime,
    minutes: walkTime,
    fareMinor: 0,
    transfers: 0,
    recommended: false,
  };

  const origins: Origin[] = tailwayStopsNear(from, measure).map((stop) => {
    const leg = walkLeg(from, stop.at, measure);
    return {
      stopId: stop.id,
      label: {
        arrives: minute + leg.minutes,
        legs: leg.metres > 0 ? [leg] : [],
        rides: 0,
      },
    };
  });

  const rides: JourneyOption[] = [];
  const seen = new Set<string>();
  for (const modes of SEARCHES) {
    const found = bestTo(tailwayReach(origins, modes), to, measure);
    if (found === null) continue;
    const option = optionOf(found.legs, found.arrives, minute, options);
    if (option === null) continue;
    if (option.arrives > walk.arrives - JOURNEY_TUNING.beatWalkByMinutes) continue;
    const key = signature(option);
    if (seen.has(key)) continue;
    seen.add(key);
    rides.push(option);
  }
  rides.sort(
    (a, b) => a.arrives - b.arrives || a.fareMinor - b.fareMinor || a.transfers - b.transfers,
  );

  const fastest = rides[0];
  if (fastest === undefined || walkTime <= JOURNEY_TUNING.shortWalkMinutes) {
    return [{ ...walk, recommended: true }, ...rides];
  }
  return [{ ...fastest, recommended: true }, ...rides.slice(1), walk];
}

/** The earliest journey from one stop to another by the network, for a ticket machine. */
export function tailwayRouteBetween(
  fromStop: string,
  toStop: string,
  minute: number,
): readonly Extract<JourneyLeg, { kind: 'ride' }>[] | null {
  const reach = tailwayReach([
    { stopId: fromStop, label: { arrives: minute, legs: [], rides: 0 } },
  ]);
  const label = reach.get(toStop);
  if (label === undefined || label.rides === 0) return null;
  return label.legs.filter(isRide);
}
