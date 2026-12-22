import type { IconComponent } from '../ui/icons/index.ts';
import { cx } from '../ui/cx.ts';
import styles from './Icon.module.css';

/**
 * The four icon sizes: 16 beside small text, 20 in a control or a row, 24
 * for navigation and headings, 40 as the picture of an empty or failed state.
 */
export type IconSize = 's' | 'm' | 'l' | 'art';

export interface IconProps {
  /** A glyph from `ui/icons` (Lucide, or one of ours drawn on its grid). */
  readonly icon: IconComponent;
  readonly size?: IconSize;
  /** Leave out when the icon sits beside its own word. */
  readonly label?: string | undefined;
  readonly className?: string | undefined;
}

/**
 * The one way the kit draws an icon: one stroke weight, four sizes, the
 * colour of the text beside it. A component takes the glyph itself, never a
 * ready-made element, so no call site picks its own size or weight.
 */
export function Icon({ icon: Glyph, size = 'm', label, className }: IconProps): React.JSX.Element {
  return (
    <span
      className={cx(styles.icon, styles[size], className)}
      role={label === undefined ? undefined : 'img'}
      aria-label={label}
      aria-hidden={label === undefined ? true : undefined}
    >
      <Glyph className="art" aria-hidden />
    </span>
  );
}
