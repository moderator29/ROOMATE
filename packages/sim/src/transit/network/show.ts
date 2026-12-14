/**
 * What a platform shows the player standing on it, in real seconds.
 *
 * The train comes in, stops at the marker, opens its doors, people get off
 * and on, the tone sounds, the doors close **exactly at the departure minute**
 * on the timetable, and it pulls away. Everything else is counted back and
 * forward from that minute in real seconds (`PLATFORM_SHOW`). At the end of
 * a line the anchor is the arrival instead: in, doors, everyone off, doors,
 * away to the sidings.
 *
 * The board reads this same function, so the row it marks Boarding is the
 * trip whose doors are open on that platform.
 */

import {
  PLATFORM_SHOW,
  RAIL_REAL_SECONDS_PER_SIM_MINUTE,
  type TailwayLine,
} from '@roomate/content';
import {
  tailwayCalls,
  tailwayDayOf,
  tailwayTripsOf,
  type TailwayDirection,
  type TailwayTrip,
} from './timetable.js';

export type PlatformPhase = 'empty' | 'approach' | 'opening' | 'board' | 'closing' | 'depart';

export interface PlatformShow {
  readonly phase: PlatformPhase;
  /** The trip on show, or null when the platform is empty. */
  readonly trip: TailwayTrip | null;
  /** Absolute sim minute the doors close (the departure, or after alighting at a terminus). */
  readonly anchor: number | null;
  /** Real seconds until the doors are closed; negative once they have. */
  readonly secondsToClose: number | null;
  /** The front of the train from its stop marker, metres: negative coming in, positive leaving. */
  readonly offsetMetres: number;
  /** 0 shut to 1 fully open. */
  readonly doors: number;
  /** True at the end of the line, where the show is an arrival. */
  readonly terminus: boolean;
}

const EMPTY: PlatformShow = {
  phase: 'empty',
  trip: null,
  anchor: null,
  secondsToClose: null,
  offsetMetres: 0,
  doors: 0,
  terminus: false,
};

/** Sim minutes from the start of the show to the doors closing, and after. */
export function platformShowSpan(line: TailwayLine): { before: number; after: number } {
  const show = PLATFORM_SHOW[line.mode];
  const before =
    show.approachSeconds + show.doorsOpenSeconds + show.boardSeconds + show.doorsCloseSeconds;
  return {
    before: before / RAIL_REAL_SECONDS_PER_SIM_MINUTE,
    after: show.departSeconds / RAIL_REAL_SECONDS_PER_SIM_MINUTE,
  };
}

/** The anchor minute of one trip at one call: doors closed. */
function anchorOf(line: TailwayLine, trip: TailwayTrip, index: number, terminus: boolean): number {
  const call = tailwayCalls(line, trip.direction)[index];
  if (call === undefined) return trip.starts;
  if (!terminus) return trip.starts + call.depart;
  const show = PLATFORM_SHOW[line.mode];
  const alight = show.doorsOpenSeconds + show.boardSeconds + show.doorsCloseSeconds;
  return trip.starts + call.arrive + alight / RAIL_REAL_SECONDS_PER_SIM_MINUTE;
}

/** The phase of a show at a number of real seconds from its anchor. */
function phaseAt(
  line: TailwayLine,
  seconds: number,
): Omit<PlatformShow, 'trip' | 'anchor' | 'terminus'> {
  const show = PLATFORM_SHOW[line.mode];
  const closing = -show.doorsCloseSeconds;
  const boarding = closing - show.boardSeconds;
  const opening = boarding - show.doorsOpenSeconds;
  const approach = opening - show.approachSeconds;
  const base = { secondsToClose: -seconds, offsetMetres: 0, doors: 0 };
  if (seconds < approach || seconds >= show.departSeconds) return { ...base, phase: 'empty' };
  if (seconds < opening) {
    const left = 1 - (seconds - approach) / show.approachSeconds;
    return { ...base, phase: 'approach', offsetMetres: -show.approachMetres * left * left };
  }
  if (seconds < boarding) {
    return { ...base, phase: 'opening', doors: (seconds - opening) / show.doorsOpenSeconds };
  }
  if (seconds < closing) return { ...base, phase: 'board', doors: 1 };
  if (seconds < 0) {
    return { ...base, phase: 'closing', doors: 1 - (seconds - closing) / show.doorsCloseSeconds };
  }
  const gone = seconds / show.departSeconds;
  return { ...base, phase: 'depart', offsetMetres: show.departMetres * gone * gone };
}

/** The show for one trip at one stop, at a minute. */
export function tailwayShowOf(
  line: TailwayLine,
  trip: TailwayTrip,
  stopId: string,
  minute: number,
): PlatformShow {
  const calls = tailwayCalls(line, trip.direction);
  const index = calls.findIndex((call) => call.stopId === stopId);
  if (index < 0) return EMPTY;
  const terminus = index === calls.length - 1;
  const anchor = anchorOf(line, trip, index, terminus);
  const seconds = (minute - anchor) * RAIL_REAL_SECONDS_PER_SIM_MINUTE;
  const at = phaseAt(line, seconds);
  if (at.phase === 'empty') return EMPTY;
  return { ...at, trip, anchor, terminus };
}

/** What one platform (a stop, in one direction) shows at an absolute sim minute. */
export function tailwayPlatformShow(
  line: TailwayLine,
  stopId: string,
  direction: TailwayDirection,
  minute: number,
): PlatformShow {
  for (let day = tailwayDayOf(minute) - 1; day <= tailwayDayOf(minute); day += 1) {
    for (const trip of tailwayTripsOf(line, direction, day)) {
      const show = tailwayShowOf(line, trip, stopId, minute);
      if (show.phase !== 'empty') return show;
    }
  }
  return EMPTY;
}

/** Whether a show has the doors open (or opening, or closing). */
export function showDoorsOpen(show: PlatformShow): boolean {
  return show.phase === 'opening' || show.phase === 'board' || show.phase === 'closing';
}
