/**
 * The slip after a shift that was played, drawn over the place it was worked:
 * the stamp comes down, the wage runs up, and the rank says what the next
 * one is worth. The stamp is how it went; the wage never is.
 *
 * Every figure is the simulation's.
 */

import { useEffect, useState } from 'react';
import {
  GAME_KIT_COPY,
  formatCoinsFull,
  formatNumber,
  formatPercent,
  shiftById,
  tw,
  type PlayedFor,
} from '@roomate/content';
import { standingAt, wageAt } from '@roomate/sim';
import { playMoment } from '../../audio/index.ts';
import { Button, Earned, Portrait, Price, Progress } from '../../kit/index.ts';
import { useProfile } from '../../state/profile.ts';
import { useGameBests } from '../../state/gameBests.ts';
import { useCountUp } from '../../ui/useCountUp.ts';
import { haptic } from '../../ui/haptics.ts';
import { useWork, type WorkDone } from './workStore.ts';
import styles from './playedSlip.module.css';

/** The stamp lands, then the coins; a rise waits until both have been seen. */
const COINS_AFTER_MS = 420;
const RISE_AFTER_MS = 1700;

export interface PlayedSlipProps {
  readonly done: WorkDone;
  readonly shiftId: string;
  /** Practice and a run for the score show how it went and the number to beat, and no money at all. */
  readonly playedFor: PlayedFor;
}

export function PlayedSlip({ done, shiftId, playedFor }: PlayedSlipProps): React.JSX.Element {
  const clearDone = useWork((s) => s.clearDone);
  const { slip } = done;
  const [landed, setLanded] = useState(false);
  const [rise, setRise] = useState<'waiting' | 'open' | 'seen'>('waiting');
  const counted = useCountUp(landed ? slip.payMinor / 100 : 0, 760) * 100;

  /* The slip holds what he walked in with; this shift is one more. */
  const now = standingAt(slip.standing.shiftsWorked + 1);
  const paid = playedFor === 'paid';
  const promoted = paid && now.rung > slip.standing.rung;
  const characterId = useProfile((s) => s.characterId);
  const best = useGameBests((s) => s.bests.porter ?? 0);
  const shift = shiftById(shiftId);
  const wage = shift === undefined ? slip.payMinor : wageAt(shift, now.shiftsWorked);
  const needed = now.nextIn === null ? 0 : now.nextIn + (now.shiftsWorked - rungStart(now));

  useEffect(() => {
    if (!paid || slip.payMinor <= 0) return undefined;
    const coins = window.setTimeout(() => {
      setLanded(true);
      playMoment('pay-taken');
      haptic('coin');
    }, COINS_AFTER_MS);
    const raise = window.setTimeout(() => {
      if (promoted) setRise('open');
    }, RISE_AFTER_MS);
    return () => {
      window.clearTimeout(coins);
      window.clearTimeout(raise);
    };
  }, [paid, promoted, slip.payMinor]);

  const shares: readonly (readonly [string, number])[] = [
    [tw('work.paid.lateline'), slip.latePct],
    [tw('work.paid.rosterline'), slip.rosterPct],
  ];

  return (
    <section className={styles.slip} role="dialog" aria-label={done.name} data-testid="pay-slip">
      <header className={styles.head}>
        <h2 className={styles.title}>{done.name}</h2>
        <p className={styles.place}>{done.placeName}</p>
      </header>
      <p className={styles.stamp} data-grade={slip.quality.grade} data-testid="slip-quality">
        {tw(`work.paid.stamp.${slip.quality.grade}`)}
      </p>

      {paid ? (
        <>
          <div
            className={styles.wage}
            data-testid="slip-total"
            data-counted={counted === slip.payMinor}
          >
            <Price amountMinor={counted} tone="earned" size="l" />
          </div>
          {shares.some(([, share]) => share !== 100) ? (
            <dl className={styles.shares}>
              {shares.map(([label, share]) =>
                share === 100 ? null : (
                  <div key={label} className={styles.share}>
                    <dt>{label}</dt>
                    <dd>{formatPercent(share)}</dd>
                  </div>
                ),
              )}
            </dl>
          ) : null}

          <div className={styles.rank} data-testid="slip-rung">
            <p className={styles.rankName}>
              {tw('work.paid.rank', { name: now.name, wage: formatCoinsFull(wage) })}
            </p>
            {now.nextIn === null || now.nextName === null ? (
              <p className={styles.place}>{tw('work.paid.rank.top')}</p>
            ) : (
              <Progress
                label={tw('work.paid.rank.next', { name: now.nextName })}
                value={(needed - now.nextIn) / needed}
                detail={formatNumber(now.nextIn)}
              />
            )}
          </div>
        </>
      ) : (
        <dl className={styles.shares}>
          <div className={styles.best} data-testid="slip-best">
            <dt>{GAME_KIT_COPY.best}</dt>
            <dd className={styles.figure}>{formatNumber(best)}</dd>
          </div>
          {playedFor === 'practice' ? (
            <div className={styles.share} data-testid="slip-xp">
              <dt>{tw('work.paid.xp')}</dt>
              <dd>{formatNumber(slip.xp)}</dd>
            </div>
          ) : null}
        </dl>
      )}

      <Button variant="primary" size="l" block onClick={clearDone} testId="slip-done">
        {tw('work.paid.clockoff')}
      </Button>

      <Earned
        open={rise === 'open'}
        kind="level"
        title={tw('work.paid.raise', { name: now.name })}
        picture={<Portrait characterId={characterId} cut="body" size="l" />}
        detail={tw('work.paid.raise.line', { wage: formatCoinsFull(wage) })}
        actionLabel={tw('work.paid.raise.done')}
        onDone={() => {
          setRise('seen');
        }}
        testId="slip-raise"
      />
    </section>
  );
}

/** How many shifts it took to reach the rank he is on. */
function rungStart(at: ReturnType<typeof standingAt>): number {
  let from = at.shiftsWorked;
  while (from > 0 && standingAt(from - 1).rung === at.rung) from -= 1;
  return from;
}
