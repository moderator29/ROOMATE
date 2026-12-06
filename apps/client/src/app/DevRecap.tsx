import { useEffect } from 'react';
import { coins, ECONOMY } from '@roomate/content';
import { DayRecap } from '../screens/parts/DayRecap.tsx';
import { reading, summariseDay, useDayRecap, type DaySummary } from '../state/dayRecap.ts';
import { useGameStore } from '../game/store.ts';
import styles from './DevRecap.module.css';

const MATES = [
  { id: 'boss', name: 'The Boss', doing: 'Tidying' },
  { id: 'billpayer', name: 'The Bill-Payer', doing: 'Working' },
  { id: 'freeloader', name: 'The Freeloader', doing: 'Asleep' },
];

/** One day's worth of made-up readings, run through the real summariser. */
function buildDay(day: number, began: ReturnType<typeof reading>): DaySummary {
  const chores = 3 + (day % 4);
  const earned = coins(200 + day * 45);
  const rentDay = day % ECONOMY.rentEveryDays === 0;
  return summariseDay({
    began: { ...began, day: day - 1, choresDone: 0, balance: coins(430), rentPaidThroughDay: 0 },
    now: {
      day,
      choresDone: chores,
      balance: coins(430) + earned,
      rentPaidThroughDay: rentDay ? day : 0,
    },
    cleanliness: 55 + ((day * 7) % 40),
    needs: { hunger: 48, energy: 62, hygiene: 55, social: 31 + day, sanity: 74 },
    daysUntilRent: ECONOMY.rentEveryDays - (day % ECONOMY.rentEveryDays),
    mates: MATES,
    ledger: [
      { minute: 7 * 60 + 40, label: 'A chore, done', kind: 'chore', amount: coins(45) },
      {
        minute: 11 * 60 + 15,
        label: 'Something that happened',
        kind: 'event',
        amount: coins(-120),
      },
      { minute: 14 * 60, label: 'A chore, done', kind: 'chore', amount: coins(45) },
      {
        minute: 18 * 60 + 30,
        label: 'Somebody in the flat',
        kind: 'household',
        amount: coins(60),
      },
    ],
  });
}

export interface DevRecapProps {
  /** `week` fills a whole lease, so the report card can be reached. */
  readonly mode?: string | undefined;
}

/**
 * The day recap on its own, for development and for the screenshot pass.
 *
 * Reachable only on `?recap` in a dev build: a sim day is thirty-six real
 * minutes, so waiting for one to turn is not a way to look at the screen.
 * The figures go through the same `summariseDay` the live watcher uses, with
 * made-up readings standing in for the pairs the sim would take.
 */
export function DevRecap({ mode }: DevRecapProps): React.JSX.Element {
  const record = useDayRecap((s) => s.record);

  useEffect(() => {
    const began = reading(useGameStore.getState());
    if (mode === 'week') {
      // The summary reports the day that just ended, so finish on the rent day.
      for (let day = 2; day <= ECONOMY.rentEveryDays + 1; day += 1) record(buildDay(day, began));
      return;
    }
    record(buildDay(4, began));
  }, [mode, record]);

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
