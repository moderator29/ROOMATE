import { createPortal } from 'react-dom';
import { useRef, useState, type ReactNode } from 'react';
import { t } from '@roomate/content';
import { X } from '../ui/icons/index.ts';
import { cx } from '../ui/cx.ts';
import { useOpenCloseFeedback } from '../ui/feedback.ts';
import { useDismissable } from '../ui/useDismissable.ts';
import { usePresence } from '../ui/usePresence.ts';
import { vars } from '../ui/style.ts';
import { IconButton } from './IconButton.tsx';
import { useGround, type GroundAsk } from './useGround.ts';
import styles from './Sheet.module.css';

/** Must match `--rm-dur-slow`, the exit in Sheet.module.css. */
/** Must match `--rm-dur-exit-tall`, which the way out runs on. */
const EXIT_MS = 240;

/** How far down a drag has to go before letting go closes the sheet. */
const DRAG_CLOSE_PX = 96;

export interface SheetProps {
  readonly open: boolean;
  readonly title: string;
  readonly onClose: () => void;
  readonly children: ReactNode;
  /** One line under the title. */
  readonly detail?: string | undefined;
  /** Pinned under the scrolling body: the sheet's one or two actions. */
  readonly footer?: ReactNode;
  /**
   * Daylight by default. A sheet opened over play says `clock`: daylight by
   * day, ink while the city's lamps are on, settled as it opens. The map's
   * own sheet says `clock-live` and turns with its picture (`useGround`).
   */
  readonly ground?: GroundAsk;
  readonly testId?: string | undefined;
}

/**
 * Secondary content over the screen. It follows the hold: a bottom sheet on
 * a phone held upright, a side sheet on a short sideways screen and on
 * anything wide, so it never hides the whole game.
 *
 * Upright, the header drags: pull it down past a thumb's width and let go
 * to close. Escape, the scrim and the close key all do the same.
 */
export function Sheet({
  open,
  title,
  onClose,
  children,
  detail,
  footer,
  ground = 'day',
  testId,
}: SheetProps): React.JSX.Element | null {
  const panel = useDismissable(open, onClose);
  const { mounted, state } = usePresence(open, EXIT_MS);
  const [drag, setDrag] = useState(0);
  const start = useRef<number | null>(null);
  useOpenCloseFeedback(open);
  const stands = useGround(ground, open);
  if (!mounted) return null;

  const leaving = state === 'leaving';

  const release = (): void => {
    if (start.current === null) return;
    start.current = null;
    if (drag >= DRAG_CLOSE_PX) onClose();
    setDrag(0);
  };

  return createPortal(
    <div className={styles.layer} {...stands}>
      <div
        className={cx(styles.scrim, leaving && styles.scrimOut)}
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        className={cx(styles.panel, leaving && styles.panelOut, drag > 0 && styles.dragging)}
        style={drag > 0 ? vars({ '--rm-drag': `${String(drag)}px` }) : undefined}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        inert={leaving}
        tabIndex={-1}
        ref={panel}
        data-testid={testId}
      >
        <header
          className={styles.header}
          onPointerDown={(event) => {
            if (event.target instanceof Element && event.target.closest('button')) return;
            start.current = event.clientY;
            event.currentTarget.setPointerCapture(event.pointerId);
          }}
          onPointerMove={(event) => {
            if (start.current !== null) setDrag(Math.max(0, event.clientY - start.current));
          }}
          onPointerUp={release}
          onPointerCancel={release}
        >
          <span className={styles.grabber} aria-hidden="true" />
          <div className={styles.titles}>
            <h2 className={styles.title}>{title}</h2>
            {detail === undefined ? null : <p className={styles.detail}>{detail}</p>}
          </div>
          <IconButton icon={X} label={t('kit.sheet.close')} onClick={onClose} feedback="none" />
        </header>
        <div className={styles.body}>{children}</div>
        {footer === undefined || footer === null ? null : (
          <footer className={styles.footer}>{footer}</footer>
        )}
      </div>
    </div>,
    document.body,
  );
}
