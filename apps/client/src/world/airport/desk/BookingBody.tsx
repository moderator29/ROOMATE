/**
 * What Juno's desk shows, in three short steps that each fit a phone held
 * sideways: pick a flight, pick the fare (cabin, hold bag, seat), and,
 * if you want one, pick the seat off the map. Holding a ticket, the desk
 * shows your boarding pass and takes the bag.
 *
 * Every price is the simulation's quote and every refusal is its reason.
 * A purchase shows only once the Jar has taken the money: `onBuy` answers,
 * and a refusal stays on the sheet with a retry rather than vanishing in a
 * toast.
 */

import { useMemo, useState } from 'react';
import { ArrowLeft, Armchair, BaggageClaim, PlaneTakeoff } from '../../../ui/icons/index.ts';
import {
  AIRPORT_FLIGHT_COPY,
  FLIGHTS,
  clockLabel,
  formatCoinsFull,
  t,
  type CabinId,
} from '@roomate/content';
import {
  checkInOpen,
  deskDepartures,
  departureStatus,
  nextFlightFor,
  quoteWalkUp,
  type FlightDeparture,
  type Ticket,
} from '@roomate/sim';
import {
  Button,
  CoinChip,
  EmptyState,
  FailureState,
  SegmentedControl,
  Toggle,
  tap,
} from '../../../ui/index.ts';
import { BoardingPass } from './BoardingPass.tsx';
import { MissedFlight } from './MissedFlight.tsx';
import { SeatMap } from './SeatMap.tsx';
import styles from './booking.module.css';

const COPY = AIRPORT_FLIGHT_COPY;
const B = COPY.booking;
const CABINS: readonly CabinId[] = ['economy', 'comfort', 'business'];

export interface FlightAnswer {
  readonly ok: boolean;
  readonly line: string;
}

export interface BookingBodyProps {
  readonly now: number;
  readonly ticket: Ticket | null;
  /** The ticket of a flight he missed, still good for a move to the next. */
  readonly missed: Ticket | null;
  readonly coinsMinor: number;
  readonly onMove: () => FlightAnswer;
  readonly onBuy: (
    departure: FlightDeparture,
    cabin: CabinId,
    holdBag: boolean,
    seat: string | null,
  ) => FlightAnswer;
  readonly onDropBag: () => void;
}

type Step = 'flights' | 'fare' | 'seat';

export function BookingBody({
  now,
  ticket,
  missed,
  coinsMinor,
  onMove,
  onBuy,
  onDropBag,
}: BookingBodyProps): React.JSX.Element {
  const [step, setStep] = useState<Step>('flights');
  const [flightId, setFlightId] = useState<string | null>(null);
  const [cabin, setCabin] = useState<CabinId>('economy');
  const [holdBag, setHoldBag] = useState(true);
  const [seat, setSeat] = useState<string | null>(null);
  const [failure, setFailure] = useState<string | null>(null);
  const [moveSaid, setMoveSaid] = useState<string | null>(null);

  /* Today's board from here: what is checking in now, and when the next one opens. */
  /* Only flights that land somewhere he can be are on sale (`soldAtDesk`). */
  const board = useMemo(() => deskDepartures(now, FLIGHTS.scheduleSeed), [now]);
  const open = useMemo(
    () => board.filter((d) => checkInOpen(d, now) && departureStatus(d, now) !== 'departed'),
    [board, now],
  );
  const nextOpens = useMemo(() => {
    const later = board
      .map((d) => d.departsAt - FLIGHTS.checkInOpensSimMinutes)
      .filter((opens) => opens > now);
    return later.length === 0 ? null : Math.min(...later);
  }, [board, now]);

  const chosen = open.find((d) => d.flightId === flightId) ?? null;
  const at = step !== 'flights' && chosen === null ? 'flights' : step;

  const keeper = (
    <div className={styles.keeper}>
      <div className={styles.who}>
        <p className={styles.name}>
          {COPY.staff.desk.name}, {COPY.staff.desk.role}
        </p>
        <p className={styles.said}>{COPY.deskHello}</p>
      </div>
      <CoinChip amountMinor={coinsMinor} label={t('money.purse.yours')} testId="air-purse" />
    </div>
  );

  const missedCard =
    missed === null ? null : (
      <MissedFlight
        ticket={missed}
        next={nextFlightFor(missed, now, FLIGHTS.scheduleSeed)}
        now={now}
        coinsMinor={coinsMinor}
        said={moveSaid}
        onMove={() => {
          const answer = onMove();
          setMoveSaid(answer.ok ? null : answer.line);
        }}
      />
    );

  /* The gate has shut and the flight has not gone: nothing to sell him, only the move. */
  if (missedCard !== null && ticket !== null) {
    return (
      <div className={styles.desk}>
        {keeper}
        {missedCard}
      </div>
    );
  }

  if (ticket !== null) {
    return (
      <div className={styles.desk}>
        <BoardingPass ticket={ticket} now={now} testId="air-ticket" />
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
    );
  }

  const buy = (): void => {
    if (chosen === null) return;
    const answer = onBuy(chosen, cabin, holdBag, seat);
    setFailure(answer.ok ? null : answer.line);
  };

  if (failure !== null) {
    return (
      <div className={styles.desk}>
        <FailureState
          title={B.failedTitle}
          line={failure}
          onRetry={chosen === null ? undefined : buy}
          retryLabel={B.retry}
          escape={
            <Button
              variant="secondary"
              size="m"
              onClick={() => {
                setFailure(null);
                setSeat(null);
                setStep('flights');
              }}
              testId="air-other-flight"
            >
              {B.otherFlight}
            </Button>
          }
          testId="air-failed"
        />
      </div>
    );
  }

  if (open.length === 0) {
    return (
      <div className={styles.desk}>
        {keeper}
        {missedCard}
        <EmptyState
          icon={<PlaneTakeoff size={40} strokeWidth={2} />}
          title={B.emptyTitle}
          line={nextOpens === null ? B.emptyNone : `${B.emptyNext} ${clockLabel(nextOpens)}.`}
          testId="air-no-flights"
        />
      </div>
    );
  }

  if (at === 'flights' || chosen === null) {
    return (
      <div className={styles.desk}>
        {keeper}
        {missedCard}
        <p className={styles.heading}>{B.pickFlight}</p>
        <ul className={styles.flights}>
          {open.map((departure) => {
            const from = quoteWalkUp(departure, 'economy', false, now);
            return (
              <li key={departure.flightId}>
                <button
                  type="button"
                  className={styles.flight}
                  data-testid="air-flight"
                  onClick={() => {
                    tap();
                    setFlightId(departure.flightId);
                    setCabin('economy');
                    setSeat(null);
                    setStep('fare');
                  }}
                >
                  <span className={styles.time}>{clockLabel(departure.departsAt)}</span>
                  <span className={styles.where}>
                    <span className={styles.to}>{departure.toName}</span>
                    <span className={styles.line}>
                      {departure.label} · {COPY.gate} {departure.gate}
                    </span>
                  </span>
                  {from === null ? null : (
                    <span className={styles.from}>
                      <span className={styles.line}>{B.from}</span>
                      <span>{formatCoinsFull(from.totalMinor)}</span>
                    </span>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    );
  }

  const back = (
    <Button
      variant="ghost"
      size="s"
      icon={<ArrowLeft size={18} strokeWidth={2.6} aria-hidden />}
      onClick={() => {
        setStep(at === 'seat' ? 'fare' : 'flights');
      }}
      testId="air-back"
    >
      {at === 'seat' ? COPY.cabin[cabin] : B.flights}
    </Button>
  );

  if (at === 'seat') {
    return (
      <div className={styles.desk}>
        <div className={styles.bar}>
          {back}
          <p className={styles.heading}>{B.seatTitle}</p>
        </div>
        <SeatMap
          flightId={chosen.flightId}
          cabin={cabin}
          chosen={seat}
          onChoose={(picked) => {
            setSeat(picked);
          }}
        />
        <div className={styles.pair}>
          <Button
            variant="secondary"
            size="m"
            onClick={() => {
              setSeat(null);
              setStep('fare');
            }}
            testId="air-seat-any"
          >
            {B.seatAny}
          </Button>
          <Button
            variant="primary"
            size="m"
            disabled={seat === null}
            onClick={() => {
              setStep('fare');
            }}
            testId="air-seat-done"
          >
            {B.seatDone}
          </Button>
        </div>
      </div>
    );
  }

  const quote = quoteWalkUp(chosen, cabin, holdBag, now, seat !== null);
  const short = quote === null ? 0 : quote.totalMinor - coinsMinor;

  return (
    <div className={styles.desk}>
      <div className={styles.bar}>
        {back}
        <p className={styles.heading}>
          {clockLabel(chosen.departsAt)} {chosen.toName}
        </p>
      </div>
      <SegmentedControl<CabinId>
        label={B.cabin}
        block
        value={cabin}
        options={CABINS.map((id) => ({
          id,
          label: COPY.cabin[id],
          disabled: quoteWalkUp(chosen, id, false, now) === null,
        }))}
        onChange={(id) => {
          setCabin(id);
          setSeat(null);
        }}
        testId="air-cabin"
      />
      <Toggle
        label={COPY.holdBag}
        checked={holdBag}
        onChange={setHoldBag}
        testId="air-bag-toggle"
      />
      <button
        type="button"
        className={styles.seatRow}
        data-testid="air-seat-pick"
        onClick={() => {
          tap();
          setStep('seat');
        }}
      >
        <Armchair size={20} strokeWidth={2.4} aria-hidden />
        <span className={styles.where}>
          <span>{seat === null ? B.seatAny : `${B.seatChosen} ${seat}`}</span>
          <span className={styles.line}>
            {seat === null ? B.seatAnyNote : formatCoinsFull(FLIGHTS.seatChoiceMinor)}
          </span>
        </span>
        <span className={styles.action}>{B.seatPick}</span>
      </button>
      {quote === null ? null : (
        <dl className={styles.lines} data-testid="air-quote">
          {quote.lines.map((line) => (
            <div key={line.id} className={styles.lineRow}>
              <dt>{B.lines[line.id]}</dt>
              <dd>{formatCoinsFull(line.amountMinor)}</dd>
            </div>
          ))}
        </dl>
      )}
      {/* The total and the key stay on the sheet's floor, so a short screen never hides them. */}
      <div className={styles.buyBar}>
        {quote === null ? null : (
          <p className={styles.totalLine}>
            <span>{COPY.total}</span>
            <span>{formatCoinsFull(quote.totalMinor)}</span>
          </p>
        )}
        <Button
          variant="primary"
          size="m"
          block
          disabled={quote === null || short > 0}
          onClick={buy}
          testId={`air-buy-${cabin}`}
        >
          {short > 0 ? `${B.short} ${formatCoinsFull(short)}` : COPY.buy}
        </Button>
      </div>
    </div>
  );
}
