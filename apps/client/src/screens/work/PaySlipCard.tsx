/**
 * The payslip: every step from the rate on the card to the coins in the Jar.
 *
 * Nothing is taken off a wage without being shown. A late deduction, a bad
 * run of beats and the Roster's share each get their own line, so a player
 * who was paid less than they expected can see exactly why and change what
 * they do tomorrow. A silent deduction reads as a bug.
 *
 * The figures are the simulation's: this draws a `PaySlip` and works nothing
 * out of its own.
 */

import { useEffect } from 'react';
import { Check, Clock, Hammer, Stamp, Star, TrendingUp } from '../../ui/icons/index.ts';
import { formatNumber, formatPercent, tw } from '@roomate/content';
import { playMoment } from '../../audio/index.ts';
import { Button, Panel } from '../../ui/index.ts';
import { Coins } from '../parts/Coins.tsx';
import { useWork, type WorkDone } from './workStore.ts';
import styles from './work.module.css';

/** What the slip says in place of a figure. A favour has no score to have done it for. */
function unpaidLine({ pay, score }: WorkDone & { pay: Exclude<WorkDone['pay'], 'paid'> }): string {
  switch (pay) {
    case 'waiting':
      return tw('work.paid.waiting');
    case 'refused':
      return tw('work.paid.refused');
    case 'practice':
      return tw('work.paid.practice');
    case 'score-only':
      return tw(score === null ? 'work.paid.scoreonly.odd' : 'work.paid.scoreonly');
  }
}

export interface PaySlipCardProps {
  readonly done: WorkDone;
}

export function PaySlipCard({ done }: PaySlipCardProps): React.JSX.Element {
  const clearDone = useWork((s) => s.clearDone);
  const { slip, pay, score } = done;
  /** Done without pay on purpose: nothing here moved a wage or a rung. */
  const forPractice = pay === 'practice' || pay === 'score-only';

  /*
   * The pay landing is a thing that happened, not a button being pressed:
   * the shift is over and the Jar is heavier, which is the one number a
   * player is counting. The founder's 9 December ruling allows exactly this
   * — "coins on a buy are fine" — and the slip beside it still states every
   * figure in full. One beat per slip, on the slip the shift produced.
   */
  useEffect(() => {
    if (pay === 'paid') playMoment('pay-taken');
  }, [pay]);

  return (
    <Panel tone="gold" testId="pay-slip">
      <div className={styles.slipHead}>
        <h2 className={styles.runTitle}>{tw('work.paid.title')}</h2>
        <span className={styles.quiet}>{tw('work.at', { place: done.placeName })}</span>
      </div>

      {pay === 'paid' ? (
        <Coins amountMinor={slip.payMinor} size="hero" sign="in" exact testId="slip-total" />
      ) : (
        <p className={styles.slipLine} role="status" data-testid={`slip-${pay}`}>
          {unpaidLine({ ...done, pay })}
        </p>
      )}

      <p className={styles.slipLine} data-testid="slip-punctuality">
        <Clock size={18} strokeWidth={2.4} aria-hidden />
        {slip.late
          ? tw('work.paid.late', { minutes: formatNumber(slip.minutesLate) })
          : tw('work.paid.ontime')}
      </p>

      {slip.quality.outOf === 0 ? null : (
        <p className={styles.slipLine} data-testid="slip-quality">
          <Star size={18} strokeWidth={2.4} aria-hidden />
          {forPractice && slip.quality.grade === 'poor'
            ? tw('work.paid.quality.poor.unpaid')
            : tw(`work.paid.quality.${slip.quality.grade}`)}
        </p>
      )}

      {forPractice && score !== null ? (
        <p className={styles.slipLine} data-testid="slip-best">
          <Star size={18} strokeWidth={2.4} aria-hidden />
          {tw(score.isNew ? 'work.paid.best.new' : 'work.paid.best', {
            pct: formatNumber(score.bestPct),
          })}
        </p>
      ) : null}

      <ul className={styles.slip}>
        {/* How the wage was made up, once there is a wage. */}
        {pay === 'paid' ? (
          <>
            <li className={styles.slipRow}>
              <span>{tw('work.paid.base')}</span>
              <Coins amountMinor={slip.baseMinor} size="row" exact testId="slip-base" />
            </li>
            {slip.latePct === 100 ? null : (
              <li className={styles.slipRow} data-testid="slip-late">
                <span>{tw('work.paid.lateline')}</span>
                <span className={styles.share}>{formatPercent(slip.latePct)}</span>
              </li>
            )}
            {slip.quality.outOf === 0 ? null : (
              <li className={styles.slipRow} data-testid="slip-share">
                <span>{tw('work.paid.qualityline')}</span>
                <span className={styles.share}>{formatPercent(slip.qualityPct)}</span>
              </li>
            )}
            {slip.rosterPct === 100 ? null : (
              <li className={styles.slipRow} data-testid="slip-roster">
                <span>{tw('work.paid.rosterline')}</span>
                <span className={styles.share}>{formatPercent(slip.rosterPct)}</span>
              </li>
            )}
            {/* The rung this site pays. A rise earned over five shifts was being
            paid into the Jar without a word, which is the same silence the
            deductions above were written to break. */}
            {slip.risePct === 100 ? null : (
              <li className={styles.slipRow} data-testid="slip-rise">
                <span>{tw('work.paid.riseline', { name: slip.standing.name })}</span>
                <span className={styles.share}>{formatPercent(slip.risePct)}</span>
              </li>
            )}
            <li className={styles.slipTotal}>
              <span>{tw('work.paid.total')}</span>
              <Coins amountMinor={slip.payMinor} size="row" exact sign="in" />
            </li>
          </>
        ) : null}
        {slip.xp === 0 ? null : (
          <li className={styles.slipRow} data-testid="slip-xp">
            <span>{tw('work.paid.xp')}</span>
            <span className={styles.share}>{formatNumber(slip.xp)}</span>
          </li>
        )}
      </ul>

      {/* What the next rung is worth, so a rise is a thing to work towards
          rather than a number that turned up. Counted at this employer: the
          sheet that offered the job says the same. Practice climbs nothing. */}
      {forPractice ? null : (
        <p className={styles.slipLine} data-testid="slip-rung">
          <TrendingUp size={18} strokeWidth={2.4} aria-hidden />
          {slip.standing.nextIn === null || slip.standing.nextName === null
            ? tw('work.paid.rise.top')
            : tw('work.paid.rise.next', {
                shifts: formatNumber(slip.standing.nextIn),
                name: slip.standing.nextName,
              })}
        </p>
      )}

      {done.levelledUp ? (
        <p className={styles.slipLine} data-testid="slip-level">
          <Stamp size={18} strokeWidth={2.4} aria-hidden />
          {tw('work.paid.level')}
        </p>
      ) : null}

      <Button
        block
        size="l"
        icon={<Check size={20} strokeWidth={2.6} />}
        onClick={clearDone}
        feedback="confirm"
        testId="slip-done"
      >
        {tw('work.paid.done')}
      </Button>
      <p className={`${styles.quiet} ${styles.slipFoot}`}>
        <Hammer size={16} strokeWidth={2.4} aria-hidden />
        {done.name}
      </p>
    </Panel>
  );
}
