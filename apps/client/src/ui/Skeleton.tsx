import { cx } from './cx.ts';
import { vars } from './style.ts';
import styles from './Skeleton.module.css';

export interface SkeletonProps {
  readonly width?: string | number;
  readonly height?: string | number;
  readonly circle?: boolean;
  /**
   * Draw several bars instead of one, the last of them short, which is what
   * a paragraph of text looks like before it arrives. `height` is the height
   * of one bar.
   */
  readonly lines?: number;
  readonly className?: string;
}

/** A shimmering placeholder, so a wait is never a blank gap. */
export function Skeleton({
  width = '100%',
  height = 16,
  circle = false,
  lines = 1,
  className,
}: SkeletonProps): React.JSX.Element {
  const count = Math.max(1, Math.round(lines));

  if (count === 1) {
    return (
      <span
        className={cx(styles.skeleton, circle && styles.circle, className)}
        style={{ width, height }}
        aria-hidden="true"
      />
    );
  }

  return (
    <span className={cx(styles.stack, className)} style={{ width }} aria-hidden="true">
      {Array.from({ length: count }, (_unused, index) => (
        <span
          key={index}
          className={styles.skeleton}
          /* Each bar starts its shimmer a beat later, so the block reads as
             one sweep of light rather than several bars flashing together.
             One stagger step, the same one the rest of the kit uses. */
          style={vars({ '--delay': `calc(var(--stagger) * ${String(index)})` }, { height })}
        />
      ))}
    </span>
  );
}
