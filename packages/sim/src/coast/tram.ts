/**
 * The seafront tram and its level crossing, on the sim clock.
 *
 * Lane 14's timetable decides when each trip leaves the halt (the doors close
 * exactly at that minute); this file decides where the tram is, in real
 * seconds and place metres, before and after, with the gentle motion of a
 * coastal tram (`COAST_TRAM_SHOW`), and what the crossing does about it.
 *
 * Every function is pure: a function of the content and the absolute sim
 * minute, so every player sees the same tram at the same place and the
 * crossing never disagrees with it.
 */

import {
  COAST_CROSSING,
  COAST_HALT_ID,
  COAST_LAYOUT,
  COAST_LINE,
  COAST_TRAM,
  COAST_TRAM_SHOW,
  RAIL_REAL_SECONDS_PER_SIM_MINUTE,
  type TailwayLine,
} from '@roomate/content';
import {
  tailwayCalls,
  tailwayDayOf,
  tailwayTripsOf,
  type TailwayDirection,
  type TailwayTrip,
} from '../transit/network/timetable.js';

export type CoastTramPhase =
  'away' | 'cruise' | 'approach' | 'opening' | 'board' | 'closing' | 'depart';

export interface CoastTramPose {
  readonly phase: CoastTramPhase;
  readonly trip: TailwayTrip | null;
  /** +1 runs toward +x (outbound), -1 toward -x. */
  readonly heading: 1 | -1;
  /** Place x of the front of the leading car. */
  readonly frontX: number;
  /** 0 shut to 1 fully open. */
  readonly doors: number;
  /** Metres a second along the heading. */
  readonly speed: number;
  /** Real seconds from the doors closing: negative before. */
  readonly seconds: number;
}

const S = COAST_TRAM_SHOW;
const CLOSE = -S.doorsCloseSeconds;
const BOARD = CLOSE - S.boardSeconds;
const OPEN = BOARD - S.doorsOpenSeconds;
const APPROACH = OPEN - S.approachSeconds;
const IN_SPEED = (2 * S.approachMetres) / S.approachSeconds;
const OUT_SPEED = (2 * S.departMetres) / S.departSeconds;

/** Total length of the tram, buffer to buffer. */
export const COAST_TRAM_LENGTH =
  COAST_LINE.cars * COAST_TRAM.carLength + (COAST_LINE.cars - 1) * COAST_TRAM.gap;

/** Where the front stops at the halt, by heading. */
export function coastStopX(heading: 1 | -1): number {
  return COAST_LAYOUT.haltCentreX + heading * COAST_LAYOUT.stopMarkerOffset;
}

/** The front's signed distance past its stop marker, real seconds from the doors closing. */
export function coastOffsetAt(seconds: number): number {
  if (seconds < APPROACH) return -S.approachMetres - IN_SPEED * (APPROACH - seconds);
  if (seconds < OPEN) {
    const left = 1 - (seconds - APPROACH) / S.approachSeconds;
    return -S.approachMetres * left * left;
  }
  if (seconds < 0) return 0;
  if (seconds < S.departSeconds) {
    const gone = seconds / S.departSeconds;
    return S.departMetres * gone * gone;
  }
  return S.departMetres + OUT_SPEED * (seconds - S.departSeconds);
}

/** The first real second (from the doors closing) the front is `offset` past its marker. */
export function coastSecondsAt(offset: number): number {
  if (offset <= -S.approachMetres) return APPROACH - (-S.approachMetres - offset) / IN_SPEED;
  if (offset < 0) return APPROACH + S.approachSeconds * (1 - Math.sqrt(-offset / S.approachMetres));
  if (offset === 0) return OPEN;
  if (offset < S.departMetres) return S.departSeconds * Math.sqrt(offset / S.departMetres);
  return S.departSeconds + (offset - S.departMetres) / OUT_SPEED;
}

function phaseAt(seconds: number): Exclude<CoastTramPhase, 'away'> {
  if (seconds < APPROACH) return 'cruise';
  if (seconds < OPEN) return 'approach';
  if (seconds < BOARD) return 'opening';
  if (seconds < CLOSE) return 'board';
  if (seconds < 0) return 'closing';
  if (seconds < S.departSeconds) return 'depart';
  return 'cruise';
}

function doorsAt(seconds: number): number {
  if (seconds < OPEN || seconds >= 0) return 0;
  if (seconds < BOARD) return (seconds - OPEN) / S.doorsOpenSeconds;
  if (seconds < CLOSE) return 1;
  return 1 - (seconds - CLOSE) / S.doorsCloseSeconds;
}

function speedAt(seconds: number): number {
  if (seconds < APPROACH) return IN_SPEED;
  if (seconds < OPEN) return IN_SPEED * (1 - (seconds - APPROACH) / S.approachSeconds);
  if (seconds < 0) return 0;
  if (seconds < S.departSeconds) return OUT_SPEED * (seconds / S.departSeconds);
  return OUT_SPEED;
}

/** Outbound runs +x. */
export function coastHeading(direction: TailwayDirection): 1 | -1 {
  return direction === 0 ? 1 : -1;
}

/** Absolute sim minute the doors close at the halt for one trip. */
function anchorOf(line: TailwayLine, trip: TailwayTrip): number | null {
  const call = tailwayCalls(line, trip.direction).find((c) => c.stopId === COAST_HALT_ID);
  return call === undefined ? null : trip.starts + call.depart;
}

/** Each trip in one direction whose doors close within `windowSeconds` of the minute, nearest first. */
function tripsNear(
  direction: TailwayDirection,
  minute: number,
  windowSeconds: number,
): { trip: TailwayTrip; seconds: number }[] {
  const out: { trip: TailwayTrip; seconds: number }[] = [];
  for (let day = tailwayDayOf(minute) - 1; day <= tailwayDayOf(minute); day += 1) {
    for (const trip of tailwayTripsOf(COAST_LINE, direction, day)) {
      const anchor = anchorOf(COAST_LINE, trip);
      if (anchor === null) continue;
      const seconds = (minute - anchor) * RAIL_REAL_SECONDS_PER_SIM_MINUTE;
      if (Math.abs(seconds) <= windowSeconds) out.push({ trip, seconds });
    }
  }
  return out.sort((a, b) => Math.abs(a.seconds) - Math.abs(b.seconds));
}

const AWAY = (heading: 1 | -1): CoastTramPose => ({
  phase: 'away',
  trip: null,
  heading,
  frontX: heading * 1e4,
  doors: 0,
  speed: 0,
  seconds: 0,
});

/**
 * The tram running in one direction at a minute, while any of it is on the
 * visible track (`COAST_LAYOUT.trackFrom`..`trackTo`); `away` otherwise.
 */
export function coastTramPose(direction: TailwayDirection, minute: number): CoastTramPose {
  const heading = coastHeading(direction);
  const stopX = coastStopX(heading);
  for (const { trip, seconds } of tripsNear(direction, minute, 120)) {
    const frontX = stopX + heading * coastOffsetAt(seconds);
    const tailX = frontX - heading * COAST_TRAM_LENGTH;
    const lo = Math.min(frontX, tailX);
    const hi = Math.max(frontX, tailX);
    if (hi < COAST_LAYOUT.trackFrom || lo > COAST_LAYOUT.trackTo) continue;
    return {
      phase: phaseAt(seconds),
      trip,
      heading,
      frontX,
      doors: doorsAt(seconds),
      speed: speedAt(seconds),
      seconds,
    };
  }
  return AWAY(heading);
}

export interface CrossingState {
  /** Lamps flashing and bell ringing. */
  readonly warning: boolean;
  /** 0 arms up, 1 arms down across the road. */
  readonly arms: number;
  /** The heading of the tram the crossing is warning for (the arrow), or 0. */
  readonly from: 1 | -1 | 0;
  /** Real seconds the warning has been on, for the flash phase. */
  readonly warnedFor: number;
}

/** Real seconds (from the doors closing) a trip's tram enters and leaves the crossing's guard zone. */
export function coastCrossingWindow(heading: 1 | -1): { enter: number; leave: number } {
  const c = COAST_LAYOUT.crossing;
  const half = c.roadWidth / 2 + COAST_CROSSING.guardMetres;
  const ahead = heading * (c.centreX - coastStopX(heading));
  return {
    enter: coastSecondsAt(ahead - half),
    leave: coastSecondsAt(ahead + half + COAST_CROSSING.clearMetres + COAST_TRAM_LENGTH),
  };
}

const UP: CrossingState = { warning: false, arms: 0, from: 0, warnedFor: 0 };

/** What the level crossing is doing at a minute. */
export function coastCrossingState(minute: number): CrossingState {
  const k = COAST_CROSSING;
  let best = UP;
  for (const direction of [0, 1] as const) {
    const heading = coastHeading(direction);
    const window = coastCrossingWindow(heading);
    for (const { seconds } of tripsNear(direction, minute, 180)) {
      const warnFrom = window.enter - k.warnSeconds;
      const lowerFrom = warnFrom + k.armsDelaySeconds;
      const riseTo = window.leave + k.armsRiseSeconds;
      if (seconds < warnFrom || seconds >= riseTo) continue;
      let arms: number;
      if (seconds < lowerFrom) arms = 0;
      else if (seconds < lowerFrom + k.armsLowerSeconds)
        arms = (seconds - lowerFrom) / k.armsLowerSeconds;
      else if (seconds < window.leave) arms = 1;
      else arms = 1 - (seconds - window.leave) / k.armsRiseSeconds;
      if (!best.warning || arms > best.arms) {
        best = { warning: true, arms, from: heading, warnedFor: seconds - warnFrom };
      }
    }
  }
  return best;
}
