import { CircleAlert } from './icons/index.ts';
import { Meter } from './Meter.tsx';
import styles from './QuestCard.module.css';

export interface QuestCardProps {
  readonly name: string;
  /** What finishes it. One short line. */
  readonly condition: string;
  /** 0 to 1. Leave out for a quest with nothing to count. */
  readonly progress?: number;
  /**
   * How far along, in words — "50%", "1/3". Shown as a chip beside the
   * condition, for the narrow layout where the bar is dropped for height.
   */
  readonly progressLabel?: string;
  readonly testId?: string;
}

/** The flat's current objective, bottom left on the HUD board. */
export function QuestCard({
  name,
  condition,
  progress,
  progressLabel,
  testId,
}: QuestCardProps): React.JSX.Element {
  return (
    <article className={styles.card} data-testid={testId}>
      <span className={styles.icon} aria-hidden="true">
        <CircleAlert size={19} strokeWidth={2.8} />
      </span>
      <span className={styles.words}>
        <h3 className={styles.name}>{name}</h3>
        <p className={styles.condition} data-testid="quest-condition">
          {condition}
        </p>
        {progress === undefined ? null : (
          <span className={styles.progress}>
            <Meter label={`${name} progress`} value={progress} slim tone="gold" />
          </span>
        )}
      </span>
      {progressLabel === undefined ? null : (
        <span className={styles.count} data-testid="quest-count">
          {progressLabel}
        </span>
      )}
    </article>
  );
}
