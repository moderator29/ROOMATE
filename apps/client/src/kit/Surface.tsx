import type { ReactNode } from 'react';
import { cx } from '../ui/cx.ts';
import styles from './Surface.module.css';

export type Ground = 'day' | 'ink';

export interface SurfaceProps {
  /** Which of the two grounds everything inside stands on. */
  readonly ground: Ground;
  readonly children: ReactNode;
  /** Layout only. The ground's colours are the component's. */
  readonly className?: string | undefined;
  readonly testId?: string;
}

/**
 * One of the two grounds, daylight or ink. Every kit component inside reads
 * its colours from the ground it stands on, so the same Button is ink on
 * daylight and white on ink without being told.
 */
export function Surface({ ground, children, className, testId }: SurfaceProps): React.JSX.Element {
  return (
    <div className={cx(styles.surface, className)} data-rm={ground} data-testid={testId}>
      {children}
    </div>
  );
}
