/**
 * What a sofa has on it when people live there: a throw over one arm, falling
 * down its outside, two cushions of different cloth in that corner and one
 * lying flat at the other end, where somebody naps.
 *
 * Built in the sofa's own box and turned with it, so the object that carries
 * it (`kind: 'throw', look: 'corner'`) has the sofa's place and size. It
 * keeps to the arms: a raccoon sits half a metre either side of the middle.
 */

import { PALETTE, PROPS, type InteriorObjectDef } from '@roomate/content';
import type { BufferGeometry } from 'three';
import type { Part, Vec3 } from '../shapes.tsx';
import { cloth, scatterCushion } from '../softForms.ts';

/** The house sofa's own heights, measured off its model, in metres. */
const SEAT = 0.44;
const ARM_TOP = 0.61;
const ARM_WIDE = 0.2;

const made = (colour: string, at: Vec3, geometry: BufferGeometry, turn: Vec3): Part => ({
  shape: { form: 'made', geometry },
  colour,
  at,
  turn,
});

const pillow = (colour: string, at: Vec3, size: Vec3, turn: Vec3): Part =>
  made(colour, at, scatterCushion(size), turn);

const FOLDS = { folds: 4, depth: 0.008, flare: 1.06, steps: 18 };
const HALF = ARM_WIDE / 2;
/** Across the arm: from the seat, up its inside, over the top and down its outside. */
const OVER: readonly Vec3[] = [
  [0, SEAT + 0.03, -HALF - 0.075],
  [0, ARM_TOP - 0.03, -HALF - 0.03],
  [0, ARM_TOP + 0.02, -HALF + 0.03],
  [0, ARM_TOP + 0.02, HALF - 0.03],
  [0, ARM_TOP - 0.03, HALF + 0.022],
  [0, 0.2, HALF + 0.035],
];
/** Two bands woven in near the hem, a hair proud of the cloth. */
const BANDS: readonly (readonly Vec3[])[] = [0.3, 0.25].map((y) => [
  [0, y, HALF + 0.036],
  [0, y - 0.022, HALF + 0.037],
]);

export function sofaCorner({ width, depth }: InteriorObjectDef): Part[] {
  const arm = -width / 2 + HALF;
  const inside = width / 2 - ARM_WIDE;
  const back = -depth / 2 + 0.3;
  const at: Vec3 = [arm, 0, 0.12];
  const turn: Vec3 = [0, -Math.PI / 2, 0];
  return [
    made(PROPS.rugStripe, at, cloth(OVER, 0.46, FOLDS), turn),
    ...BANDS.map((band) =>
      made(PALETTE.woodWarm, at, cloth(band, 0.485, { ...FOLDS, flare: 1, steps: 1 }), turn),
    ),
    pillow(
      PROPS.rail,
      [-inside + 0.17, SEAT + 0.2, back + 0.02],
      [0.44, 0.44, 0.16],
      [-0.24, 0.6, 0],
    ),
    pillow(
      PALETTE.woodWarm,
      [-inside + 0.15, SEAT + 0.15, back + 0.2],
      [0.34, 0.34, 0.13],
      [-0.42, 0.8, 0.1],
    ),
    pillow(PROPS.bookB, [inside - 0.14, SEAT + 0.08, 0.04], [0.46, 0.32, 0.16], [-1.45, 0, 1.45]),
  ];
}
