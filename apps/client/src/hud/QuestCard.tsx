/**
 * The Current Quest card, bottom left on the board, wired to the simulation.
 *
 * The card itself is the shared one in `apps/client/src/ui`; this is the
 * piece that knows which quest is open and how far along it is, and marks
 * the moment one ends. A finished quest leaves the open list the instant it
 * is done, so the win is read off `questEvent`, not off the bar reaching 1
 * (which it never visibly did: UI-275). A missed one is said, quietly
 * (UI-276).
 */

import { useEffect, useState } from 'react';
import { formatCoins, formatNumber, formatPercent, type QuestDef } from '@roomate/content';
import { Award, CalendarX } from '../ui/icons/index.ts';
import { QuestCard as QuestCardView, feedback, tap } from '../ui/index.ts';
import { cx } from '../ui/cx.ts';
import { useGameStore, type QuestEvent } from '../game/store.ts';
import styles from './hud.module.css';

/** How long the finished or missed moment holds the card's place. */
const MOMENT_MS = 3200;

/** How long a new job, or a step of one, stands open before it folds to its line. */
const INTRO_MS = 4000;

/** When each job and each step of one was first shown on this visit. */
const introduced = new Map<string, number>();

/** Kinds that count whole things, so the chip reads "2 of 3", not "67%" (UI-278). */
const COUNTED: ReadonlySet<QuestDef['kind']> = new Set([
  'chores-done',
  'days-fed',
  'roommates-met',
]);

function countLabel(quest: QuestDef, progress: number, value: number, target: number): string {
  if (target > 0 && COUNTED.has(quest.kind)) {
    return `${formatNumber(Math.min(value, target))} of ${formatNumber(target)}`;
  }
  return formatPercent(progress * 100);
}

/** The moment a quest ends: gold when it was won, plain when it was missed. */
function QuestMoment({ event }: { readonly event: QuestEvent }): React.JSX.Element {
  const won = event.kind === 'done';
  return (
    <article
      className={cx(styles.questMoment, won ? styles.questWon : styles.questMissed)}
      data-testid="quest-moment"
      data-kind={event.kind}
      role="status"
    >
      <span className={styles.questMomentIcon} aria-hidden="true">
        {won ? <Award size={18} /> : <CalendarX size={18} />}
      </span>
      <span className={styles.questMomentWords}>
        <span className={styles.questMomentTitle}>{event.title}</span>
        <span className={styles.questMomentLine}>{event.line}</span>
      </span>
    </article>
  );
}

export function QuestCard(): React.JSX.Element | null {
  const quest = useGameStore((s) => s.quest);
  const progress = useGameStore((s) => s.questProgress);
  const value = useGameStore((s) => s.questValue);
  const target = useGameStore((s) => s.questTarget);
  const event = useGameStore((s) => s.questEvent);
  const [moment, setMoment] = useState<QuestEvent | null>(null);

  useEffect(() => {
    if (event === null) return;
    // Only an ending seen live: a reload restores no stale celebration.
    const hold = event.holdMs ?? MOMENT_MS;
    if (performance.now() - event.at > hold) return;
    // The earned chime for a win; a missed job is said, not sounded.
    if (event.kind === 'done') feedback('goal');
    setMoment(event);
    const timer = window.setTimeout(() => {
      setMoment(null);
    }, hold);
    return () => {
      window.clearTimeout(timer);
    };
  }, [event]);

  /* A job that counts whole things has news each time one is done; a share creeps. */
  const news =
    quest === null ? null : COUNTED.has(quest.kind) ? `${quest.id}:${String(value)}` : quest.id;
  const [open, setOpen] = useState(false);
  /* News says itself once and then folds. Timed from when it was first shown,
     so a card drawn again part-way keeps its time instead of starting over. */
  useEffect(() => {
    if (news === null) return;
    const now = performance.now();
    const since = introduced.get(news) ?? now;
    introduced.set(news, since);
    const left = since + INTRO_MS - now;
    if (left <= 0) return;
    setOpen(true);
    const timer = window.setTimeout(() => {
      setOpen(false);
    }, left);
    return () => {
      window.clearTimeout(timer);
    };
  }, [news]);

  if (moment !== null) return <QuestMoment event={moment} />;
  if (!quest) return null;

  return (
    <QuestCardView
      name={quest.title}
      condition={quest.condition}
      progress={progress}
      /* Nothing done yet needs no count: it would be a nought from the start. */
      {...(progress > 0 ? { progressLabel: countLabel(quest, progress, value, target) } : {})}
      reward={formatCoins(quest.reward)}
      open={open}
      onToggle={() => {
        tap();
        setOpen((was) => !was);
      }}
      testId="quest-card"
    />
  );
}
