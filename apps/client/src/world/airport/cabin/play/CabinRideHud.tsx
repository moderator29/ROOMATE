/**
 * What the screen says in the air: the flight and the seat under the top
 * bar, and "Skip to landing" in the action corner.
 */

import { CABIN_RIDE_COPY } from '@roomate/content';
import type { Ticket } from '@roomate/sim';
import { PlaneLanding } from '../../../../ui/icons/index.ts';
import { tap } from '../../../../ui/index.ts';
import { useCabinRide } from '../../../../state/cabinRide.ts';
import promptStyles from '../../../venue/prompt.module.css';
import styles from '../../airport.module.css';
import ride from './cabinRide.module.css';

export function CabinRideHud({ ticket }: { readonly ticket: Ticket }): React.JSX.Element | null {
  const land = useCabinRide((s) => s.land);
  const phase = useCabinRide((s) => s.phase);
  if (phase === 'landed') return null;
  return (
    <>
      <div className={`${styles.chip} ${ride.chip}`} data-testid="cabin-chip" role="status">
        <span className={styles.chipHead}>
          {ticket.label} to {ticket.toName}
        </span>
        <span className={styles.chipLine}>
          {CABIN_RIDE_COPY.seat} {ticket.seat}. {CABIN_RIDE_COPY.cruising}
        </span>
      </div>
      <button
        type="button"
        className={`${promptStyles.prompt} ${ride.skip}`}
        data-testid="cabin-skip"
        onClick={() => {
          tap();
          land();
        }}
      >
        <span className={promptStyles.icon}>
          <PlaneLanding size={20} strokeWidth={2.6} aria-hidden />
        </span>
        <span className={promptStyles.text}>
          <span>{CABIN_RIDE_COPY.skip}</span>
          <span className={promptStyles.note}>{CABIN_RIDE_COPY.skipNote}</span>
        </span>
      </button>
    </>
  );
}
