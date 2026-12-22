/**
 * A bay of shop shelving with nothing on it: oak sides and white shelves
 * against a dark back, a dark rail for the prices on every edge, and a strip
 * of light under the header.
 *
 * Drawn with the room, not with the goods: the goods are fetched with the
 * shop, and if they are late or lost these are bare shelves, not a gap.
 */

import { GOODS_BAY, GOODS_TONE as T } from '@roomate/content';
import { box, type Part, round } from './shapes.tsx';

/** The strip's own colour: a warm white, as the lamps in a shop are. */
export const LIT = '#fff1d6';

/** How far the price rail leans back, in radians, and where it hangs under a shelf's top. */
export const RAIL = { lean: -0.2, drop: 0.02, out: 0.002 } as const;

export function shelvingParts(): Part[] {
  const { width: w, depth: d, height: h, decks, board, side, back } = GOODS_BAY;
  const inside = w - side * 2;
  return [
    ...[-1, 1].map((s) => round(T.oak, [s * (w / 2 - side / 2), h / 2, 0], [side, h, d])),
    box(T.charcoal, [0, h / 2 + 0.03, -d / 2 + back / 2], [inside, h - 0.06, back]),
    box(T.black, [0, 0.047, -0.02], [inside, 0.094, d - 0.06]),
    round(T.oak, [0, h + 0.025, 0.006], [w, 0.05, d + 0.012]),
    box(T.brass, [0, h + 0.025, d / 2 + 0.0125], [w - 0.12, 0.006, 0.004], { surface: 'gloss' }),
    box(LIT, [0, h - 0.006, d / 2 - 0.045], [inside - 0.04, 0.012, 0.022], { surface: 'glow' }),
    ...decks.flatMap((deck) => [
      box(T.white, [0, deck - board / 2, back / 2], [inside, board, d - back]),
      box(T.black, [0, deck - RAIL.drop, d / 2 + RAIL.out], [inside, 0.05, 0.004], {
        turn: [RAIL.lean, 0, 0],
      }),
    ]),
  ];
}
