import { familyStroke, snapIconSize } from '../../ui/icons/family.tsx';

/**
 * The chat button's own glyph: two speech bubbles, one over the other, from
 * the founder's chip-icon sheet (`docs/refs/sheets/batch-D-chip-icons-REDO.png`,
 * the second icon). Drawn as our own outline, a member of the icon family
 * (IDENTITY.md §2): the 24 grid, the family size scale and its optical
 * stroke, in `currentColor`. The paths were drawn on a 32 grid, so they are
 * scaled onto 24 and the stroke is scaled back up by the same factor.
 */

export interface ChatIconProps {
  readonly size?: number;
}

const GRID = 24 / 32;

export function ChatIcon({ size = 22 }: ChatIconProps): React.JSX.Element {
  const step = snapIconSize(size);
  return (
    <svg
      width={step}
      height={step}
      viewBox="0 0 24 24"
      aria-hidden="true"
      focusable="false"
      data-icon="family"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <g transform={`scale(${String(GRID)})`} strokeWidth={familyStroke(step) / GRID}>
        {/* The bubble behind, tail to the lower left. */}
        <path d="M14 3c6.4 0 11 3.6 11 8.3 0 4.7-4.6 8.2-11 8.2-1 0-2-.1-2.9-.3L7 22l.9-4.3C5 16.3 3 14 3 11.3 3 6.6 7.6 3 14 3z" />
        {/* The bubble in front, tail to the lower right. */}
        <path d="M20 12.5c5 0 9 3 9 6.9 0 2.2-1.3 4.1-3.4 5.4l.8 3.7-3.9-2.4c-.8.2-1.6.2-2.5.2-5 0-9-3-9-6.9s4-6.9 9-6.9z" />
      </g>
    </svg>
  );
}
