import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { Sparkles, X } from './icons/index.ts';
import { cx } from './cx.ts';
import { tap } from './haptics.ts';
import { usePresence } from './usePresence.ts';
import { vars } from './style.ts';
import styles from './RadialMenu.module.css';

/** Must match `--motion-exit`, which the pills' way out runs on. */
const EXIT_MS = 180;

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
  /**
   * Stack them as one tidy column over the centre, this many pixels apart,
   * instead of fanning them: all one width, along the edge the key is on
   * (`--column-edge` is how far that edge is from the centre). For a key in
   * a corner, where an arc squeezes its top pills onto each other.
   */
  readonly column?: number;
  /** As many as stand over each other; the rest start a second column beside it. */
  readonly rows?: number;
  readonly centreIcon?: ReactNode;
  readonly centreLabel?: string;
  /**
   * How loud the centre button is. Gold is the screen's primary; `night`
   * steps it back to the panel colours for a screen that already has one,
   * which the flat does — the contextual action pill beside it is the thing
   * the game is actually asking the player to do.
   */
  readonly centreTone?: 'gold' | 'night';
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
  column,
  rows = Number.POSITIVE_INFINITY,
  centreIcon,
  centreLabel = 'Actions',
  centreTone = 'gold',
  testId,
}: RadialMenuProps): React.JSX.Element {
  const [open, setOpen] = useState(false);
  const { mounted } = usePresence(open, EXIT_MS);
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
    <div
      className={cx(styles.wheel, open && styles.open, column !== undefined && styles.column)}
      data-testid={testId}
    >
      {open ? (
        <div
          className={styles.scrim}
          onClick={() => {
            setOpen(false);
          }}
          aria-hidden="true"
        />
      ) : null}

      {open || mounted
        ? actions.map((action, index) => {
            const degrees = arcFrom + ((arcTo - arcFrom) * index) / last;
            const radians = (degrees * Math.PI) / 180;
            const x = Math.cos(radians) * radius;
            const y =
              column === undefined
                ? -Math.sin(radians) * radius
                : -((index % rows) + 1) * column - 8;
            return (
              <button
                key={action.id}
                type="button"
                className={styles.item}
                disabled={action.disabled ?? false}
                data-leaving={open ? undefined : ''}
                inert={!open}
                style={vars({
                  '--x': `${x.toFixed(1)}px`,
                  '--y': `${y.toFixed(1)}px`,
                  '--beside': String(Math.floor(index / rows)),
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
        className={cx(styles.centre, centreTone === 'night' && styles.centreNight)}
        aria-expanded={open}
        aria-label={open ? 'Close actions' : centreLabel}
        onClick={() => {
          tap();
          setOpen(!open);
        }}
        data-testid="radial-centre"
      >
        {/* Open, the button closes the wheel, so it says so with a cross.
            Closed, it has to mean "what can I do here" — it used to be a
            house, which is the icon for going home and sits next to a tab
            called Home. */}
        {open ? (
          <X size={28} strokeWidth={3} />
        ) : (
          (centreIcon ?? <Sparkles size={28} strokeWidth={2.6} />)
        )}
      </button>
    </div>
  );
}
