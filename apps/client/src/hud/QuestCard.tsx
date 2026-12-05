/**
 * The Current Quest card, bottom left on the board: a gold alert mark, the
 * kicker, the quest name and its condition, with a thin progress track.
 *
 * **Stand-in.** Agent A1 owns `apps/client/src/ui`; when a `QuestCard` lands
 * there with these props, delete this file and change the import.
 */

import { CircleAlert } from 'lucide-react';
import { QUEST_COPY } from '@roomate/content';
import { cx } from '../ui/cx.ts';
import { useGameStore } from '../game/store.ts';
import styles from './hud.module.css';

export function QuestCard(): React.JSX.Element | null {
  const quest = useGameStore((s) => s.quest);
  const progress = useGameStore((s) => s.questProgress);
  if (!quest) return null;

  return (
    <div className={cx(styles.card, styles.questCard)} data-testid="quest-card">
      <span className={styles.alertIcon} style={{ color: 'var(--c-gold)' }}>
        <CircleAlert size={22} aria-hidden />
      </span>
      <div>
        <p className={styles.cardKicker}>{QUEST_COPY.heading}</p>
        <h3 className={styles.cardTitle}>{quest.title}</h3>
        <p className={styles.cardLine}>{quest.condition}</p>
        <div className={styles.questTrack}>
          <div className={styles.questFill} style={{ width: `${Math.round(progress * 100)}%` }} />
        </div>
      </div>
    </div>
  );
}
