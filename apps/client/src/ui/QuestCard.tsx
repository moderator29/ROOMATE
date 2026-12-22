import { t } from '@roomate/content';
import { Coin } from '../kit/index.ts';
import { ChevronDown, Flag } from './icons/index.ts';
import { cx } from './cx.ts';
import { Unfold } from './Unfold.tsx';
import styles from './QuestCard.module.css';

export interface QuestCardProps {
  readonly name: string;
  /** What finishes it. One short line. */
  readonly condition: string;
  /** 0 to 1: the ring round the mark. */
  readonly progress: number;
  /** How far along, in words: "50%", "1 of 3". Left out before it starts. */
  readonly progressLabel?: string;
  /** What finishing it pays, already written out. */
  readonly reward: string;
  readonly open: boolean;
  readonly onToggle: () => void;
  readonly testId?: string;
}

/**
 * The flat's current objective: one line, its name and how far along it is.
 * Pressed, it opens under itself to say what finishes it and what it pays.
 */
export function QuestCard({
  name,
  condition,
  progress,
  progressLabel,
  reward,
  open,
  onToggle,
  testId,
}: QuestCardProps): React.JSX.Element {
  return (
    <article className={cx(styles.card, open && styles.open)} data-testid={testId}>
      <button
        type="button"
        className={styles.line}
        aria-expanded={open}
        aria-label={[name, progressLabel, open ? t('hud.quest.close') : t('hud.quest.open')]
          .filter((part) => part !== undefined)
          .join(', ')}
        onClick={onToggle}
        data-testid="quest-toggle"
      >
        <span className={styles.mark} aria-hidden="true">
          <svg className={styles.ring} viewBox="0 0 24 24">
            <circle cx="12" cy="12" r="10.5" pathLength="1" />
            <circle
              className={styles.done}
              cx="12"
              cy="12"
              r="10.5"
              pathLength="1"
              strokeDasharray={`${String(Math.min(1, progress))} 1`}
            />
          </svg>
          <Flag size={14} />
        </span>
        <span className={styles.name}>{name}</span>
        {progressLabel === undefined ? null : (
          <span key={progressLabel} className={styles.count} data-testid="quest-count">
            {progressLabel}
          </span>
        )}
        <ChevronDown className={styles.caret} size={14} aria-hidden />
      </button>
      <Unfold open={open} from="within">
        <div className={styles.brief}>
          <p className={styles.condition} data-testid="quest-condition">
            {condition}
          </p>
          <p className={styles.reward}>
            <Coin className={styles.coin} />
            {t('hud.quest.reward')} <strong>{reward}</strong>
          </p>
        </div>
      </Unfold>
    </article>
  );
}
