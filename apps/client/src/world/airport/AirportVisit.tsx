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

import { useEffect, useState } from 'react';
import { PlaneTakeoff, ScanLine, Ticket as TicketIcon } from '../../ui/icons/index.ts';
import { AIRPORT_FLIGHT_COPY, AIRPORT_GATES, clockLabel } from '@roomate/content';
import { groupCalledAt, moveFee, simMinute, type SimClock, type Ticket } from '@roomate/sim';
import { Sheet } from '../../ui/index.ts';
import { useToasts } from '../../state/toasts.ts';
import { useFlight } from '../../state/flight.ts';
import { playSound } from '../../audio/bus.ts';
import { PromptPill } from '../venue/PromptPill.tsx';
import { flightSpotAt, gateOf, type FlightSpot } from './flightSpots.ts';
import { passLine } from './passLine.ts';
import { BookingBody } from './desk/BookingBody.tsx';
import styles from './airport.module.css';

const COPY = AIRPORT_FLIGHT_COPY;
const POLL_MS = 125;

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
  const atGate = gateOf(spot);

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

  /* Missed is missed until the desk moves it or he buys another. */
  const missed = ticket !== null && moveFee(ticket, now) !== null ? ticket : null;

  const step = (
    answer: { readonly ok: boolean; readonly line: string },
    sound: Parameters<typeof playSound>[0],
  ): void => {
    if (answer.ok) playSound(sound);
    toast(answer.line, answer.ok ? 'success' : 'warning');
  };

  return (
    <>
      {/* The open desk shows the whole pass, so the chip steps aside for it. */}
      {ticket !== null && !open && (live !== null || missed !== null || ticket.boarded) ? (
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

      {atGate !== null ? (
        <Prompt
          icon={<PlaneTakeoff size={20} strokeWidth={2.6} aria-hidden />}
          label={`${COPY.board}, ${COPY.gate} ${atGate}`}
          note={
            live === null || live.gate !== atGate
              ? (AIRPORT_GATES.find((g) => g.gate === atGate)?.agent ?? COPY.staff.gate.name)
              : `${COPY.group} ${live.group}, ${clockLabel(groupCalledAt(live))}`
          }
          testId="air-gate-prompt"
          onPress={() => {
            step(useFlight.getState().board(now, atGate), 'callChime');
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
        <BookingBody
          now={now}
          ticket={live}
          missed={missed}
          coinsMinor={coinsMinor}
          onBuy={(departure, cabin, holdBag, seat) => {
            const answer = useFlight.getState().buy(departure, cabin, holdBag, seat, now, clock);
            /* A refusal stays on the sheet with its retry; only a sale is announced. */
            if (answer.ok) step(answer, 'till');
            return answer;
          }}
          onMove={() => {
            const answer = useFlight.getState().move(now, clock);
            if (answer.ok) step(answer, 'till');
            return answer;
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
  return <PromptPill icon={icon} label={label} note={note} testId={testId} onPress={onPress} />;
}

/** Along the top while a pass is held: the flight, the seat, the gate and the time. */
function PassChip({
  ticket,
  now,
}: {
  readonly ticket: Ticket;
  readonly now: number;
}): React.JSX.Element {
  return (
    <div className={styles.chip} data-testid="air-pass" role="status">
      <span className={styles.chipHead}>
        {ticket.label} to {ticket.toName}
      </span>
      <span className={styles.chipLine}>
        {COPY.seat} {ticket.seat}. {passLine(ticket, now)}
      </span>
    </div>
  );
}
