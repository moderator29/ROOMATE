/**
 * The map's controls: Lane 5's design system v2 kit, behind one seam.
 *
 * Every screen in `map/ui` draws its buttons, icon buttons and chips through
 * these three, and these are thin wrappers round the kit (`ui/Button`,
 * `ui/IconButton`, `ui/Chip`). When Lane 25's identity parts replace the
 * kit's, this file is the only one in the map that changes.
 */

import type { ReactNode } from 'react';
import { Button, Chip, IconButton } from '../../ui/index.ts';
import styles from './CityMap.module.css';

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
  testId,
}: Common & { readonly icon: ReactNode; readonly label: string }): React.JSX.Element {
  return (
    <IconButton
      icon={icon}
      label={label}
      onClick={onClick}
      disabled={disabled ?? false}
      {...(testId === undefined ? {} : { testId })}
    />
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
    <Button
      variant={tone}
      block
      onClick={onClick}
      disabled={disabled ?? false}
      {...(icon === undefined ? {} : { icon })}
      {...(testId === undefined ? {} : { testId })}
    >
      {children}
    </Button>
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
    <Chip
      selected={on}
      onClick={onClick}
      {...(dot === true ? { icon: <span className={styles.chipDot} aria-hidden="true" /> } : {})}
      {...(testId === undefined ? {} : { testId })}
    >
      {children}
    </Chip>
  );
}
