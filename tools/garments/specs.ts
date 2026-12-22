/**
 * What to lift, and from whom. One row a garment; the key is the item id in
 * the catalogue (`packages/content/src/items.ts`), so the file the tool
 * writes is the file `WORN_MODELS` names.
 *
 * Colours are read off the source's own colour map with any picture viewer.
 * `notCloth` is whatever else sits on the covered joints: fur, a paw, and
 * any other garment that is being lifted separately.
 */

import type { LiftPart, LiftSpec, Rgb } from './lib/segment.ts';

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

const HEAD = ['Head', 'HeadTop_End', 'headfront', 'Neck'] as const;

/**
 * What a cast model wears as part of its one mesh, that the game may need to
 * stop drawing: shoes in bed, glasses asleep. One row a raccoon; `mark.ts`
 * turns the rows into the triangle lists in `packages/content/src/meshParts.ts`.
 * A raccoon with no row for a part does not wear it.
 */
export interface MarkSpec {
  readonly shoes?: readonly LiftPart[];
  /** The frame, by colour. The lenses are whatever the frame rings (`closedOff`). */
  readonly eyewear?: readonly LiftPart[];
}

export const MARK_SPECS: Readonly<Record<string, MarkSpec>> = {
  student: {
    /* Green canvas trainers with cream toes and soles, under tan turn-ups. */
    shoes: [
      {
        covers: [...FEET, 'LeftLeg', 'RightLeg'],
        band: [-1, -0.78],
        cloth: [
          [225, 222, 205],
          [110, 125, 80],
          [70, 85, 55],
          [170, 165, 150],
          [40, 45, 35],
          [90, 105, 70],
          [20, 25, 18],
          [250, 250, 240],
          [55, 65, 45],
          [35, 40, 28],
        ],
        notCloth: [
          [190, 150, 80],
          [150, 115, 60],
        ],
      },
    ],
    /* Round black frames; the mask fur behind them is a dark grey, not black. */
    eyewear: [
      {
        covers: HEAD,
        cloth: [[4, 4, 4]],
        notCloth: [
          [42, 42, 44],
          [110, 110, 112],
          [200, 200, 195],
          [40, 14, 14],
        ],
        front: 0.4,
      },
    ],
  },
  /*
   * The Boss is barefoot. His shades are not listed yet: the lenses are dark
   * slabs standing off his face inside a frame the colour of his darkest fur,
   * and colour alone takes fur with the frame or leaves the frame behind.
   * They need the cut by shape (what stands proud of the face), not by colour.
   */
  boss: {},
};
