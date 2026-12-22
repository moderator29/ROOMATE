/**
 * The snow the hero's words stand on. It is the page's own drawing, set over
 * the photograph, and it is not part of the picture of the game. One shape for
 * a wide screen and one for a phone held upright, in the picture's own
 * proportions; both run on below it for screens longer than the picture.
 */

export interface Heap {
  /** The picture's shape: width and height of the drawing. */
  readonly size: readonly [number, number];
  /** The heap itself, and the only place a finger leaves a groove. */
  readonly body: string;
  /** The bank behind it, a shade darker. */
  readonly behind: string;
  /** Hollows the light does not reach. */
  readonly hollows: readonly string[];
}

export const HEAP: { readonly wide: Heap; readonly tall: Heap } = {
  wide: {
    size: [1600, 900],
    body: 'M-60 480C20 442 96 450 168 462C272 428 400 446 466 506C516 542 542 616 556 692C566 756 576 808 620 838C700 868 800 850 900 862C1040 878 1160 850 1290 866C1420 880 1520 862 1680 872V1900H-60Z',
    behind:
      'M-60 448C60 420 150 432 260 424C384 418 486 464 542 548C574 618 580 712 622 790C676 840 800 830 940 842C1120 856 1240 834 1400 846C1520 852 1600 842 1680 848V1900H-60Z',
    hollows: [
      'M168 462C218 488 246 530 316 538C384 546 432 532 466 506C424 568 344 578 280 556C226 540 188 504 168 462Z',
      'M556 692C526 668 486 668 452 692C486 692 522 724 540 770C554 806 580 828 620 838C576 808 566 756 556 692Z',
    ],
  },
  tall: {
    size: [600, 1200],
    body: 'M-40 806C40 786 96 802 158 806C236 786 330 796 392 812C462 796 548 806 640 800V3000H-40Z',
    behind:
      'M-40 790C60 772 140 790 226 782C318 772 420 794 498 784C560 778 600 784 640 782V3000H-40Z',
    hollows: [
      'M158 806C190 824 236 832 284 824C330 818 366 822 392 812C360 838 300 844 252 840C212 838 178 828 158 806Z',
    ],
  },
};
