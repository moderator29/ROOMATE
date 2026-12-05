import type { ReactNode } from 'react';
import { X } from 'lucide-react';
import { useDismissable } from './useDismissable.ts';
import styles from './Sheet.module.css';

export interface SheetProps {
  readonly open: boolean;
  readonly title: string;
  readonly onClose: () => void;
  readonly children: ReactNode;
  readonly testId?: string;
}

/**
 * Secondary content that slides in over the screen: a bottom sheet on a
 * phone, a side panel from 768px up, where there is room beside the game.
 */
export function Sheet({
  open,
  title,
  onClose,
  children,
  testId,
}: SheetProps): React.JSX.Element | null {
  const panel = useDismissable(open, onClose);
  if (!open) return null;

  return (
    <>
      <div className={styles.scrim} onClick={onClose} aria-hidden="true" />
      <div
        className={styles.panel}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        ref={panel}
        data-testid={testId}
      >
        <div className={styles.grabber} aria-hidden="true" />
        <header className={styles.header}>
          <h2 className={styles.title}>{title}</h2>
          <button type="button" className={styles.close} onClick={onClose} aria-label="Close">
            <X size={20} strokeWidth={2.6} />
          </button>
        </header>
        <div className={styles.body}>{children}</div>
      </div>
    </>
  );
}
