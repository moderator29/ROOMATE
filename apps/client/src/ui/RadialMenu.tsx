import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { House, X } from 'lucide-react';
import { cx } from './cx.ts';
import { tap } from './haptics.ts';
import { vars } from './style.ts';
import styles from './RadialMenu.module.css';

export interface RadialAction {
  readonly id: string;
  readonly label: string;
  readonly icon: ReactNode;
  readonly onSelect: () => void;
  readonly disabled?: boolean;
}

export interface RadialMenuProps {
  readonly actions: readonly RadialAction[];
  /** How far the pills sit from the centre button, in pixels. */
  readonly radius?: number;
  /** The fan, in degrees. 0 points right, 90 points straight up. */
  readonly arcFrom?: number;
  readonly arcTo?: number;
  readonly centreIcon?: ReactNode;
  readonly centreLabel?: string;
  readonly testId?: string;
}

/**
 * The action wheel. The caller places it — the HUD anchors it above the right
 * thumb — and this owns the opening, the stagger and the geometry.
 */
export function RadialMenu({
  actions,
  radius = 104,
  arcFrom = 164,
  arcTo = 16,
  centreIcon,
  centreLabel = 'Actions',
  testId,
}: RadialMenuProps): React.JSX.Element {
  const [open, setOpen] = useState(false);
  const last = Math.max(1, actions.length - 1);

  // Escape closes the wheel, the same key that closes the sheet and the modal.
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div className={cx(styles.wheel, open && styles.open)} data-testid={testId}>
      {open ? (
        <div
          className={styles.scrim}
          onClick={() => {
            setOpen(false);
          }}
          aria-hidden="true"
        />
      ) : null}

      {open
        ? actions.map((action, index) => {
            const degrees = arcFrom + ((arcTo - arcFrom) * index) / last;
            const radians = (degrees * Math.PI) / 180;
            return (
              <button
                key={action.id}
                type="button"
                className={styles.item}
                disabled={action.disabled ?? false}
                style={vars({
                  '--x': `${(Math.cos(radians) * radius).toFixed(1)}px`,
                  '--y': `${(-Math.sin(radians) * radius).toFixed(1)}px`,
                  '--i': String(index),
                })}
                onClick={() => {
                  tap();
                  setOpen(false);
                  action.onSelect();
                }}
                data-testid={`radial-${action.id}`}
              >
                <span className={styles.icon} aria-hidden="true">
                  {action.icon}
                </span>
                {action.label}
              </button>
            );
          })
        : null}

      <button
        type="button"
        className={styles.centre}
        aria-expanded={open}
        aria-label={open ? 'Close actions' : centreLabel}
        onClick={() => {
          tap();
          setOpen(!open);
        }}
        data-testid="radial-centre"
      >
        {/* Open, the button closes the wheel, so it says so with a cross. A
            rotated house reads as a house someone knocked over. */}
        {open ? (
          <X size={28} strokeWidth={3} />
        ) : (
          (centreIcon ?? <House size={28} strokeWidth={2.6} />)
        )}
      </button>
    </div>
  );
}
