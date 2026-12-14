/**
 * The box office's view model: what the "Tonight in Lampside" panel and a
 * night's sheet show, worked out from the sim's own rules.
 *
 * Pure, so it is tested without a screen, and so the sheet parts Lane 36
 * builds on Cloud E can be dropped in against the same shape. Nothing here
 * decides a sale: it reads the programme, the city's sales curve, the
 * door's rules and the bar's menu, as the box office and the door will.
 */

import {
  NIGHT_LINES,
  formatCoins,
  nightActById,
  nightCopy,
  nightVenueById,
  type NightMenuLine,
  type NightVenue,
} from '@roomate/content';
import {
  checkEntry,
  nightEventById,
  nightEventWindow,
  occupancyAt,
  programmeFor,
  ticketsLeft,
  venueNightAt,
  type NightEvent,
  type NightGuest,
  type NightTicket,
  type SimClock,
} from '@roomate/sim';

/** Minutes past midnight before which the evening's programme is still the one on. */
const NIGHT_ROLLS_AT = 6 * 60;

export function clockText(minute: number): string {
  const h = Math.floor(minute / 60) % 24;
  const m = Math.floor(minute % 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export interface NightRow {
  readonly event: NightEvent;
  readonly venue: NightVenue;
  readonly when: 'tonight' | 'tomorrow';
  readonly act: string;
  readonly actLine: string;
  readonly time: string;
  /** "Ticket 45", "Door 40", "Free entry". */
  readonly entry: string;
  readonly priceMinor: number;
  readonly ticketed: boolean;
  /** Ticketed nights only: none left for players. */
  readonly soldOut: boolean;
  /** Ticketed nights only: how many are left for players. */
  readonly left: number;
  /** The player already holds a ticket for it. */
  readonly held: boolean;
}

function rowFor(
  event: NightEvent,
  when: NightRow['when'],
  clock: SimClock,
  tickets: readonly NightTicket[],
): NightRow | null {
  const venue = nightVenueById(event.venueId);
  if (venue === undefined) return null;
  const act = nightActById(event.actId);
  const ticketed = event.entry.kind === 'ticket';
  const price = event.entry.priceMinor;
  const left = ticketed ? ticketsLeft(event, clock, 0) : 0;
  return {
    event,
    venue,
    when,
    act: act?.name ?? '',
    actLine: act?.line ?? '',
    time: nightCopy('tonight.time', { from: clockText(event.starts), to: clockText(event.ends) }),
    entry:
      price === 0
        ? nightCopy('tonight.free')
        : nightCopy(ticketed ? 'tonight.ticket' : 'tonight.door', { price: formatCoins(price) }),
    priceMinor: price,
    ticketed,
    soldOut: ticketed && left <= 0,
    left,
    held: tickets.some((ticket) => ticket.eventId === event.id),
  };
}

/**
 * Tonight's nights still to come or under way, then tomorrow's, so the
 * panel is never empty at breakfast. After midnight, tonight is still the
 * evening that began yesterday.
 */
export function tonightRows(
  clock: SimClock,
  seed: number,
  tickets: readonly NightTicket[],
): NightRow[] {
  const night = clock.minuteOfDay < NIGHT_ROLLS_AT ? clock.day - 1 : clock.day;
  const now = clock.day * 1440 + clock.minuteOfDay;
  const rows: NightRow[] = [];
  for (const event of programmeFor(night, seed)) {
    if (nightEventWindow(event).end <= now) continue;
    const row = rowFor(event, 'tonight', clock, tickets);
    if (row !== null) rows.push(row);
  }
  for (const event of programmeFor(night + 1, seed)) {
    const row = rowFor(event, 'tomorrow', clock, tickets);
    if (row !== null) rows.push(row);
  }
  return rows;
}

export interface NightSheetModel {
  readonly dress: string;
  readonly group: string;
  readonly hours: string;
  /** How full it is now, or null when shut. */
  readonly busy: string | null;
  /** What the door will say to the player as they are now, at the doors' opening. */
  readonly doorSays: string;
  readonly doorOk: boolean;
  readonly menu: readonly { readonly line: NightMenuLine; readonly price: string }[];
}

export function nightSheet(
  row: NightRow,
  clock: SimClock,
  seed: number,
  guest: NightGuest,
): NightSheetModel {
  const { venue, event } = row;
  const last = venue.hours.lastEntry;
  const hours =
    last === undefined
      ? nightCopy('sheet.hoursNoLast', {
          from: clockText(venue.hours.opens),
          to: clockText(venue.hours.closes),
        })
      : nightCopy('sheet.hours', {
          from: clockText(venue.hours.opens),
          to: clockText(venue.hours.closes),
          last: clockText(last),
        });
  const nowNight = venueNightAt(venue.id, clock, seed);
  const busy =
    nowNight === undefined
      ? null
      : nightCopy('sheet.busy', {
          percent: `${String(
            Math.round(
              (occupancyAt(venue, clock, nowNight.event !== undefined) / venue.capacity) * 100,
            ),
          )}%`,
        });
  /* The door judged at the doors' opening on the night, with the room empty. */
  const atDoors: SimClock = { day: event.day, minuteOfDay: Math.max(venue.hours.opens, 0) };
  const doorNight = venueNightAt(venue.id, atDoors, seed);
  const check = checkEntry(venue, guest, atDoors, doorNight, 0);
  return {
    dress: nightCopy(`sheet.dress.${venue.entry.dress}`),
    group: nightCopy('sheet.group', { count: venue.entry.groupCap }),
    hours,
    busy,
    doorSays: check.ok ? NIGHT_LINES.welcome : check.line,
    doorOk: check.ok,
    menu: venue.menu.map((line) => ({ line, price: formatCoins(line.priceMinor) })),
  };
}

/** Whether a held ticket's night is coming up, on now, or over. */
export type TicketState = 'upcoming' | 'on' | 'gone';

export function ticketState(ticket: NightTicket, clock: SimClock, seed: number): TicketState {
  const event = nightEventById(ticket.eventId, seed);
  if (event === undefined) return 'gone';
  const window = nightEventWindow(event);
  const now = clock.day * 1440 + clock.minuteOfDay;
  if (now >= window.end) return 'gone';
  return now >= window.start ? 'on' : 'upcoming';
}
