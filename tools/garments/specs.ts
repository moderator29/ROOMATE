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
      /* The hips carry the tail. */
      { covers: ['Hips'], cloth: [...NAVY, [235, 235, 238]], notCloth: [...GREY_FUR, DARK_PAW] },
      /* A sleeve has no fur on it: everything to the white shirt cuff is cloth, and then the paw. */
      {
        covers: [...ARMS, 'LeftHand', 'RightHand'],
        cloth: [...NAVY, [235, 235, 238], [190, 190, 195], [140, 140, 146]],
        notCloth: [DARK_PAW, [80, 70, 70], [30, 26, 26]],
      },
      /* The trousers stop at the shoe. */
      {
        covers: [...LEGS, ...FEET],
        cloth: NAVY,
        notCloth: [...GREY_FUR, DARK_PAW, [120, 62, 30], [70, 36, 20]],
      },
    ],
    keepShare: 0.01,
    /* The hems and the cuffs: a clean dark end that a foot or a paw comes out of. */
    caps: [...FEET, 'LeftLeg', 'RightLeg', 'LeftForeArm', 'RightForeArm', 'LeftHand', 'RightHand'],
    /*
     * The Banker's trousers stop at his shoe tops; a lower shoe or a bare
     * ankle showed a gap under them. Let down to just over the instep.
     */
    hemTo: { LeftFoot: -0.9, RightFoot: -0.9, LeftLeg: -0.9, RightLeg: -0.9 },
    notFor: {
      landlord: 'his own coat skirt hangs clear of the jacket behind, where a tail would',
      caretaker: 'a scrap of her own overalls shows at the root of the tail',
      influencer: 'the collar of her own puffer stands round the neck',
    },
  },

  /* The Musician's denim jacket, worn open over whatever is under it. */
  'denim-jacket': {
    source: 'musician',
    parts: [
      /*
       * Blue denim against a white tee, black jeans and brown fur. The hem
       * hangs over the hips and the tops of the thighs. Buttons and the
       * shadow under a pocket flap are grey and still jacket: a stray grey
       * triangle inside the blue joins its neighbours.
       */
      {
        covers: ['Hips', 'Spine', 'Spine1', 'Spine2', 'Neck', ...ARMS, 'LeftUpLeg', 'RightUpLeg'],
        cloth: [
          [80, 92, 125],
          [80, 118, 130],
          [45, 62, 88],
          [150, 160, 195],
          [118, 150, 165],
          [60, 75, 100],
          [100, 110, 135],
          /* Copper buttons. */
          [160, 120, 90],
          [125, 88, 62],
        ],
        notCloth: [
          [85, 45, 35],
          [45, 25, 18],
          [26, 26, 28],
          [215, 215, 215],
        ],
      },
    ],
    keepShare: 0.02,
    caps: [],
    notFor: {
      influencer: 'flecks of her own puffer come through the front panels',
    },
  },
  /*
   * Bare feet, off the Shopkeeper (of the five barefoot raccoons hers are the
   * smoothest and shortest; the Server's are long and spiked at the ankle):
   * the paw and the ankle over it. Not a
   * garment: what goes on the end of a leg when a model's own shoes are not
   * drawn (`MARK_SPECS`), since there is no foot inside a shoe.
   */
  'bare-feet': {
    source: 'shopkeeper',
    parts: [
      { covers: FEET, cloth: [[120, 120, 125]], notCloth: [] },
      {
        covers: ['LeftLeg', 'RightLeg'],
        cloth: [[120, 120, 125]],
        notCloth: [],
        band: [-1, -0.87],
      },
    ],
    keepShare: 0.05,
    caps: [],
  },
};
