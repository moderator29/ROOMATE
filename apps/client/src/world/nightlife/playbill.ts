/**
 * What the quarter's boards say, from the one programme.
 *
 * The marquee, the gable screen and the poster wall all read
 * `programmeFor`, as the phone and the door do, so nothing on any of them
 * is typed twice (`docs/design/NIGHTLIFE.md` §3). Prices are shown as plain
 * numbers of Coins, the way every price in the game is.
 */

import {
  NIGHT_VENUES,
  NIGHT_WEEK,
  formatCoins,
  nightActById,
  nightVenueById,
} from '@roomate/content';
import { nightWeekdayOf, programmeFor, type NightEvent } from '@roomate/sim';

function clockText(minute: number): string {
  const h = Math.floor(minute / 60) % 24;
  const m = minute % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

function priceText(event: NightEvent): string {
  if (event.entry.priceMinor === 0) return 'FREE ENTRY';
  const price = formatCoins(event.entry.priceMinor);
  return event.entry.kind === 'ticket' ? `TICKETS ${price}` : `DOOR ${price}`;
}

function actName(event: NightEvent): string {
  return nightActById(event.actId)?.name ?? '';
}

function dayName(day: number): string {
  return NIGHT_WEEK.names[nightWeekdayOf(day)] ?? '';
}

/** The next nights on at a venue, from `day` on, up to `count`. */
function upcoming(venueId: string, day: number, seed: number, count: number): NightEvent[] {
  const out: NightEvent[] = [];
  for (let d = day; d < day + 7 && out.length < count; d += 1) {
    for (const event of programmeFor(d, seed)) {
      if (event.venueId === venueId && out.length < count) out.push(event);
    }
  }
  return out;
}

/** A letter board's three lines over a venue's door: tonight, else the next night. */
export function marqueeLines(
  venueId: string,
  day: number,
  seed: number,
): readonly [string, string, string] {
  const tonight = programmeFor(day, seed).find((event) => event.venueId === venueId);
  if (tonight !== undefined) {
    return [
      'TONIGHT',
      actName(tonight).toUpperCase(),
      `DOORS ${clockText(tonight.starts)}  ·  ${priceText(tonight)}`,
    ];
  }
  const next = upcoming(venueId, day + 1, seed, 1)[0];
  if (next === undefined) {
    const name = nightVenueById(venueId)?.name.toUpperCase() ?? '';
    return [name, 'LIVE TONIGHT', 'SEE YOU AT THE DOOR'];
  }
  return [
    `NEXT  ·  ${dayName(next.day).toUpperCase()}`,
    actName(next).toUpperCase(),
    `DOORS ${clockText(next.starts)}  ·  ${priceText(next)}`,
  ];
}

/** The gable screen: tonight's headline night, else the next one. */
export function screenLines(day: number, seed: number): readonly [string, string, string] {
  for (let d = day; d < day + 7; d += 1) {
    const headline = programmeFor(d, seed).find((event) => event.headline);
    if (headline === undefined) continue;
    const venue = nightVenueById(headline.venueId)?.name ?? '';
    const when = d === day ? 'TONIGHT' : dayName(d).toUpperCase();
    return [
      `${when}  ·  ${clockText(headline.starts)}`,
      actName(headline).toUpperCase(),
      `${venue.toUpperCase()}  ·  ${priceText(headline)}`,
    ];
  }
  return ['LAMPSIDE', 'AFTER DARK', 'LATE LANE'];
}

export interface Poster {
  readonly title: string;
  readonly act: string;
  readonly when: string;
  readonly colour: string;
  readonly ink: string;
}

/** The week's posters, tonight first, each in its venue's colours. */
export function weekPosters(day: number, seed: number): Poster[] {
  const out: Poster[] = [];
  for (let d = day; d < day + 7; d += 1) {
    for (const event of programmeFor(d, seed)) {
      const venue = NIGHT_VENUES.find((v) => v.id === event.venueId);
      if (venue === undefined) continue;
      out.push({
        title: venue.name,
        act: actName(event),
        when: `${dayName(d)} ${clockText(event.starts)}`,
        colour: venue.palette.primary,
        ink: venue.palette.secondary,
      });
    }
  }
  return out.slice(0, 8);
}

/** Whether tonight has a headline night on: the searchlights sweep. */
export function headlineTonight(day: number, seed: number): boolean {
  return programmeFor(day, seed).some((event) => event.headline);
}
