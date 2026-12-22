/**
 * The map's own shapes of the kit's controls.
 *
 * A pin and a district's name are buttons like any other: the kit draws the
 * key and keeps its states, its focus ring and its 44 px reach, and the map's
 * stylesheet gives it the shape. No screen in the map writes a raw button
 * element (`./controls.test.ts` fails if one does).
 */

import type { ReactNode } from 'react';
import { Button, Icon, IconButton } from '../../kit/index.ts';
import type { IconComponent } from '../../ui/icons/index.ts';
import { cx, vars } from '../../ui/index.ts';
import { ArrowUpRight } from './icons.ts';
import styles from './CityMap.module.css';

/** A place on the map: its glyph on its colour, standing on its door. */
export function MapPinKey({
  icon,
  label,
  chosen,
  dim,
  onClick,
  testId,
}: {
  readonly icon: IconComponent;
  readonly label: string;
  readonly chosen: boolean;
  readonly dim: boolean;
  readonly onClick: () => void;
  readonly testId: string;
}): React.JSX.Element {
  return (
    <span className={cx(styles.pinKey, chosen && styles.pinChosen, dim && styles.pinDim)}>
      <IconButton icon={icon} label={label} onClick={onClick} size="s" testId={testId} />
    </span>
  );
}

/** Somebody's face on the map, pressed to see what he is up to. */
export function PersonKey({
  children,
  label,
  onClick,
  testId,
}: {
  readonly children: ReactNode;
  readonly label: string;
  readonly onClick: () => void;
  readonly testId: string;
}): React.JSX.Element {
  return (
    <span className={styles.personKey}>
      <Button variant="quiet" size="s" onClick={onClick} ariaLabel={label} testId={testId}>
        {children}
      </Button>
    </span>
  );
}

/** A district's name, written on the map and pressed to go there. */
export function AreaKey({
  children,
  onClick,
  testId,
}: {
  readonly children: ReactNode;
  readonly onClick: () => void;
  readonly testId: string;
}): React.JSX.Element {
  return (
    <span className={styles.areaKey}>
      <Button variant="quiet" size="s" onClick={onClick} testId={testId}>
        {children}
      </Button>
    </span>
  );
}

/** One of a row of filters: solid when it is on. */
export function FilterKey({
  children,
  on,
  onClick,
  testId,
}: {
  readonly children: ReactNode;
  readonly on: boolean;
  readonly onClick: () => void;
  readonly testId: string;
}): React.JSX.Element {
  return (
    <Button variant={on ? 'secondary' : 'quiet'} size="s" onClick={onClick} testId={testId}>
      {children}
    </Button>
  );
}

/** A key that floats over the drawing, so it stands on its own white ground. */
export function FloatKey({
  icon,
  label,
  onClick,
  testId,
}: {
  readonly icon: IconComponent;
  readonly label: string;
  readonly onClick: () => void;
  readonly testId: string;
}): React.JSX.Element {
  return (
    <span className={styles.floatKey}>
      <IconButton icon={icon} label={label} onClick={onClick} testId={testId} />
    </span>
  );
}

/** This way to somewhere open that the screen does not reach. */
export function SignpostKey({
  icon,
  name,
  label,
  turn,
  onClick,
  testId,
}: {
  readonly icon: IconComponent;
  readonly name: string;
  readonly label: string;
  readonly turn: number;
  readonly onClick: () => void;
  readonly testId: string;
}): React.JSX.Element {
  return (
    <span className={cx(styles.floatKey, styles.signpost)}>
      <Button variant="quiet" onClick={onClick} ariaLabel={label} testId={testId}>
        <span className={styles.signpostIn}>
          <Icon icon={icon} size="m" />
          {name}
          {/* The arrow is drawn pointing up and right. */}
          <span
            className={styles.signpostArrow}
            style={vars({ '--turn': `${String(turn - Math.PI / 4)}rad` })}
          >
            <Icon icon={ArrowUpRight} size="s" />
          </span>
        </span>
      </Button>
    </span>
  );
}
