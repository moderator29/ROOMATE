import { useEffect } from 'react';
import { coins } from '@roomate/content';
import { DayRecap } from '../screens/parts/DayRecap.tsx';
import { reading, summariseDay, useDayRecap } from '../state/dayRecap.ts';
import { useGameStore } from '../game/store.ts';
import styles from './DevRecap.module.css';

/**
 * The day recap on its own, for development and for the screenshot pass.
 *
 * Reachable only on `?recap` in a dev build: a sim day is thirty-six real
 * minutes, so waiting for one to turn is not a way to look at the screen.
 * The figures go through the same `summariseDay` the live watcher uses, with
 * one made-up pair of readings standing in for the two the sim would take.
 */
export function DevRecap(): React.JSX.Element {
  const record = useDayRecap((s) => s.record);

  useEffect(() => {
    const state = useGameStore.getState();
    const began = reading(state);
    record(
      summariseDay({
        began: { ...began, day: 3, choresDone: 4, balance: coins(430), rentPaidThroughDay: 0 },
        now: { day: 4, choresDone: 7, balance: coins(905), rentPaidThroughDay: 0 },
        cleanliness: 71,
        needs: { hunger: 48, energy: 62, hygiene: 55, social: 31, sanity: 74 },
        daysUntilRent: 3,
        mates: [
          { id: 'boss', name: 'The Boss', doing: 'Tidying' },
          { id: 'billpayer', name: 'The Bill-Payer', doing: 'Working' },
          { id: 'freeloader', name: 'The Freeloader', doing: 'Asleep' },
        ],
      }),
    );
  }, [record]);

  return (
    <div className={styles.stage}>
      <DayRecap
        onLeave={() => {
          window.location.hash = '';
        }}
      />
    </div>
  );
}
