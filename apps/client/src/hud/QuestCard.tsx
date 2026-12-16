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
import { formatNumber, formatPercent, type QuestDef } from '@roomate/content';
import { Award, CalendarX } from '../ui/icons/index.ts';
import { QuestCard as QuestCardView, feedback, useIsShort, useIsWide } from '../ui/index.ts';
import { cx } from '../ui/cx.ts';
import { useGameStore, type QuestEvent } from '../game/store.ts';
import styles from './hud.module.css';

/** How long the finished or missed moment holds the card's place. */
const MOMENT_MS = 3200;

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
  /*
   * The bar is the first thing to go: the card is furniture around the
   * flat, and the flat is the game. Width alone was not enough — a phone
   * held sideways is 844 px wide and 390 tall, so it passed the wide test
   * and grew a bar that made the pill half as tall again as the action
   * buttons it is meant to match. Wide *and* tall, or no bar.
   */
  const wide = useIsWide();
  const short = useIsShort();
  const roomy = wide && !short;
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

  if (moment !== null) return <QuestMoment event={moment} />;
  if (!quest) return null;

  return (
    <QuestCardView
      name={quest.title}
      condition={quest.condition}
      {...(roomy
        ? { progress }
        : // Nothing done yet needs no chip: it would be a zero sitting on
          // the card from the moment the quest opens.
          progress > 0
          ? { progressLabel: countLabel(quest, progress, value, target) }
          : {})}
      testId="quest-card"
    />
  );
}
