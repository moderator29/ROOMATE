/**
 * What stands on a bay of shop shelving: named stock lists, shelf by shelf
 * from the bottom, left to right.
 *
 * A shop room stocks a bay by placing an object of kind `goods-bay-<name>`
 * (width, depth and height from `GOODS_BAY`); the client builds the fixture,
 * the goods, their second rows and a priced ticket under each. A place that
 * is not a room of objects (the mall, a shop front) draws `GoodsBays`, which
 * joins every bay it is given into one mesh a surface. A shelf holds what
 * fits its width and clears the board over it: the client's test builds
 * every list here and fails by name when one does not fit.
 */

import type { ObjectKind } from '../apartment/types.js';
import type { GoodsId, GoodsKind } from './goods.js';

export interface GoodsStocked {
  readonly id: GoodsId;
  /** Radians it is turned on the shelf: a watering can shown end on. */
  readonly turn?: number;
  /** Somebody has put the last one back the wrong way round. */
  readonly putBack?: true;
}

const shelf = (...ones: readonly (GoodsId | GoodsStocked)[]): readonly GoodsStocked[] =>
  ones.map((one) => (typeof one === 'string' ? { id: one } : one));
const putBack = (id: GoodsId): GoodsStocked => ({ id, putBack: true });

export const GOODS_BAYS = {
  /** A little of everything: the corner shop's one bay. */
  general: [
    shelf(
      'towel-set',
      'cushion-pair',
      'laundry-powder',
      'washing-up-liquid',
      'surface-spray',
      'bleach-bottle',
      'dish-sponges',
    ),
    [
      ...shelf(
        'desk-radio-fm',
        'bluetooth-speaker-small',
        'herb-pots',
        'small-succulent',
        'desk-cactus',
        'plant-pot-clay',
      ),
      { id: 'watering-can', turn: 1.15 },
    ],
    shelf(
      'kettle-fast',
      'toaster-two',
      'cook-pot-big',
      'mug-set',
      'bowl-set',
      'plate-set',
      'lunch-flask',
    ),
    shelf(
      'framed-print',
      'bedside-lamp',
      'wall-clock-round',
      'vase-tall',
      'photo-frames',
      'candle-set',
      'reed-diffuser',
    ),
  ],
  /** The chemist and the beauty counter: what is on the bathroom shelf. */
  bath: [
    shelf('towel-set', 'bath-mat', 'bathroom-set', 'make-up-kit', 'cotton-pads', 'face-towel'),
    shelf(
      'shampoo-bottle',
      'conditioner-bottle',
      putBack('shower-gel'),
      'body-lotion',
      'sun-cream',
      'hair-oil',
      'face-wash',
      'shaving-cream',
    ),
    shelf(
      'toothbrush-set',
      'toothpaste-tube',
      'razor-pack',
      'deodorant-stick',
      'good-soap-bar',
      'moisturiser-pot',
      'lip-balm',
      'hair-comb',
      'hair-ties',
    ),
    shelf(
      'first-aid-kit',
      'perfume-bottle',
      'hand-mirror',
      'electric-shaver',
      'hair-clippers',
      'hair-brush',
      'rubber-duck',
    ),
  ],
  /** The phone shop and anything with a plug. */
  tech: [
    shelf('laptop-basic', 'keyboard-small', 'extension-lead', 'wifi-router', 'desk-fan-usb'),
    shelf(
      'tablet-screen',
      'phone-handset',
      'phone-case',
      'games-controller',
      'computer-mouse',
      'power-bank',
      'screen-protector',
    ),
    shelf(
      'over-ear-cans',
      'wireless-earbuds',
      'bluetooth-speaker-small',
      'desk-microphone',
      'digital-camera',
      'old-camera-film',
    ),
    shelf(
      'desk-radio-fm',
      'spare-batteries-pack',
      'memory-card',
      'smart-plug',
      'wall-charger',
      'monitor-screen',
    ),
  ],
  /** The bookshop, and the paper that goes with it. */
  books: [
    shelf('board-game', 'jigsaw-puzzle', 'ring-binder', 'document-wallet', 'envelope-pack'),
    shelf(
      'paperback-novel',
      'cookery-book',
      'sketch-pad',
      'notebook-good',
      'desk-calendar',
      'paint-set',
    ),
    shelf(
      'cookery-book',
      'paperback-novel',
      'notebook-good',
      'pencil-set',
      'paperback-novel',
      'stamp-book',
    ),
    shelf(
      'old-map-print',
      'marker-set',
      'biro-pack',
      'desk-organiser',
      'sticky-notes',
      'highlighter-set',
    ),
  ],
  /** The furniture shop's small things. */
  home: [
    shelf('storage-boxes', 'throw-blanket', 'wastepaper-bin', 'pillow-cases', 'heater-small'),
    shelf(
      'fruit-bowl',
      'candle-set',
      'reed-diffuser',
      'wall-clock-round',
      'vase-tall',
      'piggy-bank',
    ),
    shelf('plate-set', 'mug-set', 'bowl-set', 'paper-lantern', 'glass-set', 'warm-bulb-pack'),
    shelf('bedside-lamp', 'framed-print', 'candle-set', 'lava-lamp', 'photo-frames', 'vase-tall'),
  ],
  /** The airport and the luggage shop: what is packed and forgotten. */
  travel: [
    shelf('duffel-bag', 'packing-cubes', 'wash-bag', 'beach-towel'),
    shelf(
      'travel-pillow',
      'water-flask-travel',
      'travel-bottles',
      'neck-wallet',
      'snorkel-set',
      'travel-adapter',
    ),
    shelf(
      'hot-bottle',
      'eye-mask-travel',
      'luggage-tag',
      'luggage-strap',
      'money-belt',
      'sun-cream',
    ),
    shelf(
      'folding-bag',
      'postcard-pack',
      'camera-strap',
      'binoculars',
      'travel-adapter',
      'digital-camera',
    ),
  ],
  /** The cook shop. */
  kitchen: [
    shelf('cook-pot-big', 'rice-cooker', 'air-fryer', 'colander-plastic', 'mixing-bowl'),
    shelf('kettle-fast', 'toaster-two', 'blender-jug', 'coffee-maker', 'water-filter-jug'),
    shelf('plate-set', 'bowl-set', 'mug-set', 'glass-set', 'measuring-jug', 'kitchen-scales'),
    shelf(
      'non-stick-pan',
      'chopping-board',
      'knife-block',
      'wooden-spoons',
      'grater-box',
      'spatula-set',
      'lunch-flask',
    ),
  ],
  /** The florist's shelf. */
  plants: [
    shelf('potting-soil', 'plant-pot-set', 'watering-can', 'plant-pot-clay'),
    shelf('herb-pots', putBack('plant-food'), 'flowering-plant', 'fake-plant', 'bonsai-tree'),
    shelf(
      'desk-cactus',
      'small-succulent',
      'flowering-plant',
      'plant-pot-clay',
      'plant-food',
      'small-succulent',
    ),
    shelf('window-box', 'watering-can', 'garden-gnome', 'desk-cactus', 'fake-plant'),
  ],
  /** The hardware shop. */
  tools: [
    shelf('tool-box-basic', 'paint-tin', 'dust-sheet', 'extension-lead'),
    shelf('power-drill', 'drill-bits', 'screws-box', 'nails-box', 'wall-plugs', 'sandpaper-pack'),
    shelf('hand-saw', 'duct-tape', 'tape-measure', 'super-glue', 'padlock-steel', 'spirit-level'),
    shelf(
      'claw-hammer',
      'adjustable-spanner',
      'pliers-pair',
      'screwdriver-set',
      'paint-brushes',
      'hand-torch-led',
      'smoke-alarm',
    ),
  ],
  /** The bed shop. */
  bedding: [
    shelf('double-duvet', 'single-duvet', 'mattress-topper', 'wool-blanket'),
    shelf('pillow-pair', 'duvet-cover', 'pillow-cases', 'spare-bedding'),
    shelf('pillow-good', 'fitted-sheet', 'throw-blanket', 'towel-set'),
    shelf('cushion-pair', 'curtains-pair', 'hot-bottle', 'sleep-mask'),
  ],
} as const satisfies Record<string, readonly (readonly GoodsStocked[])[]>;

export type GoodsBayName = keyof typeof GOODS_BAYS;

/**
 * The one thing alive on a bay, on a few of them: a price card hung from the
 * header that swings when somebody passes, or a fly that likes the fruit. The
 * others are still (two have a thing somebody put back the wrong way round).
 */
export const GOODS_BAY_LIFE: Readonly<
  Partial<Record<GoodsBayName, { readonly kind: 'card' | 'fly'; readonly id: GoodsId }>>
> = {
  general: { kind: 'card', id: 'kettle-fast' },
  tools: { kind: 'card', id: 'power-drill' },
  travel: { kind: 'card', id: 'travel-pillow' },
  home: { kind: 'fly', id: 'fruit-bowl' },
};
/** The object kind a room places to get that bay, stocked. */
export type GoodsBayKind = `goods-bay-${GoodsBayName}`;

export const GOODS_BAY_NAMES = Object.keys(GOODS_BAYS) as readonly GoodsBayName[];

/** A room object that is the shop's goods: one thing, or a stocked bay of them. */
export type GoodsObjectKind = GoodsKind | GoodsBayKind;

/** Every other object: what the client can build from the first screen on. */
export type BuiltKind = Exclude<ObjectKind, GoodsObjectKind>;

/** Whether an object is drawn from the shop's goods, which are fetched with the shop. */
export const isGoodsKind = (kind: string): kind is GoodsObjectKind => kind.startsWith('goods-');

/** Whether it is a bay, whose shelves stand there with or without the goods. */
export const isGoodsBay = (kind: GoodsObjectKind): kind is GoodsBayKind =>
  kind.startsWith('goods-bay-');

/** Which stock list a bay holds. */
export const goodsBayNameOf = (kind: GoodsBayKind): GoodsBayName =>
  kind.slice('goods-bay-'.length) as GoodsBayName;
