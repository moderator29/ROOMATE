/**
 * The programme: what is on in Lampside on a sim day.
 *
 * Each weekly series becomes one night on the day its weekday comes
 * round, with a stable id (`series:day`) and its act picked by the seeded
 * generator from the series' own list. The roll is seeded by the world
 * seed, the series and the day together, so a replay books the same band,
 * and adding a series never changes who plays at another.
 */

import { EVENT_SERIES, type EventSeries, type SeriesEntry, nightVenueById } from '@roomate/content';
import type { SimClock } from '../../clock/clock.js';
import { createRng, pick, seedFromString } from '../../core/rng.js';
import { nightWeekdayOf, nightWindow, windowHolding, type NightWindow } from './time.js';

/** One night of a series, on one sim day. */
export interface NightEvent {
  /** `series:day`, stable for ever: tickets and ledgers hold it. */
  readonly id: string;
  readonly seriesId: string;
  readonly venueId: string;
  /** The sim day the night starts on. */
  readonly day: number;
  /** Minutes since midnight; an end earlier than the start runs past midnight. */
  readonly starts: number;
  readonly ends: number;
  readonly actId: string;
  readonly entry: SeriesEntry;
  readonly headline: boolean;
}

export function nightEventId(seriesId: string, day: number): string {
  return `${seriesId}:${day}`;
}

function bookAct(series: EventSeries, day: number, seed: number): string {
  const rng = createRng(seedFromString(`${seed}:${series.id}:${day}`));
  return pick(rng, series.acts).value ?? '';
}

function nightOf(series: EventSeries, day: number, seed: number): NightEvent {
  return {
    id: nightEventId(series.id, day),
    seriesId: series.id,
    venueId: series.venueId,
    day,
    starts: series.starts,
    ends: series.ends,
    actId: bookAct(series, day, seed),
    entry: series.entry,
    headline: series.headline,
  };
}

/** Every night that starts on this sim day, in the order the content lists them. */
export function programmeFor(day: number, seed: number): readonly NightEvent[] {
  const weekday = nightWeekdayOf(day);
  return EVENT_SERIES.filter((series) => series.weekday === weekday).map((series) =>
    nightOf(series, day, seed),
  );
}

/**
 * The night an id names, rebuilt from content and the seed. Undefined for
 * an id that is malformed, names no series, or names a day the series does
 * not run on: the server never trusts a client's idea of what is on.
 */
export function nightEventById(id: string, seed: number): NightEvent | undefined {
  const split = id.lastIndexOf(':');
  if (split <= 0) return undefined;
  const seriesId = id.slice(0, split);
  const dayText = id.slice(split + 1);
  if (!/^\d{1,6}$/.test(dayText)) return undefined;
  const day = Number(dayText);
  const series = EVENT_SERIES.find((entry) => entry.id === seriesId);
  if (series === undefined || nightWeekdayOf(day) !== series.weekday) return undefined;
  return nightOf(series, day, seed);
}

/** The absolute-minute window an event runs in. */
export function nightEventWindow(event: NightEvent): NightWindow {
  return nightWindow(event.day, event.starts, event.ends);
}

/**
 * The night a venue is in at this minute, if it is open: the window of
 * its opening hours and the event on that night, if there is one. The
 * event governs the door for the whole opening, so a ticketed night is
 * ticket-only from the moment the doors open.
 */
export interface VenueNight {
  readonly window: NightWindow;
  readonly event: NightEvent | undefined;
}

export function venueNightAt(
  venueId: string,
  clock: SimClock,
  seed: number,
): VenueNight | undefined {
  const venue = nightVenueById(venueId);
  if (venue === undefined) return undefined;
  const window = windowHolding(clock, venue.hours.opens, venue.hours.closes);
  if (window === undefined) return undefined;
  const event = programmeFor(window.day, seed).find((night) => night.venueId === venueId);
  return { window, event };
}
