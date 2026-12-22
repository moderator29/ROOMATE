/**
 * The way into a place that has no picture of its own yet: two pale doors
 * with its name across them, and the line filling where they meet the floor.
 * They part in the middle onto the place, already drawn.
 */

import type { ReactNode } from 'react';
import { cx } from '../ui/index.ts';
import styles from './plainDoors.module.css';

export interface PlainDoorsProps {
  readonly open: boolean;
  /** 0 to 1 of what is really done. */
  readonly fraction: number;
  readonly name: string | undefined;
  readonly children?: ReactNode;
}

export function PlainDoors({ open, fraction, name, children }: PlainDoorsProps): React.JSX.Element {
  return (
    <div className={cx(styles.stage, open && styles.open)}>
      <span className={styles.door} />
      <span className={cx(styles.door, styles.right)} />
      <div className={styles.words}>
        {name === undefined ? null : <span className={styles.name}>{name}</span>}
        {children}
      </div>
      <span className={styles.line} aria-hidden="true">
        <span className={styles.fill} style={{ transform: `scaleX(${fraction.toFixed(3)})` }} />
      </span>
    </div>
  );
}
