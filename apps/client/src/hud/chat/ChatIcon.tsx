/**
 * The chat button's own glyph: two speech bubbles, one over the other, from
 * the founder's chip-icon sheet (`docs/refs/sheets/batch-D-chip-icons-REDO.png`,
 * the second icon). Drawn here as our own SVG in the token palette — the
 * sheet's pixels are never used — with the game's ink outline, so it reads
 * as the same family as the bubbles over the raccoons' heads.
 */

export interface ChatIconProps {
  readonly size?: number;
}

export function ChatIcon({ size = 26 }: ChatIconProps): React.JSX.Element {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      aria-hidden="true"
      focusable="false"
      style={{ overflow: 'visible' }}
    >
      {/* The bubble behind, tail to the lower left. */}
      <path
        d="M14 3c6.4 0 11 3.6 11 8.3 0 4.7-4.6 8.2-11 8.2-1 0-2-.1-2.9-.3L7 22l.9-4.3C5 16.3 3 14 3 11.3 3 6.6 7.6 3 14 3z"
        fill="var(--c-cream)"
        stroke="var(--c-ink)"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      {/* The bubble in front, tail to the lower right. */}
      <path
        d="M20 12.5c5 0 9 3 9 6.9 0 2.2-1.3 4.1-3.4 5.4l.8 3.7-3.9-2.4c-.8.2-1.6.2-2.5.2-5 0-9-3-9-6.9s4-6.9 9-6.9z"
        fill="var(--c-cream)"
        stroke="var(--c-ink)"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
    </svg>
  );
}
