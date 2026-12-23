/**
 * What the screen says at Gull Point: the place's name once, on arrival,
 * and on the halt the way home, in the action bar's prompt slot.
 */

import { useEffect, useState } from 'react';
import { COAST_LAYOUT, COAST_TRIP_COPY } from '@roomate/content';
import { PlaneTakeoff } from '../../../ui/icons/index.ts';
import { useTrip } from '../../../state/trip.ts';
import { PromptPill } from '../../venue/PromptPill.tsx';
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
        <PromptPill
          icon={<PlaneTakeoff size={22} />}
          label={COAST_TRIP_COPY.flyHome}
          note={COAST_TRIP_COPY.flyHomeNote}
          testId="coast-fly-home"
          onPress={flyHome}
        />
      ) : null}
    </>
  );
}
