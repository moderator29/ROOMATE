/**
 * What the screen says at Gull Point: the place's name once, on arrival,
 * and on the halt the way home, in the action bar's prompt slot.
 */

import { useEffect, useState } from 'react';
import { COAST_LAYOUT, COAST_TRIP_COPY } from '@roomate/content';
import { PlaneTakeoff } from '../../../ui/icons/index.ts';
import { tap } from '../../../ui/index.ts';
import { useTrip } from '../../../state/trip.ts';
import promptStyles from '../../venue/prompt.module.css';
import styles from './trip.module.css';

const P = COAST_LAYOUT.platform;
const POLL_MS = 150;

/** On the halt's deck, where the tram to the airport stops. */
function onHalt(x: number, z: number): boolean {
  return x >= P.fromX && x <= P.toX && z >= P.edgeZ && z <= P.backZ;
}

export function CoastTripHud({
  at,
}: {
  readonly at: { readonly current: { readonly x: number; readonly z: number } };
}): React.JSX.Element {
  const flyHome = useTrip((s) => s.flyHome);
  const [halt, setHalt] = useState(true);
  useEffect(() => {
    const timer = window.setInterval(() => {
      const here = onHalt(at.current.x, at.current.z);
      setHalt((was) => (was === here ? was : here));
    }, POLL_MS);
    return () => {
      window.clearInterval(timer);
    };
  }, [at]);
  return (
    <>
      <div className={styles.title} data-testid="coast-title">
        <div className={styles.titlePanel}>
          <span className={styles.titleName}>{COAST_TRIP_COPY.title.place}</span>
          <span className={styles.titleLine}>{COAST_TRIP_COPY.title.line}</span>
        </div>
      </div>
      {halt ? (
        <button
          type="button"
          className={`${promptStyles.prompt} ${styles.flyHome}`}
          data-testid="coast-fly-home"
          onClick={() => {
            tap();
            flyHome();
          }}
        >
          <span className={promptStyles.icon}>
            <PlaneTakeoff size={22} />
          </span>
          <span className={promptStyles.text}>
            <span>{COAST_TRIP_COPY.flyHome}</span>
            <span className={promptStyles.note}>{COAST_TRIP_COPY.flyHomeNote}</span>
          </span>
        </button>
      ) : null}
    </>
  );
}
