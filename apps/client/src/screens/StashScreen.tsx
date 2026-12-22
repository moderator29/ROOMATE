/**
 * The Stash: coins out of reach, and the names they are being kept for.
 *
 * A goal holds no coins of its own — `packages/sim/src/economy/goals.ts` is
 * explicit about that. It is a label and a target over the one pot, so the
 * bar, the shortfall and the "n days at this rate" line all come from
 * `goalProgress` and each goal's share of the pot (`potShares`), so the
 * goals can never add up to more than the player actually has.
 */

import { useMemo, useState } from 'react';
import { formatCoins, formatNumber, t } from '@roomate/content';
import { goalProgress, potShares, unreached } from '@roomate/sim';
import { Button, Field, Meter } from '../ui/index.ts';
import { Figure } from './lifekit/Figure.tsx';
import { LifeLayout } from './lifekit/LifeLayout.tsx';
import { LifeQuiet, LifeSection } from './lifekit/LifeSection.tsx';
import { PiggyBank, Target } from './lifekit/icons.ts';
import { savedPerDay, useJar, useJarClock, useJarInStep } from '../state/jar.ts';
import { useRouter } from '../state/router.ts';
import { useToasts } from '../state/toasts.ts';
import { ScreenSheet } from '../shell/ScreenSheet.tsx';
import { Coins } from './parts/Coins.tsx';
import { amountFromText } from './SendScreen.tsx';
import { useSavedDay } from './lifekit/useSavedDay.ts';
import styles from './StashScreen.module.css';

/** How many days of putting by the "n days at this rate" line averages over. */
const SAVING_WINDOW_DAYS = 7;

export function StashScreen(): React.JSX.Element {
  useSavedDay();
  useJarInStep();
  const back = useRouter((s) => s.back);
  const at = useJarClock();
  const toast = useToasts((s) => s.push);
  const potMinor = useJar((s) => s.potMinor);
  const stashMoves = useJar((s) => s.stashMoves);
  const goals = useJar((s) => s.goals);
  const putBy = useJar((s) => s.putBy);
  const takeOut = useJar((s) => s.takeOut);
  const saveFor = useJar((s) => s.saveFor);
  const reachedGoal = useJar((s) => s.reachedGoal);

  const [amountText, setAmountText] = useState('');
  const [moving, setMoving] = useState<'in' | 'out' | null>(null);
  const [refusal, setRefusal] = useState<string | null>(null);
  const [label, setLabel] = useState('');
  const [targetText, setTargetText] = useState('');
  const [goalRefusal, setGoalRefusal] = useState<string | null>(null);

  const amountMinor = amountFromText(amountText);
  const targetMinor = amountFromText(targetText);
  const open = useMemo(() => unreached(goals), [goals]);
  const shares = useMemo(() => potShares(goals, potMinor), [goals, potMinor]);

  /*
   * The rate the pot is filling at, measured from the Stash's own movements
   * and nothing else. The wallet's outgoing burn is not this number: rent
   * and the week's shopping also leave the wallet, and quoting them as
   * saving told the player a goal was days away when it was months.
   */
  const perDay = savedPerDay(stashMoves, at.day, SAVING_WINDOW_DAYS);

  const move = (way: 'in' | 'out'): void => {
    setMoving(way);
    const done = way === 'in' ? putBy(amountMinor, at) : takeOut(amountMinor, at);
    setMoving(null);
    if (!done.ok) {
      setRefusal(done.reason);
      return;
    }
    setRefusal(null);
    setAmountText('');
    toast(
      t(way === 'in' ? 'stash.moved.in' : 'stash.moved.out', {
        amount: formatCoins(amountMinor),
      }),
      'success',
    );
  };

  const startGoal = (): void => {
    const made = saveFor(label, targetMinor, at.day);
    if (!made.ok) {
      setGoalRefusal(made.reason);
      return;
    }
    setGoalRefusal(null);
    setLabel('');
    setTargetText('');
    toast(t('stash.goal.opened', { name: made.goal.label }), 'success');
  };

  return (
    <ScreenSheet
      title={t('stash.title')}
      onBack={() => {
        back();
      }}
      size="wide"
      testId="stash-screen"
    >
      <LifeLayout
        testId="stash-pot"
        summary={
          <>
            <Figure
              label={t('stash.pot.label')}
              value={<Coins exact amountMinor={potMinor} size="hero" testId="stash-pot-amount" />}
            />
            <Field
              label={t('stash.amount.label')}
              value={amountText}
              onChange={(value) => {
                setAmountText(value.replace(/[^0-9]/g, ''));
              }}
              placeholder={t('send.amount.placeholder')}
              mode="numeric"
              maxLength={9}
              testId="stash-amount"
            />
            {refusal === null ? null : (
              <p className={styles.refusal} role="alert" data-testid="stash-refusal">
                {refusal}
              </p>
            )}
            <div className={styles.moves}>
              <Button
                block
                disabled={amountMinor <= 0}
                loading={moving === 'in'}
                loadingLabel={t('stash.working')}
                onClick={() => {
                  move('in');
                }}
                feedback="confirm"
                testId="stash-in"
              >
                {t('stash.in')}
              </Button>
              <Button
                block
                size="l"
                variant="secondary"
                disabled={amountMinor <= 0}
                loading={moving === 'out'}
                loadingLabel={t('stash.working')}
                onClick={() => {
                  move('out');
                }}
                testId="stash-out"
              >
                {t('stash.out')}
              </Button>
            </div>
          </>
        }
      >
        <LifeSection title={t('stash.goals.heading')} count={open.length} testId="stash-goals">
          {open.length === 0 ? (
            <div className={styles.noGoal}>
              <span className={styles.noGoalMark} aria-hidden="true">
                <Target size={18} />
              </span>
              <span>
                <strong className={styles.noGoalTitle}>{t('stash.goals.none.title')}</strong>
                <LifeQuiet>{t('stash.goals.none.line')}</LifeQuiet>
              </span>
            </div>
          ) : (
            <ul className={styles.goals}>
              {open.map((goal) => {
                const progress = goalProgress(goal, shares.get(goal.id) ?? 0, perDay);
                return (
                  <li
                    key={goal.id}
                    className={styles.goal}
                    data-testid={`stash-goal-${String(goal.id)}`}
                  >
                    <Meter
                      label={goal.label}
                      value={progress.fraction}
                      tone={progress.reached ? 'jade' : 'gold'}
                      showValue
                      testId={`goal-bar-${String(goal.id)}`}
                    />
                    <span className={styles.goalLine}>
                      {progress.reached ? (
                        t('stash.goal.reached')
                      ) : (
                        <>
                          {t('stash.goal.short')}
                          <Coins exact amountMinor={progress.shortMinor} size="small" />
                        </>
                      )}
                    </span>
                    <span className={styles.goalLine} data-testid={`goal-days-${String(goal.id)}`}>
                      {/*
                       * Three states, not two. A reached goal says the day it
                       * was reached; one with nothing going in says so; only a
                       * goal actually being saved for gets a rate. These used
                       * to share a line, so "Reached" sat directly above "Put
                       * something by and this says how long."
                       */}
                      {goal.reachedDay !== undefined
                        ? t('stash.goal.reached.day', { day: formatNumber(goal.reachedDay) })
                        : !Number.isFinite(progress.daysAway)
                          ? t('stash.goal.days.never')
                          : t('stash.goal.days', { days: formatNumber(progress.daysAway) })}
                    </span>
                    {progress.reached && goal.reachedDay === undefined ? (
                      <Button
                        variant="secondary"
                        size="s"
                        onClick={() => {
                          reachedGoal(goal.id, at.day);
                          toast(t('stash.goal.took'), 'success');
                        }}
                        testId={`goal-take-${String(goal.id)}`}
                      >
                        {t('stash.goal.take')}
                      </Button>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          )}
        </LifeSection>

        <LifeSection title={t('stash.goal.new.heading')} testId="stash-new-goal">
          <div className={styles.form}>
            <Field
              label={t('stash.goal.label')}
              value={label}
              onChange={setLabel}
              placeholder={t('stash.goal.label.placeholder')}
              maxLength={24}
              showCount
              testId="goal-label"
            />
            <Field
              label={t('stash.goal.target')}
              value={targetText}
              onChange={(value) => {
                setTargetText(value.replace(/[^0-9]/g, ''));
              }}
              placeholder={t('send.amount.placeholder')}
              mode="numeric"
              maxLength={9}
              testId="goal-target"
            />
          </div>
          {goalRefusal === null ? null : (
            <p className={styles.refusal} role="alert" data-testid="goal-refusal">
              {goalRefusal}
            </p>
          )}
          <div className={styles.moves}>
            <Button
              block
              icon={<PiggyBank size={18} />}
              disabled={label.trim() === '' || targetMinor <= 0}
              onClick={startGoal}
              feedback="confirm"
              testId="goal-open"
            >
              {t('stash.goal.open')}
            </Button>
          </div>
        </LifeSection>
      </LifeLayout>
    </ScreenSheet>
  );
}
