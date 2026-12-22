import { useId } from 'react';
import { cx } from '../../ui/cx.ts';
import { CrownShape, GoldFace, type MarkTone } from './Crown.tsx';
import {
  CROWN_ON_WORDMARK,
  LETTERS,
  MARK_INK,
  MARK_SHADE,
  WORDMARK_ASPECT,
  WORDMARK_VIEWBOX,
} from './marks.ts';
import styles from './brand.module.css';

export interface RoomateMarkProps {
  /** Pixels; the width follows the mark's own proportions. */
  readonly height: number;
  /** `gold` is the official mark. `light` and `dark` are the official one-colour cut. */
  readonly tone?: MarkTone | undefined;
  /** The opening: the crown drops onto its O. */
  readonly reveal?: boolean | undefined;
  readonly className?: string | undefined;
  /** The accessible name. The mark is one image, read once. */
  readonly label: string;
}

/** The founder's wordmark (`marks.ts`), drawn in the page so it can move. */
export function RoomateMark({
  height,
  tone = 'gold',
  reveal = false,
  className,
  label,
}: RoomateMarkProps): React.JSX.Element {
  const id = useId();
  const letters = (stroke: string, width: number, drop: number): React.JSX.Element => (
    <g stroke={stroke} strokeWidth={width} transform={`translate(0 ${String(drop)})`}>
      {LETTERS.map((letter) => (
        <path key={letter.x} transform={`translate(${String(letter.x)} 0)`} d={letter.d} />
      ))}
    </g>
  );
  return (
    <svg
      className={cx(styles.mark, reveal && styles.reveal, className)}
      viewBox={WORDMARK_VIEWBOX}
      width={Math.round(height * WORDMARK_ASPECT)}
      height={height}
      role="img"
      aria-label={label}
      focusable="false"
    >
      <defs>
        {/* Measured on the whole word, as in the official file. */}
        <linearGradient
          id={`${id}-word`}
          gradientUnits="userSpaceOnUse"
          x1="0"
          y1="13"
          x2="0"
          y2="87"
        >
          <stop offset="0" stopColor="var(--c-identity-gold)" />
          <stop offset="0.62" stopColor="var(--c-identity-gold)" />
          <stop offset="1" stopColor={MARK_SHADE} />
        </linearGradient>
        <GoldFace id={`${id}-crown`} />
      </defs>
      <g fill="none" strokeLinecap="round" strokeLinejoin="round">
        {tone === 'gold' ? (
          <>
            {letters(MARK_INK, 37, 10)}
            {letters(MARK_INK, 37, 0)}
            {letters(MARK_SHADE, 26, 10)}
            {letters(`url(#${id}-word)`, 26, 0)}
          </>
        ) : (
          letters('currentColor', 26, 0)
        )}
      </g>
      <g transform={CROWN_ON_WORDMARK}>
        <g className={styles.crown}>
          <CrownShape tone={tone} face={`url(#${id}-crown)`} outline={9} />
        </g>
      </g>
    </svg>
  );
}
