/**
 * The alert card, bottom right on the board: `Rent Due Soon!`, how long is
 * left, and a gold View button that opens the quest sheet.
 *
 * **Stand-in.** Agent A1 owns `apps/client/src/ui`; when an `AlertCard` lands
 * there with these props, delete this file and change the import.
 */

import { useState } from 'react';
import { CalendarClock } from 'lucide-react';
import { ECONOMY, ECONOMY_COPY, QUEST_COPY, formatCoinsFull } from '@roomate/content';
import { Button } from '../ui/Button.tsx';
import { cx } from '../ui/cx.ts';
import { Sheet } from './Sheet.tsx';
import { useGameStore } from '../game/store.ts';
import styles from './hud.module.css';

export function AlertCard(): React.JSX.Element | null {
  const days = useGameStore((s) => s.daysUntilRent);
  const balance = useGameStore((s) => s.household.balance);
  const [open, setOpen] = useState(false);

  if (days > QUEST_COPY.rentAlertDays) return null;
  const left = days === 0 ? 'Today' : days === 1 ? '1 Day Left' : `${days} Days Left`;
  const short = Math.max(0, ECONOMY.rentAmount - balance);

  return (
    <>
      <div className={cx(styles.card, styles.alertCard)} data-testid="alert-card">
        <span className={styles.alertIcon}>
          <CalendarClock size={22} aria-hidden />
        </span>
        <div>
          <h3 className={styles.cardTitle}>{QUEST_COPY.rentAlertTitle}</h3>
          <p className={styles.cardLine}>{left}</p>
          <div className={styles.alertAction}>
            <Button
              size="s"
              onClick={() => {
                setOpen(true);
              }}
              testId="alert-view"
            >
              {QUEST_COPY.rentAlertAction}
            </Button>
          </div>
        </div>
      </div>

      <Sheet
        open={open}
        title={QUEST_COPY.rentAlertTitle}
        line={ECONOMY_COPY.rentDue}
        onClose={() => {
          setOpen(false);
        }}
        testId="rent-sheet"
      >
        <p className={styles.sheetLine}>
          Rent is {formatCoinsFull(ECONOMY.rentAmount)} Coins. The jar holds{' '}
          {formatCoinsFull(balance)}.
        </p>
        <p className={styles.sheetLine}>
          {short > 0
            ? `Still ${formatCoinsFull(short)} Coins short. Do a chore, skip a takeaway.`
            : 'Covered. Relax.'}
        </p>
      </Sheet>
    </>
  );
}
