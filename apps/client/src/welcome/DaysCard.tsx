/** The front door's days played: a card only where there is a count to show. */

import { frontLine } from '@roomate/content';
import { useDailyStreak } from '../state/dailyStreak.ts';
import styles from './frontDoor.module.css';

export function DaysCard({
  lines,
}: {
  readonly lines: readonly string[];
}): React.JSX.Element | null {
  const shows = useDailyStreak((s) => s.shows);
  if (!shows) return null;
  return (
    <section
      className={styles.card}
      aria-label={frontLine('front.streak.heading')}
      data-testid="front-days"
    >
      <h2 className={styles.cardHead}>{frontLine('front.streak.heading')}</h2>
      {lines.map((line) => (
        <p key={line} className={styles.cardLine}>
          {line}
        </p>
      ))}
    </section>
  );
}
