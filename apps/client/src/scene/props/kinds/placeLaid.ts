/**
 * One place laid at a table: a mat, a plate with a bowl on it, a napkin under
 * the fork, a knife and a glass. The diner sits on its +z side.
 */

import { PROPS, type InteriorObjectDef } from '@roomate/content';
import { box, lathe, round, type Part, type Vec3 } from '../shapes.tsx';

const PLATE = [
  [0.001, 0.004],
  [0.07, 0.002],
  [0.112, 0.014],
  [0.114, 0.018],
  [0.07, 0.009],
  [0.001, 0.009],
] as const;
const BOWL = [
  [0.001, 0.002],
  [0.034, 0],
  [0.064, 0.026],
  [0.07, 0.046],
  [0.066, 0.046],
  [0.056, 0.026],
  [0.001, 0.012],
] as const;
const GLASS = [
  [0.001, 0.002],
  [0.026, 0],
  [0.032, 0.1],
  [0.03, 0.1],
  [0.025, 0.01],
  [0.001, 0.01],
] as const;
const MAT = 0.006;

const handle = (at: Vec3, long: number): Part =>
  box(PROPS.steel, [at[0], at[1], at[2] + long * 0.2], [0.009, 0.004, long * 0.6]);

export function placeLaid({ width: w, depth: d }: InteriorObjectDef): Part[] {
  const fork = -w * 0.37;
  const knife = w * 0.36;
  const lie = MAT + 0.003;
  return [
    round(PROPS.rail, [0, MAT / 2, 0], [w, MAT, d]),
    lathe(PROPS.porcelain, [0, MAT, 0.01], PLATE, { sides: 20 }),
    lathe(PROPS.bookB, [0, MAT + 0.009, 0.01], BOWL, { sides: 16 }),
    round(PROPS.linen, [fork, MAT + 0.004, 0.01], [0.075, 0.008, 0.17]),
    handle([fork, lie + 0.008, 0.01], 0.17),
    box(PROPS.steel, [fork, lie + 0.008, -0.045], [0.02, 0.004, 0.014]),
    ...[-1, 0, 1].map((n) =>
      box(PROPS.steel, [fork + n * 0.0075, lie + 0.008, -0.068], [0.004, 0.003, 0.036]),
    ),
    handle([knife, lie, 0.01], 0.17),
    box(PROPS.steel, [knife, lie, -0.045], [0.014, 0.003, 0.07]),
    lathe(PROPS.glass, [w * 0.33, 0, -d * 0.5 - 0.02], GLASS, { sides: 14, opacity: 0.35 }),
  ];
}

/** A thin dark stone top, laid on a piece whose own top is the colour of its body. */
export const stoneTop = ({ width, depth, height }: InteriorObjectDef): Part[] => [
  box(PROPS.charcoal, [0, height / 2, 0], [width, height, depth]),
];
