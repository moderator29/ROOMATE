/**
 * The map's controls: Lane 5's design system v2 kit, behind one seam.
 *
 * Every screen in `map/ui` draws every control through these, and these are
 * thin wrappers round the kit's family members (`ui/Button`,
 * `ui/IconButton`, `ui/Chip`): no screen in the map writes a raw button element
 * (`./controls.test.ts` fails if one does). Where the map needs the family
 * member in a map shape (a pin, a list row, a way to choose), the wrapper
 * gives it a class whose rules restyle the member's surface and keep its
 * states, focus ring and 44 px reach. When Lane 25's parts replace the kit's,
 * this file is the only one in the map that changes.
 */

import type { ReactNode } from 'react';
import { Button, Chip, IconButton, cx } from '../../ui/index.ts';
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
  readonly tone?: 'primary' | 'gold' | 'secondary';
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

/** A destination's pin on the map: the icon key, drawn as a disc in its accent. */
export function MapPin({
  icon,
  label,
  onClick,
  chosen,
  testId,
}: Common & {
  readonly icon: ReactNode;
  readonly label: string;
  readonly chosen: boolean;
}): React.JSX.Element {
  return (
    <span className={cx(styles.pinKey, chosen && styles.pinKeyOn)}>
      <IconButton
        icon={icon}
        label={label}
        onClick={onClick}
        {...(testId === undefined ? {} : { testId })}
      />
    </span>
  );
}

/** A row in a list or a panel: the quiet worded control, laid out as a row. */
export function MapRow({
  children,
  onClick,
  disabled,
  dim,
  testId,
}: Common & { readonly children: ReactNode; readonly dim?: boolean }): React.JSX.Element {
  return (
    <span className={cx(styles.rowKey, dim === true && styles.rowKeyDim)}>
      <Button
        variant="ghost"
        block
        onClick={onClick}
        disabled={disabled ?? false}
        {...(testId === undefined ? {} : { testId })}
      >
        {children}
      </Button>
    </span>
  );
}

/** A name on the map that opens its place: the quiet worded control, as text. */
export function MapLabelButton({
  children,
  onClick,
  testId,
}: Common & { readonly children: ReactNode }): React.JSX.Element {
  return (
    <span className={styles.labelKey}>
      <Button variant="ghost" onClick={onClick} {...(testId === undefined ? {} : { testId })}>
        {children}
      </Button>
    </span>
  );
}

/** One way to choose among several: the chip, laid out as a full row. */
export function MapChoice({
  children,
  on,
  onClick,
  disabled,
  testId,
}: Common & { readonly children: ReactNode; readonly on: boolean }): React.JSX.Element {
  return (
    <span className={styles.choiceKey}>
      <Chip
        selected={on}
        onClick={onClick}
        disabled={disabled ?? false}
        {...(testId === undefined ? {} : { testId })}
      >
        {children}
      </Chip>
    </span>
  );
}
