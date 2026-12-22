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

/** Somebody a bubble must not be written across: the player, on the glass. */
export interface BodyBox {
  readonly left: number;
  readonly right: number;
  readonly top: number;
  readonly bottom: number;
}

/** What a bubble keeps clear of the bars and of other bubbles, in pixels. */
export const BUBBLE_GAP = 6;

/**
 * The top each bubble gets, newest first, or null for one that must give way.
 *
 * @param bands the bars along the top, objective card included.
 * @param floor the top of whatever holds the bottom of the screen.
 * @param body the player's raccoon. A line goes over his head or under his
 *   feet, whichever is nearer, and never across him.
 */
export function settleBubbles(
  boxes: readonly BubbleBox[],
  bands: readonly Band[],
  floor: number,
  body: BodyBox | null = null,
): readonly (number | null)[] {
  const taken: { left: number; right: number; top: number; bottom: number }[] = bands.map(
    (band) => ({ left: band.left, right: band.right, top: -Infinity, bottom: band.bottom }),
  );
  return boxes.map((box) => {
    const inWay = (one: { left: number; right: number }): boolean =>
      one.right > box.left && one.left < box.right;
    const across = taken.filter(inWay).sort((a, b) => a.top - b.top);
    const clears = (top: number, one: { top: number; bottom: number }): boolean =>
      top >= one.bottom + BUBBLE_GAP || top + box.height + BUBBLE_GAP <= one.top;
    /* The first room at or under a height, past everything standing there. */
    const under = (from: number): number | null => {
      let top = Math.max(BUBBLE_GAP, from);
      for (const one of across) if (!clears(top, one)) top = one.bottom + BUBBLE_GAP;
      return top + box.height + BUBBLE_GAP > floor ? null : top;
    };
    let top = under(box.top);
    if (body !== null && inWay(body) && (top === null || !clears(top, body))) {
      const over = body.top - BUBBLE_GAP - box.height;
      const fits = over >= BUBBLE_GAP && across.every((one) => clears(over, one));
      const below = under(body.bottom + BUBBLE_GAP);
      const near = (to: number): number => Math.abs(to - box.top);
      if (!fits) top = below;
      else top = below === null || near(over) <= near(below) ? over : below;
    }
    if (top === null) return null;
    taken.push({ left: box.left, right: box.right, top, bottom: top + box.height });
    return top;
  });
}
