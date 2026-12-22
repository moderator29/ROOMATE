/**
 * The one owner of where bubbles over heads may stand.
 *
 * A bubble belongs to its speaker's head, inside the game area: under the
 * status row and the objective card, over the keys or an open sheet, and
 * never on another bubble. The newest line has first call on its own spot;
 * an older one moves down past it, and one with no room left gives way
 * (its line is then read at the screen's edge, see `SpeechLayer`).
 */

import type { Band } from './topBands.ts';

export interface BubbleBox {
  readonly left: number;
  readonly right: number;
  /** Where its speaker's head puts it. */
  readonly top: number;
  readonly height: number;
}

/** What a bubble keeps clear of the bars and of other bubbles, in pixels. */
export const BUBBLE_GAP = 6;

/**
 * The top each bubble gets, newest first, or null for one that must give way.
 *
 * @param bands the bars along the top, objective card included.
 * @param floor the top of whatever holds the bottom of the screen.
 */
export function settleBubbles(
  boxes: readonly BubbleBox[],
  bands: readonly Band[],
  floor: number,
): readonly (number | null)[] {
  const taken: { left: number; right: number; top: number; bottom: number }[] = bands.map(
    (band) => ({ left: band.left, right: band.right, top: -Infinity, bottom: band.bottom }),
  );
  return boxes.map((box) => {
    const across = taken
      .filter((one) => one.right > box.left && one.left < box.right)
      .sort((a, b) => a.top - b.top);
    let top = Math.max(BUBBLE_GAP, box.top);
    for (const one of across) {
      const clears = top >= one.bottom + BUBBLE_GAP || top + box.height + BUBBLE_GAP <= one.top;
      if (!clears) top = one.bottom + BUBBLE_GAP;
    }
    if (top + box.height + BUBBLE_GAP > floor) return null;
    taken.push({ left: box.left, right: box.right, top, bottom: top + box.height });
    return top;
  });
}
