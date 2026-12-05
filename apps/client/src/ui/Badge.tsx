import { cx } from './cx.ts';
import styles from './Badge.module.css';

export type BadgeTone = 'gold' | 'jade' | 'coral' | 'quiet';

export interface BadgeProps {
  /** A count, or a very short word: "New", "Host", "3". */
  readonly children: string | number;
  readonly tone?: BadgeTone;
  /**
   * What the badge means, for a screen reader: "3 unread messages". Without
   * it a bare number is read out as a stray digit.
   */
  readonly label?: string;
  /** Sit on the top right corner of the nearest positioned parent. */
  readonly corner?: boolean;
  readonly testId?: string;
}

/** A count or a one-word status, on a tab, a row or a tile. */
export function Badge({
  children,
  tone = 'coral',
  label,
  corner = false,
  testId,
}: BadgeProps): React.JSX.Element {
  const text = typeof children === 'number' ? (children > 99 ? '99+' : String(children)) : children;

  return (
    <span
      className={cx(styles.badge, styles[tone], corner && styles.corner)}
      data-testid={testId}
      {...(label === undefined ? { 'aria-hidden': true } : { role: 'status', 'aria-label': label })}
    >
      {text}
    </span>
  );
}
