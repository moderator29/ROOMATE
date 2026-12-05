import { CircleAlert } from 'lucide-react';
import { Meter } from './Meter.tsx';
import styles from './QuestCard.module.css';

export interface QuestCardProps {
  readonly name: string;
  /** What finishes it. One short line. */
  readonly condition: string;
  /** 0 to 1. Leave out for a quest with nothing to count. */
  readonly progress?: number;
  readonly testId?: string;
}

/** The flat's current objective, bottom left on the HUD board. */
export function QuestCard({
  name,
  condition,
  progress,
  testId,
}: QuestCardProps): React.JSX.Element {
  return (
    <article className={styles.card} data-testid={testId}>
      <span className={styles.icon} aria-hidden="true">
        <CircleAlert size={19} strokeWidth={2.8} />
      </span>
      <span className={styles.kicker}>Current Quest</span>
      <h3 className={styles.name}>{name}</h3>
      <p className={styles.condition}>{condition}</p>
      {progress === undefined ? null : (
        <div className={styles.progress}>
          <Meter label={`${name} progress`} value={progress} slim tone="gold" />
        </div>
      )}
    </article>
  );
}
