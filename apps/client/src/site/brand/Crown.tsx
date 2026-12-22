import { useId } from 'react';
import { cx } from '../../ui/cx.ts';
import {
  CROWN_BAND,
  CROWN_PEAKS,
  CROWN_PEARLS,
  CROWN_VIEWBOX,
  MARK_GOLD,
  MARK_INK,
  MARK_PEARL,
  MARK_SHADE,
} from './marks.ts';
import styles from './brand.module.css';

export type MarkTone = 'gold' | 'light' | 'dark';

/** The crown's shapes, for this file and the wordmark. */
export function CrownShape({
  tone,
  face,
  outline,
}: {
  readonly tone: MarkTone;
  readonly face: string;
  readonly outline: number;
}): React.JSX.Element {
  if (tone !== 'gold') {
    return (
      <>
        <path d={CROWN_PEAKS} fill="currentColor" />
        <path d={CROWN_BAND} fill="currentColor" />
      </>
    );
  }
  return (
    <>
      <g stroke={MARK_INK} strokeWidth={outline} strokeLinejoin="round" strokeLinecap="round">
        <path d={CROWN_PEAKS} fill={face} />
        <path d={CROWN_BAND} fill={face} />
      </g>
      {CROWN_PEARLS.map((pearl) => (
        <circle key={pearl.cx} {...pearl} fill={MARK_PEARL} />
      ))}
    </>
  );
}

/** The gold face: flat for most of the letter, shaded at its foot. */
export function GoldFace({ id }: { readonly id: string }): React.JSX.Element {
  return (
    <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor={MARK_GOLD} />
      <stop offset="0.62" stopColor={MARK_GOLD} />
      <stop offset="1" stopColor={MARK_SHADE} />
    </linearGradient>
  );
}

export interface CrownProps {
  /** Pixels, square. */
  readonly size: number;
  /** The official gold, or one flat colour for mono use. */
  readonly tone?: MarkTone | undefined;
  /** Drops into place when it mounts. */
  readonly reveal?: boolean | undefined;
  readonly className?: string | undefined;
  /** Read out when the crown stands alone; omit when a label sits beside it. */
  readonly label?: string | undefined;
}

/** The official crown on its own. */
export function Crown({
  size,
  tone = 'gold',
  reveal = false,
  className,
  label,
}: CrownProps): React.JSX.Element {
  const id = useId();
  return (
    <svg
      className={cx(styles.mark, reveal && styles.reveal, className)}
      viewBox={CROWN_VIEWBOX}
      width={size}
      height={size}
      role={label === undefined ? undefined : 'img'}
      aria-label={label}
      aria-hidden={label === undefined ? true : undefined}
      focusable="false"
    >
      <defs>
        <GoldFace id={id} />
      </defs>
      <g className={styles.crown}>
        <CrownShape tone={tone} face={`url(#${id})`} outline={8} />
      </g>
    </svg>
  );
}
