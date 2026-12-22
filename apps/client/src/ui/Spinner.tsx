import { cx } from './cx.ts';
import { vars } from './style.ts';
import styles from './Spinner.module.css';

/**
 * `gold` is the brand default on a night surface. `current` takes the colour
 * of the text around it, which is what a button needs: a gold ring on a gold
 * face is an invisible loading state.
 */
export type SpinnerTone = 'gold' | 'current';

export interface SpinnerProps {
  /** Diameter in pixels. */
  readonly size?: number;
  readonly label?: string;
  readonly tone?: SpinnerTone;
}

/** A waiting state that is never a frozen screen. */
export function Spinner({
  size = 28,
  label = 'Loading',
  tone = 'gold',
}: SpinnerProps): React.JSX.Element {
  const thickness = Math.max(2, Math.round(size / 9));
  return (
    <span
      className={cx(styles.spinner, tone === 'current' && styles.current)}
      role="status"
      aria-label={label}
      data-working=""
      style={vars({ '--ring-w': `${String(thickness)}px` }, { width: size, height: size })}
    />
  );
}
