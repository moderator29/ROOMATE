import { t } from '@roomate/content';
import { cx } from './cx.ts';
import styles from './Wordmark.module.css';

export interface WordmarkProps {
  /** Width in pixels. The height follows the aspect ratio. */
  readonly width?: number;
  /** Hide the carved wood banner, for tight places like the in-flat HUD. */
  readonly compact?: boolean;
  /** Slow idle breath. On by default; reduced motion stops it anyway. */
  readonly idle?: boolean;
  readonly testId?: string;
}

/**
 * The ROOMATE wordmark, drawn rather than imported: heavy rounded caps with a
 * deep gold bevel and an ink outline, a gold crown on the first O, and the
 * subtitle on a carved wood banner. Matches the app board.
 */
export function Wordmark({
  width = 300,
  compact = false,
  idle = true,
  testId,
}: WordmarkProps): React.JSX.Element {
  const height = compact ? width * 0.3 : width * 0.44;

  return (
    <svg
      className={cx(styles.wordmark, idle && styles.breathing)}
      viewBox={compact ? '0 0 360 108' : '0 0 360 158'}
      width={width}
      height={height}
      role="img"
      aria-label={t('kit.wordmark.full')}
      data-testid={testId}
    >
      {/* Crown on the first O */}
      <g transform="translate(74 4)">
        <path
          d="M2 30 0 4l11 10 10-14 10 14 11-10-2 26z"
          fill="var(--c-identity-gold)"
          stroke="var(--c-ink)"
          strokeWidth="3.5"
          strokeLinejoin="round"
        />
        <circle
          cx="21"
          cy="2"
          r="4"
          fill="var(--c-identity-gold)"
          stroke="var(--c-ink)"
          strokeWidth="3"
        />
      </g>

      {/*
        Ink outline, then the bevel, then the gold face: three stacked copies
        of the same word. The svg already carries the name in aria-label, so
        the whole stack is hidden from the accessibility tree — otherwise a
        screen reader reads "ROOMATE" four times over.
      */}
      <g
        aria-hidden="true"
        fontFamily="var(--font-display)"
        fontSize="68"
        fontWeight="700"
        textAnchor="middle"
        letterSpacing="1"
      >
        <text
          x="180"
          y="84"
          fill="var(--c-ink)"
          stroke="var(--c-ink)"
          strokeWidth="14"
          strokeLinejoin="round"
        >
          ROOMATE
        </text>
        <text x="180" y="90" fill="var(--c-identity-gold-deep)">
          ROOMATE
        </text>
        <text x="180" y="84" fill="var(--c-identity-gold)">
          ROOMATE
        </text>
      </g>

      {compact ? null : (
        <g transform="translate(0 92)" aria-hidden="true">
          <path
            d="M64 8h232l14 16-14 16H64L50 24z"
            fill="#7a4a28"
            stroke="var(--c-ink)"
            strokeWidth="3.5"
            strokeLinejoin="round"
          />
          <path d="M64 12h232l10 12H54z" fill="#8f5a31" />
          <text
            x="180"
            y="31"
            textAnchor="middle"
            fontFamily="var(--font-display)"
            fontSize="22"
            fontWeight="700"
            fill="var(--c-cream)"
          >
            {t('kit.wordmark.tagline')}
          </text>
        </g>
      )}
    </svg>
  );
}
