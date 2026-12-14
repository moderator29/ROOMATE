import { familyStroke, snapIconSize } from './icons/family.tsx';

export interface CoinMarkProps {
  /** On the icon family's scale; 18 is the interface size. */
  readonly size?: number;
  readonly className?: string | undefined;
}

/**
 * The coin: ROOMATE's one money mark (ruled 14 December, Lane 9's
 * critique A-4). A crown on a gold disc, drawn on the icon family's 24 grid
 * at its sizes. It is earned money, so it is the earned gold (`--c-earned`),
 * and it is the only glyph that may stand for money: the two-coin outline
 * and the coin picture it replaces are gone, and
 * `tools/guards/identity.test.ts` keeps them gone.
 */
export function CoinMark({ size = 18, className }: CoinMarkProps): React.JSX.Element {
  const step = snapIconSize(size);
  return (
    <svg
      className={className}
      width={step}
      height={step}
      viewBox="0 0 24 24"
      aria-hidden="true"
      focusable="false"
      data-icon="family"
      data-coin=""
    >
      <circle cx="12" cy="12" r="11" fill="var(--c-earned-deep)" />
      <circle
        cx="12"
        cy="12"
        r="9"
        fill="var(--c-earned)"
        stroke="var(--c-earned-deep)"
        strokeWidth={familyStroke(step) / 2}
      />
      <g transform="translate(5.82 7.05) scale(0.1248)" fill="var(--c-ink)">
        <path d="M10,60L4,18C4,12 10,10 14,15L31,34L44,9C47,3 53,3 56,9L69,34L86,15C90,10 96,12 96,18L90,60Z" />
        <path d="M8,62H92A7,7 0 0 1 92,80H8A7,7 0 0 1 8,62Z" />
      </g>
    </svg>
  );
}
