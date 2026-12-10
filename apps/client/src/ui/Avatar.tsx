import { cx } from './cx.ts';
import { feedback } from './feedback.ts';
import { RaccoonMark } from './RaccoonMark.tsx';
import type { CharacterId } from '@roomate/content';
import styles from './Avatar.module.css';

export interface AvatarProps {
  readonly characterId: CharacterId;
  readonly size?: number;
  readonly onClick?: (() => void) | undefined;
  readonly label?: string;
  readonly testId?: string;
}

/** The player's face in a gold ring, as on the app board's top bar. */
export function Avatar({
  characterId,
  size = 48,
  onClick,
  label,
  testId,
}: AvatarProps): React.JSX.Element {
  const inner = <RaccoonMark characterId={characterId} size={size - 6} title={label} />;
  const style = { width: size, height: size };

  if (!onClick) {
    return (
      <span className={styles.avatar} style={style} data-testid={testId}>
        {inner}
      </span>
    );
  }

  return (
    <button
      type="button"
      className={cx(styles.avatar, styles.pressable)}
      style={style}
      onClick={() => {
        feedback('tap');
        onClick();
      }}
      aria-label={label ?? 'Open your profile'}
      data-testid={testId}
    >
      {inner}
    </button>
  );
}
