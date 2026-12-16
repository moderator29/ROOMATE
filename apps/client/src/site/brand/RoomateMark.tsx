import { useId } from 'react';
import { cx } from '../../ui/cx.ts';
import {
  CROWN_BAND,
  CROWN_JEWEL,
  CROWN_ON_WORDMARK,
  CROWN_PEAKS,
  WORDMARK_ASPECT,
  WORDMARK_LETTERS,
  WORDMARK_VIEWBOX,
} from './marks.ts';
import type { MarkTone } from './Crown.tsx';
import styles from './brand.module.css';

export interface RoomateMarkProps {
  /** Pixels; the width follows the mark's own proportions. */
  readonly height: number;
  /**
   * `gold`: cream letters and a gold crown, for the night. `light` and
   * `dark`: the whole mark in one flat colour (mono), for print, stamps and
   * light backgrounds.
   */
  readonly tone?: MarkTone | undefined;
  /** The opening: the crown draws, the letters rise, one light pass. */
  readonly reveal?: boolean | undefined;
  readonly className?: string | undefined;
  /** The accessible name. The mark is one image, read once. */
  readonly label: string;
}

/**
 * The ROOMATE wordmark with its crown. The letters are knocked out round the
 * crown so it sits on the O rather than floating over it.
 */
export function RoomateMark({
  height,
  tone = 'gold',
  reveal = false,
  className,
  label,
}: RoomateMarkProps): React.JSX.Element {
  const id = useId().replace(/:/g, '');
  const gold = tone === 'gold';
  const crownFill = gold ? `url(#${id}-gold)` : 'currentColor';
  const letterFill = gold ? 'var(--site-text)' : 'currentColor';
  const crown = (
    <>
      <path d={CROWN_PEAKS} />
      <path d={CROWN_BAND} />
      <circle cx={CROWN_JEWEL.cx} cy={CROWN_JEWEL.cy} r={CROWN_JEWEL.r} />
    </>
  );

  return (
    <svg
      className={cx(styles.mark, reveal && styles.reveal, styles[tone], className)}
      viewBox={WORDMARK_VIEWBOX}
      width={Math.round(height * WORDMARK_ASPECT)}
      height={height}
      role="img"
      aria-label={label}
      focusable="false"
    >
      <defs>
        <linearGradient id={`${id}-gold`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="var(--site-gold-light)" />
          <stop offset="0.5" stopColor="var(--site-gold)" />
          <stop offset="1" stopColor="var(--site-gold-deep)" />
        </linearGradient>
        <linearGradient id={`${id}-shine`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0.4" stopColor="var(--site-text)" stopOpacity="0" />
          <stop offset="0.5" stopColor="var(--site-gold-light)" stopOpacity="0.9" />
          <stop offset="0.6" stopColor="var(--site-text)" stopOpacity="0" />
        </linearGradient>
        {/* White keeps, black cuts: the crown with a thick edge cuts the O. */}
        <mask
          id={`${id}-cut`}
          maskUnits="userSpaceOnUse"
          x="-200"
          y="-1500"
          width="5800"
          height="1700"
        >
          <rect x="-200" y="-1500" width="5800" height="1700" fill="white" />
          <g
            transform={CROWN_ON_WORDMARK}
            fill="black"
            stroke="black"
            strokeWidth="2.4"
            strokeLinejoin="round"
          >
            {crown}
          </g>
        </mask>
        <clipPath id={`${id}-all`}>
          <path d={WORDMARK_LETTERS} />
          <g transform={CROWN_ON_WORDMARK}>{crown}</g>
        </clipPath>
      </defs>
      <g mask={`url(#${id}-cut)`}>
        <path className={styles.letters} d={WORDMARK_LETTERS} fill={letterFill} />
      </g>
      <g transform={CROWN_ON_WORDMARK}>
        <g className={styles.markCrown} fill={crownFill}>
          {crown}
        </g>
      </g>
      {gold ? (
        <g clipPath={`url(#${id}-all)`} aria-hidden="true">
          <rect
            className={styles.markShine}
            x="-1400"
            y="-1400"
            width="1400"
            height="1500"
            fill={`url(#${id}-shine)`}
          />
        </g>
      ) : null}
    </svg>
  );
}
