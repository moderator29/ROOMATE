/**
 * What to lift, and from whom. One row a garment; the key is the item id in
 * the catalogue (`packages/content/src/items.ts`), so the file the tool
 * writes is the file `WORN_MODELS` names.
 *
 * Colours are read off the source's own colour map with any picture viewer.
 * `notCloth` is whatever else sits on the covered joints: fur, a paw, and
 * any other garment that is being lifted separately.
 */

import type { LiftSpec, Rgb } from './lib/segment.ts';

const ARMS = [
  'LeftShoulder',
  'LeftArm',
  'LeftForeArm',
  'RightShoulder',
  'RightArm',
  'RightForeArm',
] as const;
const LEGS = ['LeftUpLeg', 'LeftLeg', 'RightUpLeg', 'RightLeg'] as const;
const FEET = [
  'LeftFoot',
  'LeftToeBase',
  'LeftToe_End',
  'RightFoot',
  'RightToeBase',
  'RightToe_End',
] as const;

const NAVY: readonly Rgb[] = [
  [24, 42, 92],
  [12, 22, 52],
  [40, 62, 120],
];
const GREY_FUR: readonly Rgb[] = [
  [150, 150, 152],
  [95, 95, 98],
  [215, 215, 215],
];
const DARK_PAW: Rgb = [50, 48, 48];

export const LIFT_SPECS: Readonly<Record<string, LiftSpec>> = {
  /* The Banker's three-piece: jacket, waistcoat, shirt, tie and trousers as one garment. */
  'full-suit': {
    source: 'banker',
    parts: [
      /* The chest: nothing here is fur, so the shirt's shadow counts as shirt. */
      {
        covers: ['Spine', 'Spine1'],
        cloth: [...NAVY, [235, 235, 238], [130, 130, 132], [96, 32, 48], [150, 30, 50]],
        notCloth: [],
      },
      /* Under the ruff, white fur and white collar meet: only what is navy, tie red or collar white. */
      {
        covers: ['Spine2', 'Neck'],
        cloth: [...NAVY, [240, 240, 244], [96, 32, 48], [150, 30, 50]],
        notCloth: [...GREY_FUR, DARK_PAW],
      },
      /* The hips carry the tail; the arms end in a cuff and a paw. */
      {
        covers: ['Hips', ...ARMS],
        cloth: [...NAVY, [235, 235, 238]],
        notCloth: [...GREY_FUR, DARK_PAW],
      },
      /* The trousers stop at the shoe. */
      {
        covers: [...LEGS, ...FEET],
        cloth: NAVY,
        notCloth: [...GREY_FUR, DARK_PAW, [120, 62, 30], [70, 36, 20]],
      },
    ],
    keepShare: 0.01,
    /* The hems only: a paw fills a cuff, and a bare foot does not fill a hem cut for a shoe. */
    caps: [...FEET, 'LeftLeg', 'RightLeg'],
  },

  /*
   * The Musician's denim jacket, open over whatever is under it. A first cut: the hem
   * is ragged where the thighs move it, and it is not in `LIFTED_MODELS` yet.
   */
  'denim-jacket': {
    source: 'musician',
    parts: [
      {
        covers: ['Hips', 'Spine', 'Spine1', 'Spine2', 'Neck', ...ARMS],
        cloth: [
          [80, 92, 125],
          [80, 118, 130],
          [45, 62, 88],
          [150, 160, 195],
          [118, 150, 165],
        ],
        notCloth: [
          [85, 45, 35],
          [45, 25, 18],
          [30, 30, 30],
          [210, 210, 210],
          [120, 120, 120],
          [80, 80, 80],
        ],
      },
    ],
    keepShare: 0.02,
    caps: [],
  },
};
