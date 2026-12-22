import { useEffect, useRef } from 'react';
import { holdDismiss } from './dismissStack.ts';
import { useLeaving } from './leaving.ts';

/** Everything a keyboard can land on inside a dialog. */
const FOCUSABLE =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * Shared behaviour for the sheet and the modal: Escape closes it, the panel
 * takes focus when it opens so a keyboard lands inside the dialog, Tab stays
 * inside it while it is open, and the control that opened it gets focus back
 * when it closes. Without the trap, Tab walks out of an `aria-modal` dialog
 * and onto the screen behind it, which a screen reader is being told is not
 * there.
 */
export function useDismissable(
  open: boolean,
  onClose: () => void,
): React.RefObject<HTMLDivElement | null> {
  const panel = useRef<HTMLDivElement | null>(null);
  const leaving = useLeaving();

  useEffect(() => {
    /* Escape goes to the screen arriving, never to a sheet of the one being left. */
    if (!open || leaving) return;
    /* While this is up, Escape belongs to it and not to the screen under
     * it. See `dismissStack.ts`. */
    const release = holdDismiss();
    const opener = document.activeElement;
    panel.current?.focus({ preventScroll: true });

    const onKey = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') {
        onClose();
        return;
      }
      if (event.key !== 'Tab') return;

      const root = panel.current;
      if (!root) return;
      const stops = Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE));
      if (stops.length === 0) {
        event.preventDefault();
        root.focus({ preventScroll: true });
        return;
      }

      const first = stops[0];
      const last = stops[stops.length - 1];
      // Both are present: the list is non-empty and these are its two ends.
      if (!first || !last) return;

      const active = document.activeElement;
      if (event.shiftKey && (active === first || active === root)) {
        event.preventDefault();
        last.focus({ preventScroll: true });
      } else if (!event.shiftKey && active === last) {
        event.preventDefault();
        first.focus({ preventScroll: true });
      }
    };

    window.addEventListener('keydown', onKey);
    return () => {
      release();
      window.removeEventListener('keydown', onKey);
      if (opener instanceof HTMLElement && opener.isConnected)
        opener.focus({ preventScroll: true });
    };
  }, [open, onClose, leaving]);

  return panel;
}
