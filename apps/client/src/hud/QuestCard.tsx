/**
 * The Current Quest card, bottom left on the board, wired to the simulation.
 *
 * The card itself is the shared one in `apps/client/src/ui`; this is the
 * piece that knows which quest is open and how far along it is.
 */

import { useEffect, useRef, useState } from 'react';
import { formatPercent } from '@roomate/content';
import { QuestCard as QuestCardView, feedback, useIsShort, useIsWide } from '../ui/index.ts';
import { cx } from '../ui/cx.ts';
import { useGameStore } from '../game/store.ts';
import styles from './hud.module.css';

/** How long the finished-quest flourish runs. Matches `celebrate` in the CSS. */
const CELEBRATE_MS = 620;

export function QuestCard(): React.JSX.Element | null {
  const quest = useGameStore((s) => s.quest);
  const progress = useGameStore((s) => s.questProgress);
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
  const [done, setDone] = useState(false);
  const was = useRef(progress);

  useEffect(() => {
    const before = was.current;
    was.current = progress;
    // Crossing the line, not sitting on it: a re-render at 1 is not a win.
    if (progress < 1 || before >= 1) return;
    feedback('goal');
    setDone(true);
    const timer = window.setTimeout(() => {
      setDone(false);
    }, CELEBRATE_MS);
    return () => {
      window.clearTimeout(timer);
    };
  }, [progress]);

  if (!quest) return null;

  return (
    <div className={cx(done && styles.questDone)}>
      <QuestCardView
        name={quest.title}
        condition={quest.condition}
        {...(roomy
          ? { progress }
          : // Nothing done yet needs no chip: it would be a zero sitting on
            // the card from the moment the quest opens.
            progress > 0
            ? { progressLabel: formatPercent(progress * 100) }
            : {})}
        testId="quest-card"
      />
    </div>
  );
}
