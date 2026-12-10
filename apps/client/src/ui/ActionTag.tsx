import type { ReactNode } from 'react';
import { cx } from './cx.ts';
import { feedback } from './feedback.ts';
import styles from './ActionTag.module.css';

export interface ActionTagProps {
  /** The verb the player is offered: "Take Food", "Wash Dishes". */
  readonly label: string;
  readonly icon: ReactNode;
  readonly onClick?: (() => void) | undefined;
  /** Shown but refused: the raccoon is too tired, the sink is already clean. */
  readonly disabled?: boolean;
  readonly testId?: string;
  /**
   * What a screen reader should call it when `label` is empty. An icon-only
   * tag — a pip in the room, where the words would repeat the action button
   * beside it — still has to say what it does out loud.
   */
  readonly name?: string | undefined;
}

/**
 * The floating interact prompt from the HUD board. Positioning is the
 * caller's job: drop it inside an absolutely placed wrapper, or inside a
 * drei Html anchor over the object it belongs to.
 */
export function ActionTag({
  label,
  icon,
  onClick,
  disabled = false,
  testId,
  name,
}: ActionTagProps): React.JSX.Element {
  const content = (
    <>
      <span className={styles.icon} aria-hidden="true">
        {icon}
      </span>
      {label}
    </>
  );

  if (!onClick) {
    return (
      <span className={styles.tag} data-testid={testId} aria-label={name}>
        {content}
      </span>
    );
  }

  return (
    <button
      type="button"
      className={cx(styles.tag, styles.pressable)}
      onClick={() => {
        feedback('tap');
        onClick();
      }}
      disabled={disabled}
      aria-label={name}
      data-testid={testId}
    >
      {content}
    </button>
  );
}
