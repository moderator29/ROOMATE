/**
 * The rent alert, bottom right on the board, wired to the household.
 *
 * The card is the shared one in `apps/client/src/ui`; this knows when rent is
 * close enough to shout about and what the View button opens.
 */

import { useState } from 'react';
import { CalendarClock } from '../ui/icons/index.ts';
import { ECONOMY_COPY, QUEST_COPY, formatCoins, formatCoinsFull, t } from '@roomate/content';
import { AlertCard as AlertCardView, Button, Sheet } from '../ui/index.ts';
import { useGameStore } from '../game/store.ts';
import type { GameApi } from '../game/types.ts';
import { useProfile } from '../state/profile.ts';
import styles from './hud.module.css';

export interface AlertCardProps {
  readonly game: GameApi;
}

export function AlertCard({ game }: AlertCardProps): React.JSX.Element | null {
  const days = useGameStore((s) => s.daysUntilRent);
  const balance = useGameStore((s) => s.household.balance);
  const rentMinor = useGameStore((s) => s.household.rentMinor);
  const purseMinor = useProfile((s) => s.coinsMinor);
  const [open, setOpen] = useState(false);

  if (days > QUEST_COPY.rentAlertDays) return null;

  const countdown = days === 0 ? 'Today' : days === 1 ? '1 day left' : `${days} days left`;
  const short = Math.max(0, rentMinor - balance);
  /* City money reaches the rent from here (SYS-114): as much as the purse holds, up to the gap. */
  const payable = Math.min(short, Math.max(0, purseMinor));

  return (
    <>
      <AlertCardView
        title={QUEST_COPY.rentAlertTitle}
        countdown={countdown}
        actionLabel={QUEST_COPY.rentAlertAction}
        icon={<CalendarClock size={22} aria-hidden />}
        onAction={() => {
          setOpen(true);
        }}
        testId="alert-card"
      />

      <Sheet
        open={open}
        title={QUEST_COPY.rentAlertTitle}
        onClose={() => {
          setOpen(false);
        }}
        testId="rent-sheet"
      >
        <p className={styles.sheetLine}>{ECONOMY_COPY.rentDue}</p>
        <p className={styles.sheetLine}>
          Rent is {formatCoinsFull(rentMinor)} Coins. The jar holds {formatCoinsFull(balance)}.
        </p>
        <p className={styles.sheetLine}>
          {short > 0
            ? `Still ${formatCoinsFull(short)} Coins short. Take a freelance gig.`
            : 'Covered. Relax.'}
        </p>
        {payable > 0 ? (
          <Button
            block
            onClick={() => {
              game.payIn(payable);
            }}
            testId="rent-pay-in"
          >
            {t('rent.payIn', { amount: formatCoins(payable) })}
          </Button>
        ) : null}
      </Sheet>
    </>
  );
}
