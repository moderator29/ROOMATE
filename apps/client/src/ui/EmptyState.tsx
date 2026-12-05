import type { ReactNode } from 'react';
import styles from './EmptyState.module.css';

export interface EmptyStateProps {
  /** A Lucide icon at 40px or so. Never a blank panel. */
  readonly icon: ReactNode;
  readonly title: string;
  readonly line: string;
  readonly action?: ReactNode;
  readonly testId?: string;
}

/** An honest nothing-here: a drawing, a heading and a written line. */
export function EmptyState({
  icon,
  title,
  line,
  action,
  testId,
}: EmptyStateProps): React.JSX.Element {
  return (
    <div className={styles.empty} data-testid={testId}>
      <span className={styles.art} aria-hidden="true">
        {icon}
      </span>
      <h3 className={styles.title}>{title}</h3>
      <p className={styles.line}>{line}</p>
      {action ? <div className={styles.action}>{action}</div> : null}
    </div>
  );
}
