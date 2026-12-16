/**
 * The cut between places on a holiday: a full-screen card for the length
 * of the beat while a flight lands at Gull Point or brings the player home
 * (`state/trip.ts`). Mounted by the game at all times; it draws nothing
 * unless a beat is playing.
 */

import { COAST_TRIP_COPY } from '@roomate/content';
import { PlaneLanding, PlaneTakeoff } from '../../../ui/icons/index.ts';
import { useTrip } from '../../../state/trip.ts';
import styles from './trip.module.css';

export function TripBeat(): React.JSX.Element | null {
  const beat = useTrip((s) => s.beat);
  if (beat === null) return null;
  const words = beat === 'landing' ? COAST_TRIP_COPY.landing : COAST_TRIP_COPY.home;
  return (
    <div className={styles.beat} role="status" data-testid={`trip-beat-${beat}`}>
      <div className={styles.beatStack}>
        <span className={styles.beatIcon}>
          {beat === 'landing' ? <PlaneLanding /> : <PlaneTakeoff />}
        </span>
        <span className={styles.beatPlace}>{words.place}</span>
        <span className={styles.beatLine}>{words.line}</span>
      </div>
    </div>
  );
}
