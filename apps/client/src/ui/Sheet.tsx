import { useState } from 'react';
import { createPortal } from 'react-dom';
import { t } from '@roomate/content';
import type { ReactNode } from 'react';
import { IconButton } from '../kit/index.ts';
import { X } from './icons/index.ts';
import { cx } from './cx.ts';
import { useOpenCloseFeedback } from './feedback.ts';
import { SheetHandle } from './SheetHandle.tsx';
import { useGround } from './useGround.ts';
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
  /** Daylight at any hour. Left out, the game's clock decides (`useGround`). */
  readonly finish?: 'light';
  /**
   * A long list over the game: held upright it opens at half the height with
   * the list scrolling in it, and a pull up on the handle makes it tall.
   */
  readonly half?: boolean;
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
 *
 * It wears the kit's sheet and does what `kit/Sheet` does not yet: it stands
 * on the keyboard, a flick closes it, and an upright tablet keeps it along
 * the bottom edge. When the kit has those three this file goes.
 */
export function Sheet({
  open,
  title,
  onClose,
  children,
  testId,
  finish,
  half = false,
}: SheetProps): React.JSX.Element | null {
  const hour = useGround();
  const ground = finish === 'light' ? 'day' : hour;
  const panel = useDismissable(open, onClose);
  const { mounted, state } = usePresence(open, EXIT_MS);
  const [tall, setTall] = useState(false);
  /* Each opening starts at half again. */
  if (!mounted && tall) setTall(false);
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
        className={cx(
          styles.panel,
          ground === 'day' && styles.light,
          half && !tall && styles.half,
          leaving && styles.panelOut,
        )}
        data-rm={ground}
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
        {half ? (
          <SheetHandle
            onClose={() => {
              if (tall) setTall(false);
              else onClose();
            }}
            onOpen={() => {
              setTall(true);
            }}
          />
        ) : (
          <SheetHandle onClose={onClose} />
        )}
        <header className={styles.header}>
          <h2 className={styles.title}>{title}</h2>
          <IconButton icon={X} label={t('kit.sheet.close')} onClick={onClose} feedback="none" />
        </header>
        <div className={styles.body}>{children}</div>
      </div>
    </>,
    document.body,
  );
}
