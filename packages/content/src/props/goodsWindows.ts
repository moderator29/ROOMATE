/**
 * What a shop puts in its window: six to ten chosen things, not a shelf of
 * stock. One list for each side of the door, left and right as he faces the
 * shop, each thing standing on the plinth or on a block of its own height.
 *
 * A shop with nothing here has nothing among these goods that it would sell:
 * the jeweller and the dress shops wait for things of their own.
 */

import type { GoodsId } from './goods.js';
import type { GoodsTone } from './goodsTones.js';

export interface GoodsShown {
  readonly id: GoodsId;
  /** Height of the block it stands on, in metres; 0 is the plinth itself. */
  readonly on: 0 | 0.14 | 0.28 | 0.42;
  /** Radians it is turned from facing the street. */
  readonly turn?: number;
  /** Which of its colourways, so that two shops do not show the same red kettle. */
  readonly way?: number;
}

/** The two sides of the door. */
export type GoodsWindow = readonly [left: readonly GoodsShown[], right: readonly GoodsShown[]];

/** The display's own sizes, in metres. */
export const GOODS_WINDOW = {
  /** Top of the plinth: a raccoon's chest. */
  plinth: 0.34,
  depth: 0.46,
  /** The dark board behind, from the floor. */
  board: 1.24,
  /** Air between two things. */
  gap: 0.09,
  /** How far each side of the plinth reaches past the things on it. */
  margin: 0.08,
  /** The most that is drawn in full at the front he stands at. */
  full: { things: 4, triangles: 6_000 },
} as const;

const on =
  (height: GoodsShown['on']) =>
  (id: GoodsId, turn?: number): GoodsShown =>
    turn === undefined ? { id, on: height } : { id, on: height, turn };
const plinth = on(0);
const low = on(0.14);
const mid = on(0.28);
const high = on(0.42);

const inWay = (shown: GoodsShown, way: number): GoodsShown => ({ ...shown, way });

export const GOODS_WINDOWS = {
  /* The mall. */
  fullbar: [
    [
      plinth('games-controller'),
      high('flat-television'),
      low('over-ear-cans'),
      plinth('laptop-basic'),
    ],
    [
      plinth('big-speaker'),
      mid('coffee-maker'),
      low('desk-radio-fm'),
      high('monitor-screen'),
      plinth('desk-fan-usb'),
    ],
  ],
  callbox: [
    [low('phone-handset'), high('ring-light'), plinth('phone-case'), mid('tablet-screen')],
    [mid('over-ear-cans'), plinth('wireless-earbuds'), high('phone-handset'), low('power-bank')],
  ],
  'late-bloom': [
    [plinth('watering-can', 1.15), mid('fake-plant'), low('herb-pots'), high('vase-tall')],
    [mid('bonsai-tree'), plinth('window-box'), high('desk-cactus'), low('garden-gnome', -0.3)],
  ],
  'tumble-box': [
    [plinth('rubber-duck', 0.4), mid('board-game'), low('football-ball'), high('jigsaw-puzzle')],
    [high('hand-drum'), plinth('skateboard'), mid('snow-globe'), low('paint-set')],
  ],
  'well-kept': [
    [low('toothbrush-set'), high('first-aid-kit'), plinth('hot-bottle'), mid('cotton-pads')],
    [mid('sun-cream'), plinth('wash-bag'), high('shampoo-bottle'), low('body-lotion')],
  ],
  'velvet-hour': [
    [low('perfume-bottle'), high('ring-light'), plinth('make-up-kit'), mid('body-lotion')],
    [mid('hand-mirror'), plinth('candle-set'), high('perfume-bottle'), low('face-wash')],
  ],
  'dog-ear-books': [
    [
      low('paperback-novel'),
      high('cookery-book'),
      plinth('old-map-print'),
      mid('paperback-novel', 0.3),
    ],
    [mid('sketch-pad'), plinth('jigsaw-puzzle'), high('bedside-lamp'), low('cookery-book', -0.3)],
  ],
  'still-open': [
    [
      low('laundry-powder'),
      inWay(high('kettle-fast'), 2),
      plinth('foil-roll'),
      mid('washing-up-liquid'),
    ],
    [
      plinth('hand-torch-led', 0.5),
      inWay(high('desk-radio-fm'), 2),
      low('bin-liners'),
      mid('spare-batteries-pack'),
    ],
  ],
  'aisle-nine': [
    [
      plinth('cook-pot-big'),
      high('toaster-two'),
      low('laundry-powder'),
      mid('towel-set'),
      plinth('football-ball'),
    ],
    [
      low('bowl-set'),
      inWay(high('kettle-fast'), 1),
      plinth('duffel-bag'),
      mid('board-game'),
      low('washing-up-liquid'),
    ],
  ],
  nestwell: [
    [plinth('cushion-pair'), high('bedside-lamp'), low('throw-blanket'), mid('vase-tall')],
    [
      mid('wall-clock-round'),
      plinth('storage-boxes'),
      high('framed-print'),
      low('candle-set'),
      mid('paper-lantern'),
    ],
  ],
  /* Market Row. */
  'late-shelf': [
    [
      low('washing-up-liquid'),
      inWay(high('kettle-fast'), 3),
      plinth('laundry-powder'),
      mid('dish-sponges'),
    ],
    [plinth('foil-roll'), inWay(high('desk-radio-fm'), 1), low('mug-set'), mid('bleach-bottle')],
  ],
  'half-moon-books': [
    [low('paperback-novel'), high('old-map-print'), plinth('cookery-book', 0.3), mid('sketch-pad')],
    [plinth('board-game'), high('bedside-lamp'), low('paperback-novel', -0.3), mid('cookery-book')],
  ],
  'thimble-and-twine': [
    [high('sewing-machine'), plinth('throw-blanket'), mid('towel-set')],
    [plinth('cushion-pair'), high('curtains-pair'), low('pillow-cases')],
  ],
  'second-thread': [
    [plinth('rucksack-big'), high('sun-hat-travel'), low('throw-blanket')],
    [low('duffel-bag', 0.3), high('stopped-clock-old'), plinth('binoculars')],
  ],
  'penny-loaf': [
    [low('mug-set'), high('chopping-board'), plinth('cookery-book')],
    [plinth('plate-set'), high('mixing-bowl'), low('wooden-spoons')],
  ],
  'copper-kettle': [
    [plinth('mug-set'), high('kettle-fast'), low('glass-set'), mid('lunch-flask')],
    [low('bowl-set'), high('coffee-maker'), plinth('plate-set'), mid('piggy-bank', 0.3)],
  ],
} as const satisfies Record<string, GoodsWindow>;

export type GoodsWindowName = keyof typeof GOODS_WINDOWS;
export const GOODS_WINDOW_NAMES = Object.keys(GOODS_WINDOWS) as readonly GoodsWindowName[];

/** The colour of the board behind each window: dark, so that what stands before it is what is seen. */
export const GOODS_WINDOW_BACK: Readonly<Record<GoodsWindowName, GoodsTone>> = {
  fullbar: 'ink',
  callbox: 'teal',
  'late-bloom': 'deepSage',
  'tumble-box': 'cobalt',
  'well-kept': 'teal',
  'velvet-hour': 'plum',
  'dog-ear-books': 'walnut',
  'still-open': 'ink',
  'aisle-nine': 'forest',
  nestwell: 'ink',
  'late-shelf': 'cobalt',
  'half-moon-books': 'plum',
  'thimble-and-twine': 'teal',
  'second-thread': 'deepSage',
  'penny-loaf': 'walnut',
  'copper-kettle': 'teal',
};
