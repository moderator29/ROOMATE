import { PALETTE, PROPS, type InteriorObjectDef } from '@roomate/content';
import { box, cylinder, type Part } from '../shapes.tsx';
import { coatStand } from './fine.ts';

/** One peg for each of the flat's four. */
const PEGS = 4;

/** A shelf on the wall with pegs under it. Its front is +Z. */
export function coatPegs({ width, height, depth }: InteriorObjectDef): Part[] {
  const back = -depth / 2;
  return [
    box(PALETTE.woodWarm, [0, height - 0.05, back + 0.014], [width, 0.1, 0.028]),
    box(PALETTE.woodWarm, [0, height + 0.01, back + 0.09], [width, 0.022, 0.18]),
    ...Array.from({ length: PEGS }, (_, i) =>
      cylinder(
        PROPS.charcoal,
        [((i + 0.5) / PEGS - 0.5) * width, height - 0.06, back + 0.065],
        [0.009, 0.013, 0.08],
        { turn: [Math.PI / 2, 0, 0] },
      ),
    ),
  ];
}

/** Off the floor it is pegs on the wall; on it, a stand. */
export const coats = (o: InteriorObjectDef): Part[] =>
  (o.elevation ?? 0) > 0 ? coatPegs(o) : coatStand(o);
