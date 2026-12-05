import { useEffect, useRef } from 'react';

/**
 * Shared behaviour for the sheet and the modal: Escape closes it, and the
 * panel takes focus when it opens so a keyboard lands inside the dialog.
 */
export function useDismissable(
  open: boolean,
  onClose: () => void,
): React.RefObject<HTMLDivElement | null> {
  const panel = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    panel.current?.focus();
    const onKey = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  return panel;
}
