/**
 * The Jar: what you have, what it is for, and what you owe.
 *
 * Design system v2 (`docs/design/DESIGN-SYSTEM.md`): the neutral base, the
 * balance as the one figure in the summary that stays at the left edge, the
 * coin mark the only gold on the screen because coins are earned, and the
 * lists that explain it scrolling beside it (`lifekit/LifeLayout.tsx`).
 *
 * Every figure comes from `packages/sim/src/economy`. The screen adds no
 * arithmetic of its own: the runway is `dailyBurn` and `daysOfRunway`, the
 * bar is `nearestGoal`, the two lists are `requestsToPay` and
 * `requestsAwaiting`, and the Papers warning is `expiringSoon` and `lapsed`.
 */

import { useState } from 'react';
import { documentById, formatNumber, t } from '@roomate/content';
import {
  dailyBurn,
  daysOfRunway,
  daysLeft,
  expiringSoon,
  lapsed,
  nearestGoal,
  requestsAwaiting,
  requestsToPay,
} from '@roomate/sim';
import { Button, Meter, cx } from '../ui/index.ts';
import { useJar, useJarClock, useJarInStep } from '../state/jar.ts';
import { useRouter, type Route } from '../state/router.ts';
import { canSendCoin, openRoute } from '../state/sendCoin.ts';
import { ScreenSheet } from '../shell/ScreenSheet.tsx';
import { Coins } from './parts/Coins.tsx';
import { RequestRow } from './parts/RequestRow.tsx';
import { Figure } from './lifekit/Figure.tsx';
import { LifeLayout } from './lifekit/LifeLayout.tsx';
import { LifeQuiet, LifeSection } from './lifekit/LifeSection.tsx';
import {
  ArrowDownUp,
  ChevronRight,
  FileText,
  HandCoins,
  PiggyBank,
  Send,
  Target,
  TriangleAlert,
} from './lifekit/icons.ts';
import { useSavedDay } from './lifekit/useSavedDay.ts';
import styles from './JarScreen.module.css';

/** How many days of spending the runway line looks back over. */
const BURN_WINDOW_DAYS = 7;

interface JarAction {
  readonly route: Route;
  readonly label: string;
  readonly icon: React.JSX.Element;
  readonly lead: boolean;
}

const ACTIONS: readonly JarAction[] = [
  {
    route: 'send',
    label: t('jar.action.send'),
    icon: <Send size={18} />,
    lead: false,
  },
  {
    route: 'ask',
    label: t('jar.action.ask'),
    icon: <HandCoins size={18} />,
    lead: false,
  },
  {
    route: 'stash',
    label: t('jar.action.stash'),
    icon: <PiggyBank size={18} />,
    lead: true,
  },
  {
    route: 'trail',
    label: t('jar.action.trail'),
    icon: <ArrowDownUp size={18} />,
    lead: false,
  },
];

export function JarScreen(): React.JSX.Element {
  useSavedDay();
  useJarInStep();
  const go = useRouter((s) => s.go);
  const back = useRouter((s) => s.back);
  const at = useJarClock();
  const wallet = useJar((s) => s.wallet);
  const potMinor = useJar((s) => s.potMinor);
  const goals = useJar((s) => s.goals);
  const requests = useJar((s) => s.requests);
  const papers = useJar((s) => s.papers);
  const pay = useJar((s) => s.pay);
  const decline = useJar((s) => s.decline);
  const cancel = useJar((s) => s.cancel);

  const [busyId, setBusyId] = useState<number | null>(null);
  const [refusals, setRefusals] = useState<Readonly<Record<number, string>>>({});

  const burn = dailyBurn(wallet.ledger, at.day, BURN_WINDOW_DAYS);
  const runway = daysOfRunway(wallet.balanceMinor, burn);
  const goal = nearestGoal(goals, potMinor);
  const owed = requestsToPay(requests, wallet.username);
  const waiting = requestsAwaiting(requests, wallet.username);
  const soon = expiringSoon(papers, at.day);
  const gone = lapsed(papers, at.day);

  const settle = (id: number): void => {
    setBusyId(id);
    const done = pay(id, at);
    setBusyId(null);
    setRefusals((was) => (done.ok ? strip(was, id) : { ...was, [id]: done.reason }));
  };

  const papersTrouble = gone.length > 0 || soon.length > 0;

  return (
    <ScreenSheet
      title={t('jar.title')}
      onBack={() => {
        back();
      }}
      size="wide"
      testId="jar-screen"
    >
      <LifeLayout
        summary={
          <>
            <Figure
              label={t('jar.balance.label')}
              value={
                <Coins
                  exact
                  amountMinor={wallet.balanceMinor}
                  size="hero"
                  testId="jar-balance-amount"
                />
              }
              notes={[
                Number.isFinite(runway)
                  ? t('jar.runway.days', { days: formatNumber(runway) })
                  : t('jar.runway.none'),
                ...(potMinor > 0
                  ? [
                      <>
                        {t('jar.stash.held')}
                        <Coins exact amountMinor={potMinor} size="small" />
                      </>,
                    ]
                  : []),
              ]}
              testId="jar-balance"
            />
            <div className={styles.actions}>
              {ACTIONS.filter((action) => openRoute(action.route) === action.route).map(
                (action) => (
                  <Button
                    key={action.route}
                    variant={action.lead ? 'primary' : 'secondary'}
                    size="m"
                    block
                    icon={action.icon}
                    onClick={() => {
                      go(action.route);
                    }}
                    testId={`jar-${action.route}`}
                  >
                    {action.label}
                  </Button>
                ),
              )}
            </div>
          </>
        }
      >
        <LifeSection title={t('jar.goal.heading')} testId="jar-goal">
          {goal === undefined ? (
            /*
             * A line and a button, not a drawing: nothing has happened yet,
             * and the lists below matter more than an illustration of that.
             */
            <div className={styles.noGoal}>
              <LifeQuiet>{t('jar.goal.none.line')}</LifeQuiet>
              <Button
                variant="secondary"
                size="s"
                icon={<Target size={18} />}
                onClick={() => {
                  go('stash');
                }}
                testId="jar-open-goal"
              >
                {t('jar.goal.none.action')}
              </Button>
            </div>
          ) : (
            <button
              type="button"
              className={styles.goal}
              onClick={() => {
                go('stash');
              }}
              data-testid="jar-goal-open"
            >
              <Meter
                label={goal.goal.label}
                value={goal.fraction}
                tone={goal.reached ? 'jade' : 'gold'}
                showValue
                testId="jar-goal-bar"
              />
              <span className={styles.goalNote}>
                {goal.reached ? t('jar.goal.reached') : t('jar.goal.short')}
                {goal.reached ? null : <Coins exact amountMinor={goal.shortMinor} size="small" />}
              </span>
            </button>
          )}
        </LifeSection>

        {canSendCoin() ? (
          <>
            <LifeSection title={t('jar.owe.heading')} count={owed.length} urgent testId="jar-owed">
              {owed.length === 0 ? (
                <LifeQuiet>{t('jar.owe.none')}</LifeQuiet>
              ) : (
                <ul className={styles.rows}>
                  {owed.map((request) => (
                    <RequestRow
                      key={request.id}
                      request={request}
                      side="owed"
                      busy={busyId === request.id}
                      refusal={refusals[request.id] ?? null}
                      onPay={() => {
                        settle(request.id);
                      }}
                      onDecline={() => {
                        decline(request.id);
                      }}
                    />
                  ))}
                </ul>
              )}
            </LifeSection>

            <LifeSection
              title={t('jar.waiting.heading')}
              count={waiting.length}
              testId="jar-waiting"
            >
              {waiting.length === 0 ? (
                <LifeQuiet>{t('jar.waiting.none')}</LifeQuiet>
              ) : (
                <ul className={styles.rows}>
                  {waiting.map((request) => (
                    <RequestRow
                      key={request.id}
                      request={request}
                      side="waiting"
                      onCancel={() => {
                        cancel(request.id);
                      }}
                    />
                  ))}
                </ul>
              )}
            </LifeSection>
          </>
        ) : null}

        <button
          type="button"
          className={cx(styles.papers, papersTrouble && styles.papersWarn)}
          onClick={() => {
            go('papers');
          }}
          data-testid="jar-papers"
        >
          <span className={styles.papersIcon} aria-hidden="true">
            {papersTrouble ? <TriangleAlert size={18} /> : <FileText size={18} />}
          </span>
          <span className={styles.papersTitle}>{t('jar.papers.heading')}</span>
          <span className={styles.papersNote}>{papersNote(papers, soon, gone, at.day)}</span>
          <ChevronRight className={styles.papersGo} size={18} aria-hidden="true" />
        </button>
      </LifeLayout>
    </ScreenSheet>
  );
}

/** Drop one key, so a row that went through stops showing its old refusal. */
function strip(
  was: Readonly<Record<number, string>>,
  id: number,
): Readonly<Record<number, string>> {
  const next = { ...was };
  delete next[id];
  return next;
}

/**
 * What the Papers row says: the worst thing first.
 *
 * A lapsed paper beats one about to lapse, which beats a count of papers in
 * order. Nothing here guesses — `expiringSoon` and `lapsed` have already
 * decided which is which.
 */
function papersNote(
  papers: readonly { readonly id: string; readonly issuedDay: number }[],
  soon: readonly { readonly id: string; readonly issuedDay: number }[],
  gone: readonly { readonly id: string; readonly issuedDay: number }[],
  today: number,
): string {
  /*
   * A paper this build no longer knows is skipped, not named.
   * `documentById` can miss — an older save, a paper dropped between
   * builds — and the fallback was the raw id, so a player's own sentence
   * could read "Your resident-card has lapsed". An internal id on a screen
   * is debug text, which CLAUDE.md §6 does not allow; the Papers screen
   * already filters unknown ids out of the list rather than printing them.
   */
  const first = gone.find((paper) => documentById(paper.id) !== undefined);
  if (first !== undefined) {
    return t('jar.papers.lapsed', { name: documentById(first.id)?.name ?? '' });
  }
  const next = soon.find((paper) => documentById(paper.id) !== undefined);
  if (next !== undefined) {
    return t('jar.papers.soon', {
      name: documentById(next.id)?.name ?? '',
      days: formatNumber(daysLeft(next, today)),
    });
  }
  if (papers.length === 0) return t('jar.papers.none');
  return t('jar.papers.ok', { count: formatNumber(papers.length) });
}
