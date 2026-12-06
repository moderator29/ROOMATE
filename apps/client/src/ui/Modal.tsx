import type { ReactNode } from 'react';
import { cx } from './cx.ts';
import { useOpenCloseFeedback } from './feedback.ts';
import { useDismissable } from './useDismissable.ts';
import { usePresence } from './usePresence.ts';
import styles from './Modal.module.css';

/** Must match the exit animation in Modal.module.css. */
const EXIT_MS = 180;

export interface ModalProps {
  readonly open: boolean;
  readonly title: string;
  readonly onClose: () => void;
  readonly children: ReactNode;
  /** Buttons, laid out in a row that wraps on a narrow phone. */
  readonly actions: ReactNode;
  readonly testId?: string;
}

/** A decision the player has to answer before anything else happens. */
export function Modal({
  open,
  title,
  onClose,
  children,
  actions,
  testId,
}: ModalProps): React.JSX.Element | null {
  const panel = useDismissable(open, onClose);
  const { mounted, state } = usePresence(open, EXIT_MS);
  useOpenCloseFeedback(open);
  if (!mounted) return null;

  const leaving = state === 'leaving';

  return (
    <div className={cx(styles.scrim, leaving && styles.scrimOut)} onClick={onClose}>
      <div
        className={cx(styles.panel, leaving && styles.panelOut)}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        inert={leaving}
        tabIndex={-1}
        ref={panel}
        onClick={(event) => {
          event.stopPropagation();
        }}
        data-testid={testId}
      >
        <h2 className={styles.title}>{title}</h2>
        <div className={styles.body}>{children}</div>
        <div className={styles.actions}>{actions}</div>
      </div>
    </div>
  );
}
