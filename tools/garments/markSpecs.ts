/**
 * What each cast model wears as part of its one mesh. One row a raccoon;
 * `mark.ts` turns the rows into the triangle lists in
 * `packages/content/src/meshParts.ts`.
 */

import type { LiftPart, Rgb } from './lib/segment.ts';

/** Where every raccoon's eyes are, in the cast's two-unit bind space. */
const EYES = [0.4, 0.7] as const;

/**
 * What a cast model wears as part of its one mesh, that the game may need to
 * stop drawing: shoes in bed, glasses asleep. One row a raccoon; `mark.ts`
 * turns the rows into the triangle lists in `packages/content/src/meshParts.ts`.
 * A raccoon with no row for a part does not wear it.
 */
export interface MarkSpec {
  /**
   * `'auto'`: everything his foot joints move is shoe, and so is whatever on
   * his shins, below the ankle band, is nearer a shoe colour than a shin colour.
   */
  readonly shoes?: readonly LiftPart[] | 'auto';
  /**
   * Glasses are pieces of their own standing on the face (`loosePieces`):
   * the heights, in the mesh's own space, that hold the whole of them and
   * nothing else loose on the head (a tuft of hair is higher, a nose lower).
   */
  readonly eyewear?: readonly [number, number];
  /**
   * His own clothes where they meet his fur: round the neck, and at the seat
   * where the tail comes out. A garment that replaces them tucks them in
   * whole and leaves the fur. Everywhere else a joint is enough to know.
   */
  readonly clothes?: {
    readonly neck: Colours;
    readonly seat: Colours;
    /** How far over the neck joint his own collar, hood or strap comes. */
    readonly neckTop: number;
    /** Where colour cannot tell his collar from his ruff: how far from the neck his collar stands. */
    readonly collarWide?: number;
    /**
     * Where colour cannot tell his clothes from his tail: how far behind the
     * hips all of him but a loose tail is still his clothes.
     */
    readonly seatDepth?: number;
    /** His own cuffs, on what his paws move. */
    readonly wrist?: Colours;
    /** How far under the ankle joint his turn-ups hang, where that is lower than on the others. */
    readonly turnUpUnder?: number;
    /** His own turn-ups, on what his feet move. */
    readonly ankle?: Colours;
  };
}

/** The colours of his clothes and of his fur there, read off his own colour map. */
interface Colours {
  readonly cloth: readonly Rgb[];
  readonly fur: readonly Rgb[];
}

export const MARK_SPECS: Readonly<Record<string, MarkSpec>> = {
  student: {
    shoes: 'auto',
    eyewear: EYES,
    clothes: {
      wrist: {
        cloth: [
          [11, 52, 37],
          [206, 197, 186],
        ],
        fur: [
          [70, 55, 55],
          [100, 80, 80],
          [45, 36, 36],
        ],
      },
      ankle: {
        cloth: [
          [180, 140, 80],
          [150, 115, 65],
          [130, 107, 77],
        ],
        fur: [
          [80, 110, 50],
          [50, 80, 35],
          [235, 230, 215],
          [60, 60, 40],
        ],
      },
      neckTop: 0.05,
      neck: {
        cloth: [
          [11, 52, 37],
          [206, 197, 186],
          [214, 204, 194],
          [198, 187, 177],
        ],
        fur: [
          [164, 158, 160],
          [128, 122, 125],
          [96, 89, 91],
        ],
      },
      seat: {
        cloth: [
          [130, 107, 77],
          [160, 135, 102],
          [14, 60, 43],
        ],
        fur: [
          [135, 127, 130],
          [82, 72, 68],
          [55, 47, 46],
          [110, 101, 103],
        ],
      },
    },
  },
  billpayer: {
    shoes: 'auto',
    eyewear: EYES,
    clothes: {
      ankle: {
        cloth: [
          [71, 85, 95],
          [100, 115, 125],
          [50, 60, 68],
        ],
        fur: [
          [60, 48, 38],
          [35, 28, 22],
          [85, 70, 58],
        ],
      },
      seatDepth: 9,
      neckTop: 0.09,
      neck: {
        cloth: [
          [238, 237, 227],
          [229, 225, 213],
          [209, 204, 194],
          [22, 30, 54],
          [30, 60, 130],
        ],
        fur: [
          [131, 126, 131],
          [92, 87, 92],
          [180, 173, 177],
        ],
      },
      seat: { cloth: [], fur: [] },
    },
  },
  freeloader: {
    shoes: 'auto',
    eyewear: EYES,
    clothes: {
      neckTop: 0.04,
      neck: {
        cloth: [
          [231, 158, 24],
          [187, 118, 7],
          [237, 165, 28],
        ],
        fur: [
          [185, 143, 98],
          [87, 48, 11],
          [158, 112, 64],
          [226, 194, 153],
          [112, 69, 29],
        ],
      },
      seat: {
        cloth: [
          [99, 112, 110],
          [237, 165, 28],
          [187, 118, 7],
          [66, 76, 73],
        ],
        fur: [
          [80, 46, 17],
          [159, 121, 86],
          [112, 73, 39],
        ],
      },
    },
  },
  bosslady: {
    shoes: 'auto',
    eyewear: EYES,
    clothes: {
      wrist: {
        cloth: [
          [70, 30, 60],
          [50, 20, 45],
          [224, 200, 180],
        ],
        fur: [
          [80, 65, 50],
          [55, 45, 35],
          [110, 90, 70],
        ],
      },
      ankle: {
        cloth: [
          [76, 72, 90],
          [95, 90, 108],
        ],
        fur: [
          [175, 145, 110],
          [110, 90, 65],
          [60, 48, 35],
        ],
      },
      neckTop: 0.05,
      neck: {
        cloth: [
          [55, 34, 46],
          [224, 200, 180],
          [216, 193, 172],
          [80, 40, 70],
        ],
        fur: [
          [174, 154, 137],
          [134, 119, 106],
          [94, 81, 72],
        ],
      },
      seat: {
        cloth: [
          [58, 30, 50],
          [76, 72, 80],
          [90, 85, 100],
        ],
        fur: [
          [146, 130, 117],
          [106, 95, 85],
          [68, 61, 55],
          [45, 37, 33],
        ],
      },
    },
  },
  cryptodegen: {
    shoes: 'auto',
    clothes: {
      ankle: {
        cloth: [
          [30, 28, 28],
          [45, 42, 42],
        ],
        fur: [
          [235, 232, 230],
          [180, 178, 178],
        ],
      },
      wrist: {
        cloth: [
          [20, 18, 19],
          [35, 32, 34],
          [48, 45, 46],
        ],
        fur: [
          [95, 88, 95],
          [75, 68, 72],
          [120, 112, 118],
        ],
      },
      neckTop: 0.13,
      neck: {
        cloth: [
          [2, 2, 2],
          [14, 13, 13],
          [29, 27, 29],
          [41, 37, 40],
        ],
        fur: [
          [76, 73, 78],
          [121, 117, 122],
          [205, 200, 202],
        ],
      },
      seat: {
        cloth: [
          [23, 22, 23],
          [32, 29, 32],
        ],
        fur: [
          [105, 100, 104],
          [139, 133, 138],
          [61, 57, 61],
          [80, 76, 80],
        ],
      },
    },
  },
  nightowl: {
    shoes: 'auto',
    clothes: {
      ankle: {
        cloth: [
          [21, 24, 51],
          [35, 38, 80],
        ],
        fur: [
          [180, 140, 130],
          [120, 90, 85],
        ],
      },
      neckTop: -0.05,
      neck: {
        cloth: [
          [21, 24, 51],
          [18, 20, 43],
          [15, 16, 38],
          [26, 28, 59],
        ],
        fur: [
          [60, 49, 49],
          [106, 94, 93],
          [204, 182, 174],
        ],
      },
      seat: {
        cloth: [
          [21, 21, 38],
          [22, 25, 52],
          [26, 29, 60],
        ],
        fur: [
          [124, 109, 108],
          [70, 60, 58],
          [98, 85, 83],
          [156, 139, 138],
        ],
      },
    },
  },
  gymbro: {
    shoes: 'auto',
    eyewear: EYES,
    clothes: {
      ankle: {
        cloth: [
          [117, 100, 98],
          [140, 122, 118],
          [85, 70, 68],
        ],
        fur: [
          [40, 140, 60],
          [235, 220, 200],
          [50, 30, 28],
          [20, 80, 35],
        ],
      },
      neckTop: 0.0,
      neck: {
        cloth: [
          [42, 21, 18],
          [30, 20, 20],
        ],
        fur: [
          [234, 171, 135],
          [181, 84, 46],
          [128, 48, 22],
          [89, 32, 16],
          [204, 107, 64],
          [155, 64, 32],
        ],
      },
      seat: {
        cloth: [
          [117, 100, 98],
          [98, 81, 80],
          [40, 26, 25],
        ],
        fur: [
          [176, 80, 44],
          [98, 38, 21],
          [205, 104, 60],
          [131, 54, 28],
        ],
      },
    },
  },
  landlord: { shoes: 'auto', eyewear: EYES },
  rider: {
    clothes: {
      wrist: {
        cloth: [
          [4, 149, 37],
          [20, 60, 45],
          [12, 40, 30],
        ],
        fur: [
          [133, 47, 3],
          [98, 33, 3],
          [171, 68, 7],
        ],
      },
      ankle: {
        cloth: [
          [62, 61, 42],
          [85, 85, 40],
        ],
        fur: [
          [45, 40, 40],
          [25, 22, 22],
          [80, 70, 68],
        ],
      },
      neckTop: 0.03,
      neck: {
        cloth: [
          [4, 149, 37],
          [4, 124, 31],
          [22, 71, 23],
          [12, 166, 44],
        ],
        fur: [
          [202, 101, 37],
          [238, 186, 155],
          [120, 50, 10],
        ],
      },
      seat: {
        cloth: [
          [32, 30, 19],
          [19, 164, 44],
          [62, 61, 42],
        ],
        fur: [
          [133, 47, 3],
          [98, 33, 3],
          [171, 68, 7],
          [213, 99, 25],
        ],
      },
    },
  },
  cook: {
    clothes: {
      wrist: {
        cloth: [
          [217, 120, 33],
          [152, 85, 30],
          [53, 33, 21],
        ],
        fur: [
          [90, 88, 92],
          [120, 118, 122],
        ],
      },
      neckTop: 0.08,
      neck: {
        cloth: [
          [152, 85, 30],
          [53, 33, 21],
          [217, 120, 33],
        ],
        fur: [
          [79, 70, 65],
          [211, 200, 190],
          [165, 154, 147],
          [118, 107, 98],
        ],
      },
      seat: {
        cloth: [
          [51, 38, 31],
          [198, 109, 34],
          [136, 71, 21],
          [49, 28, 16],
        ],
        fur: [
          [122, 111, 105],
          [67, 61, 61],
          [163, 154, 150],
        ],
      },
    },
  },
  meterreader: {
    clothes: {
      ankle: {
        cloth: [
          [34, 51, 116],
          [17, 36, 93],
          [50, 70, 150],
        ],
        fur: [
          [190, 130, 50],
          [140, 90, 30],
          [90, 60, 50],
        ],
      },
      neckTop: 0.035,
      neck: {
        cloth: [
          [4, 21, 68],
          [34, 51, 116],
          [17, 36, 93],
        ],
        fur: [
          [55, 38, 34],
          [155, 130, 127],
          [103, 80, 78],
          [221, 198, 192],
        ],
      },
      seat: {
        cloth: [
          [12, 23, 59],
          [36, 54, 116],
          [23, 40, 94],
        ],
        fur: [
          [137, 107, 104],
          [95, 68, 65],
          [54, 38, 35],
          [180, 150, 146],
        ],
      },
    },
  },
  nurse: {
    clothes: {
      ankle: {
        cloth: [
          [52, 115, 128],
          [30, 80, 90],
          [70, 160, 170],
          [20, 60, 70],
        ],
        fur: [
          [235, 230, 228],
          [180, 175, 175],
        ],
      },
      turnUpUnder: 0.12,
      neckTop: 0.05,
      neck: {
        cloth: [
          [49, 109, 120],
          [46, 65, 64],
          [7, 7, 4],
          [2, 4, 1],
        ],
        fur: [
          [235, 194, 172],
          [154, 121, 105],
          [182, 149, 133],
        ],
      },
      seat: {
        cloth: [
          [52, 115, 128],
          [30, 70, 80],
        ],
        fur: [
          [83, 59, 50],
          [183, 154, 142],
          [53, 48, 43],
          [197, 169, 158],
          [127, 96, 82],
          [161, 125, 109],
        ],
      },
    },
  },
  musician: {
    clothes: {
      ankle: {
        cloth: [
          [25, 25, 32],
          [40, 38, 45],
          [12, 12, 15],
        ],
        fur: [
          [20, 110, 105],
          [235, 235, 235],
          [10, 60, 60],
        ],
      },
      neckTop: 0.12,
      neck: {
        cloth: [
          [74, 92, 108],
          [119, 126, 135],
          [48, 62, 75],
          [18, 22, 28],
          [214, 205, 206],
        ],
        fur: [
          [185, 136, 109],
          [80, 44, 25],
          [120, 70, 45],
        ],
      },
      seat: {
        cloth: [
          [52, 67, 83],
          [83, 102, 121],
          [8, 9, 12],
          [25, 25, 32],
        ],
        fur: [
          [83, 45, 27],
          [107, 63, 43],
          [61, 29, 13],
        ],
      },
    },
  },
  techbro: {
    clothes: {
      ankle: {
        cloth: [
          [190, 145, 75],
          [140, 105, 55],
        ],
        fur: [
          [235, 232, 228],
          [180, 175, 172],
        ],
      },
      seatDepth: 0.27,
      collarWide: 0.21,
      neckTop: 0.08,
      neck: {
        cloth: [
          [63, 59, 65],
          [149, 142, 143],
          [39, 36, 40],
          [174, 168, 167],
          [95, 89, 90],
          [123, 116, 117],
        ],
        fur: [[238, 231, 223]],
      },
      seat: {
        cloth: [
          [163, 136, 102],
          [112, 97, 88],
        ],
        fur: [
          [201, 193, 192],
          [141, 133, 133],
          [183, 175, 174],
          [72, 61, 60],
        ],
      },
    },
  },
  banker: {
    clothes: {
      neckTop: 0.02,
      neck: {
        cloth: [
          [24, 42, 92],
          [12, 22, 52],
          [40, 62, 120],
          [240, 240, 244],
          [96, 32, 48],
          [150, 30, 50],
        ],
        fur: [
          [150, 150, 152],
          [95, 95, 98],
          [205, 203, 200],
        ],
      },
      seat: {
        cloth: [
          [24, 42, 92],
          [12, 22, 52],
          [40, 62, 120],
        ],
        fur: [
          [150, 150, 152],
          [95, 95, 98],
          [215, 215, 215],
          [50, 48, 48],
        ],
      },
      wrist: {
        cloth: [
          [24, 42, 92],
          [12, 22, 52],
          [40, 62, 120],
          [240, 240, 244],
        ],
        fur: [
          [150, 150, 152],
          [95, 95, 98],
          [50, 48, 48],
          [80, 70, 70],
          [170, 60, 60],
        ],
      },
      ankle: {
        cloth: [
          [24, 42, 92],
          [12, 22, 52],
          [40, 62, 120],
        ],
        fur: [
          [120, 62, 30],
          [70, 36, 20],
          [40, 35, 32],
        ],
      },
    },
  },
  /* The Boss is barefoot. */
  boss: { eyewear: EYES },
};
