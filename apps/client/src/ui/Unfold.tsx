import type { ReactNode } from 'react';
import { cx } from './cx.ts';
import { usePresence } from './usePresence.ts';
import styles from './Unfold.module.css';

/** Must match `--motion-exit`, which the way out runs on. */
const EXIT_MS = 180;

export interface UnfoldProps {
  readonly open: boolean;
  /**
   * Which edge it opens from: the key it belongs to is on that side. `within`
   * is for a plate that grows to hold it, so the plate's own edge moves.
   */
  readonly from: 'above' | 'below' | 'within';
  readonly children: ReactNode;
  readonly className?: string | undefined;
  readonly testId?: string;
}

/**
 * The one way a small panel opens over the room and shuts again: it grows
 * out of its own key and goes back into it, quicker than it came.
 *
 * Shutting, it is a picture of itself: nothing in it can be pressed or read
 * out, and it is gone when the motion is.
 */
export function Unfold({
  open,
  from,
  children,
  className,
  testId,
}: UnfoldProps): React.JSX.Element | null {
  const { mounted } = usePresence(open, EXIT_MS);
  if (!mounted && !open) return null;
  return (
    <div
      className={cx(styles.unfold, className)}
      data-from={from}
      data-leaving={open ? undefined : ''}
      inert={!open}
      data-testid={testId}
    >
      {children}
    </div>
  );
}
