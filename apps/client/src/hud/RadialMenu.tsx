/**
 * The radial action wheel: a gold house button with action pills around it.
 * The HUD board's primary affordance, anchored above the right thumb rather
 * than dead centre so it stays reachable on a phone.
 *
 * **Stand-in.** Agent A1 owns `apps/client/src/ui`; when a `RadialMenu`
 * lands there with these props, delete this file and change the import.
 */

import type { ReactNode } from 'react';
import { House } from 'lucide-react';
import { tap } from '../ui/haptics.ts';
import { cx } from '../ui/cx.ts';
import styles from './hud.module.css';

export interface RadialItem {
  readonly id: string;
  readonly label: string;
  readonly icon: ReactNode;
  readonly onSelect: () => void;
  readonly disabled?: boolean;
}

export interface RadialMenuProps {
  readonly open: boolean;
  readonly onToggle: (open: boolean) => void;
  readonly items: readonly RadialItem[];
  readonly testId?: string;
}

/**
 * Where each pill sits, in degrees clockwise from east. The wheel is anchored
 * over the right thumb, so every pill opens to the left of the core: away
 * from the screen edge, and clear of the thumb that opened it.
 */
const ANGLES = [180, 215, 145, 245, 115];
const RADIUS = 84;

export function RadialMenu({ open, onToggle, items, testId }: RadialMenuProps): React.JSX.Element {
  return (
    <>
      {open ? (
        <div
          className={styles.radialScrim}
          role="presentation"
          onClick={() => {
            onToggle(false);
          }}
        />
      ) : null}
      <div className={cx(styles.radial, open && styles.radialOpen)} data-testid={testId}>
        {items.map((item, index) => {
          const angle = ((ANGLES[index % ANGLES.length] ?? 0) * Math.PI) / 180;

          return (
            <button
              key={item.id}
              type="button"
              className={styles.radialItem}
              disabled={item.disabled === true}
              style={{
                left: `${50 + (Math.cos(angle) * RADIUS * 100) / 232}%`,
                top: `${50 + (Math.sin(angle) * RADIUS * 100) / 232}%`,
                transitionDelay: open ? `${index * 28}ms` : '0ms',
                visibility: open ? 'visible' : 'hidden',
              }}
              onClick={() => {
                tap();
                item.onSelect();
                onToggle(false);
              }}
            >
              {item.icon}
              {item.label}
            </button>
          );
        })}

        <button
          type="button"
          className={styles.radialCore}
          aria-expanded={open}
          aria-label={open ? 'Close actions' : 'Open actions'}
          onClick={() => {
            tap();
            onToggle(!open);
          }}
          data-testid="radial-core"
        >
          <House size={26} aria-hidden />
        </button>
      </div>
    </>
  );
}
