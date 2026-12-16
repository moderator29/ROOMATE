/**
 * What the screen says on the train: the line and where it is going, one
 * line about what is happening (doors, the next stop, now arriving), and
 * "Skip to stop" in the action corner.
 */

import { TRAIN_RIDE_COPY } from '@roomate/content';
import type { TrainRidePhase } from '@roomate/sim';
import { TrainFront } from '../../../ui/icons/index.ts';
import { tap } from '../../../ui/index.ts';
import promptStyles from '../../venue/prompt.module.css';
import styles from '../../airport/airport.module.css';
import ride from '../../airport/cabin/play/cabinRide.module.css';

/** The one line under the chip's head, by what is happening. */
export function rideLine(phase: TrainRidePhase, toName: string): string {
  switch (phase) {
    case 'waiting':
    case 'approach':
      return TRAIN_RIDE_COPY.waiting;
    case 'doors-open':
      return TRAIN_RIDE_COPY.doors;
    case 'boarding':
    case 'sitting':
      return TRAIN_RIDE_COPY.boarding;
    case 'doors-close':
      return TRAIN_RIDE_COPY.closing;
    case 'departing':
    case 'cruising':
      return `${TRAIN_RIDE_COPY.moving}: ${toName}`;
    case 'arriving':
      return `${TRAIN_RIDE_COPY.arriving}: ${toName}`;
    case 'doors-reopen':
    case 'rising':
    case 'alighting':
    case 'done':
      return `${TRAIN_RIDE_COPY.alight} ${toName}`;
  }
}

export function TrainRideHud({
  label,
  toName,
  phase,
  onSkip,
}: {
  readonly label: string;
  readonly toName: string;
  readonly phase: TrainRidePhase;
  /** Absent where nothing can be skipped (the films). */
  readonly onSkip?: (() => void) | undefined;
}): React.JSX.Element {
  const riding =
    phase !== 'doors-reopen' && phase !== 'rising' && phase !== 'alighting' && phase !== 'done';
  return (
    <>
      <div
        className={`${styles.chip} ${ride.chip}`}
        data-testid="train-chip"
        data-phase={phase}
        role="status"
      >
        <span className={styles.chipHead}>
          {label} to {toName}
        </span>
        <span className={styles.chipLine}>{rideLine(phase, toName)}</span>
      </div>
      {onSkip !== undefined && riding ? (
        <button
          type="button"
          className={`${promptStyles.prompt} ${ride.skip}`}
          data-testid="train-skip"
          onClick={() => {
            tap();
            onSkip();
          }}
        >
          <span className={promptStyles.icon}>
            <TrainFront size={20} strokeWidth={2.6} aria-hidden />
          </span>
          <span className={promptStyles.text}>
            <span>{TRAIN_RIDE_COPY.skip}</span>
            <span className={promptStyles.note}>{TRAIN_RIDE_COPY.skipNote}</span>
          </span>
        </button>
      ) : null}
    </>
  );
}
