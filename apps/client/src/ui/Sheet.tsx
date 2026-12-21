import { createPortal } from 'react-dom';
import { t } from '@roomate/content';
import type { ReactNode } from 'react';
import { X } from './icons/index.ts';
import { cx } from './cx.ts';
import { feedback, useOpenCloseFeedback } from './feedback.ts';
import { SheetHandle } from './SheetHandle.tsx';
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
  /** Night glass (the default) or the phone's paper (`ui/finish.module.css`). */
  readonly finish?: 'night' | 'light';
}

/**
 * Secondary content that slides in over the screen: a bottom sheet held
 * upright, with a handle to pull it shut, and a side panel on a window wider
 * than it is tall, where there is room beside the game.
 *
 * Drawn into the document body rather than where it is written. `Screen`
 * puts its scrolling middle and its fixed footer in two stacking contexts,
 * and a sheet written inside a screen's content is therefore inside the
 * middle one — so on a phone the screen's own action bar sat on top of the
 * sheet, over the sheet's buttons, and the player could not press them. A
 * portal takes the sheet out of that argument entirely.
 */
export function Sheet({
  open,
  title,
  onClose,
  children,
  testId,
  finish = 'night',
}: SheetProps): React.JSX.Element | null {
  const panel = useDismissable(open, onClose);
  const { mounted, state } = usePresence(open, EXIT_MS);
  useOpenCloseFeedback(open);
  if (!mounted) return null;

  const leaving = state === 'leaving';

  return createPortal(
    <>
      <div
        className={cx(styles.scrim, leaving && styles.scrimOut)}
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        className={cx(styles.panel, finish === 'light' && styles.light, leaving && styles.panelOut)}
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
        <SheetHandle onClose={onClose} />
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
    </>,
    document.body,
  );
}
