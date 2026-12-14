/**
 * One titled run of rows on a life screen.
 *
 * Not a panel: the summary is the one surface on the screen, and a list
 * under it reads better as a heading and its rows than as a box inside a
 * box. The heading is a small kicker with an optional count beside it and
 * an optional action at the far end, all on one 28 pixel line.
 */

import type { ReactNode } from 'react';
import { formatNumber } from '@roomate/content';
import { cx } from '../../ui/index.ts';
import styles from './lifekit.module.css';

export interface LifeSectionProps {
  readonly title: string;
  /** A count beside the title. Zero is not drawn. */
  readonly count?: number;
  /** The count is something the player must act on: drawn as trouble. */
  readonly urgent?: boolean;
  /** One small control at the end of the heading line. */
  readonly action?: ReactNode;
  readonly children: ReactNode;
  readonly testId?: string;
}

export function LifeSection({
  title,
  count,
  urgent = false,
  action,
  children,
  testId,
}: LifeSectionProps): React.JSX.Element {
  return (
    <section className={styles.section} data-testid={testId}>
      <header className={styles.sectionHead}>
        <h2 className={styles.sectionTitle}>{title}</h2>
        {count === undefined || count === 0 ? null : (
          <span className={cx(styles.count, urgent && styles.countUrgent)}>
            {formatNumber(count)}
          </span>
        )}
        {action === undefined ? null : <span className={styles.sectionAction}>{action}</span>}
      </header>
      {children}
    </section>
  );
}

/** A quiet line standing in for an empty list: what it is, and why. */
export function LifeQuiet({ children }: { readonly children: ReactNode }): React.JSX.Element {
  return <p className={styles.quiet}>{children}</p>;
}
