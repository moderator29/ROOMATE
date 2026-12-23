/**
 * One pedal on the glass: held, not pressed. The finger that lands on it
 * keeps it down until it lifts, wherever the thumb drifts meanwhile.
 */

import type { IconComponent } from '../../ui/icons/index.ts';
import { tap } from '../../ui/index.ts';
import { cx } from '../../ui/cx.ts';
import styles from './drive.module.css';

export interface PedalProps {
  readonly name: string;
  readonly icon: IconComponent;
  readonly down: boolean;
  readonly onHold: (down: boolean) => void;
  readonly main?: boolean;
  readonly testId: string;
}

export function Pedal({
  name,
  icon: Icon,
  down,
  onHold,
  main = false,
  testId,
}: PedalProps): React.JSX.Element {
  const up = (): void => {
    onHold(false);
  };
  return (
    <button
      type="button"
      className={cx(styles.pedal, main && styles.go, down && styles.held)}
      data-testid={testId}
      aria-pressed={down}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        tap();
        onHold(true);
      }}
      onPointerUp={up}
      onPointerCancel={up}
      onLostPointerCapture={up}
      onContextMenu={(e) => {
        e.preventDefault();
      }}
    >
      <Icon size={24} strokeWidth={2.4} aria-hidden />
      <span>{name}</span>
    </button>
  );
}
