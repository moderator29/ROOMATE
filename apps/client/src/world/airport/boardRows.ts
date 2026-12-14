/**
 * What the departures board says, row by row, as plain data: the time, where
 * to, the flight, the gate and the status. The board component paints these;
 * the rules that make them are the sim's (`flight/schedule.ts`).
 */

import { AIRPORT_COPY, FLIGHTS, clockLabel } from '@roomate/content';
import { boardAt, departureStatus, type DepartureStatus } from '@roomate/sim';

export interface BoardRow {
  readonly time: string;
  readonly to: string;
  readonly flight: string;
  readonly gate: string;
  readonly status: string;
  readonly tone: 'go' | 'wait' | 'stop';
}

const STATUS: Readonly<Record<DepartureStatus, string>> = {
  scheduled: AIRPORT_COPY.status.scheduled,
  'check-in': AIRPORT_COPY.status.checkIn,
  boarding: AIRPORT_COPY.status.boarding,
  closed: AIRPORT_COPY.status.closed,
  departed: AIRPORT_COPY.status.departed,
};

/** The rows the board shows at this sim minute, soonest first. */
export function boardRows(now: number): readonly BoardRow[] {
  return boardAt('riverside-intl', now, FLIGHTS.scheduleSeed).map((departure) => {
    const status = departureStatus(departure, now);
    const delayed = departure.delayMinutes > 0 && status !== 'boarding' && status !== 'closed';
    return {
      time: clockLabel(departure.scheduledAt),
      to: departure.toName,
      flight: departure.label,
      gate: departure.gate,
      status: delayed
        ? `${AIRPORT_COPY.status.delayed} ${clockLabel(departure.departsAt)}`
        : STATUS[status],
      tone:
        status === 'closed'
          ? 'stop'
          : status === 'boarding' || status === 'check-in'
            ? 'go'
            : 'wait',
    };
  });
}
