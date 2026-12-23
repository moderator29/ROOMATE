/**
 * The one line under a held pass: the gate and his own time before security,
 * his group after it. The time is always his group's call, the same one the
 * boarding pass prints, never the minute the gate opens for group one.
 */

import { AIRPORT_FLIGHT_COPY, clockLabel } from '@roomate/content';
import { groupCalledAt, missedFlight, type Ticket } from '@roomate/sim';

const COPY = AIRPORT_FLIGHT_COPY;

const MINUTES_PER_DAY = 1440;

/** "Boards", or "Boards tomorrow": a moved ticket may be for the first flight of the next day. */
export function boardsWord(ticket: Pick<Ticket, 'departsAt' | 'group'>, now: number): string {
  const day = (minute: number): number => Math.floor(minute / MINUTES_PER_DAY);
  return day(groupCalledAt(ticket)) > day(now)
    ? `${COPY.boards} ${COPY.missed.tomorrow}`
    : COPY.boards;
}

export function passLine(ticket: Ticket, now: number): string {
  const called = clockLabel(groupCalledAt(ticket));
  if (ticket.boarded) return COPY.boarded;
  if (missedFlight(ticket, now)) return COPY.missed.chip;
  if (!ticket.cleared) return `${COPY.gate} ${ticket.gate}, ${boardsWord(ticket, now)} ${called}`;
  return now < groupCalledAt(ticket)
    ? `${COPY.group} ${ticket.group} at ${called}`
    : `${COPY.group} ${ticket.group} called`;
}
