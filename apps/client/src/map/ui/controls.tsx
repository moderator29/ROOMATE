/**
 * The map's controls, in one file, so they can be swapped in one place.
 *
 * Lane 25 (Cloud C) owns ROOMATE's icon, button and motion system, built on
 * Lane 5's design system v2. Neither had landed on any branch when the map
 * was built (14 December, late night), so the map draws its buttons, chips
 * and icon buttons here, to v2's published sizes (controls 36 to 40 px inside
 * 44 px touch areas, icons 18 px, chips 28 px, text 14 px and up) and states
 * (rest, hover, pressed, disabled, focus). Every screen in `map/ui` uses
 * these and nothing else; when Lane 25's parts land, each of these becomes
 * a one-line wrapper round its part, and no screen changes.
 */

import type { ReactNode } from 'react';
import { cx } from '../../ui/index.ts';
import styles from './controls.module.css';

interface Common {
  readonly onClick: () => void;
  readonly disabled?: boolean;
  readonly testId?: string;
}

export function MapIconButton({
  icon,
  label,
  onClick,
  disabled,
  pressed,
  flat,
  testId,
}: Common & {
  readonly icon: ReactNode;
  readonly label: string;
  /** Shown as a toggle when set. */
  readonly pressed?: boolean;
  /** On a sheet rather than floating over the map: no shadow. */
  readonly flat?: boolean;
}): React.JSX.Element {
  return (
    <button
      type="button"
      className={cx(
        styles.icon,
        flat === true && styles.iconFlat,
        pressed === true && styles.iconOn,
      )}
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      aria-pressed={pressed}
      data-testid={testId}
    >
      {icon}
    </button>
  );
}

export function MapButton({
  children,
  onClick,
  disabled,
  tone = 'primary',
  icon,
  testId,
}: Common & {
  readonly children: ReactNode;
  readonly tone?: 'primary' | 'secondary';
  readonly icon?: ReactNode;
}): React.JSX.Element {
  return (
    <button
      type="button"
      className={tone === 'primary' ? styles.primary : styles.secondary}
      onClick={onClick}
      disabled={disabled}
      data-testid={testId}
    >
      {icon === undefined ? null : <span aria-hidden="true">{icon}</span>}
      {children}
    </button>
  );
}

export function MapChip({
  children,
  on,
  onClick,
  dot,
  testId,
}: Common & {
  readonly children: ReactNode;
  readonly on: boolean;
  /** A small accent dot: place colour as the accent layer only. */
  readonly dot?: boolean;
}): React.JSX.Element {
  return (
    <button
      type="button"
      className={cx(styles.chip, on && styles.chipOn)}
      aria-pressed={on}
      onClick={onClick}
      data-testid={testId}
    >
      {dot === true ? <span className={styles.chipDot} aria-hidden="true" /> : null}
      {children}
    </button>
  );
}
