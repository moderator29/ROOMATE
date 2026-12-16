/**
 * ROOMATE's own ornament: the crown line. A gold hairline that draws itself
 * out and ends in the crown's jewel and a small crown, and its quieter twin
 * under a block, a line either side of one jewel. Used where a title wants
 * a flourish (the hero, the section heads), never as decoration on its own.
 */

import { cx } from '../../ui/cx.ts';
import { Crown } from './Crown.tsx';
import styles from './brand.module.css';

export interface FlourishProps {
  /** `line` trails off a title into a crown; `rule` sits under a block. */
  readonly kind: 'line' | 'rule';
  /** Draws itself on after this many milliseconds. */
  readonly delay?: number | undefined;
  readonly className?: string | undefined;
}

export function Flourish({ kind, delay = 0, className }: FlourishProps): React.JSX.Element {
  const timing = { animationDelay: `${delay}ms` };
  if (kind === 'line') {
    return (
      <span className={cx(styles.flourish, className)} aria-hidden="true">
        <span className={styles.flourishStroke} style={timing} />
        <span className={styles.flourishJewel} style={{ animationDelay: `${delay + 420}ms` }} />
        <span className={styles.flourishCrown} style={{ animationDelay: `${delay + 560}ms` }}>
          <Crown size={22} />
        </span>
      </span>
    );
  }
  return (
    <span className={cx(styles.rule, className)} aria-hidden="true">
      <span className={styles.ruleSide} style={timing} />
      <span className={styles.ruleJewel} style={{ animationDelay: `${delay + 300}ms` }} />
      <span className={styles.ruleSideEnd} style={timing} />
    </span>
  );
}
