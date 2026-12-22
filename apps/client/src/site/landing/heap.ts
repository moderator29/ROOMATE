/**
 * The snow the hero's words stand on. It is the page's own drawing, set over
 * the photograph, and it is not part of the picture of the game. One shape for
 * a wide screen and one for a phone held upright, in the picture's own
 * proportions; both run on below it for screens longer than the picture.
 */

/** A soft patch of light or shade: centre, then half its width and height. */
export type Patch = readonly [number, number, number, number];

export interface Heap {
  /** The picture's shape: width and height of the drawing. */
  readonly size: readonly [number, number];
  /** The heap itself, and the only place a finger leaves a groove. */
  readonly body: string;
  /** Where the light catches it, and where it falls away. */
  readonly lit: readonly Patch[];
  readonly shade: readonly Patch[];
}

export const HEAP: { readonly wide: Heap; readonly tall: Heap } = {
  wide: {
    size: [1600, 900],
    body: 'M-60 474C30 452 92 462 150 470C228 450 322 456 392 486C452 512 494 566 514 636C528 692 526 752 540 802C552 846 600 868 690 876C860 888 1100 884 1300 890C1440 893 1560 890 1680 894V1900H-60Z',
    lit: [
      [250, 500, 210, 46],
      [90, 640, 260, 120],
      [330, 700, 170, 130],
    ],
    shade: [
      [150, 548, 90, 26],
      [505, 690, 46, 190],
      [420, 880, 260, 50],
      [900, 912, 420, 20],
    ],
  },
  tall: {
    size: [600, 1200],
    body: 'M-40 812C40 794 96 808 158 812C236 794 330 802 392 818C462 802 548 812 640 806V3000H-40Z',
    lit: [
      [130, 838, 160, 20],
      [450, 846, 150, 18],
      [300, 960, 320, 80],
    ],
    shade: [
      [300, 838, 90, 14],
      [40, 1010, 140, 60],
      [590, 940, 110, 70],
    ],
  },
};
