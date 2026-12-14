/**
 * A flight from Riverside International, step by step, with somebody at
 * each step: Juno at check-in sells a walk-up seat and takes the bag, the
 * officer scans the pass at the security gates, and Marlo calls the groups
 * at the gate and lets you on.
 *
 * Every rule is in `packages/sim/src/flight/` and every coin moves through
 * the wallet in `state/flight.ts`; this only reads where the raccoon is
 * standing and offers the step that belongs there.
 */

import { useEffect, useMemo, useState } from 'react';
import {
  BaggageClaim,
  PlaneTakeoff,
  ScanLine,
  Ticket as TicketIcon,
} from '../../ui/icons/index.ts';
import {
  AIRPORT_FLIGHT_COPY,
  FLIGHTS,
  clockLabel,
  formatCoinsFull,
  type CabinId,
} from '@roomate/content';
import {
  boardAt,
  checkInOpen,
  departureStatus,
  groupCalledAt,
  quoteWalkUp,
  simMinute,
  type FlightDeparture,
  type SimClock,
  type Ticket,
} from '@roomate/sim';
import { Button, CoinChip, Sheet, tap } from '../../ui/index.ts';
import { useToasts } from '../../state/toasts.ts';
import { useFlight } from '../../state/flight.ts';
import { playSound } from '../../audio/bus.ts';
import promptStyles from '../venue/prompt.module.css';
import { flightSpotAt, type FlightSpot } from './flightSpots.ts';
import styles from './airport.module.css';

const COPY = AIRPORT_FLIGHT_COPY;
const POLL_MS = 125;
const CABINS: readonly CabinId[] = ['economy', 'comfort', 'business'];

export interface AirportVisitProps {
  readonly at: { readonly current: { readonly x: number; readonly z: number } };
  readonly clock: SimClock;
  readonly coinsMinor: number;
}

export function AirportVisit({ at, clock, coinsMinor }: AirportVisitProps): React.JSX.Element {
  const ticket = useFlight((s) => s.ticket);
  const toast = useToasts((s) => s.push);
  const [spot, setSpot] = useState<FlightSpot | null>(null);
  const [open, setOpen] = useState(false);
  const now = simMinute(clock);

  useEffect(() => {
    const poll = (): void => {
      const here = flightSpotAt(at.current.x, at.current.z);
      setSpot((previous) => (previous === here ? previous : here));
    };
    poll();
    const timer = window.setInterval(poll, POLL_MS);
    return () => {
      window.clearInterval(timer);
    };
  }, [at]);

  /* Walking away from the desk puts the sheet away. */
  useEffect(() => {
    if (spot !== 'desk') setOpen(false);
  }, [spot]);

  const live = ticket !== null && !ticket.boarded && ticket.departsAt > now ? ticket : null;

  const step = (
    answer: { readonly ok: boolean; readonly line: string },
    sound: Parameters<typeof playSound>[0],
  ): void => {
    if (answer.ok) playSound(sound);
    toast(answer.line, answer.ok ? 'success' : 'warning');
  };

  return (
    <>
      {ticket !== null && (live !== null || ticket.boarded) ? (
        <PassChip ticket={ticket} now={now} />
      ) : null}

      {spot === 'desk' && !open ? (
        <Prompt
          icon={<TicketIcon size={20} strokeWidth={2.6} aria-hidden />}
          label={COPY.deskTitle}
          note={COPY.staff.desk.name}
          testId="air-desk-prompt"
          onPress={() => {
            setOpen(true);
          }}
        />
      ) : null}

      {spot === 'security' ? (
        <Prompt
          icon={<ScanLine size={20} strokeWidth={2.6} aria-hidden />}
          label={COPY.scan}
          note={COPY.staff.security.name}
          testId="air-security-prompt"
          onPress={() => {
            step(useFlight.getState().clear(now), 'switchFlick');
          }}
        />
      ) : null}

      {spot === 'gate' ? (
        <Prompt
          icon={<PlaneTakeoff size={20} strokeWidth={2.6} aria-hidden />}
          label={COPY.board}
          note={
            live === null
              ? COPY.staff.gate.name
              : `${COPY.group} ${live.group}, ${clockLabel(groupCalledAt(live))}`
          }
          testId="air-gate-prompt"
          onPress={() => {
            step(useFlight.getState().board(now), 'callChime');
          }}
        />
      ) : null}

      <Sheet
        open={open}
        title={COPY.deskTitle}
        onClose={() => {
          setOpen(false);
        }}
        testId="air-desk"
      >
        <DeskBody
          now={now}
          ticket={live}
          coinsMinor={coinsMinor}
          onBuy={(departure, cabin, holdBag) => {
            step(useFlight.getState().buy(departure, cabin, holdBag, now, clock), 'till');
          }}
          onDropBag={() => {
            step(useFlight.getState().dropBag(now), 'cart');
          }}
        />
      </Sheet>
    </>
  );
}

function Prompt({
  icon,
  label,
  note,
  testId,
  onPress,
}: {
  readonly icon: React.ReactNode;
  readonly label: string;
  readonly note: string;
  readonly testId: string;
  readonly onPress: () => void;
}): React.JSX.Element {
  return (
    <button
      type="button"
      className={promptStyles.prompt}
      data-testid={testId}
      onClick={() => {
        tap();
        onPress();
      }}
    >
      <span className={promptStyles.icon}>{icon}</span>
      <span className={promptStyles.text}>
        <span>{label}</span>
        <span className={promptStyles.note}>{note}</span>
      </span>
    </button>
  );
}

/** Along the top while a pass is held: the flight, the seat, the gate and the time. */
function PassChip({
  ticket,
  now,
}: {
  readonly ticket: Ticket;
  readonly now: number;
}): React.JSX.Element {
  const state = ticket.boarded
    ? COPY.boarded
    : !ticket.cleared
      ? `${COPY.gate} ${ticket.gate}, ${COPY.boards} ${clockLabel(ticket.boardsAt)}`
      : now < groupCalledAt(ticket)
        ? `${COPY.group} ${ticket.group} at ${clockLabel(groupCalledAt(ticket))}`
        : `${COPY.group} ${ticket.group} called`;
  return (
    <div className={styles.chip} data-testid="air-pass" role="status">
      <span className={styles.chipHead}>
        {ticket.label} to {ticket.toName}
      </span>
      <span className={styles.chipLine}>
        {COPY.seat} {ticket.seat}. {state}
      </span>
    </div>
  );
}

function DeskBody({
  now,
  ticket,
  coinsMinor,
  onBuy,
  onDropBag,
}: {
  readonly now: number;
  readonly ticket: Ticket | null;
  readonly coinsMinor: number;
  readonly onBuy: (departure: FlightDeparture, cabin: CabinId, holdBag: boolean) => void;
  readonly onDropBag: () => void;
}): React.JSX.Element {
  const [holdBag, setHoldBag] = useState(true);
  /* What is checking in now, recomputed once a sim minute. */
  const open = useMemo(
    () =>
      boardAt('riverside-intl', now, FLIGHTS.scheduleSeed).filter(
        (departure) =>
          checkInOpen(departure, now) && departureStatus(departure, now) !== 'departed',
      ),
    [now],
  );

  return (
    <div className={styles.desk}>
      <div className={styles.keeper}>
        <div className={styles.who}>
          <p className={styles.name}>
            {COPY.staff.desk.name}, {COPY.staff.desk.role}
          </p>
          <p className={styles.said}>{COPY.deskHello}</p>
        </div>
        <CoinChip amountMinor={coinsMinor} testId="air-purse" />
      </div>

      {ticket !== null ? (
        <div className={styles.card} data-testid="air-ticket">
          <p className={styles.cardTitle}>
            {COPY.onTicket}: {ticket.label} to {ticket.toName}
          </p>
          <p className={styles.line}>
            {COPY.seat} {ticket.seat}. {COPY.gate} {ticket.gate}. {COPY.group} {ticket.group}.{' '}
            {COPY.boards} {clockLabel(ticket.boardsAt)}.
          </p>
          {ticket.holdBag && !ticket.bagDropped ? (
            <Button
              variant="primary"
              size="m"
              block
              icon={<BaggageClaim size={18} strokeWidth={2.6} aria-hidden />}
              onClick={onDropBag}
              testId="air-drop-bag"
            >
              {COPY.dropBag}
            </Button>
          ) : null}
          {ticket.holdBag && ticket.bagDropped ? (
            <p className={styles.line}>{COPY.bagTagged}</p>
          ) : null}
        </div>
      ) : open.length === 0 ? (
        <p className={styles.line}>{COPY.noFlights}</p>
      ) : (
        <>
          <Button
            variant="secondary"
            size="m"
            block
            icon={<BaggageClaim size={18} strokeWidth={2.6} aria-hidden />}
            onClick={() => {
              setHoldBag((had) => !had);
            }}
            testId="air-bag-toggle"
          >
            {`${COPY.holdBag}: ${holdBag ? 'yes' : 'no'}`}
          </Button>
          <ul className={styles.flights}>
            {open.map((departure) => (
              <li key={departure.flightId} className={styles.card} data-testid="air-flight">
                <p className={styles.cardTitle}>
                  {clockLabel(departure.departsAt)} {departure.toName}
                </p>
                <p className={styles.line}>
                  {departure.label}. {COPY.gate} {departure.gate}.
                </p>
                {CABINS.map((cabin) => {
                  const quote = quoteWalkUp(departure, cabin, holdBag, now);
                  if (quote === null) return null;
                  const short = quote.totalMinor > coinsMinor;
                  return (
                    <Button
                      key={cabin}
                      variant={cabin === 'economy' ? 'primary' : 'secondary'}
                      size="m"
                      block
                      disabled={short}
                      onClick={() => {
                        onBuy(departure, cabin, holdBag);
                      }}
                      testId={`air-buy-${cabin}`}
                    >
                      {`${COPY.cabin[cabin]}: ${formatCoinsFull(quote.totalMinor)}`}
                    </Button>
                  );
                })}
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
