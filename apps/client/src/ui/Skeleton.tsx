import { cx } from './cx.ts';
import styles from './Skeleton.module.css';

export interface SkeletonProps {
  readonly width?: string | number;
  readonly height?: string | number;
  readonly circle?: boolean;
  readonly className?: string;
}

/** A shimmering placeholder, so a wait is never a blank gap. */
export function Skeleton({
  width = '100%',
  height = 16,
  circle = false,
  className,
}: SkeletonProps): React.JSX.Element {
  return (
    <span
      className={cx(styles.skeleton, circle && styles.circle, className)}
      style={{ width, height }}
      aria-hidden="true"
    />
  );
}
