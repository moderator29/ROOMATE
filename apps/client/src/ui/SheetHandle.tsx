import { useEffect, useRef } from 'react';
import { tap } from './haptics.ts';
import styles from './SheetHandle.module.css';

/** How far down, as a share of the sheet's height, a slow pull has to go to close it. */
const CLOSE_SHARE = 0.28;
/** Or how fast it is let go, in pixels a millisecond: a flick closes from anywhere. */
const FLICK = 0.55;
/** Longer than any sheet's way out. */
const CLOSED_BY_MS = 600;
/** Under this many pixels it is still a tap. */
const SLOP = 6;

export interface SheetHandleProps {
  /** Pulled down far enough, or flicked. */
  readonly onClose: () => void;
  /** Pulled or flicked up, for a sheet that rests half shut (the map's). */
  readonly onOpen?: () => void;
}

/**
 * The grab handle along the top of a bottom sheet, held upright.
 *
 * It is drawn only where a sheet stands on the bottom edge; a side sheet has
 * nothing to pull down. The whole top strip of the sheet answers a thumb,
 * the handle and the sheet's own `<header>`, because a 5 pixel bar is a
 * sign and not a target. A press on a key in the header stays a press.
 *
 * It moves its parent with the `translate` property, which the entrance and
 * exit animations never touch (they use `transform`), so the two add up.
 */
export function SheetHandle({ onClose, onOpen }: SheetHandleProps): React.JSX.Element {
  const handle = useRef<HTMLDivElement>(null);
  /* Held in a ref: a caller's new arrow each render must not end a drag. */
  const calls = useRef({ onClose, onOpen });
  useEffect(() => {
    calls.current = { onClose, onOpen };
  }, [onClose, onOpen]);

  useEffect(() => {
    const grip = handle.current;
    const sheet = grip?.parentElement;
    if (grip === null || sheet === null || sheet === undefined) return undefined;
    let drag: { id: number; y: number; at: number; dy: number; speed: number } | null = null;

    const down = (event: PointerEvent): void => {
      if (drag !== null || getComputedStyle(grip).display === 'none') return;
      const from = event.target instanceof Element ? event.target : null;
      if (from === null || from.closest('button, input, a, select, textarea') !== null) return;
      const header = sheet.querySelector('header');
      if (!grip.contains(from) && header?.contains(from) !== true) return;
      drag = { id: event.pointerId, y: event.clientY, at: event.timeStamp, dy: 0, speed: 0 };
    };
    const move = (event: PointerEvent): void => {
      if (drag?.id !== event.pointerId) return;
      const dy = event.clientY - drag.y;
      const elapsed = Math.max(1, event.timeStamp - drag.at);
      drag.speed = (dy - drag.dy) / elapsed;
      drag.at = event.timeStamp;
      drag.dy = dy;
      if (Math.abs(dy) < SLOP) return;
      sheet.style.transition = 'none';
      /* Up is resisted: there is nothing above an open sheet to pull it to. */
      sheet.style.translate = `0 ${String(Math.round(dy > 0 ? dy : dy / 6))}px`;
    };
    const settle = (): void => {
      sheet.style.transition = '';
      sheet.style.translate = '';
    };
    const up = (event: PointerEvent): void => {
      if (drag?.id !== event.pointerId) return;
      const { dy, speed } = drag;
      drag = null;
      if (event.type === 'pointercancel') {
        settle();
        return;
      }
      if (dy > SLOP && (dy > sheet.offsetHeight * CLOSE_SHARE || speed > FLICK)) {
        tap();
        sheet.style.transition = '';
        /* A sheet that only rests lower comes back to its own place; one that
           is closing leaves from where the thumb let it go. */
        if (calls.current.onOpen !== undefined) sheet.style.translate = '';
        calls.current.onClose();
        /* If its owner kept it open after all, it goes back where it was. */
        window.setTimeout(() => {
          if (!sheet.inert) settle();
        }, CLOSED_BY_MS);
        return;
      }
      if (dy < -SLOP) calls.current.onOpen?.();
      settle();
    };

    sheet.addEventListener('pointerdown', down);
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    return () => {
      sheet.removeEventListener('pointerdown', down);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      settle();
    };
  }, []);

  return (
    <div ref={handle} className={styles.handle} aria-hidden="true" data-testid="sheet-handle" />
  );
}
