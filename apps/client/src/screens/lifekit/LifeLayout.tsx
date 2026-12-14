/**
 * The life screens' one layout: a summary that stays, a list that scrolls.
 *
 * A phone held sideways is 390 pixels tall. Stacked panels put the one
 * figure a screen is for (the balance, the shift, the day) at the top and
 * everything it explains below the fold, so the player read either the
 * number or the reason and never both. Side by side, the summary holds its
 * place at the left edge while the right column scrolls past it, which is
 * how a banking or a store screen reads in landscape. Below 560 pixels of
 * its own width the two stack, summary first.
 *
 * It asks how wide it is (a container query), not how wide the window is:
 * the shell's rail takes a slice of a laptop, and a phone in landscape is
 * wider than a tablet in portrait.
 */

import type { ReactNode } from 'react';
import './motion.css';
import { cx } from '../../ui/index.ts';
import styles from './lifekit.module.css';

export interface LifeLayoutProps {
  /** What the screen is for, at a glance: the figure and its one or two keys. */
  readonly summary: ReactNode;
  /** The lists that explain it. */
  readonly children: ReactNode;
  /**
   * Which edge the summary holds. `end` puts it at the right, under the
   * right thumb, for a screen whose summary ends in the key that commits
   * (Send, Buy): the form is read on the left and confirmed on the right.
   */
  readonly side?: 'start' | 'end';
  readonly testId?: string;
}

export function LifeLayout({
  summary,
  children,
  side = 'start',
  testId,
}: LifeLayoutProps): React.JSX.Element {
  return (
    <div className={styles.frame} data-testid={testId}>
      <div className={cx(styles.layout, side === 'end' && styles.end)}>
        <aside className={styles.summary}>{summary}</aside>
        <div className={styles.content}>{children}</div>
      </div>
    </div>
  );
}
