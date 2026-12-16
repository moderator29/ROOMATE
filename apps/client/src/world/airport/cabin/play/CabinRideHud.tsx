/**
 * What the screen says on the flight: the flight and the seat under the
 * top bar with a line for the moment (`FLIGHT_RIDE_COPY`), and in the
 * action corner "Skip to landing" in the air, "Off the plane" once down.
 */

import { CABIN_RIDE_COPY, FLIGHT_RIDE_COPY } from '@roomate/content';
import { flightRideAt, type FlightRidePhase, type Ticket } from '@roomate/sim';
import { PlaneLanding } from '../../../../ui/icons/index.ts';
import { tap } from '../../../../ui/index.ts';
import { cabinSeatOf, useCabinRide } from '../../../../state/cabinRide.ts';
import promptStyles from '../../../venue/prompt.module.css';
import styles from '../../airport.module.css';
import ride from './cabinRide.module.css';

/** The chip's line for each moment of the flight. */
export function flightLine(phase: FlightRidePhase): string {
  switch (phase) {
    case 'boarding':
    case 'sitting':
      return FLIGHT_RIDE_COPY.boarding;
    case 'belting':
      return FLIGHT_RIDE_COPY.belting;
    case 'taxi':
      return FLIGHT_RIDE_COPY.taxi;
    case 'takeoff':
    case 'climb':
      return FLIGHT_RIDE_COPY.takeoff;
    case 'cruise':
      return FLIGHT_RIDE_COPY.cruise;
    case 'descent':
      return FLIGHT_RIDE_COPY.descent;
    case 'landing':
    case 'taxi-in':
      return FLIGHT_RIDE_COPY.landing;
    case 'unbelting':
    case 'rising':
      return FLIGHT_RIDE_COPY.gate;
    case 'leaving':
    case 'done':
      return FLIGHT_RIDE_COPY.leaving;
  }
}

/** Phases after the wheels are down: the skip takes him off the plane. */
const DOWN: ReadonlySet<FlightRidePhase> = new Set([
  'landing',
  'taxi-in',
  'unbelting',
  'rising',
  'leaving',
  'done',
]);

export function CabinRideHud({ ticket }: { readonly ticket: Ticket }): React.JSX.Element | null {
  const skip = useCabinRide((s) => s.skip);
  const landed = useCabinRide((s) => s.phase === 'landed');
  const phase = useCabinRide((s) => {
    const { row, seat } = cabinSeatOf(ticket);
    return flightRideAt(s.seconds, row, seat).phase;
  });
  if (landed) return null;
  const down = DOWN.has(phase);
  return (
    <>
      <div
        className={`${styles.chip} ${ride.chip}`}
        data-testid="cabin-chip"
        data-phase={phase}
        role="status"
      >
        <span className={styles.chipHead}>
          {ticket.label} to {ticket.toName}
        </span>
        <span className={styles.chipLine}>
          {CABIN_RIDE_COPY.seat} {ticket.seat}. {flightLine(phase)}
        </span>
      </div>
      <button
        type="button"
        className={`${promptStyles.prompt} ${ride.skip}`}
        data-testid="cabin-skip"
        onClick={() => {
          tap();
          skip();
        }}
      >
        <span className={promptStyles.icon}>
          <PlaneLanding size={20} strokeWidth={2.6} aria-hidden />
        </span>
        <span className={promptStyles.text}>
          <span>{down ? CABIN_RIDE_COPY.off : CABIN_RIDE_COPY.skip}</span>
          <span className={promptStyles.note}>
            {down ? CABIN_RIDE_COPY.offNote : CABIN_RIDE_COPY.skipNote}
          </span>
        </span>
      </button>
    </>
  );
}
