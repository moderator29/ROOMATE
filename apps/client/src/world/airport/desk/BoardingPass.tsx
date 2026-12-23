/**
 * The boarding pass: where you go, which gate, which seat, and when your
 * group is called. The desk hands it over after a purchase, and Papers
 * shows the same card while the flight is still to come.
 *
 * It reads the ticket and decides nothing: every time on it comes from
 * the simulation's own ticket and `groupCalledAt`.
 */

import { Plane } from '../../../ui/icons/index.ts';
import { AIRPORT_FLIGHT_COPY, clockLabel } from '@roomate/content';
import { groupCalledAt, type Ticket } from '@roomate/sim';
import { Badge } from '../../../ui/index.ts';
import { barsFor } from './passBars.ts';
import { boardsWord } from '../passLine.ts';
import styles from './boardingPass.module.css';

const COPY = AIRPORT_FLIGHT_COPY;

export interface BoardingPassProps {
  readonly ticket: Ticket;
  /** The minute it is read at, so a pass for the next day says so. */
  readonly now: number;
  readonly testId?: string;
}

export function BoardingPass({ ticket, now, testId }: BoardingPassProps): React.JSX.Element {
  const called = clockLabel(groupCalledAt(ticket));
  return (
    <article className={styles.pass} data-testid={testId} aria-label={COPY.pass.title}>
      <header className={styles.head}>
        <span className={styles.kicker}>{COPY.pass.title}</span>
        <Badge tone="quiet" label={COPY.cabin[ticket.cabin]}>
          {COPY.cabin[ticket.cabin]}
        </Badge>
      </header>

      <p className={styles.route}>
        <span>{COPY.pass.from}</span>
        <Plane size={18} strokeWidth={2.6} aria-hidden className={styles.plane} />
        <span className={styles.to}>{ticket.toName}</span>
      </p>

      <dl className={styles.facts}>
        <div className={styles.fact}>
          <dt>{COPY.gate}</dt>
          <dd className={styles.big}>{ticket.gate}</dd>
        </div>
        <div className={styles.fact}>
          <dt>{COPY.seat}</dt>
          <dd className={styles.big}>{ticket.seat}</dd>
        </div>
        <div className={styles.fact}>
          <dt>{COPY.group}</dt>
          <dd className={styles.big}>{ticket.group}</dd>
        </div>
        <div className={styles.fact}>
          <dt>{boardsWord(ticket, now)}</dt>
          <dd className={styles.big}>{called}</dd>
        </div>
      </dl>

      <footer className={styles.foot}>
        <span className={styles.code}>
          {ticket.label} · {COPY.pass.code} {ticket.code}
        </span>
        <span className={styles.bars} aria-hidden="true">
          {barsFor(ticket.code).map((width, i) => (
            <span key={i} className={styles.bar} style={{ width: `${width}px` }} />
          ))}
        </span>
      </footer>
    </article>
  );
}
