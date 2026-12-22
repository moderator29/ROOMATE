/**
 * The hour, and the rent when it is near. The day it has news, one line
 * hangs under the hour for a moment and folds back into it; the date's mark
 * stays in the sky's place, and pressing the hour opens what is owed.
 */

import { useState } from 'react';
import {
  ECONOMY_COPY,
  QUEST_COPY,
  formatCoins,
  formatCoinsFull,
  formatNumber,
  t,
} from '@roomate/content';
import { Button, Sheet } from '../ui/index.ts';
import { Unfold } from '../ui/Unfold.tsx';
import { useGameStore } from '../game/store.ts';
import type { GameApi } from '../game/types.ts';
import { useWorldLoad } from '../perf/worldLoad.ts';
import { useProfile } from '../state/profile.ts';
import { ClockPill } from './ClockPill.tsx';
import { useNewsOpen } from './useNewsOpen.ts';
import styles from './hud.module.css';

/** How long the line hangs before it folds into the hour. */
const NOTICE_MS = 3000;

export interface HourAndRentProps {
  readonly game: GameApi;
}

export function HourAndRent({ game }: HourAndRentProps): React.JSX.Element {
  const days = useGameStore((s) => s.daysUntilRent);
  const balance = useGameStore((s) => s.household.balance);
  const rentMinor = useGameStore((s) => s.household.rentMinor);
  const purseMinor = useProfile((s) => s.coinsMinor);
  const [open, setOpen] = useState(false);

  const near = days <= QUEST_COPY.rentAlertDays;
  const inSight = useWorldLoad((s) => s.stage === 'ready' && !s.curtainUp);
  /* News once a day, and only where it can be read. */
  const [told] = useNewsOpen(near && inSight ? `rent:${String(days)}` : null, NOTICE_MS);

  if (!near) return <ClockPill />;

  const label =
    days <= 0
      ? t('rent.due.today')
      : days === 1
        ? t('rent.due.tomorrow')
        : t('rent.due.days', { days: formatNumber(days) });
  const short = Math.max(0, rentMinor - balance);
  /* City money reaches the rent from here (SYS-114): as much as the purse holds, up to the gap. */
  const payable = Math.min(short, Math.max(0, purseMinor));

  return (
    <>
      <ClockPill
        due={{
          label,
          onOpen: () => {
            setOpen(true);
          },
        }}
      />
      <Unfold open={told} from="above" className={styles.notice} testId="rent-notice">
        <p role="status">{label}</p>
      </Unfold>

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
