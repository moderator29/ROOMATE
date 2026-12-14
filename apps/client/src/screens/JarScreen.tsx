/**
 * The Jar: what you have, what it is for, and what you owe.
 *
 * Matching the ROOMATE app board (`docs/refs/brand/10-roomate-app-board.png`):
 * deep indigo chrome, one gold hero card with the balance on it, chunky
 * rounded keys the thumb aims at, and the same ink-outlined panels as the
 * rest of the shell. Nothing on this screen is new paint.
 *
 * Every figure comes from `packages/sim/src/economy`. The screen adds no
 * arithmetic of its own: the runway is `dailyBurn` and `daysOfRunway`, the
 * bar is `nearestGoal`, the two lists are `requestsToPay` and
 * `requestsAwaiting`, and the Papers warning is `expiringSoon` and `lapsed`.
 */

import { useState } from 'react';
import { ArrowDownUp, FileText, HandCoins, PiggyBank, Send, Target } from '../ui/icons/index.ts';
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
import { Badge, Button, Meter, Panel, Screen, cx } from '../ui/index.ts';
import { useJar, useJarClock, useJarInStep } from '../state/jar.ts';
import { useRouter, type Route } from '../state/router.ts';
import { SubHeader } from './SubHeader.tsx';
import { Coins } from './parts/Coins.tsx';
import { RequestRow } from './parts/RequestRow.tsx';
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
    icon: <Send size={22} strokeWidth={2.6} />,
    lead: true,
  },
  {
    route: 'ask',
    label: t('jar.action.ask'),
    icon: <HandCoins size={22} strokeWidth={2.6} />,
    lead: false,
  },
  {
    route: 'stash',
    label: t('jar.action.stash'),
    icon: <PiggyBank size={22} strokeWidth={2.6} />,
    lead: false,
  },
  {
    route: 'trail',
    label: t('jar.action.trail'),
    icon: <ArrowDownUp size={22} strokeWidth={2.6} />,
    lead: false,
  },
];

export function JarScreen(): React.JSX.Element {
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

  return (
    <Screen
      wide
      split
      testId="jar-screen"
      header={
        <SubHeader
          title={t('jar.title')}
          onBack={() => {
            back();
          }}
        />
      }
    >
      <Panel tone="gold" testId="jar-balance">
        <div className={styles.hero}>
          <span className={styles.heroLabel}>{t('jar.balance.label')}</span>
          <Coins amountMinor={wallet.balanceMinor} size="hero" testId="jar-balance-amount" />
          <span className={styles.heroNote}>
            {Number.isFinite(runway)
              ? t('jar.runway.days', { days: formatNumber(runway) })
              : t('jar.runway.none')}
          </span>
          {potMinor > 0 ? (
            <span className={styles.heroPot}>
              {t('jar.stash.held')}
              <Coins amountMinor={potMinor} size="small" />
            </span>
          ) : null}
        </div>

        <div className={styles.actions}>
          {ACTIONS.map((action) => (
            <Button
              key={action.route}
              variant={action.lead ? 'primary' : 'secondary'}
              size="l"
              block
              icon={action.icon}
              onClick={() => {
                go(action.route);
              }}
              testId={`jar-${action.route}`}
            >
              {action.label}
            </Button>
          ))}
        </div>
      </Panel>

      <Panel title={t('jar.goal.heading')} testId="jar-goal">
        {goal === undefined ? (
          /*
           * A line and a button, not a drawing. On a phone the full empty
           * state took the whole screen below the balance to say that
           * nothing had happened yet, and pushed what the player owes off
           * the bottom.
           */
          <div className={styles.noGoal}>
            <p className={styles.quiet}>{t('jar.goal.none.line')}</p>
            <Button
              variant="secondary"
              size="s"
              icon={<Target size={18} strokeWidth={2.6} />}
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
              {goal.reached ? null : <Coins amountMinor={goal.shortMinor} size="small" />}
            </span>
          </button>
        )}
      </Panel>

      <Panel
        title={t('jar.owe.heading')}
        action={owed.length === 0 ? undefined : <Badge tone="coral">{owed.length}</Badge>}
        testId="jar-owed"
      >
        {owed.length === 0 ? (
          <p className={styles.quiet}>{t('jar.owe.none')}</p>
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
      </Panel>

      <Panel title={t('jar.waiting.heading')} testId="jar-waiting">
        {waiting.length === 0 ? (
          <p className={styles.quiet}>{t('jar.waiting.none')}</p>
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
      </Panel>

      <button
        type="button"
        className={cx(styles.papers, (gone.length > 0 || soon.length > 0) && styles.papersWarn)}
        onClick={() => {
          go('papers');
        }}
        data-testid="jar-papers"
      >
        <span className={styles.papersIcon} aria-hidden="true">
          <FileText size={22} strokeWidth={2.6} />
        </span>
        <span className={styles.papersTitle}>{t('jar.papers.heading')}</span>
        <span className={styles.papersNote}>{papersNote(papers, soon, gone, at.day)}</span>
      </button>
    </Screen>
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
