/**
 * How a platform is shown, and how journeys are planned.
 *
 * The timetable is in sim minutes. A player standing on a platform watches
 * real seconds, so the arrival, the doors and the departure are tuned here in
 * real seconds and anchored to the timetable: the doors close exactly at the
 * scheduled departure minute (`docs/design/TRAIN.md` §6.3).
 *
 * The rule a test holds on every platform: the whole show, plus the longest
 * a player may hold the doors, fits inside the headway in real seconds. So a
 * train is never shown while the one before it is still there.
 */

import { CLOCK } from '../clock.js';
import { TRAVEL_MODES } from '../city/travel.js';
import type { TailwayMode } from './network.js';

/** Real seconds per sim minute on the flat's own clock (1.5 at 90 s a sim hour). */
export const RAIL_REAL_SECONDS_PER_SIM_MINUTE = CLOCK.secondsPerSimHour / 60;

export interface PlatformShowTuning {
  /** The train runs in along the platform and stops at the marker. */
  readonly approachSeconds: number;
  readonly doorsOpenSeconds: number;
  /** People get off and on. */
  readonly boardSeconds: number;
  /** The warning tone and the doors closing; ends at the departure minute. */
  readonly doorsCloseSeconds: number;
  /** It pulls away and is gone. */
  readonly departSeconds: number;
  /** The longest a player in the doorway holds the doors on their own screen. */
  readonly holdDoorsSeconds: number;
  /** Metres from the stop marker the train is first seen at, and last seen. */
  readonly approachMetres: number;
  readonly departMetres: number;
}

export const PLATFORM_SHOW: Readonly<Record<TailwayMode, PlatformShowTuning>> = {
  metro: {
    approachSeconds: 6,
    doorsOpenSeconds: 1.5,
    boardSeconds: 10,
    doorsCloseSeconds: 2,
    departSeconds: 6,
    holdDoorsSeconds: 3,
    approachMetres: 120,
    departMetres: 160,
  },
  glide: {
    approachSeconds: 6,
    doorsOpenSeconds: 1.5,
    boardSeconds: 10,
    doorsCloseSeconds: 2,
    departSeconds: 6,
    holdDoorsSeconds: 3,
    approachMetres: 110,
    departMetres: 150,
  },
  intercity: {
    approachSeconds: 8,
    doorsOpenSeconds: 2,
    boardSeconds: 12,
    doorsCloseSeconds: 2.4,
    departSeconds: 8,
    holdDoorsSeconds: 6,
    approachMetres: 220,
    departMetres: 260,
  },
  bus: {
    approachSeconds: 5,
    doorsOpenSeconds: 1,
    boardSeconds: 8,
    doorsCloseSeconds: 1.5,
    departSeconds: 4,
    holdDoorsSeconds: 2,
    approachMetres: 40,
    departMetres: 50,
  },
  ferry: {
    approachSeconds: 12,
    doorsOpenSeconds: 3,
    boardSeconds: 15,
    doorsCloseSeconds: 3,
    departSeconds: 9,
    holdDoorsSeconds: 3,
    approachMetres: 60,
    departMetres: 80,
  },
};

const WALK = TRAVEL_MODES.find((mode) => mode.id === 'walk');

/** The journey planner's tuning (`planJourneys`, Lane 15's call). */
export const JOURNEY_TUNING = {
  /** The same walking pace as the rest of the game. */
  walkKph: WALK === undefined ? 4.6 : WALK.speedKph,
  /** Streets are not straight lines: a walk is this much longer than the crow flies. */
  walkDetour: 1.25,
  /** The furthest a player is asked to walk to or from a stop, in metres. */
  maxAccessMetres: 650,
  /** Two stops this close are one interchange, walked between, in metres. */
  transferWalkMetres: 120,
  /** Minutes allowed to change from one vehicle to another. */
  transferMinutes: 2,
  /** The most rides in one journey. */
  maxRides: 3,
  /** The longest wait at a stop for a ride to still be offered, in sim minutes. */
  maxWaitMinutes: 60,
  /** A ride is offered only if it beats walking by at least this many minutes. */
  beatWalkByMinutes: 3,
  /** A walk this short is the recommendation, whatever else runs. */
  shortWalkMinutes: 12,
  /** How far ahead a board lists departures, in sim minutes (a line's headway, if longer). */
  boardHorizonMinutes: 90,
  /** A departure stays on the board this long after it has gone, in sim minutes. */
  departedShownMinutes: 1,
} as const;

/**
 * Level crossings (`tailwayCrossingWindows`), in sim minutes: the barriers come
 * down this long before a train's front reaches the crossing, and lift this
 * long after its tail has cleared it.
 */
export const CROSSING_TUNING = {
  warnMinutes: 1,
  clearMinutes: 0.5,
  /** One car and its gap, for how long a train takes to clear the road. */
  carMetres: 20.4,
} as const;
