import type { ReactNode } from 'react';
import { CalendarClock } from './icons/index.ts';
import { Button } from './Button.tsx';
import styles from './AlertCard.module.css';

export interface AlertCardProps {
  readonly title: string;
  /** How long is left. One short line. */
  readonly countdown: string;
  readonly actionLabel: string;
  readonly onAction: () => void;
  readonly icon?: ReactNode;
  readonly testId?: string;
}

/** The "Rent Due Soon!" card from the HUD board's bottom right. */
export function AlertCard({
  title,
  countdown,
  actionLabel,
  onAction,
  icon,
  testId,
}: AlertCardProps): React.JSX.Element {
  return (
    <article className={styles.card} data-testid={testId}>
      <span className={styles.icon} aria-hidden="true">
        {icon ?? <CalendarClock size={18} />}
      </span>
      <h3 className={styles.title}>{title}</h3>
      <div className={styles.action}>
        <Button size="s" variant="secondary" onClick={onAction}>
          {actionLabel}
        </Button>
      </div>
      <p className={styles.countdown}>{countdown}</p>
    </article>
  );
}
