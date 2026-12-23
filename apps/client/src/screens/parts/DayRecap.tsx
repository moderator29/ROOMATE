import { useEffect, useState } from 'react';
import { useWalking } from '../../input/walking.ts';
import { useInputHold } from '../../input/useInputHold.ts';
import { Brush, Coins, Moon, ScrollText, Sparkles, Users } from '../../ui/icons/index.ts';
import {
  DAY_CHORE_TARGET,
  formatCoinsFull,
  formatList,
  formatNumber,
  formatPercent,
  NEED_DISPLAY,
  t,
  type DayGrade,
} from '@roomate/content';
import { formatClock } from '@roomate/sim';
import { Button, Meter, cx, useCountUp, useReducedMotion, vars } from '../../ui/index.ts';
import { playDayGrade } from '../../audio/dayGrade.ts';
import {
  endsLeaseWeek,
  rentOf,
  summariseWeek,
  useDayRecap,
  type DaySummary,
} from '../../state/dayRecap.ts';
import { WeekRecap } from './WeekRecap.tsx';
import { useComedyView } from '../../comedy/useComedyView.ts';
import { actorName } from '../../comedy/names.ts';
import styles from './DayRecap.module.css';
import { CoinMark } from './Coins.tsx';

export interface DayRecapProps {
  /** Leaves the flat for the shell. The recap is the natural place to stop. */
  readonly onLeave: () => void;
}

/** How a grade is coloured. S and A are a good night; D is not. */
const GRADE_TONE: Record<DayGrade, string> = {
  S: 'gold',
  A: 'jade',
  B: 'jade',
  C: 'gold',
  D: 'coral',
};

/** How long each band waits before it arrives, in milliseconds. */
const STAGE_MS = 420;
const STAGES = 4;

function Row({
  icon,
  label,
  value,
  hint,
  coin = false,
}: {
  readonly icon: React.ReactNode;
  readonly label: string;
  readonly value: string;
  readonly hint?: string;
  /** Draws the gold coin mark before the number, as money always does. */
  readonly coin?: boolean;
}): React.JSX.Element {
  return (
    <div className={styles.row}>
      <span className={styles.rowIcon} aria-hidden="true">
        {icon}
      </span>
      <span className={styles.rowLabel}>{label}</span>
      <span className={styles.rowValue}>
        {coin ? <CoinMark size={18} /> : null}
        {value}
      </span>
      {hint === undefined ? null : <span className={styles.rowHint}>{hint}</span>}
    </div>
  );
}

function Recap({
  summary,
  onContinue,
  onLeave,
}: {
  summary: DaySummary;
  onContinue: () => void;
  onLeave: () => void;
}): React.JSX.Element {
  const dismiss = useDayRecap((s) => s.dismiss);
  const reduced = useReducedMotion();
  const [receipts, setReceipts] = useState(false);
  const [stage, setStage] = useState(reduced ? STAGES : 0);
  const score = useCountUp(stage > 0 ? summary.score : 0);
  const earned = useCountUp(stage > 2 ? summary.purseEarned : 0);

  useEffect(() => {
    // The day's own sound, not one cheer for every grade: a D is
    // acknowledged, an S is celebrated. Lane C's figure, three notes up or
    // the same walked down and quieter, with the haptic to match.
    playDayGrade(summary.grade);
  }, [summary.grade]);

  useEffect(() => {
    if (reduced) {
      setStage(STAGES);
      return;
    }
    const timers = Array.from({ length: STAGES }, (_, index) =>
      window.setTimeout(
        () => {
          setStage(index + 1);
        },
        STAGE_MS * (index + 1),
      ),
    );
    return () => {
      for (const timer of timers) window.clearTimeout(timer);
    };
  }, [reduced]);

  /* The day's biggest bit names the day, with the nicknames it handed out. */
  const episode = useComedyView((s) => s.episodes[summary.day]);
  const nicknames = useComedyView((s) => s.nicknames);
  const named = nicknames
    .filter((one) => one.day === summary.day)
    .map((one) => `${actorName(one.who)}: ${one.name}`);
  const jarDelta = summary.balanceEnd - summary.balanceStart;
  const needLabel = NEED_DISPLAY[summary.lowestNeed].label;

  return (
    <div className={styles.scrim} data-testid="day-recap">
      <section
        className={styles.card}
        role="dialog"
        aria-modal="true"
        aria-label={
          episode === undefined
            ? t('recap.title.n', { day: summary.day })
            : t('recap.episode', { day: summary.day, title: episode.title })
        }
      >
        <header className={styles.head}>
          <div className={styles.headText}>
            <span className={styles.day} data-testid="recap-title">
              {episode === undefined
                ? t('recap.title.n', { day: summary.day })
                : t('recap.episode', { day: summary.day, title: episode.title })}
            </span>
            <span className={styles.sub}>
              {named.length === 0
                ? t('recap.subtitle')
                : t('recap.nicknames', { names: formatList(named) })}
            </span>
          </div>
          <div
            className={cx(styles.grade, stage > 0 && styles.gradeIn)}
            style={vars({ '--grade-tone': `var(--c-${GRADE_TONE[summary.grade]})` })}
            data-testid="recap-grade"
          >
            <span className={styles.gradeLetter}>{summary.grade}</span>
            <span className={styles.gradeScore}>{score}</span>
          </div>
        </header>

        <p className={cx(styles.line, stage > 0 && styles.visible)}>{summary.line}</p>

        <div className={styles.bands}>
          <div className={cx(styles.band, stage > 1 && styles.visible)}>
            <span className={styles.bandTitle}>{t('recap.flat.heading')}</span>
            <Row
              icon={<Brush size={18} strokeWidth={2.4} />}
              label={t('recap.chores.done')}
              value={t('recap.chores.value', {
                done: formatNumber(summary.choresDone),
                target: formatNumber(DAY_CHORE_TARGET),
              })}
            />
            <Row
              icon={<Sparkles size={18} strokeWidth={2.4} />}
              label={t('recap.flat.clean')}
              value={formatPercent(summary.cleanliness)}
            />
            <Row
              icon={<Moon size={18} strokeWidth={2.4} />}
              label={t('recap.needs.heading')}
              value={`${needLabel} ${formatPercent(summary.lowestNeedValue)}`}
            />
          </div>

          <div className={cx(styles.band, stage > 2 && styles.visible)}>
            <span className={styles.bandTitle}>{t('recap.money.heading')}</span>
            <Row
              icon={<Coins size={18} strokeWidth={2.4} />}
              label={jarDelta >= 0 ? t('recap.money.earned') : t('recap.money.spent')}
              value={formatCoinsFull(Math.abs(jarDelta))}
              coin
            />
            <Row
              icon={<Coins size={18} strokeWidth={2.4} />}
              label={t('recap.purse.earned')}
              value={formatCoinsFull(earned)}
              coin
            />
            <div className={styles.receipts}>
              <Button
                size="s"
                variant="secondary"
                icon={<ScrollText size={16} strokeWidth={2.6} />}
                onClick={() => {
                  setReceipts(!receipts);
                }}
                testId="recap-receipts"
              >
                {receipts ? t('recap.receipts.close') : t('recap.receipts.open')}
              </Button>
              {receipts ? (
                <ul className={styles.ledger} data-testid="recap-ledger">
                  {summary.ledger.length === 0 ? (
                    <li className={styles.rowHint}>{t('recap.receipts.empty')}</li>
                  ) : (
                    summary.ledger.map((entry, index) => (
                      <li key={`${String(entry.minute)}-${String(index)}`} className={styles.entry}>
                        <span className={styles.entryTime}>
                          {formatClock({ day: 0, minuteOfDay: entry.minute })}
                        </span>
                        <span className={styles.entryLabel}>{entry.label}</span>
                        <span
                          className={cx(
                            styles.entryAmount,
                            entry.amount < 0 ? styles.out : styles.in,
                          )}
                        >
                          {entry.amount < 0 ? '-' : '+'}
                          {formatCoinsFull(Math.abs(entry.amount))}
                        </span>
                      </li>
                    ))
                  )}
                </ul>
              ) : null}
            </div>

            <div className={styles.rent}>
              <Meter
                label={t('recap.rent.heading')}
                value={summary.balanceEnd / rentOf(summary)}
                tone="gold"
                showValue
                testId="recap-rent"
              />
              <span className={styles.rowHint}>
                {t('recap.rent.line', {
                  have: formatCoinsFull(summary.balanceEnd),
                  need: formatCoinsFull(rentOf(summary)),
                })}{' '}
                · {summary.daysUntilRent} {t('recap.rent.days')}
              </span>
            </div>
          </div>

          <div className={cx(styles.band, stage > 3 && styles.visible)}>
            <span className={styles.bandTitle}>{t('recap.mates.heading')}</span>
            {summary.mates.length === 0 ? (
              <p className={styles.rowHint}>{t('recap.mates.none')}</p>
            ) : (
              summary.mates.map((mate) => (
                <Row
                  key={mate.id}
                  icon={<Users size={18} strokeWidth={2.4} />}
                  label={mate.name}
                  value={mate.doing}
                />
              ))
            )}
          </div>
        </div>

        {/*
          The way out arrives with the last band. Before this the header and
          both buttons sat over a body that was still fading in, which read
          as a screen that had finished when it had not.
        */}
        <footer className={cx(styles.foot, stage > 3 && styles.visible)}>
          <Button block variant="gold" onClick={onContinue} testId="recap-continue">
            {t('recap.continue')}
          </Button>
          <Button
            variant="secondary"
            block
            onClick={() => {
              dismiss();
              onLeave();
            }}
            testId="recap-leave"
          >
            {t('recap.leave')}
          </Button>
        </footer>
      </section>
    </div>
  );
}

/**
 * The day-end recap, over the flat.
 *
 * Mounted for as long as the flat is: it draws nothing until the sim turns a
 * day over, then comes up with the day's figures and stages them in. Every
 * number on it was read off the simulation, never invented here.
 */
export function DayRecap({ onLeave }: DayRecapProps): React.JSX.Element | null {
  const pending = useDayRecap((s) => s.pending);
  const history = useDayRecap((s) => s.history);
  const dismiss = useDayRecap((s) => s.dismiss);
  const [showingWeek, setShowingWeek] = useState(false);

  // A new recap always opens on the day, never on last week's report card.
  useEffect(() => {
    setShowingWeek(false);
  }, [pending?.day]);

  /* The recap covers the flat: nobody walks under it, and it stops nobody in mid-step. */
  const walking = useWalking((s) => s.walking);
  useInputHold(pending !== null && !walking);
  if (pending === null || walking) return null;

  // Rent day closes a lease: the day is read first, then the week it ends.
  if (showingWeek && endsLeaseWeek(pending.day)) {
    return (
      <WeekRecap
        week={summariseWeek(history, pending.day)}
        onContinue={dismiss}
        onLeave={() => {
          dismiss();
          onLeave();
        }}
      />
    );
  }

  return (
    <Recap
      summary={pending}
      onContinue={() => {
        if (endsLeaseWeek(pending.day)) setShowingWeek(true);
        else dismiss();
      }}
      onLeave={onLeave}
    />
  );
}
