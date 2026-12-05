import type { ReactNode } from 'react';
import { cx } from './cx.ts';
import styles from './Panel.module.css';

/** `gold` gives the card a gold edge, for the one panel that leads a screen. */
export type PanelTone = 'default' | 'gold';

export interface PanelProps {
  readonly children: ReactNode;
  /** Optional heading bar across the top of the card. */
  readonly title?: string;
  /** Sits on the right of the heading bar. */
  readonly action?: ReactNode;
  /** Drop the inner padding, for lists that draw their own. */
  readonly flush?: boolean;
  /** Grow into the spare height of a flex column, and let the body grow too. */
  readonly fill?: boolean;
  readonly raised?: boolean;
  readonly tone?: PanelTone;
  readonly className?: string;
  readonly testId?: string;
}

/** The standard raised surface: night lift, edge border, rounded corners. */
export function Panel({
  children,
  title,
  action,
  flush = false,
  fill = false,
  raised = true,
  tone = 'default',
  className,
  testId,
}: PanelProps): React.JSX.Element {
  return (
    <section
      className={cx(
        styles.panel,
        tone === 'gold' && styles.gold,
        raised && styles.raised,
        flush && styles.flush,
        fill && styles.fill,
        className,
      )}
      data-testid={testId}
    >
      {title === undefined ? null : (
        <header className={styles.header}>
          <h2 className={styles.title}>{title}</h2>
          {action}
        </header>
      )}
      <div className={cx(styles.body, fill && styles.bodyFill)}>{children}</div>
    </section>
  );
}
