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
    /* His ruff is two loose pieces of 92 and 98 triangles against the suit's three thousand. */
    keepShare: 0.1,
    reach: 0.722,
    without: { from: [-0.06, 0.335, 0.3], to: [0.06, 0.6, 0.7] },
    level: { from: [-0.19, 0.3, -1], to: [0.19, 0.41, 0.23] },
    /* The hems and the cuffs: a clean dark end that a foot or a paw comes out of. */
    caps: ['LeftForeArm', 'RightForeArm', 'LeftHand', 'RightHand'],
    legCut: -0.6,
    collarFloor: 0.31,
    notFor: {
      landlord: 'his own coat skirt hangs clear of the jacket behind, where a tail would',
      caretaker: 'a scrap of her own overalls shows at the root of the tail',
      bosslady:
        'her paws are broader than the trouser leg: it flares over them and opens in a stride',
      gymbro: 'his tail is cut flat at the calf, and a tuft of his nape hangs over the collar',
      nightowl: 'his hood is part of his head, and its front edge tears at the suit collar',
      influencer: 'the collar of her own puffer stands round the neck',
      cook: 'shin fur shows at the hem behind, and in slivers through its front in a stride',
      student: 'the armhole opens dark in a stride, and paw fur streaks the cuff',
      techbro: 'the back collar ends in a step, and paw fur streaks both cuffs in a stride',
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
          /* The shade under the collar and up inside it: blue, where fur in shade is brown. */
          [2, 12, 27],
          [12, 28, 42],
        ],
        notCloth: [
          [85, 45, 35],
          [45, 25, 18],
          [26, 26, 28],
          [215, 215, 215],
        ],
      },
      /* The top of the back collar, which the rigging gave to the head. */
      {
        covers: ['Head'],
        band: [0.2, 0.36],
        cloth: [
          [74, 98, 117],
          [57, 76, 92],
          [45, 62, 72],
          [22, 38, 50],
          [5, 20, 33],
        ],
        notCloth: [
          [40, 17, 3],
          [62, 32, 15],
          [90, 55, 35],
          [130, 90, 65],
          [12, 12, 12],
        ],
      },
    ],
    /* Its copper buttons. */
    loose: [
      [88, 70, 61],
      [96, 80, 74],
    ],
    keepShare: 0.02,
    caps: ['LeftForeArm', 'RightForeArm', 'LeftArm', 'RightArm'],
    /*
     * Nobody until it scores 8 walking: it is 7 there on all six shot, the
     * Musician, Student, Nurse, Rider, Tech Bro and Banker, who are the ones
     * to put back (`docs/team/handoff/garments.md`).
     */
    onlyFor: [],
    notFor: {
      influencer: 'flecks of her own puffer come through the front panels',
      cryptodegen: 'the headphones round his neck are torn by the collar',
      gymbro: 'his ruff lies on his shoulders and comes through the jacket',
    },
  },
  /* The Bill-Payer's grey trousers, with their belt: a waist of their own, so they go under any top. */
  'smart-trousers': {
    source: 'billpayer',
    parts: [
      /* The waist, with its black belt. Not the root of the tail behind it, which is as dark. */
      {
        covers: ['Hips'],
        cloth: [
          [60, 60, 62],
          [35, 35, 38],
          [62, 62, 90],
          [58, 88, 90],
          [12, 12, 14],
        ],
        notCloth: [
          [150, 150, 152],
          [215, 215, 215],
          [240, 240, 240],
          [108, 108, 110],
          /* The tip of his tie and the cord of his pass, hanging over the belt. */
          [30, 30, 62],
          [20, 20, 40],
        ],
        front: -0.04,
      },
      /* The legs, down to the black shoe. */
      {
        covers: [...LEGS, ...FEET],
        cloth: [
          [60, 60, 62],
          [38, 38, 42],
          [62, 62, 90],
          [58, 88, 90],
        ],
        notCloth: [
          [150, 150, 152],
          [215, 215, 215],
          [108, 108, 110],
          [8, 8, 8],
          [22, 22, 24],
        ],
        front: -0.04,
      },
    ],
    /* Not offered yet: the tip of the Bill-Payer's tie still hangs from the belt in the cut. */
    onlyFor: [],
    keepShare: 0.02,
    caps: [],
    legCut: -0.6,
  },
  /* The Freeloader's yellow T-shirt: the plain top that goes under a jacket. */
  'faded-tee': {
    source: 'freeloader',
    parts: [
      {
        covers: ['Hips', 'Spine', 'Spine1', 'Spine2', 'Neck', ...ARMS, 'LeftUpLeg', 'RightUpLeg'],
        cloth: [
          [235, 180, 40],
          [200, 150, 30],
          [245, 205, 80],
          [160, 115, 25],
        ],
        notCloth: [
          [150, 95, 50],
          [90, 55, 30],
          [215, 180, 140],
          [120, 140, 150],
          [70, 90, 100],
        ],
      },
    ],
    /*
     * For under a jacket: on its own a wearer's long sleeves show past its
     * short ones. The Freeloader's arms are bare. The Student, the Musician
     * and the Gym Bro were seen on the stage with the denim jacket over it.
     */
    /* Nobody: its sleeves are ragged on the game's stage (5). */
    onlyFor: [],
    keepShare: 0.02,
    reach: 0.55,
    /* No dark lining: the inside of its sleeves is modelled. */
    caps: [],
  },
  /* The Bill-Payer's white shirt, with its tie and his pass on its cord. */
  'work-shirt': {
    source: 'billpayer',
    parts: [
      {
        covers: ['Hips', 'Spine', 'Spine1', ...ARMS],
        /* Below the ruff, whose pale fur is the shirt's own grey in shadow. */
        band: [-1, 0.37],
        cloth: [
          [240, 240, 240],
          [212, 212, 214],
          [180, 180, 184],
          [240, 240, 212],
          [30, 30, 62],
          [150, 150, 154],
        ],
        notCloth: [
          [60, 60, 62],
          [35, 35, 38],
          [92, 92, 94],
          [12, 12, 14],
        ],
      },
      /* Under the ruff white collar meets white fur: only the collar's own white and the tie. */
      {
        covers: ['Spine2', 'Neck'],
        cloth: [
          [244, 244, 246],
          [30, 30, 62],
        ],
        notCloth: [
          [150, 150, 152],
          [120, 120, 122],
          [212, 212, 214],
          [92, 92, 94],
        ],
      },
    ],
    /* Nobody: lifted, never clean and never scored close up. */
    onlyFor: [],
    keepShare: 0.02,
    caps: ['LeftForeArm', 'RightForeArm'],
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
    /* Untinted (the colour hold): only on raccoons whose fur is near the donor's grey. */
    notFor: {
      freeloader: 'brown fur: the paws are not tinted yet',
      gymbro: 'orange fur: the paws are not tinted yet',
    },
  },
};
