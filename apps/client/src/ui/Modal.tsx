import type { ReactNode } from 'react';
import { useDismissable } from './useDismissable.ts';
import styles from './Modal.module.css';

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
  if (!open) return null;

  return (
    <div className={styles.scrim} onClick={onClose}>
      <div
        className={styles.panel}
        role="dialog"
        aria-modal="true"
        aria-label={title}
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
