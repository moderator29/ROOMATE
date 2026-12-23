/**
 * The desk, for whoever missed it: which flight is the next one there, what
 * moving to it costs, and one key. The price is on the sheet before he says
 * yes; the sim decides whether it can be done and the wallet takes the fee.
 */

import { AIRPORT_FLIGHT_COPY, FLIGHTS, clockLabel, formatCoinsFull } from '@roomate/content';
import { moveFee, strandedTicket, type FlightDeparture, type Ticket } from '@roomate/sim';
import { Button } from '../../../ui/index.ts';
import styles from './booking.module.css';

const COPY = AIRPORT_FLIGHT_COPY;
const M = COPY.missed;
const MINUTES_PER_DAY = 1440;

export interface MissedFlightProps {
  readonly ticket: Ticket;
  /** The flight it moves to, or null when there is none yet. */
  readonly next: FlightDeparture | null;
  readonly now: number;
  readonly coinsMinor: number;
  /** What the desk said to the last try, when it said no. */
  readonly said: string | null;
  readonly onMove: () => void;
}

/** "19:20", or "09:05 tomorrow" when it is not today's. */
export function nextTime(departsAt: number, now: number): string {
  const label = clockLabel(departsAt);
  return Math.floor(departsAt / MINUTES_PER_DAY) > Math.floor(now / MINUTES_PER_DAY)
    ? `${label} ${M.tomorrow}`
    : label;
}

export function MissedFlight({
  ticket,
  next,
  now,
  coinsMinor,
  said,
  onMove,
}: MissedFlightProps): React.JSX.Element {
  const fee = moveFee(ticket, now) ?? FLIGHTS.changeFeeMinor;
  const short = coinsMinor < fee;
  return (
    <section className={styles.missed} data-testid="air-missed" aria-label={M.title}>
      <p className={styles.heading}>
        {strandedTicket(ticket, now) ? M.otherDay : M.title}: {ticket.label}
      </p>
      {next === null ? (
        <p className={styles.line} data-testid="air-missed-none">
          {M.none}
        </p>
      ) : (
        <>
          <p className={styles.line} data-testid="air-missed-next">
            {M.next} {nextTime(next.departsAt, now)}. {next.label} to {next.toName}.
          </p>
          {ticket.bagDropped ? <p className={styles.line}>{M.bag}</p> : null}
          <dl className={styles.lines}>
            <div className={styles.lineRow}>
              <dt>{M.fee}</dt>
              <dd data-testid="air-missed-fee">{formatCoinsFull(fee)}</dd>
            </div>
            <div className={styles.lineRow}>
              <dt>{M.yours}</dt>
              <dd>{formatCoinsFull(coinsMinor)}</dd>
            </div>
          </dl>
          <Button
            variant="primary"
            size="m"
            block
            disabled={short}
            onClick={onMove}
            testId="air-move"
          >
            {`${M.move}: ${formatCoinsFull(fee)}`}
          </Button>
          {short || said !== null ? (
            <p className={styles.line} role="alert" data-testid="air-move-refused">
              {short ? COPY.moveRefusal['cannot-afford'] : said}
            </p>
          ) : null}
        </>
      )}
    </section>
  );
}
