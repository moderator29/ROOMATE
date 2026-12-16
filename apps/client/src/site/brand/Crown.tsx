import { useId } from 'react';
import { cx } from '../../ui/cx.ts';
import { CROWN_BAND, CROWN_JEWEL, CROWN_PEAKS } from './marks.ts';
import styles from './brand.module.css';

export type MarkTone = 'gold' | 'light' | 'dark';

export interface CrownProps {
  /** Pixels, square. */
  readonly size: number;
  /** Gold on any background, or one flat colour for mono use. */
  readonly tone?: MarkTone | undefined;
  /** Draws itself on when it mounts: stroke, then fill, then one light pass. */
  readonly reveal?: boolean | undefined;
  readonly className?: string | undefined;
  /** Read out when the crown stands alone; omit when a label sits beside it. */
  readonly label?: string | undefined;
}

/** The crown on its own: favicon, loader, the curtain into the game. */
export function Crown({
  size,
  tone = 'gold',
  reveal = false,
  className,
  label,
}: CrownProps): React.JSX.Element {
  const id = useId().replace(/:/g, '');
  const fill = tone === 'gold' ? `url(#${id}-gold)` : 'currentColor';
  return (
    <svg
      className={cx(styles.crown, reveal && styles.reveal, styles[tone], className)}
      viewBox="0 -0.6 24 24"
      width={size}
      height={size}
      role={label === undefined ? undefined : 'img'}
      aria-label={label}
      aria-hidden={label === undefined ? true : undefined}
      focusable="false"
    >
      <defs>
        <linearGradient id={`${id}-gold`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="var(--site-gold-light)" />
          <stop offset="0.5" stopColor="var(--site-gold)" />
          <stop offset="1" stopColor="var(--site-gold-deep)" />
        </linearGradient>
        <linearGradient id={`${id}-shine`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0.35" stopColor="var(--site-text)" stopOpacity="0" />
          <stop offset="0.5" stopColor="var(--site-text)" stopOpacity="0.85" />
          <stop offset="0.65" stopColor="var(--site-text)" stopOpacity="0" />
        </linearGradient>
        <clipPath id={`${id}-clip`}>
          <path d={CROWN_PEAKS} />
          <path d={CROWN_BAND} />
          <circle cx={CROWN_JEWEL.cx} cy={CROWN_JEWEL.cy} r={CROWN_JEWEL.r} />
        </clipPath>
      </defs>
      <g className={styles.crownFill} fill={fill}>
        <path d={CROWN_PEAKS} />
        <path d={CROWN_BAND} />
        <circle cx={CROWN_JEWEL.cx} cy={CROWN_JEWEL.cy} r={CROWN_JEWEL.r} />
      </g>
      {reveal ? (
        <g className={styles.crownLine} fill="none" stroke={fill} strokeWidth="0.6">
          <path d={CROWN_PEAKS} pathLength={1} />
          <path d={CROWN_BAND} pathLength={1} />
        </g>
      ) : null}
      {tone === 'gold' ? (
        <g clipPath={`url(#${id}-clip)`}>
          <rect
            className={styles.shine}
            x="-24"
            y="-2"
            width="24"
            height="26"
            fill={`url(#${id}-shine)`}
          />
        </g>
      ) : null}
    </svg>
  );
}
