/**
 * A bottom sheet.
 *
 * **Stand-in.** Agent A1 owns `apps/client/src/ui`; when a `Sheet` lands
 * there with these props, delete this file and change the import.
 */

import { useEffect, type ReactNode } from 'react';
import { X } from 'lucide-react';
import styles from './hud.module.css';

export interface SheetProps {
  readonly open: boolean;
  readonly title: string;
  /** One line under the title. */
  readonly line?: string;
  readonly onClose: () => void;
  readonly children: ReactNode;
  readonly testId?: string;
}

export function Sheet({
  open,
  title,
  line,
  onClose,
  children,
  testId,
}: SheetProps): React.JSX.Element | null {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <>
      <div className={styles.scrim} onClick={onClose} role="presentation" />
      <div className={styles.sheet} role="dialog" aria-label={title} data-testid={testId}>
        <header className={styles.sheetHead}>
          <h2 className={styles.sheetTitle}>{title}</h2>
          <button type="button" className={styles.iconButton} onClick={onClose} aria-label="Close">
            <X size={20} aria-hidden />
          </button>
        </header>
        {line === undefined ? null : <p className={styles.sheetLine}>{line}</p>}
        {children}
      </div>
    </>
  );
}
