import type { ReactNode } from 'react';
import { cx } from '../ui/cx.ts';
import { useGround, type GroundAsk } from './useGround.ts';
import styles from './Surface.module.css';

export type Ground = 'day' | 'ink';

export interface SurfaceProps {
  /**
   * Which of the two grounds everything inside stands on. `clock` and
   * `clock-live` take it from the game's clock (`useGround`).
   */
  readonly ground: GroundAsk;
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
  const stands = useGround(ground);
  return (
    <div className={cx(styles.surface, className)} {...stands} data-testid={testId}>
      {children}
    </div>
  );
}
