import { t } from '@roomate/content';
import type { ReactNode } from 'react';
import { X } from 'lucide-react';
import { cx } from './cx.ts';
import { feedback, useOpenCloseFeedback } from './feedback.ts';
import { useDismissable } from './useDismissable.ts';
import { usePresence } from './usePresence.ts';
import styles from './Sheet.module.css';

/** Must match the exit animation in Sheet.module.css. */
const EXIT_MS = 220;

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
  const { mounted, state } = usePresence(open, EXIT_MS);
  useOpenCloseFeedback(open);
  if (!mounted) return null;

  const leaving = state === 'leaving';

  return (
    <>
      <div
        className={cx(styles.scrim, leaving && styles.scrimOut)}
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        className={cx(styles.panel, leaving && styles.panelOut)}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        /* While it animates out it is a ghost: focus has already gone back
           to whatever opened it, and nothing in here should be reachable. */
        inert={leaving}
        tabIndex={-1}
        ref={panel}
        data-testid={testId}
      >
        <div className={styles.grabber} aria-hidden="true" />
        <header className={styles.header}>
          <h2 className={styles.title}>{title}</h2>
          <button
            type="button"
            className={styles.close}
            onClick={() => {
              feedback('none');
              onClose();
            }}
            aria-label={t('kit.sheet.close')}
          >
            <X size={20} strokeWidth={2.6} />
          </button>
        </header>
        <div className={styles.body}>{children}</div>
      </div>
    </>
  );
}
