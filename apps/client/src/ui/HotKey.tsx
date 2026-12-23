import type { ReactNode } from 'react';
import { Spinner } from './Spinner.tsx';
import { feedback } from './feedback.ts';
import styles from './HotKey.module.css';

export interface HotKeyProps {
  /** The glyph, drawn large in the key's face. */
  readonly icon: ReactNode;
  /** The word under it. Short: a hotbar key is read at a glance. */
  readonly label: string;
  readonly onClick: () => void;
  readonly disabled?: boolean;
  /** Already doing what it was asked: the glyph turns, and a second tap waits. */
  readonly busy?: boolean;
  /** Something for it to do is right here: its edge lights. */
  readonly lit?: boolean;
  readonly testId?: string;
}

/**
 * One key of a hotbar: a rounded square with its glyph on top and its name
 * underneath, standing on the kit's lip.
 *
 * The founder's hotbar references are rows of square item keys, so a strip
 * of shortcuts — Home's quick links, the HUD's actions — is a row of these
 * rather than a scroller of capsule chips. A row of them is laid out by its
 * parent as a grid, so it fits its panel instead of running off it.
 */
export function HotKey({
  icon,
  label,
  onClick,
  disabled = false,
  busy = false,
  lit = false,
  testId,
}: HotKeyProps): React.JSX.Element {
  return (
    <button
      type="button"
      className={styles.key}
      disabled={disabled || busy}
      aria-busy={busy}
      data-lit={lit ? '' : undefined}
      onClick={() => {
        feedback('tap');
        onClick();
      }}
      data-testid={testId}
    >
      <span className={styles.icon} aria-hidden="true">
        {busy ? <Spinner size={20} tone="current" /> : icon}
      </span>
      <span className={styles.label}>{label}</span>
    </button>
  );
}
