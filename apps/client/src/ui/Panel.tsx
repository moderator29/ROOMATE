import type { ReactNode } from 'react';
import { cx } from './cx.ts';
import styles from './Panel.module.css';

export interface PanelProps {
  readonly children: ReactNode;
  /** Optional heading bar across the top of the card. */
  readonly title?: string;
  /** Sits on the right of the heading bar. */
  readonly action?: ReactNode;
  /** Drop the inner padding, for lists that draw their own. */
  readonly flush?: boolean;
  readonly raised?: boolean;
  readonly className?: string;
  readonly testId?: string;
}

/** The standard raised surface: night lift, edge border, rounded corners. */
export function Panel({
  children,
  title,
  action,
  flush = false,
  raised = true,
  className,
  testId,
}: PanelProps): React.JSX.Element {
  return (
    <section
      className={cx(styles.panel, raised && styles.raised, flush && styles.flush, className)}
      data-testid={testId}
    >
      {title === undefined ? null : (
        <header className={styles.header}>
          <h2 className={styles.title}>{title}</h2>
          {action}
        </header>
      )}
      <div className={styles.body}>{children}</div>
    </section>
  );
}
