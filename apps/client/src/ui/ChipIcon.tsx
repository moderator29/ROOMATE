/**
 * The marks on the interaction chips.
 *
 * Drawn here, as paths, for two reasons the chip sheet made unarguable. The
 * sheet came back with **human hands** — five fingers, a skin tone — in a
 * game whose entire cast is raccoons; and the review before it failed two
 * sheets for returning typographic `!` and `?` where a drawn shape was
 * asked for. So: a paw is a mitten with a thumb and no fingers, and nothing
 * on a chip is ever a letter, a digit or an emoji (`CLAUDE.md` §6).
 *
 * One viewBox for all of them, so four chips in a column have the same
 * optical weight, and `currentColor` throughout, so a chip that is dimmed
 * dims its mark with it rather than keeping a bright badge on a dead
 * control.
 */

import type { ChipIconId } from '@roomate/content';
import { familyStroke, snapIconSize } from './icons/family.tsx';

export interface ChipIconProps {
  readonly icon: ChipIconId;
  readonly size?: number;
}

export function ChipIcon({ icon, size = 18 }: ChipIconProps): React.JSX.Element {
  /* Our own glyphs are members of the icon family (IDENTITY.md §2): the same
     grid, the same size scale and the same optical stroke as the Lucide set. */
  const step = snapIconSize(size);
  return (
    <svg
      viewBox="0 0 24 24"
      width={step}
      height={step}
      data-icon="family"
      aria-hidden
      focusable="false"
      fill="none"
      stroke="currentColor"
      strokeWidth={familyStroke(step)}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <Mark icon={icon} />
    </svg>
  );
}

function Mark({ icon }: { readonly icon: ChipIconId }): React.JSX.Element {
  switch (icon) {
    /* Cell 1, redrawn: a raised paw. A mitten, not a hand — no fingers. */
    case 'paw-wave':
      return (
        <>
          <path d="M8.4 20.4a4.6 4.6 0 0 1-2.1-3.9V9.1a1.6 1.6 0 0 1 3.2 0v3.1" />
          <path d="M9.5 12.2V5.6a1.7 1.7 0 0 1 3.4 0v6.3" />
          <path d="M12.9 11.9V7.1a1.6 1.6 0 0 1 3.2 0v9.4a4.6 4.6 0 0 1-2 3.9" />
          <path d="M8.4 20.4h7.7" />
          <path d="M18.6 5.4 20.6 3.7M19.7 8.6l2.4-.6" />
        </>
      );
    /* Cell 9, redrawn: a paw held out flat, offering to take something on. */
    case 'paw-lend':
      return (
        <>
          <path d="M3.6 12.6a2 2 0 0 1 2.6-1.1l4.2 1.7" />
          <path d="M6.6 16.9a5.4 5.4 0 0 0 4.6 2.5h4.1a4.7 4.7 0 0 0 4.6-3.6l.5-2.1" />
          <path d="M20.4 13.7a1.7 1.7 0 0 0-2-2l-5.6 1" />
          <path d="M4.2 13 6.6 17" />
          <path d="M12.1 8.2V5.4M15.9 9.1l1.4-2.3" />
        </>
      );
    /* Cell 8: a box with a ribbon. The share, with the bow drawn open. */
    case 'gift-box':
      return (
        <>
          <rect x="3.4" y="9.6" width="17.2" height="10.8" rx="1.8" />
          <path d="M3.4 13.6h17.2M12 9.6v10.8" />
          <path d="M12 9.6C10.6 7.4 9.4 6.2 8.3 6.2a2 2 0 0 0 0 3.9h3.7Z" />
          <path d="M12 9.6c1.4-2.2 2.6-3.4 3.7-3.4a2 2 0 0 1 0 3.9H12Z" />
        </>
      );
    /* Cell 5: the swirl. A wind-up going round and round. */
    case 'swirl':
      return (
        <>
          <path d="M12 3.6a8.4 8.4 0 1 1-8.3 9.7" />
          <path d="M12 7.1a4.9 4.9 0 1 1-4.8 5.7" />
          <path d="M12 10.7a1.5 1.5 0 1 1-1.4 1.8" />
          <path d="M3.5 13.3 5.4 10.9M3.5 13.3l2.8.5" />
        </>
      );
  }
}
